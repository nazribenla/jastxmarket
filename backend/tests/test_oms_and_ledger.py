"""Tests for JASTX Dual-Ledger (Platform Custody + Wallet Delegation) & Unified OMS."""

from __future__ import annotations

from pathlib import Path
import json
import time

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from jastx.api.oms_router import create_oms_router
from jastx.ledger.store import DualLedgerStore
from jastx.oms.auth import compute_webhook_hmac
from jastx.oms.service import UnifiedOMS


TEST_WEBHOOK_SECRET = "test-webhook-secret-123"


@pytest.fixture()
def client(tmp_path: Path) -> TestClient:
    store = DualLedgerStore(tmp_path / "test_ledger.db")
    oms = UnifiedOMS(store=store, paper_mode=True, max_single_order_usd=50_000.0)
    test_app = FastAPI()
    test_app.include_router(create_oms_router(store=store, oms=oms, webhook_secret=TEST_WEBHOOK_SECRET))
    return TestClient(test_app)


def test_platform_custody_deposit_withdraw_and_us_equity_roundtrip(client: TestClient) -> None:
    # 1. Create platform custody account
    r = client.post("/api/v1/oms/accounts/custody", json={"user_id": "u_alice", "currency": "USD"})
    assert r.status_code == 200
    acc_id = r.json()["account"]["account_id"]
    assert r.json()["account"]["funding_mode"] == "PLATFORM_CUSTODY"
    assert r.json()["account"]["available_balance"] == 0.0

    # 2. Submit deposit and confirm (idempotent)
    dep_r = client.post(
        "/api/v1/oms/deposits",
        json={"account_id": acc_id, "amount": 10_000.0, "asset": "USDC", "network": "ARB", "tx_hash": "0xabc123"},
    )
    assert dep_r.status_code == 200
    dep_id = dep_r.json()["deposit"]["deposit_id"]
    assert dep_r.json()["deposit"]["status"] == "PENDING"

    conf1 = client.post(f"/api/v1/oms/deposits/{dep_id}/confirm")
    assert conf1.status_code == 200
    assert conf1.json()["deposit"]["status"] == "CONFIRMED"
    assert conf1.json()["account"]["available_balance"] == 10_000.0

    # Idempotent re-confirm must not double-credit
    conf2 = client.post(f"/api/v1/oms/deposits/{dep_id}/confirm")
    assert conf2.status_code == 200
    assert conf2.json()["account"]["available_balance"] == 10_000.0

    # 3. Place US Equity BUY order on IBKR (10 shares AAPL @ $200 = $2,000)
    ord_r = client.post(
        "/api/v1/oms/orders",
        json={
            "account_id": acc_id,
            "symbol": "AAPL",
            "side": "BUY",
            "quantity": 10,
            "asset_class": "US_EQUITY",
            "order_type": "MARKET",
            "reference_price": 200.0,
        },
    )
    assert ord_r.status_code == 200
    body = ord_r.json()
    assert body["order"]["venue"] == "IBKR"
    assert body["order"]["status"] == "FILLED"
    assert body["position"]["side"] == "LONG"
    assert body["position"]["quantity"] == 10.0
    assert body["account"]["frozen_margin"] == 2_000.0
    # $10,000 - $2,000 margin - $1.00 min IBKR commission = $7,999.00
    assert body["account"]["available_balance"] == pytest.approx(7_999.0, abs=1e-4)

    # 4. Close position at $220 (+$200 profit, -$1.00 fee)
    close_r = client.post(
        "/api/v1/oms/positions/close",
        json={"account_id": acc_id, "venue": "IBKR", "symbol": "AAPL", "reference_price": 220.0},
    )
    assert close_r.status_code == 200
    close_body = close_r.json()
    assert close_body["position"] is None
    assert close_body["account"]["frozen_margin"] == 0.0
    # $10,000 + $200 PnL - $2 total fees = $10,198.00
    assert close_body["account"]["available_balance"] == pytest.approx(10_198.0, abs=1e-4)

    # 5. Withdraw $5,000 and verify insufficient balance rejection
    w_ok = client.post(
        "/api/v1/oms/withdrawals",
        json={"account_id": acc_id, "amount": 5_000.0, "destination": "0x1111111111111111111111111111111111111111"},
    )
    assert w_ok.status_code == 200
    assert w_ok.json()["account"]["available_balance"] == pytest.approx(5_198.0, abs=1e-4)

    w_fail = client.post(
        "/api/v1/oms/withdrawals",
        json={"account_id": acc_id, "amount": 6_000.0, "destination": "0x1111111111111111111111111111111111111111"},
    )
    assert w_fail.status_code == 400

    # 6. Ledger audit trail contains deposit, margin lock, fees, release, PnL, withdrawal
    ledger = client.get(f"/api/v1/oms/accounts/{acc_id}/ledger").json()["entries"]
    entry_types = {e["entry_type"] for e in ledger}
    assert {"DEPOSIT", "MARGIN_LOCK", "MARGIN_RELEASE", "REALIZED_PNL", "FEE", "WITHDRAWAL"}.issubset(
        entry_types
    )


def test_crypto_perp_leverage_limit_cancel_and_venue_validation(client: TestClient) -> None:
    acc_id = client.post("/api/v1/oms/accounts/custody", json={"user_id": "u_bob"}).json()["account"]["account_id"]
    dep_id = client.post(
        "/api/v1/oms/deposits", json={"account_id": acc_id, "amount": 5_000.0}
    ).json()["deposit"]["deposit_id"]
    client.post(f"/api/v1/oms/deposits/{dep_id}/confirm")

    # Mismatched venue (IBKR for CRYPTO_PERP) must fail
    bad_venue = client.post(
        "/api/v1/oms/orders",
        json={
            "account_id": acc_id,
            "symbol": "BTCUSDT-PERP",
            "side": "BUY",
            "quantity": 0.1,
            "asset_class": "CRYPTO_PERP",
            "venue": "IBKR",
            "reference_price": 80_000.0,
            "leverage": 5.0,
        },
    )
    assert bad_venue.status_code == 400

    # Place resting LIMIT BUY below reference price on BINANCE_FUTURES (5x leverage)
    # Notional = 0.1 * 70,000 = $7,000; required_margin = $7,000 / 5 = $1,400
    lim_r = client.post(
        "/api/v1/oms/orders",
        json={
            "account_id": acc_id,
            "symbol": "BTCUSDT-PERP",
            "side": "BUY",
            "quantity": 0.1,
            "asset_class": "CRYPTO_PERP",
            "venue": "BINANCE_FUTURES",
            "order_type": "LIMIT",
            "price": 70_000.0,
            "reference_price": 80_000.0,
            "leverage": 5.0,
        },
    )
    assert lim_r.status_code == 200
    lim_order = lim_r.json()["order"]
    assert lim_order["status"] == "SUBMITTED"
    assert lim_r.json()["account"]["frozen_margin"] == pytest.approx(1_400.0, abs=1e-4)
    assert lim_r.json()["account"]["available_balance"] == pytest.approx(3_600.0, abs=1e-4)

    # Cancel resting order and verify full margin refund
    cancel_r = client.post(f"/api/v1/oms/orders/{lim_order['order_id']}/cancel")
    assert cancel_r.status_code == 200
    assert cancel_r.json()["order"]["status"] == "CANCELED"
    assert cancel_r.json()["account"]["frozen_margin"] == 0.0
    assert cancel_r.json()["account"]["available_balance"] == pytest.approx(5_000.0, abs=1e-4)


def test_wallet_delegation_and_ai_guardrails(client: TestClient) -> None:
    # 1. Bind wallet-delegated account with $3,000 notional cap
    w_r = client.post(
        "/api/v1/oms/accounts/wallet-bind",
        json={
            "user_id": "u_carol",
            "wallet_address": "0x2222222222222222222222222222222222222222",
            "chain_id": 42161,
            "delegation_max_notional": 3_000.0,
        },
    )
    assert w_r.status_code == 200
    w_acc_id = w_r.json()["account"]["account_id"]
    assert w_r.json()["account"]["delegation_status"] == "ACTIVE"

    # AI order blocked while AI policy is disabled
    ai_disabled = client.post(
        "/api/v1/oms/orders",
        json={
            "account_id": w_acc_id,
            "symbol": "ETHUSDT-PERP",
            "side": "BUY",
            "quantity": 0.5,
            "asset_class": "CRYPTO_PERP",
            "venue": "BYBIT_FUTURES",
            "reference_price": 3_000.0,
            "leverage": 3.0,
            "is_ai_order": True,
            "strategy_id": "ema_cross",
        },
    )
    assert ai_disabled.status_code == 400
    assert "disabled" in ai_disabled.json()["detail"].lower()

    # Enable AI policy with $2,000 single-order cap and symbol whitelist
    pol_r = client.put(
        f"/api/v1/oms/accounts/{w_acc_id}/ai-policy",
        json={
            "enabled": True,
            "max_single_order_usd": 2_000.0,
            "max_total_exposure_usd": 10_000.0,
            "max_daily_loss_usd": 500.0,
            "allowed_asset_classes": ["CRYPTO_PERP"],
            "allowed_symbols": ["ETHUSDT-PERP"],
        },
    )
    assert pol_r.status_code == 200
    assert pol_r.json()["ai_policy"]["enabled"] is True

    # AI order within cap succeeds on wallet-delegated account
    ai_ok = client.post(
        "/api/v1/oms/orders",
        json={
            "account_id": w_acc_id,
            "symbol": "ETHUSDT-PERP",
            "side": "BUY",
            "quantity": 0.5,
            "asset_class": "CRYPTO_PERP",
            "venue": "BYBIT_FUTURES",
            "reference_price": 3_000.0,
            "leverage": 3.0,
            "is_ai_order": True,
            "strategy_id": "ema_cross",
        },
    )
    assert ai_ok.status_code == 200
    assert ai_ok.json()["order"]["status"] == "FILLED"

    # Trigger kill switch -> subsequent AI order rejected
    ks = client.post(f"/api/v1/oms/accounts/{w_acc_id}/ai-kill-switch")
    assert ks.status_code == 200
    assert ks.json()["ai_policy"]["kill_switch_triggered"] is True

    ai_blocked = client.post(
        "/api/v1/oms/orders",
        json={
            "account_id": w_acc_id,
            "symbol": "ETHUSDT-PERP",
            "side": "BUY",
            "quantity": 0.1,
            "asset_class": "CRYPTO_PERP",
            "venue": "BYBIT_FUTURES",
            "reference_price": 3_000.0,
            "leverage": 3.0,
            "is_ai_order": True,
        },
    )
    assert ai_blocked.status_code == 400
    assert "kill switch" in ai_blocked.json()["detail"].lower()

    # Revoke wallet delegation -> manual order also rejected
    rev = client.post(f"/api/v1/oms/accounts/{w_acc_id}/wallet-revoke")
    assert rev.status_code == 200
    assert rev.json()["account"]["delegation_status"] == "REVOKED"

    after_rev = client.post(
        "/api/v1/oms/orders",
        json={
            "account_id": w_acc_id,
            "symbol": "ETHUSDT-PERP",
            "side": "BUY",
            "quantity": 0.1,
            "asset_class": "CRYPTO_PERP",
            "venue": "BYBIT_FUTURES",
            "reference_price": 3_000.0,
        },
    )
    assert after_rev.status_code == 400
    assert "not active" in after_rev.json()["detail"].lower()


def test_venues_and_nautilus_spec_endpoints(client: TestClient) -> None:
    venues = client.get("/api/v1/oms/venues").json()
    assert venues["paper_mode"] is True
    venue_names = {v["venue"] for v in venues["venues"]}
    assert venue_names == {"IBKR", "BINANCE_FUTURES", "BYBIT_FUTURES", "OKX_FUTURES"}

    ibkr_spec = client.get("/api/v1/oms/venues/IBKR/nautilus-spec?symbol=NVDA").json()
    assert ibkr_spec["trader_id"] == "JASTX-IBKR-PAPER"
    assert ibkr_spec["symbol"] == "NVDA"

    binance_spec = client.get("/api/v1/oms/venues/BINANCE_FUTURES/nautilus-spec?symbol=BTCUSDT-PERP").json()
    assert binance_spec["nautilus_adapter"] == "nautilus_trader.adapters.binance"
    assert binance_spec["account_type"] == "USDT_FUTURE"

    bridges = client.get("/api/v1/oms/bridges").json()
    assert bridges["paper_mode"] is True
    assert len(bridges["bridges"]) == 4


def test_wallet_challenge_verify_and_replay_protection(client: TestClient) -> None:
    chg_r = client.post(
        "/api/v1/oms/accounts/wallet-challenge",
        json={
            "user_id": "u_dave",
            "wallet_address": "0x3333333333333333333333333333333333333333",
            "chain_id": 42161,
            "delegation_max_notional": 8_000.0,
            "delegation_duration_hours": 12,
        },
    )
    assert chg_r.status_code == 200
    chg = chg_r.json()["challenge"]
    assert chg["typed_data"]["primaryType"] == "DelegationAuth"

    # Bad signature rejected
    bad_r = client.post(
        "/api/v1/oms/accounts/wallet-verify",
        json={"challenge_id": chg["challenge_id"], "signature": "0x1234567890", "signature_type": "eip191"},
    )
    assert bad_r.status_code == 400

    # Valid paper nonce signature succeeds and activates delegation
    ok_r = client.post(
        "/api/v1/oms/accounts/wallet-verify",
        json={
            "challenge_id": chg["challenge_id"],
            "signature": f"PAPER_SIG:{chg['nonce']}",
            "signature_type": "eip191",
        },
    )
    assert ok_r.status_code == 200
    assert ok_r.json()["verified"] is True
    assert ok_r.json()["account"]["delegation_status"] == "ACTIVE"

    # Replay of consumed challenge must fail
    replay_r = client.post(
        "/api/v1/oms/accounts/wallet-verify",
        json={
            "challenge_id": chg["challenge_id"],
            "signature": f"PAPER_SIG:{chg['nonce']}",
            "signature_type": "eip191",
        },
    )
    assert replay_r.status_code == 400
    assert "consumed" in replay_r.json()["detail"].lower()


def test_onchain_deposit_hmac_webhook_and_idempotency(client: TestClient) -> None:
    acc_id = client.post("/api/v1/oms/accounts/custody", json={"user_id": "u_eve"}).json()["account"]["account_id"]

    body_bytes = json.dumps(
        {
            "account_id": acc_id,
            "amount": 2_500.0,
            "asset": "USDC",
            "network": "ARB",
            "tx_hash": "0xdeadbeef00000000000000000000000000000000000000000000000000000001",
        }
    ).encode("utf-8")
    ts = str(int(time.time()))
    valid_sig = compute_webhook_hmac(TEST_WEBHOOK_SECRET, ts, body_bytes)

    # Invalid HMAC rejected
    bad_wh = client.post(
        "/api/v1/oms/webhooks/deposit-confirmed",
        content=body_bytes,
        headers={
            "Content-Type": "application/json",
            "X-JASTX-Timestamp": ts,
            "X-JASTX-Signature": "00" * 32,
        },
    )
    assert bad_wh.status_code == 400

    # Valid HMAC creates and confirms deposit
    ok_wh = client.post(
        "/api/v1/oms/webhooks/deposit-confirmed",
        content=body_bytes,
        headers={
            "Content-Type": "application/json",
            "X-JASTX-Timestamp": ts,
            "X-JASTX-Signature": valid_sig,
        },
    )
    assert ok_wh.status_code == 200
    assert ok_wh.json()["webhook_verified"] is True
    assert ok_wh.json()["account"]["available_balance"] == pytest.approx(2_500.0, abs=1e-4)

    # Duplicate webhook delivery for same tx_hash is idempotent (no double credit)
    dup_wh = client.post(
        "/api/v1/oms/webhooks/deposit-confirmed",
        content=body_bytes,
        headers={
            "Content-Type": "application/json",
            "X-JASTX-Timestamp": ts,
            "X-JASTX-Signature": valid_sig,
        },
    )
    assert dup_wh.status_code == 200
    assert dup_wh.json()["account"]["available_balance"] == pytest.approx(2_500.0, abs=1e-4)


def test_crypto_perp_symbol_normalization() -> None:
    from jastx.data.quotes import is_crypto_perp_symbol, normalize_crypto_perp_pair

    assert is_crypto_perp_symbol("BTCUSDT-PERP") is True
    assert is_crypto_perp_symbol("ETHUSDT") is True
    assert is_crypto_perp_symbol("AAPL") is False
    assert normalize_crypto_perp_pair("BTCUSDT-PERP") == ("BTCUSDT", "BTC-USDT-SWAP")
    assert normalize_crypto_perp_pair("ETH-USDT-SWAP") == ("ETHUSDT", "ETH-USDT-SWAP")
    assert normalize_crypto_perp_pair("SOL") == ("SOLUSDT", "SOL-USDT-SWAP")


def test_vault_reserves_never_exposes_wallet_address(monkeypatch: pytest.MonkeyPatch) -> None:
    import jastx.data.vault_reserves as vr

    secret_addr = "0x1111111111111111111111111111111111111111"
    monkeypatch.setattr(vr.settings, "treasury_wallet_address", secret_addr)
    monkeypatch.setattr(vr, "_RESERVES_CACHE", None)
    monkeypatch.setattr(
        vr,
        "_query_rpc_balances",
        lambda _w, _r: {"ETH": 100.0, "USDT": 500_000.0, "USDC": 250_000.0},
    )
    monkeypatch.setattr(
        vr,
        "_get_live_token_price",
        lambda sym, stable: (stable, 0.0) if stable is not None else (3_000.0, 2.5),
    )

    res = vr.get_vault_reserves(force_refresh=True)
    serialized = json.dumps(res).lower()
    assert res["status"] == "VERIFIED_ONCHAIN"
    assert res["total_usd"] == pytest.approx(1_050_000.0, abs=1e-2)
    assert len(res["assets"]) == 3
    assert secret_addr not in serialized
    assert "0x" not in serialized
