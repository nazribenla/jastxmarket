"""MACD Momentum Strategy built on NautilusTrader."""

from __future__ import annotations

from nautilus_trader.config import StrategyConfig
from nautilus_trader.indicators import ExponentialMovingAverage
from nautilus_trader.model.data import Bar, BarType
from nautilus_trader.model.enums import OrderSide, TimeInForce
from nautilus_trader.model.identifiers import InstrumentId
from nautilus_trader.model.objects import Quantity
from nautilus_trader.trading.strategy import Strategy


class MacdMomentumConfig(StrategyConfig, frozen=True):
    instrument_id: InstrumentId
    bar_type: BarType
    fast_period: int = 12
    slow_period: int = 26
    signal_period: int = 9
    allocation_pct: float = 0.95


class MacdMomentumStrategy(Strategy):
    """Long-only MACD histogram crossover strategy for US equities & ETFs."""

    def __init__(self, config: MacdMomentumConfig) -> None:
        super().__init__(config)
        self.instrument_id = config.instrument_id
        self.bar_type = config.bar_type
        self.fast_ema = ExponentialMovingAverage(config.fast_period)
        self.slow_ema = ExponentialMovingAverage(config.slow_period)
        self.signal_ema = ExponentialMovingAverage(config.signal_period)
        self.allocation_pct = config.allocation_pct
        self.equity_snapshots: list[dict] = []

    def on_start(self) -> None:
        self.register_indicator_for_bars(self.bar_type, self.fast_ema)
        self.register_indicator_for_bars(self.bar_type, self.slow_ema)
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

        if not (self.fast_ema.initialized and self.slow_ema.initialized):
            return

        macd_line = self.fast_ema.value - self.slow_ema.value
        self.signal_ema.update_raw(macd_line)
        if not self.signal_ema.initialized:
            return

        histogram = macd_line - self.signal_ema.value
        is_flat = self.portfolio.is_flat(self.instrument_id)
        is_long = self.portfolio.is_net_long(self.instrument_id)

        if histogram > 0 and is_flat:
            qty = self._compute_order_qty(float(bar.close.as_double()))
            if qty is not None:
                order = self.order_factory.market(
                    instrument_id=self.instrument_id,
                    order_side=OrderSide.BUY,
                    quantity=qty,
                    time_in_force=TimeInForce.GTC,
                )
                self.submit_order(order)
        elif histogram < 0 and is_long:
            self.close_all_positions(self.instrument_id)

    def on_stop(self) -> None:
        self.cancel_all_orders(self.instrument_id)
        self.close_all_positions(self.instrument_id)
