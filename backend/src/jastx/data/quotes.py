"""Live/cached US stock & CEX crypto perpetual quote service.

- US Equities: Finnhub multi-key rotation -> Yahoo Finance fallback.
- Crypto Perps: Binance Futures -> Bybit Linear -> OKX Swap public REST fallback.
"""

from __future__ import annotations

import itertools
import re
import time
from typing import Any

import requests
import yfinance as yf

from jastx.config import settings

_QUOTE_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
_CRYPTO_CACHE_TTL_SECONDS = 5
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


def normalize_crypto_perp_pair(symbol: str) -> tuple[str, str]:
    """Normalize symbols like 'BTCUSDT-PERP', 'ETH-USDT-SWAP', 'SOLUSDT' -> ('BTCUSDT', 'BTC-USDT-SWAP')."""
    raw = symbol.strip().upper().replace("/", "")
    raw = re.sub(r"[-_]?(PERP|SWAP|USDTM)$", "", raw)
    raw = raw.replace("-", "").replace("_", "")
    if raw.endswith("USDT"):
        base = raw[:-4]
    elif raw.endswith("USD"):
        base = raw[:-3]
    else:
        base = raw
    pair = f"{base}USDT"
    okx_inst = f"{base}-USDT-SWAP"
    return pair, okx_inst


def is_crypto_perp_symbol(symbol: str) -> bool:
    s = symbol.strip().upper()
    return s.endswith("-PERP") or s.endswith("-SWAP") or s.endswith("USDT")


def _fetch_binance_futures_quote(symbol: str, pair: str) -> dict[str, Any] | None:
    try:
        res = requests.get(
            "https://fapi.binance.com/fapi/v1/ticker/24hr",
            params={"symbol": pair},
            timeout=4,
        )
        if not res.ok:
            return None
        d = res.json()
        price = float(d.get("lastPrice") or 0)
        if price <= 0:
            return None
        prev_close = float(d.get("openPrice") or price)
        change = float(d.get("priceChange") or (price - prev_close))
        change_pct = float(d.get("priceChangePercent") or 0.0)
        return {
            "symbol": symbol,
            "pair": pair,
            "asset_class": "CRYPTO_PERP",
            "price": round(price, 4),
            "change": round(change, 4),
            "change_pct": round(change_pct, 2),
            "high": round(float(d.get("highPrice") or price), 4),
            "low": round(float(d.get("lowPrice") or price), 4),
            "prev_close": round(prev_close, 4),
            "source": "binance_futures",
        }
    except Exception:
        return None


def _fetch_bybit_linear_quote(symbol: str, pair: str) -> dict[str, Any] | None:
    try:
        res = requests.get(
            "https://api.bybit.com/v5/market/tickers",
            params={"category": "linear", "symbol": pair},
            timeout=4,
        )
        if not res.ok:
            return None
        items = res.json().get("result", {}).get("list", [])
        if not items:
            return None
        d = items[0]
        price = float(d.get("lastPrice") or d.get("markPrice") or 0)
        if price <= 0:
            return None
        prev_close = float(d.get("prevPrice24h") or price)
        change = price - prev_close
        change_pct = float(d.get("price24hPcnt") or 0.0) * 100.0
        return {
            "symbol": symbol,
            "pair": pair,
            "asset_class": "CRYPTO_PERP",
            "price": round(price, 4),
            "change": round(change, 4),
            "change_pct": round(change_pct, 2),
            "high": round(float(d.get("highPrice24h") or price), 4),
            "low": round(float(d.get("lowPrice24h") or price), 4),
            "prev_close": round(prev_close, 4),
            "source": "bybit_futures",
        }
    except Exception:
        return None


def _fetch_okx_swap_quote(symbol: str, pair: str, okx_inst: str) -> dict[str, Any] | None:
    try:
        res = requests.get(
            "https://www.okx.com/api/v5/market/ticker",
            params={"instId": okx_inst},
            timeout=4,
        )
        if not res.ok:
            return None
        items = res.json().get("data", [])
        if not items:
            return None
        d = items[0]
        price = float(d.get("last") or 0)
        if price <= 0:
            return None
        prev_close = float(d.get("open24h") or price)
        change = price - prev_close
        change_pct = (change / prev_close) * 100.0 if prev_close else 0.0
        return {
            "symbol": symbol,
            "pair": pair,
            "asset_class": "CRYPTO_PERP",
            "price": round(price, 4),
            "change": round(change, 4),
            "change_pct": round(change_pct, 2),
            "high": round(float(d.get("high24h") or price), 4),
            "low": round(float(d.get("low24h") or price), 4),
            "prev_close": round(prev_close, 4),
            "source": "okx_futures",
        }
    except Exception:
        return None


def get_crypto_perp_quote(symbol: str) -> dict[str, Any]:
    """Return real-time crypto perpetual quote (Binance -> Bybit -> OKX public fallback)."""
    sym = symbol.strip().upper()
    cache_key = f"CRYPTO:{sym}"
    now = time.time()
    cached = _QUOTE_CACHE.get(cache_key)
    if cached and (now - cached[0]) < _CRYPTO_CACHE_TTL_SECONDS:
        return cached[1]

    pair, okx_inst = normalize_crypto_perp_pair(sym)
    quote = (
        _fetch_binance_futures_quote(sym, pair)
        or _fetch_bybit_linear_quote(sym, pair)
        or _fetch_okx_swap_quote(sym, pair, okx_inst)
    )
    if quote is None:
        raise ValueError(f"Unable to fetch live crypto perpetual quote for '{sym}'.")

    _QUOTE_CACHE[cache_key] = (now, quote)
    return quote


def get_unified_quote(symbol: str, asset_class: str = "AUTO") -> dict[str, Any]:
    """Fetch live quote for either US Equity or Crypto Perpetual."""
    ac = asset_class.strip().upper()
    if ac == "CRYPTO_PERP" or (ac == "AUTO" and is_crypto_perp_symbol(symbol)):
        return get_crypto_perp_quote(symbol)
    q = dict(get_equity_quote(symbol))
    q.setdefault("asset_class", "US_EQUITY")
    return q
