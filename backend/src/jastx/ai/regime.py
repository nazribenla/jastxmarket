"""Macro Market Regime Engine (VIX Fear Index + SPY Trend Filter -> Dynamic Cash Floor)."""

from __future__ import annotations

import time
from typing import Any

import yfinance as yf

_REGIME_CACHE: tuple[float, dict[str, Any]] | None = None
_CACHE_TTL_SEC = 600


def get_market_regime(use_live: bool = True) -> dict[str, Any]:
    """Evaluate current US equity market regime from VIX and SPY 200-day trend."""
    global _REGIME_CACHE
    now = time.time()
    if use_live and _REGIME_CACHE and (now - _REGIME_CACHE[0]) < _CACHE_TTL_SEC:
        return _REGIME_CACHE[1]

    vix_val = 16.5
    spy_price = 580.0
    spy_ema200 = 540.0
    source = "synthetic"

    if use_live:
        try:
            vix_hist = yf.Ticker("^VIX").history(period="5d", interval="1d")
            spy_hist = yf.Ticker("SPY").history(period="1y", interval="1d", auto_adjust=True)
            if vix_hist is not None and not vix_hist.empty and spy_hist is not None and len(spy_hist) > 50:
                vix_val = float(vix_hist["Close"].iloc[-1])
                spy_price = float(spy_hist["Close"].iloc[-1])
                spy_ema200 = float(spy_hist["Close"].ewm(span=min(200, len(spy_hist)), adjust=False).mean().iloc[-1])
                source = "yahoo_live"
        except Exception:
            pass

    spy_bullish = spy_price >= spy_ema200

    if vix_val >= 28.0 or (not spy_bullish and vix_val >= 22.0):
        regime = "RISK_OFF"
        cash_floor_pct = 50
        position_scalar = 0.45
        summary = "High volatility / defensive regime. Enforce 50% cash floor and tighten stop-losses."
    elif vix_val >= 20.0 or not spy_bullish:
        regime = "CAUTIOUS"
        cash_floor_pct = 30
        position_scalar = 0.70
        summary = "Elevated caution regime. Maintain 30% cash buffer and favor selective mean-reversion dips."
    else:
        regime = "RISK_ON"
        cash_floor_pct = 10
        position_scalar = 1.0
        summary = "Constructive low-volatility uptrend. Full trend-following and RSI-2 pullback deployment permitted."

    result = {
        "regime": regime,
        "vix": round(vix_val, 2),
        "spy_price": round(spy_price, 2),
        "spy_ema200": round(spy_ema200, 2),
        "spy_above_ema200": spy_bullish,
        "cash_floor_pct": cash_floor_pct,
        "position_scalar": position_scalar,
        "summary": summary,
        "source": source,
    }

    if use_live:
        _REGIME_CACHE = (now, result)
    return result
