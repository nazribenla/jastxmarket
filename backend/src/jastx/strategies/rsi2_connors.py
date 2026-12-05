"""Larry Connors RSI-2 Mean Reversion Strategy (EMA-200 Trend Filter + RSI(2) Pullback) on NautilusTrader.

Inspired by classic Wall Street short-term mean-reversion research and Pine Script RSI-2 implementations:
- Trend Filter: Only enter long when Close > EMA(trend_ema_period, default 200)
- Entry Trigger: RSI(rsi_period, default 2) < rsi_entry_level (default 10)
- Exit Trigger: Close > Previous Bar High (momentum snapback profit-taking)
"""

from __future__ import annotations

from nautilus_trader.config import StrategyConfig
from nautilus_trader.indicators import ExponentialMovingAverage, RelativeStrengthIndex
from nautilus_trader.model.data import Bar, BarType
from nautilus_trader.model.enums import OrderSide, TimeInForce
from nautilus_trader.model.identifiers import InstrumentId
from nautilus_trader.model.objects import Quantity
from nautilus_trader.trading.strategy import Strategy


class Rsi2ConnorsConfig(StrategyConfig, frozen=True):
    instrument_id: InstrumentId
    bar_type: BarType
    trend_ema_period: int = 100
    rsi_period: int = 2
    rsi_entry_level: float = 15.0
    allocation_pct: float = 0.95


class Rsi2ConnorsStrategy(Strategy):
    """High-win-rate RSI-2 pullback strategy with long-term EMA trend filter."""

    def __init__(self, config: Rsi2ConnorsConfig) -> None:
        super().__init__(config)
        self.instrument_id = config.instrument_id
        self.bar_type = config.bar_type
        self.trend_ema = ExponentialMovingAverage(config.trend_ema_period)
        self.rsi = RelativeStrengthIndex(config.rsi_period)
        self.rsi_entry = config.rsi_entry_level / 100.0
        self.allocation_pct = config.allocation_pct
        self.prev_high: float | None = None
        self.equity_snapshots: list[dict] = []

    def on_start(self) -> None:
        self.register_indicator_for_bars(self.bar_type, self.trend_ema)
        self.register_indicator_for_bars(self.bar_type, self.rsi)
        self.subscribe_bars(self.bar_type)

    def _record_equity(self, bar: Bar) -> None:
        venue = self.instrument_id.venue
        account = self.portfolio.account(venue)
        if account is None:
            return
        cash = float(account.balance_total().as_double())
        net_pos = float(self.portfolio.net_position(self.instrument_id))
        close_price = float(bar.close.as_double())
        total_equity = cash + net_pos * close_price
        self.equity_snapshots.append(
            {
                "ts_event": bar.ts_event,
                "close": close_price,
                "cash": cash,
                "position": net_pos,
                "equity": total_equity,
            }
        )

    def _compute_order_qty(self, price: float) -> Quantity | None:
        venue = self.instrument_id.venue
        account = self.portfolio.account(venue)
        if account is None or price <= 0:
            return None
        free_cash = float(account.balance_free().as_double())
        shares = int((free_cash * self.allocation_pct) // price)
        if shares < 1:
            return None
        return Quantity.from_int(shares)

    def on_bar(self, bar: Bar) -> None:
        self._record_equity(bar)
        close_px = float(bar.close.as_double())
        high_px = float(bar.high.as_double())

        if not self.indicators_initialized():
            self.prev_high = high_px
            return

        is_flat = self.portfolio.is_flat(self.instrument_id)
        is_long = self.portfolio.is_net_long(self.instrument_id)

        if is_flat and close_px > self.trend_ema.value and self.rsi.value <= self.rsi_entry:
            qty = self._compute_order_qty(close_px)
            if qty is not None:
                order = self.order_factory.market(
                    instrument_id=self.instrument_id,
                    order_side=OrderSide.BUY,
                    quantity=qty,
                    time_in_force=TimeInForce.GTC,
                )
                self.submit_order(order)
        elif is_long and self.prev_high is not None and close_px > self.prev_high:
            self.close_all_positions(self.instrument_id)

        self.prev_high = high_px

    def on_stop(self) -> None:
        self.cancel_all_orders(self.instrument_id)
        self.close_all_positions(self.instrument_id)
