"""Live/cached US stock quote service with Finnhub multi-key rotation and Yahoo Finance fallback."""

from __future__ import annotations

import itertools
import time
from typing import Any

import requests
import yfinance as yf

from jastx.config import settings

_QUOTE_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
_KEY_CYCLE = None


def _get_next_finnhub_key() -> str | None:
    global _KEY_CYCLE
    keys = [k.strip() for k in settings.finnhub_api_keys.split(",") if k.strip()]
    if not keys:
        return None
    if _KEY_CYCLE is None:
        _KEY_CYCLE = itertools.cycle(keys)
    return next(_KEY_CYCLE)


def _fetch_finnhub_quote(symbol: str, api_key: str) -> dict[str, Any] | None:
    try:
        res = requests.get(
            "https://finnhub.io/api/v1/quote",
            params={"symbol": symbol, "token": api_key},
            timeout=6,
        )
        if not res.ok:
            return None
        d = res.json()
        price = float(d.get("c") or 0)
        if price <= 0:
            return None
        prev_close = float(d.get("pc") or price)
        change = float(d.get("d") if d.get("d") is not None else (price - prev_close))
        change_pct = float(
            d.get("dp") if d.get("dp") is not None else ((change / prev_close) * 100.0 if prev_close else 0.0)
        )
        return {
            "symbol": symbol,
            "price": round(price, 2),
            "change": round(change, 2),
            "change_pct": round(change_pct, 2),
            "high": round(float(d.get("h") or price), 2),
            "low": round(float(d.get("l") or price), 2),
            "prev_close": round(prev_close, 2),
            "source": "finnhub",
        }
    except Exception:
        return None


def _fetch_yahoo_quote(symbol: str) -> dict[str, Any]:
    ticker = yf.Ticker(symbol)
    hist = ticker.history(period="5d", interval="1d", auto_adjust=False)
    if hist is None or hist.empty:
        raise ValueError(f"Unable to fetch quote for '{symbol}'.")

    last = hist.iloc[-1]
    price = float(last["Close"])
    prev_close = float(hist.iloc[-2]["Close"]) if len(hist) >= 2 else float(last["Open"])
    change = price - prev_close
    change_pct = (change / prev_close) * 100.0 if prev_close else 0.0

    return {
        "symbol": symbol,
        "price": round(price, 2),
        "change": round(change, 2),
        "change_pct": round(change_pct, 2),
        "high": round(float(last["High"]), 2),
        "low": round(float(last["Low"]), 2),
        "prev_close": round(prev_close, 2),
        "source": "yahoo",
    }


def get_equity_quote(symbol: str) -> dict[str, Any]:
    """Return latest quote for a US ticker (Finnhub multi-key -> Yahoo fallback) with TTL caching."""
    sym = symbol.strip().upper()
    now = time.time()
    cached = _QUOTE_CACHE.get(sym)
    if cached and (now - cached[0]) < settings.quote_cache_ttl_seconds:
        return cached[1]

    api_key = _get_next_finnhub_key()
    quote = _fetch_finnhub_quote(sym, api_key) if api_key else None
    if quote is None:
        quote = _fetch_yahoo_quote(sym)

    _QUOTE_CACHE[sym] = (now, quote)
    return quote
