"""Privacy-safe on-chain Capital Vault reserves aggregator.

Queries Ethereum Mainnet ETH + major ERC-20 balances for the configured
`JASTX_TREASURY_WALLET_ADDRESS` via public JSON-RPC failover and prices them
using live CEX quotes. NEVER exposes the underlying wallet address in responses.
"""

from __future__ import annotations

import time
from datetime import datetime, timezone
from typing import Any

import requests

from jastx.config import settings
from jastx.data.quotes import get_crypto_perp_quote

_RESERVES_CACHE: tuple[float, dict[str, Any]] | None = None
_CACHE_TTL_SECONDS = 30

# (symbol, display_name, contract_address, decimals, stablecoin_usd_price_or_none)
TRACKED_ERC20_TOKENS: list[tuple[str, str, str, int, float | None]] = [
    ("USDT", "Tether USD", "0xdAC17F958D2ee523a2206206994597C13D831ec7", 6, 1.0),
    ("USDC", "USD Coin", "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", 6, 1.0),
    ("WBTC", "Wrapped Bitcoin", "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599", 8, None),
    ("WETH", "Wrapped Ether", "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", 18, None),
    ("DAI", "Dai Stablecoin", "0x6B175474E89094C44Da98b954EedeAC495271d0F", 18, 1.0),
    ("LINK", "Chainlink", "0x514910771AF9Ca656af840dff83E8264EcF986CA", 18, None),
    ("AAVE", "Aave", "0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9", 18, None),
    ("UNI", "Uniswap", "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984", 18, None),
    ("ONDO", "Ondo Finance", "0xfAbA6f8e4a5E8Ab82F62fe7C39859FA577269BE3", 18, None),
    ("SHIB", "Shiba Inu", "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE", 18, None),
    ("PEPE", "Pepe", "0x6982508145454Ce325dDbE47a25d4ec3d2311933", 18, None),
]


def _get_live_token_price(symbol: str, stable_price: float | None) -> tuple[float, float]:
    """Return (price_usd, change_24h_pct) for a token symbol."""
    if stable_price is not None:
        return stable_price, 0.0
    lookup = "BTCUSDT-PERP" if symbol == "WBTC" else "ETHUSDT-PERP" if symbol in ("ETH", "WETH") else f"{symbol}USDT-PERP"
    try:
        q = get_crypto_perp_quote(lookup)
        return float(q.get("price") or 0.0), float(q.get("change_pct") or 0.0)
    except Exception:
        return 0.0, 0.0


def _query_rpc_balances(wallet_address: str, rpc_url: str) -> dict[str, float] | None:
    addr = wallet_address.strip().lower()
    balance_of_data = "0x70a08231" + addr[2:].zfill(64)

    batch: list[dict[str, Any]] = [
        {"jsonrpc": "2.0", "id": 0, "method": "eth_getBalance", "params": [addr, "latest"]}
    ]
    for idx, (_sym, _name, contract, _dec, _stable) in enumerate(TRACKED_ERC20_TOKENS, start=1):
        batch.append(
            {
                "jsonrpc": "2.0",
                "id": idx,
                "method": "eth_call",
                "params": [{"to": contract, "data": balance_of_data}, "latest"],
            }
        )

    try:
        res = requests.post(rpc_url, json=batch, timeout=8)
        if not res.ok:
            return None
        payload = res.json()
        if not isinstance(payload, list):
            return None

        by_id = {item.get("id"): item.get("result") for item in payload if isinstance(item, dict)}
        if 0 not in by_id or not by_id[0]:
            return None

        balances: dict[str, float] = {}
        eth_raw = by_id.get(0) or "0x0"
        balances["ETH"] = int(eth_raw, 16) / 1e18

        for idx, (sym, _name, _contract, dec, _stable) in enumerate(TRACKED_ERC20_TOKENS, start=1):
            raw = by_id.get(idx)
            if isinstance(raw, str) and raw.startswith("0x") and len(raw) > 2:
                balances[sym] = int(raw, 16) / (10**dec)
            else:
                balances[sym] = 0.0
        return balances
    except Exception:
        return None


def get_vault_reserves(force_refresh: bool = False) -> dict[str, Any]:
    """Return privacy-safe aggregated on-chain custody reserves (NEVER includes wallet address)."""
    global _RESERVES_CACHE
    now = time.time()
    if not force_refresh and _RESERVES_CACHE and (now - _RESERVES_CACHE[0]) < _CACHE_TTL_SECONDS:
        return _RESERVES_CACHE[1]

    wallet = settings.treasury_wallet_address.strip()
    if not wallet or not wallet.startswith("0x") or len(wallet) != 42:
        return {
            "status": "UNCONFIGURED",
            "network": "Ethereum Mainnet",
            "total_usd": 0.0,
            "assets": [],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

    rpcs = [u.strip() for u in settings.eth_rpc_urls.split(",") if u.strip()]
    balances: dict[str, float] | None = None
    for rpc_url in rpcs:
        balances = _query_rpc_balances(wallet, rpc_url)
        if balances is not None:
            break

    if balances is None:
        # Return stale cache if available rather than empty screen
        if _RESERVES_CACHE:
            return _RESERVES_CACHE[1]
        return {
            "status": "SYNCING",
            "network": "Ethereum Mainnet",
            "total_usd": 0.0,
            "assets": [],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

    meta_map: dict[str, tuple[str, float | None]] = {"ETH": ("Ethereum", None)}
    for sym, name, _contract, _dec, stable in TRACKED_ERC20_TOKENS:
        meta_map[sym] = (name, stable)

    assets: list[dict[str, Any]] = []
    total_usd = 0.0

    for sym, bal in balances.items():
        if bal <= 1e-6:
            continue
        name, stable = meta_map[sym]
        price_usd, change_24h = _get_live_token_price(sym, stable)
        usd_val = bal * price_usd
        if usd_val < 10.0:
            continue
        total_usd += usd_val
        assets.append(
            {
                "symbol": sym,
                "name": name,
                "balance": round(bal, 4),
                "price_usd": round(price_usd, 4),
                "usd_value": round(usd_val, 2),
                "change_24h_pct": round(change_24h, 2),
                "allocation_pct": 0.0,
            }
        )

    assets.sort(key=lambda a: a["usd_value"], reverse=True)
    top_assets = assets[:6]
    if total_usd > 0:
        for a in top_assets:
            a["allocation_pct"] = round((a["usd_value"] / total_usd) * 100.0, 2)

    result = {
        "status": "VERIFIED_ONCHAIN",
        "network": "Ethereum Mainnet",
        "total_usd": round(total_usd, 2),
        "assets": top_assets,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    _RESERVES_CACHE = (now, result)
    return result
