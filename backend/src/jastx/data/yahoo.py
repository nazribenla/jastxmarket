"""US Equity & ETF market data pipeline (Yahoo Finance -> Parquet Cache -> NautilusTrader Bars)."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

import numpy as np
import pandas as pd
import yfinance as yf
from nautilus_trader.model.currencies import USD
from nautilus_trader.model.data import Bar, BarSpecification, BarType
from nautilus_trader.model.enums import AggregationSource, BarAggregation, PriceType
from nautilus_trader.model.identifiers import InstrumentId, Symbol, Venue
from nautilus_trader.model.instruments import Equity
from nautilus_trader.model.objects import Price, Quantity
from nautilus_trader.persistence.wranglers import BarDataWrangler

from jastx.config import settings
from jastx.data.arctic_store import read_ohlcv_from_arctic, write_ohlcv_to_arctic

DEFAULT_VENUE = "XNAS"

POPULAR_US_SYMBOLS = [
    {"symbol": "AAPL", "name": "Apple Inc.", "category": "US Equity", "venue": "XNAS"},
    {"symbol": "NVDA", "name": "NVIDIA Corp.", "category": "US Equity", "venue": "XNAS"},
    {"symbol": "MSFT", "name": "Microsoft Corp.", "category": "US Equity", "venue": "XNAS"},
    {"symbol": "TSLA", "name": "Tesla Inc.", "category": "US Equity", "venue": "XNAS"},
    {"symbol": "AMZN", "name": "Amazon.com Inc.", "category": "US Equity", "venue": "XNAS"},
    {"symbol": "META", "name": "Meta Platforms Inc.", "category": "US Equity", "venue": "XNAS"},
    {"symbol": "GOOGL", "name": "Alphabet Inc.", "category": "US Equity", "venue": "XNAS"},
    {"symbol": "SPY", "name": "SPDR S&P 500 ETF Trust", "category": "ETF", "venue": "ARCX"},
    {"symbol": "QQQ", "name": "Invesco QQQ Trust", "category": "ETF", "venue": "XNAS"},
    {"symbol": "IWM", "name": "iShares Russell 2000 ETF", "category": "ETF", "venue": "ARCX"},
]


def _cache_path(symbol: str, start: str, end: str) -> Path:
    safe_sym = symbol.upper().replace("/", "_")
    return settings.data_cache_dir / f"{safe_sym}_{start}_{end}_1d.parquet"


def fetch_equity_ohlcv_with_meta(
    symbol: str,
    start: str,
    end: str,
    use_cache: bool = True,
) -> tuple[pd.DataFrame, dict]:
    """Fetch daily OHLCV bars backed by Man Group ArcticDB versioned storage."""
    symbol = symbol.strip().upper()
    arctic_key = f"{symbol}_{start}_{end}_1d"

    if use_cache:
        cached_df, meta = read_ohlcv_from_arctic(arctic_key)
        if cached_df is not None and not cached_df.empty:
            return cached_df, meta

    raw = yf.download(
        symbol,
        start=start,
        end=end,
        interval="1d",
        auto_adjust=True,
        progress=False,
        multi_level_index=False,
    )
    if raw is None or raw.empty:
        raise ValueError(f"No market data returned for symbol '{symbol}' between {start} and {end}.")

    df = raw.rename(
        columns={
            "Open": "open",
            "High": "high",
            "Low": "low",
            "Close": "close",
            "Volume": "volume",
        }
    )[["open", "high", "low", "close", "volume"]].copy()

    df = df.dropna()
    if df.empty:
        raise ValueError(f"Market data for '{symbol}' contained only NaN rows.")

    idx = pd.to_datetime(df.index)
    if idx.tz is None:
        idx = idx.tz_localize("UTC")
    else:
        idx = idx.tz_convert("UTC")
    df.index = idx
    df.index.name = "timestamp"

    for col in ["open", "high", "low", "close"]:
        df[col] = df[col].astype(float)
    df["volume"] = df["volume"].fillna(0).astype(float).clip(lower=0.0)

    meta = write_ohlcv_to_arctic(arctic_key, df) if use_cache else {"engine": "Memory", "hit": False, "latency_ms": 0.0}
    return df, meta


def fetch_equity_ohlcv(
    symbol: str,
    start: str,
    end: str,
    use_cache: bool = True,
) -> pd.DataFrame:
    """Fetch daily OHLCV bars for a US stock/ETF backed by ArcticDB."""
    df, _ = fetch_equity_ohlcv_with_meta(symbol=symbol, start=start, end=end, use_cache=use_cache)
    return df


def generate_synthetic_ohlcv(
    symbol: str,
    start: str,
    end: str,
    seed: int = 42,
    initial_price: float = 150.0,
) -> pd.DataFrame:
    """Deterministic synthetic daily OHLCV generator for offline unit tests."""
    dates = pd.bdate_range(start=start, end=end, tz="UTC")
    if len(dates) < 30:
        raise ValueError("Synthetic date range must contain at least 30 business days.")

    rng = np.random.default_rng(seed)
    t = np.arange(len(dates))
    # Combine gentle uptrend + cyclical swings + random walk so strategies generate trades
    drift = 0.0004
    cycle = 0.012 * np.sin(2 * np.pi * t / 40.0)
    noise = rng.normal(0.0, 0.015, size=len(dates))
    returns = drift + cycle + noise
    closes = initial_price * np.exp(np.cumsum(returns))
    opens = np.roll(closes, 1)
    opens[0] = initial_price
    highs = np.maximum(opens, closes) * (1.0 + rng.uniform(0.002, 0.015, size=len(dates)))
    lows = np.minimum(opens, closes) * (1.0 - rng.uniform(0.002, 0.015, size=len(dates)))
    volumes = rng.integers(1_000_000, 15_000_000, size=len(dates)).astype(float)

    df = pd.DataFrame(
        {
            "open": opens,
            "high": highs,
            "low": lows,
            "close": closes,
            "volume": volumes,
        },
        index=dates,
    )
    df.index.name = "timestamp"
    return df


def create_equity_instrument(symbol: str, venue_name: str = DEFAULT_VENUE) -> Equity:
    """Build a NautilusTrader Equity instrument for US stocks & ETFs."""
    sym = symbol.strip().upper()
    venue = Venue(venue_name)
    instrument_id = InstrumentId(Symbol(sym), venue)
    ts_now = int(datetime.now(timezone.utc).timestamp() * 1_000_000_000)

    return Equity(
        instrument_id=instrument_id,
        raw_symbol=Symbol(sym),
        currency=USD,
        price_precision=2,
        price_increment=Price.from_str("0.01"),
        lot_size=Quantity.from_int(1),
        ts_event=ts_now,
        ts_init=ts_now,
        maker_fee=Decimal("0.0005"),
        taker_fee=Decimal("0.0005"),
    )


def build_daily_bar_type(instrument_id: InstrumentId) -> BarType:
    """Build standard 1-DAY LAST EXTERNAL BarType for NautilusTrader."""
    bar_spec = BarSpecification(
        step=1,
        aggregation=BarAggregation.DAY,
        price_type=PriceType.LAST,
    )
    return BarType(
        instrument_id=instrument_id,
        bar_spec=bar_spec,
        aggregation_source=AggregationSource.EXTERNAL,
    )


def dataframe_to_nautilus_bars(
    df: pd.DataFrame,
    instrument: Equity,
    bar_type: BarType,
) -> list[Bar]:
    """Convert a cleaned OHLCV DataFrame into NautilusTrader Bar objects."""
    wrangler = BarDataWrangler(bar_type=bar_type, instrument=instrument)
    return wrangler.process(df)
