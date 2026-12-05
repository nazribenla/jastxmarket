"""Bollinger Bands Breakout Strategy built on NautilusTrader."""

from __future__ import annotations

from collections import deque
import math

from nautilus_trader.config import StrategyConfig
from nautilus_trader.model.data import Bar, BarType
from nautilus_trader.model.enums import OrderSide, TimeInForce
from nautilus_trader.model.identifiers import InstrumentId
from nautilus_trader.model.objects import Quantity
from nautilus_trader.trading.strategy import Strategy


class BollingerBreakoutConfig(StrategyConfig, frozen=True):
    instrument_id: InstrumentId
    bar_type: BarType
    bb_period: int = 20
    std_dev: float = 2.0
    allocation_pct: float = 0.95


class BollingerBreakoutStrategy(Strategy):
    """Volatility breakout strategy entering above upper Bollinger band and exiting below midline."""

    def __init__(self, config: BollingerBreakoutConfig) -> None:
        super().__init__(config)
        self.instrument_id = config.instrument_id
        self.bar_type = config.bar_type
        self.bb_period = config.bb_period
        self.std_dev = config.std_dev
        self.allocation_pct = config.allocation_pct
        self.closes: deque[float] = deque(maxlen=config.bb_period)
        self.equity_snapshots: list[dict] = []

    def on_start(self) -> None:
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
        close_px = float(bar.close.as_double())

        if len(self.closes) == self.bb_period:
            mean = sum(self.closes) / self.bb_period
            var = sum((x - mean) ** 2 for x in self.closes) / self.bb_period
            sd = math.sqrt(var)
            upper = mean + self.std_dev * sd

            if close_px > upper and self.portfolio.is_flat(self.instrument_id):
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
            elif close_px < mean and self.portfolio.is_net_long(self.instrument_id):
                self.close_all_positions(self.instrument_id)

        self.closes.append(close_px)

    def on_stop(self) -> None:
        self.cancel_all_orders(self.instrument_id)
        self.close_all_positions(self.instrument_id)
