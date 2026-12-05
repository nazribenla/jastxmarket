"""FastAPI Router for Unified OMS, Dual-Ledger Custody Deposits, Wallet Binding, and AI Guardrails."""

from __future__ import annotations

from dataclasses import asdict
from typing import Any

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from jastx.config import settings
from jastx.ledger.models import (
    AiBotPolicy,
    AssetClass,
    ExecutionVenue,
    OrderSide,
    OrderType,
)
from jastx.ledger.store import DualLedgerStore
from jastx.oms.auth import WalletAuthManager, verify_webhook_hmac
from jastx.oms.live_bridge import NautilusLiveBridge
from jastx.oms.service import PlaceOrderInput, UnifiedOMS


# ------------------------------------------------------------------
# Request Schemas
# ------------------------------------------------------------------
class CreateCustodyAccountRequest(BaseModel):
    user_id: str = Field(..., min_length=1, max_length=128)
    currency: str = Field(default="USD", min_length=3, max_length=10)


class BindWalletAccountRequest(BaseModel):
    user_id: str = Field(..., min_length=1, max_length=128)
    wallet_address: str = Field(..., min_length=42, max_length=42)
    chain_id: int = Field(default=42161, ge=1)
    delegation_max_notional: float = Field(..., gt=0)
    delegation_expires_at: str | None = None


class WalletChallengeRequest(BaseModel):
    user_id: str = Field(..., min_length=1, max_length=128)
    wallet_address: str = Field(..., min_length=42, max_length=42)
    chain_id: int = Field(default=42161, ge=1)
    delegation_max_notional: float = Field(..., gt=0)
    delegation_duration_hours: int = Field(default=24, ge=1, le=720)


class WalletVerifyRequest(BaseModel):
    challenge_id: str
    signature: str = Field(..., min_length=10)
    signature_type: str = Field(default="eip191", pattern="^(eip191|eip712)$")


class DepositWebhookPayload(BaseModel):
    deposit_id: str | None = None
    account_id: str | None = None
    amount: float | None = Field(default=None, gt=0)
    asset: str = Field(default="USDC", min_length=2, max_length=16)
    network: str = Field(default="ARB", min_length=2, max_length=32)
    tx_hash: str | None = None


class CreateDepositRequest(BaseModel):
    account_id: str
    amount: float = Field(..., gt=0)
    asset: str = Field(default="USDC", min_length=2, max_length=16)
    network: str = Field(default="ARB", min_length=2, max_length=32)
    tx_hash: str | None = None


class WithdrawRequest(BaseModel):
    account_id: str
    amount: float = Field(..., gt=0)
    destination: str = Field(..., min_length=3, max_length=256)


class PlaceOrderRequest(BaseModel):
    account_id: str
    symbol: str = Field(..., min_length=1, max_length=32)
    side: OrderSide
    quantity: float = Field(..., gt=0)
    asset_class: AssetClass = AssetClass.US_EQUITY
    venue: ExecutionVenue | None = None
    order_type: OrderType = OrderType.MARKET
    price: float | None = Field(default=None, gt=0)
    reference_price: float | None = Field(default=None, gt=0)
    leverage: float = Field(default=1.0, ge=1.0, le=20.0)
    is_ai_order: bool = False
    strategy_id: str | None = None
    reduce_only: bool = False
    client_order_id: str | None = None


class ClosePositionRequest(BaseModel):
    account_id: str
    venue: ExecutionVenue
    symbol: str = Field(..., min_length=1, max_length=32)
    reference_price: float = Field(..., gt=0)


class UpdateAiPolicyRequest(BaseModel):
    enabled: bool = False
    max_single_order_usd: float = Field(default=5_000.0, gt=0)
    max_total_exposure_usd: float = Field(default=20_000.0, gt=0)
    max_daily_loss_usd: float = Field(default=1_000.0, gt=0)
    allowed_asset_classes: list[AssetClass] = Field(
        default_factory=lambda: [AssetClass.US_EQUITY, AssetClass.CRYPTO_PERP]
    )
    allowed_symbols: list[str] = Field(default_factory=list)
    reset_kill_switch: bool = False


def _serialize(obj: Any) -> dict[str, Any]:
    raw = asdict(obj)
    for k, v in list(raw.items()):
        if hasattr(v, "value"):
            raw[k] = v.value
    return raw


def create_oms_router(
    store: DualLedgerStore | None = None,
    oms: UnifiedOMS | None = None,
    webhook_secret: str | None = None,
) -> APIRouter:
    ledger_store = store or DualLedgerStore(settings.ledger_db_path)
    oms_service = oms or UnifiedOMS(
        store=ledger_store,
        paper_mode=settings.oms_paper_mode,
        max_single_order_usd=settings.oms_max_single_order_usd,
    )
    auth_manager = WalletAuthManager(
        paper_mode=oms_service.paper_mode,
        ttl_seconds=settings.wallet_challenge_ttl_seconds,
    )
    live_bridge = NautilusLiveBridge(paper_mode=oms_service.paper_mode)
    active_webhook_secret = webhook_secret or settings.deposit_webhook_secret

    router = APIRouter(prefix=f"{settings.api_prefix}/oms", tags=["OMS & Dual Ledger"])

    @router.get("/venues")
    def list_venues() -> dict[str, Any]:
        return {
            "paper_mode": oms_service.paper_mode,
            "venues": oms_service.list_venues(),
        }

    @router.get("/bridges")
    def list_live_bridges() -> dict[str, Any]:
        return {
            "paper_mode": oms_service.paper_mode,
            "bridges": live_bridge.list_all_bridges(),
        }

    @router.get("/venues/{venue}/nautilus-spec")
    def get_venue_nautilus_spec(
        venue: ExecutionVenue, symbol: str = "AAPL", strategy_id: str = "ema_cross"
    ) -> dict[str, Any]:
        try:
            return oms_service.get_nautilus_spec(venue=venue, symbol=symbol, strategy_id=strategy_id)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    # ------------------------------------------------------------------
    # Accounts (Platform Custody & Wallet Delegation)
    # ------------------------------------------------------------------
    @router.post("/accounts/custody")
    def create_or_get_custody_account(payload: CreateCustodyAccountRequest) -> dict[str, Any]:
        try:
            acc = ledger_store.get_or_create_custody_account(
                user_id=payload.user_id, currency=payload.currency
            )
            return {"account": _serialize(acc)}
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.post("/accounts/wallet-challenge")
    def create_wallet_challenge(payload: WalletChallengeRequest) -> dict[str, Any]:
        try:
            challenge = auth_manager.issue_challenge(
                user_id=payload.user_id,
                wallet_address=payload.wallet_address,
                chain_id=payload.chain_id,
                delegation_max_notional=payload.delegation_max_notional,
                delegation_duration_hours=payload.delegation_duration_hours,
            )
            return {"challenge": asdict(challenge)}
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.post("/accounts/wallet-verify")
    def verify_wallet_and_bind(payload: WalletVerifyRequest) -> dict[str, Any]:
        try:
            challenge, verification_mode = auth_manager.verify_challenge(
                challenge_id=payload.challenge_id,
                signature=payload.signature,
                signature_type=payload.signature_type,
            )
            acc = ledger_store.bind_wallet_account(
                user_id=challenge.user_id,
                wallet_address=challenge.wallet_address,
                chain_id=challenge.chain_id,
                delegation_max_notional=challenge.delegation_max_notional,
                delegation_expires_at=challenge.delegation_expires_at,
            )
            return {
                "verified": True,
                "verification_mode": verification_mode,
                "account": _serialize(acc),
            }
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except (ValueError, RuntimeError) as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.post("/accounts/wallet-bind")
    def bind_wallet_account(payload: BindWalletAccountRequest) -> dict[str, Any]:
        try:
            acc = ledger_store.bind_wallet_account(
                user_id=payload.user_id,
                wallet_address=payload.wallet_address,
                chain_id=payload.chain_id,
                delegation_max_notional=payload.delegation_max_notional,
                delegation_expires_at=payload.delegation_expires_at,
            )
            return {"account": _serialize(acc)}
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.post("/accounts/{account_id}/wallet-revoke")
    def revoke_wallet_delegation(account_id: str) -> dict[str, Any]:
        try:
            acc = ledger_store.revoke_wallet_delegation(account_id)
            return {"account": _serialize(acc)}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.get("/accounts/{account_id}")
    def get_account_summary(account_id: str) -> dict[str, Any]:
        try:
            acc = ledger_store.get_account(account_id)
            policy = ledger_store.get_ai_policy(account_id)
            positions = ledger_store.list_positions(account_id)
            return {
                "account": _serialize(acc),
                "ai_policy": _serialize(policy),
                "open_positions_count": len(positions),
                "daily_realized_pnl": ledger_store.get_daily_realized_pnl(account_id),
            }
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.get("/users/{user_id}/accounts")
    def list_user_accounts(user_id: str) -> dict[str, Any]:
        accounts = ledger_store.list_user_accounts(user_id)
        return {"user_id": user_id, "accounts": [_serialize(a) for a in accounts]}

    # ------------------------------------------------------------------
    # Platform Custody Deposits, Withdrawals & Ledger Audit
    # ------------------------------------------------------------------
    @router.post("/deposits")
    def create_deposit(payload: CreateDepositRequest) -> dict[str, Any]:
        try:
            dep = ledger_store.create_deposit(
                account_id=payload.account_id,
                amount=payload.amount,
                asset=payload.asset,
                network=payload.network,
                tx_hash=payload.tx_hash,
            )
            return {"deposit": _serialize(dep)}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.post("/deposits/{deposit_id}/confirm")
    def confirm_deposit(deposit_id: str) -> dict[str, Any]:
        try:
            dep, acc = ledger_store.confirm_deposit(deposit_id)
            return {"deposit": _serialize(dep), "account": _serialize(acc)}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.post("/webhooks/deposit-confirmed")
    async def onchain_deposit_webhook(request: Request) -> dict[str, Any]:
        raw_body = await request.body()
        try:
            verify_webhook_hmac(
                secret=active_webhook_secret,
                timestamp=request.headers.get("X-JASTX-Timestamp"),
                signature=request.headers.get("X-JASTX-Signature"),
                raw_body=raw_body,
            )
            payload = DepositWebhookPayload.model_validate_json(raw_body)
            target_deposit_id = payload.deposit_id
            if not target_deposit_id:
                if not payload.account_id or not payload.tx_hash or not payload.amount:
                    raise ValueError(
                        "Provide either deposit_id or (account_id, tx_hash, amount) in webhook payload."
                    )
                existing = ledger_store.find_deposit_by_tx_hash(payload.account_id, payload.tx_hash)
                if existing:
                    target_deposit_id = existing.deposit_id
                else:
                    created = ledger_store.create_deposit(
                        account_id=payload.account_id,
                        amount=payload.amount,
                        asset=payload.asset,
                        network=payload.network,
                        tx_hash=payload.tx_hash,
                    )
                    target_deposit_id = created.deposit_id

            dep, acc = ledger_store.confirm_deposit(target_deposit_id)
            return {"webhook_verified": True, "deposit": _serialize(dep), "account": _serialize(acc)}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.post("/withdrawals")
    def withdraw_funds(payload: WithdrawRequest) -> dict[str, Any]:
        try:
            entry, acc = ledger_store.withdraw(
                account_id=payload.account_id,
                amount=payload.amount,
                destination=payload.destination,
            )
            return {"ledger_entry": _serialize(entry), "account": _serialize(acc)}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.get("/accounts/{account_id}/ledger")
    def list_ledger(account_id: str, limit: int = 100) -> dict[str, Any]:
        try:
            ledger_store.get_account(account_id)
            entries = ledger_store.list_ledger_entries(account_id, limit=min(max(limit, 1), 500))
            return {"account_id": account_id, "entries": [_serialize(e) for e in entries]}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    # ------------------------------------------------------------------
    # Unified Orders & Positions (US Equities + CEX Crypto Perps)
    # ------------------------------------------------------------------
    @router.post("/orders")
    def place_order(payload: PlaceOrderRequest) -> dict[str, Any]:
        try:
            order, acc, pos = oms_service.place_order(
                PlaceOrderInput(
                    account_id=payload.account_id,
                    symbol=payload.symbol,
                    side=payload.side,
                    quantity=payload.quantity,
                    asset_class=payload.asset_class,
                    venue=payload.venue,
                    order_type=payload.order_type,
                    price=payload.price,
                    reference_price=payload.reference_price,
                    leverage=payload.leverage,
                    is_ai_order=payload.is_ai_order,
                    strategy_id=payload.strategy_id,
                    reduce_only=payload.reduce_only,
                    client_order_id=payload.client_order_id,
                )
            )
            return {
                "order": _serialize(order),
                "account": _serialize(acc),
                "position": _serialize(pos) if pos else None,
            }
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.post("/orders/{order_id}/cancel")
    def cancel_order(order_id: str) -> dict[str, Any]:
        try:
            order, acc = oms_service.cancel_order(order_id)
            return {"order": _serialize(order), "account": _serialize(acc)}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @router.get("/accounts/{account_id}/orders")
    def list_orders(account_id: str, limit: int = 100) -> dict[str, Any]:
        try:
            ledger_store.get_account(account_id)
            orders = ledger_store.list_orders(account_id, limit=min(max(limit, 1), 500))
            return {"account_id": account_id, "orders": [_serialize(o) for o in orders]}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.get("/accounts/{account_id}/positions")
    def list_positions(account_id: str) -> dict[str, Any]:
        try:
            ledger_store.get_account(account_id)
            positions = ledger_store.list_positions(account_id)
            return {"account_id": account_id, "positions": [_serialize(p) for p in positions]}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.post("/positions/close")
    def close_position(payload: ClosePositionRequest) -> dict[str, Any]:
        try:
            order, acc, pos = oms_service.close_position(
                account_id=payload.account_id,
                venue=payload.venue,
                symbol=payload.symbol,
                reference_price=payload.reference_price,
            )
            return {
                "order": _serialize(order),
                "account": _serialize(acc),
                "position": _serialize(pos) if pos else None,
            }
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    # ------------------------------------------------------------------
    # AI Auto-Trading Guardrails & Kill Switch
    # ------------------------------------------------------------------
    @router.put("/accounts/{account_id}/ai-policy")
    def update_ai_policy(account_id: str, payload: UpdateAiPolicyRequest) -> dict[str, Any]:
        try:
            current = ledger_store.get_ai_policy(account_id)
            kill_triggered = False if payload.reset_kill_switch else current.kill_switch_triggered
            updated = ledger_store.upsert_ai_policy(
                AiBotPolicy(
                    account_id=account_id,
                    enabled=payload.enabled and not kill_triggered,
                    max_single_order_usd=payload.max_single_order_usd,
                    max_total_exposure_usd=payload.max_total_exposure_usd,
                    max_daily_loss_usd=payload.max_daily_loss_usd,
                    allowed_asset_classes=[ac.value for ac in payload.allowed_asset_classes],
                    allowed_symbols=payload.allowed_symbols,
                    kill_switch_triggered=kill_triggered,
                )
            )
            return {"ai_policy": _serialize(updated)}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.post("/accounts/{account_id}/ai-kill-switch")
    def trigger_ai_kill_switch(account_id: str) -> dict[str, Any]:
        try:
            updated = ledger_store.trigger_ai_kill_switch(account_id)
            return {"ai_policy": _serialize(updated)}
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    return router
