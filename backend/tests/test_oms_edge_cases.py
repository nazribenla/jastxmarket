"""Comprehensive edge-case tests for OMS, Dual-Ledger, Risk Engine, Auth, and Runners."""

from __future__ import annotations

import json
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from jastx.api.oms_router import create_oms_router
from jastx.engine.risk_engine import compute_institutional_risk
from jastx.ledger.models import AssetClass, ExecutionVenue, OrderSide, OrderType
from jastx.ledger.store import DualLedgerStore
from jastx.live.cex_runner import build_cex_node_spec
from jastx.live.ibkr_runner import build_ibkr_node_spec
from jastx.oms.auth import compute_webhook_hmac, verify_webhook_hmac
from jastx.oms.service import PlaceOrderInput, UnifiedOMS

TEST_SECRET = "edge-test-webhook-secret"


@pytest.fixture()
def env(tmp_path: Path):
    store = DualLedgerStore(tmp_path / "edge_ledger.db")
    oms = UnifiedOMS(store=store, paper_mode=True, max_single_order_usd=50_000.0)
    app = FastAPI()
    app.include_router(create_oms_router(store=store, oms=oms, webhook_secret=TEST_SECRET))
    return store, oms, TestClient(app)


def _funded_custody(store: DualLedgerStore, user_id: str, amount: float = 20_000.0) -> str:
    acc = store.get_or_create_custody_account(user_id, "USD")
    dep = store.create_deposit(acc.account_id, amount, "USDC", "ARB", f"0x{user_id}")
    store.confirm_deposit(dep.deposit_id)
    return acc.account_id


# ------------------------------------------------------------------
# 1. Position Accounting: Short PnL, Adding/Averaging, Partial Close
# ------------------------------------------------------------------
def test_short_position_profit_and_loss_settlement(env) -> None:
    store, oms, _ = env
    acc_id = _funded_custody(store, "short_trader", 10_000.0)

    # Open SHORT 1 ETH @ $3,000 (5x -> $600 margin)
    order, acc, pos = oms.place_order(
        PlaceOrderInput(
            account_id=acc_id,
            symbol="ETHUSDT-PERP",
            side=OrderSide.SELL,
            quantity=1.0,
            asset_class=AssetClass.CRYPTO_PERP,
            venue=ExecutionVenue.BINANCE_FUTURES,
            reference_price=3_000.0,
            leverage=5.0,
        )
    )
    assert order.status.value == "FILLED"
    assert pos is not None and pos.side.value == "SHORT"
    assert acc.frozen_margin == pytest.approx(600.0, abs=1e-4)

    # Close SHORT @ $2,700 -> +$300 profit minus taker fees
    _, acc_after, pos_after = oms.close_position(acc_id, ExecutionVenue.BINANCE_FUTURES, "ETHUSDT-PERP", 2_700.0)
    assert pos_after is None
    assert acc_after.frozen_margin == 0.0
    assert acc_after.available_balance > 10_295.0


def test_position_averaging_and_partial_reduction(env) -> None:
    store, oms, _ = env
    acc_id = _funded_custody(store, "avg_trader", 20_000.0)

    # Buy 10 AAPL @ $100
    oms.place_order(PlaceOrderInput(account_id=acc_id, symbol="AAPL", side=OrderSide.BUY, quantity=10, reference_price=100.0))
    # Add 10 AAPL @ $120 -> avg entry should be $110, qty 20
    _, _, pos = oms.place_order(PlaceOrderInput(account_id=acc_id, symbol="AAPL", side=OrderSide.BUY, quantity=10, reference_price=120.0))
    assert pos is not None
    assert pos.quantity == pytest.approx(20.0, abs=1e-6)
    assert pos.avg_entry_price == pytest.approx(110.0, abs=1e-4)

    # Partially sell 5 shares @ $130 -> realized PnL = (130 - 110) * 5 = +$100, remaining qty = 15
    _, acc_after, pos_rem = oms.place_order(
        PlaceOrderInput(account_id=acc_id, symbol="AAPL", side=OrderSide.SELL, quantity=5, reference_price=130.0, reduce_only=True)
    )
    assert pos_rem is not None
    assert pos_rem.quantity == pytest.approx(15.0, abs=1e-6)
    assert pos_rem.realized_pnl == pytest.approx(100.0, abs=1e-4)
    assert acc_after.frozen_margin == pytest.approx(1_650.0, abs=1e-2)


# ------------------------------------------------------------------
# 2. Pre-Trade Risk Guardrails (Leverage, Notional, Insufficient Margin)
# ------------------------------------------------------------------
@pytest.mark.parametrize(
    "asset_class,venue,leverage,qty,ref_price,err_sub",
    [
        (AssetClass.US_EQUITY, ExecutionVenue.IBKR, 5.0, 1.0, 100.0, "4.0x"),
        (AssetClass.CRYPTO_PERP, ExecutionVenue.BINANCE_FUTURES, 25.0, 0.1, 50_000.0, "20.0x"),
        (AssetClass.US_EQUITY, ExecutionVenue.IBKR, 0.5, 1.0, 100.0, ">= 1.0"),
        (AssetClass.US_EQUITY, ExecutionVenue.IBKR, 1.0, 600.0, 100.0, "global guardrail"),
        (AssetClass.US_EQUITY, ExecutionVenue.IBKR, 1.0, 200.0, 150.0, "Insufficient available balance"),
    ],
)
def test_pretrade_risk_rejections(env, asset_class, venue, leverage, qty, ref_price, err_sub) -> None:
    store, oms, _ = env
    acc_id = _funded_custody(store, "risk_user", 10_000.0)
    with pytest.raises(ValueError, match=err_sub):
        oms.place_order(
            PlaceOrderInput(
                account_id=acc_id,
                symbol="NVDA" if asset_class == AssetClass.US_EQUITY else "BTCUSDT-PERP",
                side=OrderSide.BUY,
                quantity=qty,
                asset_class=asset_class,
                venue=venue,
                reference_price=ref_price,
                leverage=leverage,
            )
        )


def test_limit_order_validation_and_cancel_filled_rejected(env) -> None:
    store, oms, _ = env
    acc_id = _funded_custody(store, "limit_user", 10_000.0)

    # LIMIT order without price must fail
    with pytest.raises(ValueError, match="positive price"):
        oms.place_order(
            PlaceOrderInput(
                account_id=acc_id,
                symbol="AAPL",
                side=OrderSide.BUY,
                quantity=5,
                order_type=OrderType.LIMIT,
                reference_price=200.0,
            )
        )

    # Marketable LIMIT fills immediately; canceling a FILLED order must raise ValueError
    order, _, _ = oms.place_order(
        PlaceOrderInput(
            account_id=acc_id,
            symbol="AAPL",
            side=OrderSide.BUY,
            quantity=5,
            order_type=OrderType.LIMIT,
            price=205.0,
            reference_price=200.0,
        )
    )
    assert order.status.value == "FILLED"
    with pytest.raises(ValueError, match="cannot be canceled"):
        oms.cancel_order(order.order_id)


# ------------------------------------------------------------------
# 3. AI Daily-Loss Auto Kill Switch & Whitelist Enforcement
# ------------------------------------------------------------------
def test_ai_daily_loss_circuit_breaker_triggers_kill_switch(env) -> None:
    store, oms, client = env
    acc_id = _funded_custody(store, "ai_loss_user", 20_000.0)

    # Enable AI with tight $500 daily loss limit
    r = client.put(
        f"/api/v1/oms/accounts/{acc_id}/ai-policy",
        json={
            "enabled": True,
            "max_single_order_usd": 10_000.0,
            "max_total_exposure_usd": 15_000.0,
            "max_daily_loss_usd": 500.0,
            "allowed_asset_classes": ["US_EQUITY"],
            "allowed_symbols": ["AAPL"],
        },
    )
    assert r.status_code == 200

    # Symbol outside allowlist rejected
    with pytest.raises(ValueError, match="whitelist"):
        oms.place_order(
            PlaceOrderInput(account_id=acc_id, symbol="TSLA", side=OrderSide.BUY, quantity=1, reference_price=200.0, is_ai_order=True)
        )

    # Open 10 AAPL @ $200 and close @ $140 -> -$600 realized loss (breaches -$500 daily limit)
    oms.place_order(PlaceOrderInput(account_id=acc_id, symbol="AAPL", side=OrderSide.BUY, quantity=10, reference_price=200.0, is_ai_order=True))
    oms.close_position(acc_id, ExecutionVenue.IBKR, "AAPL", 140.0)

    # Next AI order must trip daily loss circuit breaker & activate kill switch
    with pytest.raises(ValueError, match="circuit breaker"):
        oms.place_order(PlaceOrderInput(account_id=acc_id, symbol="AAPL", side=OrderSide.BUY, quantity=1, reference_price=140.0, is_ai_order=True))

    policy = store.get_ai_policy(acc_id)
    assert policy.kill_switch_triggered is True
    assert policy.enabled is False


# ------------------------------------------------------------------
# 4. Wallet Delegation Expiry, Notional Cap & Webhook Replay Skew
# ------------------------------------------------------------------
def test_wallet_delegation_expiry_and_notional_cap(env) -> None:
    store, oms, _ = env
    past_iso = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    w_acc = store.bind_wallet_account(
        user_id="expired_w",
        wallet_address="0x4444444444444444444444444444444444444444",
        chain_id=42161,
        delegation_max_notional=1_000.0,
        delegation_expires_at=past_iso,
    )
    with pytest.raises(ValueError, match="expired"):
        oms.place_order(PlaceOrderInput(account_id=w_acc.account_id, symbol="AAPL", side=OrderSide.BUY, quantity=1, reference_price=200.0))

    # Renew with future expiry, then test notional cap breach
    future_iso = (datetime.now(timezone.utc) + timedelta(hours=4)).isoformat()
    store.bind_wallet_account(
        user_id="expired_w",
        wallet_address="0x4444444444444444444444444444444444444444",
        chain_id=42161,
        delegation_max_notional=1_000.0,
        delegation_expires_at=future_iso,
    )
    with pytest.raises(ValueError, match="exceeds wallet delegation limit"):
        oms.place_order(PlaceOrderInput(account_id=w_acc.account_id, symbol="AAPL", side=OrderSide.BUY, quantity=10, reference_price=200.0))


def test_webhook_hmac_replay_window_and_missing_headers() -> None:
    body = b'{"amount": 100}'
    stale_ts = str(int(time.time()) - 600)
    sig = compute_webhook_hmac(TEST_SECRET, stale_ts, body)
    with pytest.raises(ValueError, match="replay window"):
        verify_webhook_hmac(TEST_SECRET, stale_ts, sig, body)

    with pytest.raises(ValueError, match="Missing"):
        verify_webhook_hmac(TEST_SECRET, None, sig, body)


# ------------------------------------------------------------------
# 5. Live Runner Port Guardrails & Risk Engine Edge Cases
# ------------------------------------------------------------------
@pytest.mark.parametrize("live_port", [7496, 4001])
def test_ibkr_paper_mode_blocks_live_ports(live_port: int) -> None:
    with pytest.raises(ValueError, match="Refusing to connect to IBKR Live port"):
        build_ibkr_node_spec(symbol="AAPL", ib_port=live_port, paper_mode=True)


@pytest.mark.parametrize("paper_port", [7497, 4002])
def test_ibkr_live_mode_blocks_paper_ports(paper_port: int) -> None:
    with pytest.raises(ValueError, match="Paper Trading ports"):
        build_ibkr_node_spec(symbol="AAPL", ib_port=paper_port, paper_mode=False)


@pytest.mark.parametrize("venue", ["BINANCE_FUTURES", "BYBIT_FUTURES", "OKX_FUTURES"])
def test_cex_runner_specs_and_leverage_bounds(venue: str) -> None:
    spec = build_cex_node_spec(venue=venue, symbol="BTCUSDT-PERP", paper_mode=True, max_leverage=10.0)
    assert spec.testnet is True
    assert spec.venue == venue

    with pytest.raises(ValueError, match="max_leverage"):
        build_cex_node_spec(venue=venue, symbol="BTCUSDT-PERP", max_leverage=50.0)


def test_risk_engine_handles_short_and_normal_curves() -> None:
    # Too short equity curve returns safe zeros
    empty_res = compute_institutional_risk([{"date": "2025-01-01", "equity": 100_000}], 0.0, 0.0, 0.0)
    assert empty_res["var_95_pct"] == 0.0
    assert empty_res["monthly_returns"] == []

    # 60-day synthetic curve computes finite VaR, CVaR, Sortino, Kelly
    curve = [
        {"date": f"2025-01-{(i % 28) + 1:02d}" if i < 28 else f"2025-02-{((i - 28) % 28) + 1:02d}", "equity": 100_000 * (1 + 0.002 * i * (1 if i % 3 else -0.5))}
        for i in range(56)
    ]
    res = compute_institutional_risk(curve, cagr_pct=18.5, max_drawdown_pct=-6.2, win_rate_pct=58.0)
    assert res["calmar_ratio"] > 0
    assert 0.0 <= res["kelly_fraction_pct"] <= 100.0


def test_custody_account_isolation_and_404_errors(env) -> None:
    _, _, client = env
    assert client.get("/api/v1/oms/accounts/nonexistent").status_code == 404
    assert client.post("/api/v1/oms/deposits/nonexistent/confirm").status_code == 404
    assert client.post("/api/v1/oms/orders/nonexistent/cancel").status_code == 404
    assert client.post("/api/v1/oms/accounts/nonexistent/ai-kill-switch").status_code == 404
