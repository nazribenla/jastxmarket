"""Unified Order Management System (OMS) routing US Equities (IBKR) & CEX Crypto Perps."""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from jastx.ledger.models import (
    Account,
    AssetClass,
    DelegationStatus,
    ExecutionVenue,
    FundingMode,
    OrderRecord,
    OrderSide,
    OrderStatus,
    OrderType,
    PositionRecord,
    PositionSide,
    utc_now_iso,
)
from jastx.ledger.store import DualLedgerStore, _round_money
from jastx.oms.adapters import CexCryptoFuturesAdapter, ExecutionAdapter, IbkrEquityAdapter


@dataclass
class PlaceOrderInput:
    account_id: str
    symbol: str
    side: OrderSide
    quantity: float
    asset_class: AssetClass = AssetClass.US_EQUITY
    venue: ExecutionVenue | None = None
    order_type: OrderType = OrderType.MARKET
    price: float | None = None
    reference_price: float | None = None
    leverage: float = 1.0
    is_ai_order: bool = False
    strategy_id: str | None = None
    reduce_only: bool = False
    client_order_id: str | None = None


class UnifiedOMS:
    """Single execution gateway unifying Dual-Ledger accounting, Risk Guardrails, and Venues."""

    def __init__(
        self,
        store: DualLedgerStore,
        paper_mode: bool = True,
        max_single_order_usd: float = 50_000.0,
    ) -> None:
        self.store = store
        self.paper_mode = paper_mode
        self.max_single_order_usd = max_single_order_usd
        self.adapters: dict[ExecutionVenue, ExecutionAdapter] = {
            ExecutionVenue.IBKR: IbkrEquityAdapter(paper_mode=paper_mode),
            ExecutionVenue.BINANCE_FUTURES: CexCryptoFuturesAdapter(
                venue=ExecutionVenue.BINANCE_FUTURES, paper_mode=paper_mode
            ),
            ExecutionVenue.BYBIT_FUTURES: CexCryptoFuturesAdapter(
                venue=ExecutionVenue.BYBIT_FUTURES, paper_mode=paper_mode
            ),
            ExecutionVenue.OKX_FUTURES: CexCryptoFuturesAdapter(
                venue=ExecutionVenue.OKX_FUTURES, paper_mode=paper_mode
            ),
        }

    def list_venues(self) -> list[dict[str, Any]]:
        return [adapter.descriptor() for adapter in self.adapters.values()]

    def get_nautilus_spec(
        self, venue: ExecutionVenue, symbol: str, strategy_id: str = "ema_cross"
    ) -> dict[str, Any]:
        adapter = self.adapters.get(venue)
        if not adapter:
            raise ValueError(f"Unsupported venue: {venue}")
        return adapter.build_nautilus_spec(symbol=symbol, strategy_id=strategy_id)

    def _resolve_venue(self, asset_class: AssetClass, venue: ExecutionVenue | None) -> ExecutionVenue:
        if venue is None:
            return ExecutionVenue.IBKR if asset_class == AssetClass.US_EQUITY else ExecutionVenue.BINANCE_FUTURES

        adapter = self.adapters.get(venue)
        if not adapter:
            raise ValueError(f"Unsupported venue: {venue}")
        if adapter.asset_class != asset_class:
            raise ValueError(
                f"Venue {venue.value} only supports {adapter.asset_class.value}, not {asset_class.value}."
            )
        return venue

    def _validate_leverage(self, asset_class: AssetClass, leverage: float) -> float:
        if leverage < 1.0:
            raise ValueError("Leverage must be >= 1.0.")
        if asset_class == AssetClass.US_EQUITY and leverage > 4.0:
            raise ValueError("US_EQUITY maximum allowed leverage is 4.0x (Reg-T / intraday margin).")
        if asset_class == AssetClass.CRYPTO_PERP and leverage > 20.0:
            raise ValueError("CRYPTO_PERP maximum allowed leverage is 20.0x under JASTX guardrails.")
        return float(leverage)

    def _validate_wallet_delegation(self, account: Account, notional_usd: float) -> None:
        if account.delegation_status != DelegationStatus.ACTIVE:
            raise ValueError(
                f"Wallet delegation is not ACTIVE (current status: {account.delegation_status.value})."
            )
        if account.delegation_expires_at:
            exp = datetime.fromisoformat(account.delegation_expires_at.replace("Z", "+00:00"))
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if datetime.now(timezone.utc) > exp:
                raise ValueError("Wallet delegation session has expired. Please re-sign authorization.")
        if notional_usd > account.delegation_max_notional:
            raise ValueError(
                f"Order notional ${notional_usd:.2f} exceeds wallet delegation limit "
                f"${account.delegation_max_notional:.2f}."
            )

    def _validate_ai_policy(
        self,
        account: Account,
        asset_class: AssetClass,
        symbol: str,
        notional_usd: float,
        required_margin: float,
    ) -> None:
        policy = self.store.get_ai_policy(account.account_id)
        if policy.kill_switch_triggered:
            raise ValueError("AI auto-trading kill switch is triggered. Manual reset required.")
        if not policy.enabled:
            raise ValueError("AI auto-trading is disabled for this account.")
        if asset_class.value not in policy.allowed_asset_classes:
            raise ValueError(f"Asset class {asset_class.value} is not permitted by AI bot policy.")
        if policy.allowed_symbols and symbol not in policy.allowed_symbols:
            raise ValueError(f"Symbol {symbol} is not in AI bot allowed_symbols whitelist.")
        if notional_usd > policy.max_single_order_usd:
            raise ValueError(
                f"AI order notional ${notional_usd:.2f} exceeds max_single_order_usd "
                f"(${policy.max_single_order_usd:.2f})."
            )
        if (
            account.funding_mode == FundingMode.PLATFORM_CUSTODY
            and (account.ai_used_margin + required_margin) > policy.max_total_exposure_usd
        ):
            raise ValueError(
                f"AI total exposure ${(account.ai_used_margin + required_margin):.2f} exceeds "
                f"max_total_exposure_usd (${policy.max_total_exposure_usd:.2f})."
            )

        daily_pnl = self.store.get_daily_realized_pnl(account.account_id)
        if daily_pnl <= -abs(policy.max_daily_loss_usd):
            self.store.trigger_ai_kill_switch(account.account_id)
            raise ValueError(
                f"Daily loss circuit breaker triggered (daily realized PnL ${daily_pnl:.2f} <= "
                f"-${abs(policy.max_daily_loss_usd):.2f}). AI kill switch activated."
            )

    def place_order(self, req: PlaceOrderInput) -> tuple[OrderRecord, Account, PositionRecord | None]:
        symbol = req.symbol.strip().upper()
        if not symbol:
            raise ValueError("symbol cannot be empty.")
        if req.quantity <= 0:
            raise ValueError("quantity must be positive.")

        account = self.store.get_account(req.account_id)
        venue = self._resolve_venue(req.asset_class, req.venue)
        leverage = self._validate_leverage(req.asset_class, req.leverage)

        if req.order_type == OrderType.LIMIT and (req.price is None or req.price <= 0):
            raise ValueError("LIMIT orders require a positive price.")

        exec_ref_price = req.reference_price or req.price
        if exec_ref_price is None or exec_ref_price <= 0:
            raise ValueError(
                "A positive reference_price (or limit price) is required for pre-trade margin calculation."
            )

        pricing_basis = req.price if (req.order_type == OrderType.LIMIT and req.price) else exec_ref_price
        notional_usd = _round_money(pricing_basis * req.quantity)
        if notional_usd > self.max_single_order_usd:
            raise ValueError(
                f"Order notional ${notional_usd:.2f} exceeds global guardrail "
                f"${self.max_single_order_usd:.2f}."
            )

        required_margin = 0.0 if req.reduce_only else _round_money(notional_usd / leverage)

        # Dual funding mode validation
        if account.funding_mode == FundingMode.WALLET_DELEGATED:
            self._validate_wallet_delegation(account, notional_usd)
        elif account.funding_mode == FundingMode.PLATFORM_CUSTODY and not req.reduce_only:
            if account.available_balance < required_margin:
                raise ValueError(
                    f"Insufficient available balance: required margin ${required_margin:.2f}, "
                    f"available ${account.available_balance:.2f}."
                )

        # AI Auto-Trading guardrails
        if req.is_ai_order and not req.reduce_only:
            self._validate_ai_policy(
                account=account,
                asset_class=req.asset_class,
                symbol=symbol,
                notional_usd=notional_usd,
                required_margin=required_margin,
            )

        order_id = f"ord_{uuid.uuid4().hex[:16]}"
        client_order_id = req.client_order_id or f"cl_{uuid.uuid4().hex[:14]}"
        order = OrderRecord(
            order_id=order_id,
            client_order_id=client_order_id,
            account_id=account.account_id,
            user_id=account.user_id,
            funding_mode=account.funding_mode,
            asset_class=req.asset_class,
            venue=venue,
            symbol=symbol,
            side=req.side,
            order_type=req.order_type,
            quantity=float(req.quantity),
            price=float(req.price) if req.price is not None else None,
            leverage=leverage,
            notional_usd=notional_usd,
            required_margin=required_margin,
            status=OrderStatus.NEW,
            is_ai_order=req.is_ai_order,
            strategy_id=req.strategy_id,
            reduce_only=req.reduce_only,
        )
        self.store.save_order(order)

        # Lock margin for platform custody accounts before routing
        margin_locked = False
        if account.funding_mode == FundingMode.PLATFORM_CUSTODY and required_margin > 0:
            account = self.store.lock_margin(
                account_id=account.account_id,
                margin_amount=required_margin,
                reference_id=order.order_id,
                is_ai_order=order.is_ai_order,
                note=f"Margin lock for {order.side.value} {order.quantity} {order.symbol} on {venue.value}",
            )
            margin_locked = True

        adapter = self.adapters[venue]
        result = adapter.submit_order(order, reference_price=exec_ref_price)

        order.status = result.status
        order.filled_qty = result.filled_qty
        order.avg_fill_price = result.avg_fill_price
        order.venue_order_id = result.venue_order_id
        order.reject_reason = result.reject_reason
        self.store.update_order(order)

        if result.status == OrderStatus.REJECTED:
            if margin_locked:
                account = self.store.release_margin(
                    account_id=account.account_id,
                    margin_amount=required_margin,
                    reference_id=order.order_id,
                    is_ai_order=order.is_ai_order,
                    note=f"Margin release for rejected order {order.order_id}",
                )
            return order, account, self.store.get_position(account.account_id, venue, symbol)

        position: PositionRecord | None = self.store.get_position(account.account_id, venue, symbol)
        if result.status == OrderStatus.FILLED and result.filled_qty > 0:
            account, position = self._apply_fill(
                account=account,
                order=order,
                fill_qty=result.filled_qty,
                fill_price=result.avg_fill_price,
                fee_usd=result.fee_usd,
                existing_pos=position,
            )

        return order, account, position

    def _apply_fill(
        self,
        account: Account,
        order: OrderRecord,
        fill_qty: float,
        fill_price: float,
        fee_usd: float,
        existing_pos: PositionRecord | None,
    ) -> tuple[Account, PositionRecord | None]:
        incoming_side = PositionSide.LONG if order.side == OrderSide.BUY else PositionSide.SHORT
        fill_margin = _round_money((fill_qty * fill_price) / order.leverage) if not order.reduce_only else 0.0

        # Case 1: Opening a fresh position
        if existing_pos is None or existing_pos.quantity <= 1e-9:
            # Adjust margin delta if fill price differed from initial lock
            if account.funding_mode == FundingMode.PLATFORM_CUSTODY and fee_usd > 0:
                account = self.store.release_margin(
                    account_id=account.account_id,
                    margin_amount=0.0,
                    reference_id=order.order_id,
                    fee=fee_usd,
                    is_ai_order=order.is_ai_order,
                    note=f"Fee settlement for {order.order_id}",
                )
            pos = PositionRecord(
                position_id=f"pos_{uuid.uuid4().hex[:14]}",
                account_id=account.account_id,
                asset_class=order.asset_class,
                venue=order.venue,
                symbol=order.symbol,
                side=incoming_side,
                quantity=round(fill_qty, 8),
                avg_entry_price=round(fill_price, 6),
                leverage=order.leverage,
                margin_used=order.required_margin if order.required_margin > 0 else fill_margin,
                realized_pnl=0.0,
                updated_at=utc_now_iso(),
            )
            self.store.upsert_position(pos)
            return account, pos

        # Case 2: Adding to an existing position in the same direction
        if existing_pos.side == incoming_side:
            total_qty = round(existing_pos.quantity + fill_qty, 8)
            weighted_entry = (
                (existing_pos.avg_entry_price * existing_pos.quantity) + (fill_price * fill_qty)
            ) / total_qty
            existing_pos.quantity = total_qty
            existing_pos.avg_entry_price = round(weighted_entry, 6)
            existing_pos.margin_used = _round_money(
                existing_pos.margin_used + (order.required_margin or fill_margin)
            )
            self.store.upsert_position(existing_pos)

            if account.funding_mode == FundingMode.PLATFORM_CUSTODY and fee_usd > 0:
                account = self.store.release_margin(
                    account_id=account.account_id,
                    margin_amount=0.0,
                    reference_id=order.order_id,
                    fee=fee_usd,
                    is_ai_order=order.is_ai_order,
                    note=f"Fee settlement for {order.order_id}",
                )
            return account, existing_pos

        # Case 3: Reducing or closing an existing opposite-side position
        close_qty = min(existing_pos.quantity, fill_qty)
        direction = 1.0 if existing_pos.side == PositionSide.LONG else -1.0
        realized_pnl = _round_money((fill_price - existing_pos.avg_entry_price) * close_qty * direction)
        close_ratio = close_qty / existing_pos.quantity
        released_pos_margin = _round_money(existing_pos.margin_used * close_ratio)

        # Release both the closed portion's margin and any newly locked margin on this order if reduce_only=False
        total_margin_to_release = _round_money(released_pos_margin + order.required_margin)

        remaining_qty = round(existing_pos.quantity - close_qty, 8)
        if remaining_qty <= 1e-9:
            existing_pos.quantity = 0.0
            existing_pos.margin_used = 0.0
            existing_pos.realized_pnl = _round_money(existing_pos.realized_pnl + realized_pnl)
            self.store.upsert_position(existing_pos)
            updated_pos: PositionRecord | None = None
        else:
            existing_pos.quantity = remaining_qty
            existing_pos.margin_used = _round_money(existing_pos.margin_used - released_pos_margin)
            existing_pos.realized_pnl = _round_money(existing_pos.realized_pnl + realized_pnl)
            self.store.upsert_position(existing_pos)
            updated_pos = existing_pos

        if account.funding_mode == FundingMode.PLATFORM_CUSTODY:
            account = self.store.release_margin(
                account_id=account.account_id,
                margin_amount=total_margin_to_release,
                reference_id=order.order_id,
                realized_pnl=realized_pnl,
                fee=fee_usd,
                is_ai_order=order.is_ai_order,
                note=f"Position reduction/close for {order.symbol}",
            )

        return account, updated_pos

    def cancel_order(self, order_id: str) -> tuple[OrderRecord, Account]:
        order = self.store.get_order(order_id)
        if order.status not in (OrderStatus.NEW, OrderStatus.SUBMITTED, OrderStatus.PARTIALLY_FILLED):
            raise ValueError(f"Order {order_id} in status {order.status.value} cannot be canceled.")

        adapter = self.adapters[order.venue]
        if not adapter.cancel_order(order):
            raise ValueError(f"Venue {order.venue.value} rejected cancel request for {order_id}.")

        order.status = OrderStatus.CANCELED
        self.store.update_order(order)

        account = self.store.get_account(order.account_id)
        if account.funding_mode == FundingMode.PLATFORM_CUSTODY and order.required_margin > 0:
            unfilled_ratio = max(0.0, (order.quantity - order.filled_qty) / order.quantity)
            refund_margin = _round_money(order.required_margin * unfilled_ratio)
            account = self.store.release_margin(
                account_id=account.account_id,
                margin_amount=refund_margin,
                reference_id=order.order_id,
                is_ai_order=order.is_ai_order,
                note=f"Margin release for canceled order {order.order_id}",
            )
        return order, account

    def close_position(
        self,
        account_id: str,
        venue: ExecutionVenue,
        symbol: str,
        reference_price: float,
    ) -> tuple[OrderRecord, Account, PositionRecord | None]:
        pos = self.store.get_position(account_id, venue, symbol.strip().upper())
        if pos is None or pos.quantity <= 1e-9:
            raise KeyError(f"No open position found for {symbol} on {venue.value}.")

        close_side = OrderSide.SELL if pos.side == PositionSide.LONG else OrderSide.BUY
        return self.place_order(
            PlaceOrderInput(
                account_id=account_id,
                symbol=pos.symbol,
                side=close_side,
                quantity=pos.quantity,
                asset_class=pos.asset_class,
                venue=pos.venue,
                order_type=OrderType.MARKET,
                reference_price=reference_price,
                leverage=pos.leverage,
                reduce_only=True,
            )
        )
