"""ATR SuperTrend Strategy built on NautilusTrader (TradingView's #1 trend indicator)."""

from __future__ import annotations

from nautilus_trader.config import StrategyConfig
from nautilus_trader.indicators import AverageTrueRange
from nautilus_trader.model.data import Bar, BarType
from nautilus_trader.model.enums import OrderSide, TimeInForce
from nautilus_trader.model.identifiers import InstrumentId
from nautilus_trader.model.objects import Quantity
from nautilus_trader.trading.strategy import Strategy


class SuperTrendConfig(StrategyConfig, frozen=True):
    instrument_id: InstrumentId
    bar_type: BarType
    atr_period: int = 10
    multiplier: float = 3.0
    allocation_pct: float = 0.95


class SuperTrendStrategy(Strategy):
    """Long-only ATR SuperTrend breakout & trailing-stop strategy."""

    def __init__(self, config: SuperTrendConfig) -> None:
        super().__init__(config)
        self.instrument_id = config.instrument_id
        self.bar_type = config.bar_type
        self.atr = AverageTrueRange(config.atr_period)
        self.multiplier = config.multiplier
        self.allocation_pct = config.allocation_pct
        self.final_upper: float | None = None
        self.final_lower: float | None = None
        self.prev_close: float | None = None
        self.trend_up: bool = True
        self.equity_snapshots: list[dict] = []

    def on_start(self) -> None:
        self.register_indicator_for_bars(self.bar_type, self.atr)
        self.subscribe_bars(self.bar_type)

    def _record_equity(self, bar: Bar) -> None:
        account = self.portfolio.account(self.instrument_id.venue)
        if account is None:
            return
        cash = float(account.balance_total().as_double())
        net_pos = float(self.portfolio.net_position(self.instrument_id))
        close_px = float(bar.close.as_double())
        self.equity_snapshots.append(
            {
                "ts_event": bar.ts_event,
                "close": close_px,
                "cash": cash,
                "position": net_pos,
                "equity": cash + net_pos * close_px,
            }
        )

    def _compute_order_qty(self, price: float) -> Quantity | None:
        account = self.portfolio.account(self.instrument_id.venue)
        if account is None or price <= 0:
            return None
        free_cash = float(account.balance_free().as_double())
        shares = int((free_cash * self.allocation_pct) // price)
        return Quantity.from_int(shares) if shares >= 1 else None

    def on_bar(self, bar: Bar) -> None:
        self._record_equity(bar)
        high_px = float(bar.high.as_double())
        low_px = float(bar.low.as_double())
        close_px = float(bar.close.as_double())

        if not self.atr.initialized:
            self.prev_close = close_px
            return

        hl2 = (high_px + low_px) / 2.0
        basic_upper = hl2 + self.multiplier * self.atr.value
        basic_lower = hl2 - self.multiplier * self.atr.value

        if self.final_upper is None or self.final_lower is None or self.prev_close is None:
            self.final_upper = basic_upper
            self.final_lower = basic_lower
            self.trend_up = close_px >= self.final_lower
            self.prev_close = close_px
            return

        self.final_upper = (
            basic_upper if (basic_upper < self.final_upper or self.prev_close > self.final_upper) else self.final_upper
        )
        self.final_lower = (
            basic_lower if (basic_lower > self.final_lower or self.prev_close < self.final_lower) else self.final_lower
        )

        if self.trend_up and close_px < self.final_lower:
            self.trend_up = False
        elif not self.trend_up and close_px > self.final_upper:
            self.trend_up = True

        if self.trend_up and self.portfolio.is_flat(self.instrument_id):
            qty = self._compute_order_qty(close_px)
            if qty is not None:
                self.submit_order(
                    self.order_factory.market(
                        instrument_id=self.instrument_id,
                        order_side=OrderSide.BUY,
                        quantity=qty,
                        time_in_force=TimeInForce.GTC,
                    )
                )
        elif not self.trend_up and self.portfolio.is_net_long(self.instrument_id):
            self.close_all_positions(self.instrument_id)

        self.prev_close = close_px

    def on_stop(self) -> None:
        self.cancel_all_orders(self.instrument_id)
        self.close_all_positions(self.instrument_id)
