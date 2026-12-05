"""Execution adapters for US Equities (IBKR) and CEX Crypto Perpetuals (Binance/Bybit/OKX).

Each adapter exposes both:
1. A NautilusTrader TradingNode configuration builder (`build_nautilus_spec`) for live/paper nodes.
2. A synchronous `submit_order` / `cancel_order` interface supporting paper/sandbox execution
   so the unified OMS and dual-ledger pipeline can be tested end-to-end without live credentials.
"""

from __future__ import annotations

import uuid
from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass
from typing import Any

from jastx.ledger.models import AssetClass, ExecutionVenue, OrderRecord, OrderStatus, OrderType
from jastx.live.ibkr_runner import build_ibkr_node_spec


@dataclass
class ExecutionResult:
    status: OrderStatus
    filled_qty: float
    avg_fill_price: float
    venue_order_id: str | None = None
    fee_usd: float = 0.0
    reject_reason: str | None = None


class ExecutionAdapter(ABC):
    venue: ExecutionVenue
    asset_class: AssetClass
    paper_mode: bool

    @abstractmethod
    def submit_order(self, order: OrderRecord, reference_price: float) -> ExecutionResult:
        """Route order to the venue (or paper simulator when paper_mode=True)."""

    @abstractmethod
    def cancel_order(self, order: OrderRecord) -> bool:
        """Cancel an open order on the venue."""

    @abstractmethod
    def build_nautilus_spec(self, symbol: str, strategy_id: str = "ema_cross") -> dict[str, Any]:
        """Return a validated NautilusTrader adapter configuration specification."""

    def descriptor(self) -> dict[str, Any]:
        return {
            "venue": self.venue.value,
            "asset_class": self.asset_class.value,
            "paper_mode": self.paper_mode,
            "engine": "NautilusTrader",
        }


class IbkrEquityAdapter(ExecutionAdapter):
    """Primary US Equities & ETFs adapter via Interactive Brokers (NautilusTrader IB adapter)."""

    def __init__(
        self,
        paper_mode: bool = True,
        ib_host: str = "127.0.0.1",
        ib_port: int = 7497,
        ib_client_id: int = 1,
    ) -> None:
        self.venue = ExecutionVenue.IBKR
        self.asset_class = AssetClass.US_EQUITY
        self.paper_mode = paper_mode
        self.ib_host = ib_host
        self.ib_port = ib_port
        self.ib_client_id = ib_client_id

    def submit_order(self, order: OrderRecord, reference_price: float) -> ExecutionResult:
        if reference_price <= 0:
            return ExecutionResult(
                status=OrderStatus.REJECTED,
                filled_qty=0.0,
                avg_fill_price=0.0,
                reject_reason="Reference price must be positive for IBKR order submission.",
            )

        if not self.paper_mode:
            return ExecutionResult(
                status=OrderStatus.REJECTED,
                filled_qty=0.0,
                avg_fill_price=0.0,
                reject_reason=(
                    "IBKR live gateway session is not attached. Start ibkr_runner or enable paper_mode."
                ),
            )

        venue_order_id = f"IBKR-PAPER-{uuid.uuid4().hex[:12].upper()}"
        if order.order_type == OrderType.LIMIT and order.price is not None:
            # Fill immediately if marketable, otherwise remain SUBMITTED (resting limit order)
            marketable = (
                (order.side.value == "BUY" and order.price >= reference_price)
                or (order.side.value == "SELL" and order.price <= reference_price)
            )
            if not marketable:
                return ExecutionResult(
                    status=OrderStatus.SUBMITTED,
                    filled_qty=0.0,
                    avg_fill_price=0.0,
                    venue_order_id=venue_order_id,
                    fee_usd=0.0,
                )
            fill_price = order.price
        else:
            fill_price = reference_price

        # IBKR-like commission: $0.005/share, min $1.00, capped at 0.5% notional
        notional = fill_price * order.quantity
        fee = round(min(max(order.quantity * 0.005, 1.0), notional * 0.005), 4)
        return ExecutionResult(
            status=OrderStatus.FILLED,
            filled_qty=order.quantity,
            avg_fill_price=round(fill_price, 4),
            venue_order_id=venue_order_id,
            fee_usd=fee,
        )

    def cancel_order(self, order: OrderRecord) -> bool:
        return order.status in (OrderStatus.NEW, OrderStatus.SUBMITTED, OrderStatus.PARTIALLY_FILLED)

    def build_nautilus_spec(self, symbol: str, strategy_id: str = "ema_cross") -> dict[str, Any]:
        spec = build_ibkr_node_spec(
            symbol=symbol,
            strategy_id=strategy_id,
            ib_host=self.ib_host,
            ib_port=self.ib_port,
            ib_client_id=self.ib_client_id,
            paper_mode=self.paper_mode,
        )
        return asdict(spec)


class CexCryptoFuturesAdapter(ExecutionAdapter):
    """CEX Crypto Perpetual Futures adapter (Binance Futures / Bybit Futures / OKX Futures)."""

    _VENUE_META: dict[ExecutionVenue, dict[str, Any]] = {
        ExecutionVenue.BINANCE_FUTURES: {
            "nautilus_adapter": "nautilus_trader.adapters.binance",
            "account_type": "USDT_FUTURE",
            "taker_fee_bps": 4.0,
            "testnet_default": True,
        },
        ExecutionVenue.BYBIT_FUTURES: {
            "nautilus_adapter": "nautilus_trader.adapters.bybit",
            "account_type": "LINEAR_PERPETUAL",
            "taker_fee_bps": 5.5,
            "testnet_default": True,
        },
        ExecutionVenue.OKX_FUTURES: {
            "nautilus_adapter": "nautilus_trader.adapters.okx",
            "account_type": "USDT_SWAP",
            "taker_fee_bps": 5.0,
            "testnet_default": True,
        },
    }

    def __init__(
        self,
        venue: ExecutionVenue = ExecutionVenue.BINANCE_FUTURES,
        paper_mode: bool = True,
    ) -> None:
        if venue not in self._VENUE_META:
            raise ValueError(f"Unsupported CEX crypto futures venue: {venue}")
        self.venue = venue
        self.asset_class = AssetClass.CRYPTO_PERP
        self.paper_mode = paper_mode
        self._meta = self._VENUE_META[venue]

    def submit_order(self, order: OrderRecord, reference_price: float) -> ExecutionResult:
        if reference_price <= 0:
            return ExecutionResult(
                status=OrderStatus.REJECTED,
                filled_qty=0.0,
                avg_fill_price=0.0,
                reject_reason="Reference price must be positive for CEX futures order submission.",
            )

        if not self.paper_mode:
            return ExecutionResult(
                status=OrderStatus.REJECTED,
                filled_qty=0.0,
                avg_fill_price=0.0,
                reject_reason=(
                    f"{self.venue.value} live API credentials are not attached. "
                    "Configure NautilusTrader CEX exec client or enable paper_mode."
                ),
            )

        venue_order_id = f"{self.venue.value}-PAPER-{uuid.uuid4().hex[:12].upper()}"
        if order.order_type == OrderType.LIMIT and order.price is not None:
            marketable = (
                (order.side.value == "BUY" and order.price >= reference_price)
                or (order.side.value == "SELL" and order.price <= reference_price)
            )
            if not marketable:
                return ExecutionResult(
                    status=OrderStatus.SUBMITTED,
                    filled_qty=0.0,
                    avg_fill_price=0.0,
                    venue_order_id=venue_order_id,
                    fee_usd=0.0,
                )
            fill_price = order.price
        else:
            fill_price = reference_price

        notional = fill_price * order.quantity
        fee = round(notional * (self._meta["taker_fee_bps"] / 10_000.0), 6)
        return ExecutionResult(
            status=OrderStatus.FILLED,
            filled_qty=order.quantity,
            avg_fill_price=round(fill_price, 6),
            venue_order_id=venue_order_id,
            fee_usd=fee,
        )

    def cancel_order(self, order: OrderRecord) -> bool:
        return order.status in (OrderStatus.NEW, OrderStatus.SUBMITTED, OrderStatus.PARTIALLY_FILLED)

    def build_nautilus_spec(self, symbol: str, strategy_id: str = "ema_cross") -> dict[str, Any]:
        clean_sym = symbol.strip().upper()
        return {
            "trader_id": f"JASTX-{self.venue.value}-{'PAPER' if self.paper_mode else 'LIVE'}",
            "venue": self.venue.value,
            "symbol": clean_sym,
            "strategy_id": strategy_id,
            "nautilus_adapter": self._meta["nautilus_adapter"],
            "account_type": self._meta["account_type"],
            "testnet": self.paper_mode,
            "guardrails": {
                "paper_mode": self.paper_mode,
                "max_leverage": 20.0,
                "max_order_notional_usd": 50_000.0,
            },
        }
