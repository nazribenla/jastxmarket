"""CEX Crypto Perpetual Futures Paper & Live TradingNode Runner for NautilusTrader.

Supports Binance USDT-M Futures, Bybit Linear Perpetuals, and OKX USDT Swaps.

Usage (dry-run config verification without live API keys):
    python -m jastx.live.cex_runner --venue BINANCE_FUTURES --symbol BTCUSDT-PERP --dry-run
"""

from __future__ import annotations

import argparse
import json
import os
from dataclasses import asdict, dataclass


@dataclass
class CexRiskGuardrails:
    paper_mode: bool = True
    max_leverage: float = 10.0
    max_order_notional_usd: float = 25_000.0
    daily_loss_limit_usd: float = 2_000.0


@dataclass
class CexNodeSpec:
    trader_id: str
    venue: str
    symbol: str
    strategy_id: str
    account_type: str
    testnet: bool
    api_key_env: str
    api_secret_env: str
    guardrails: CexRiskGuardrails


_VENUE_CONFIG = {
    "BINANCE_FUTURES": ("USDT_FUTURE", "BINANCE_FUTURES_API_KEY", "BINANCE_FUTURES_API_SECRET"),
    "BYBIT_FUTURES": ("LINEAR_PERPETUAL", "BYBIT_API_KEY", "BYBIT_API_SECRET"),
    "OKX_FUTURES": ("USDT_SWAP", "OKX_API_KEY", "OKX_API_SECRET"),
}


def build_cex_node_spec(
    venue: str = "BINANCE_FUTURES",
    symbol: str = "BTCUSDT-PERP",
    strategy_id: str = "ema_cross",
    paper_mode: bool = True,
    max_leverage: float = 10.0,
) -> CexNodeSpec:
    v = venue.strip().upper()
    if v not in _VENUE_CONFIG:
        raise ValueError(f"Unsupported CEX venue: {v}. Expected one of {list(_VENUE_CONFIG)}")
    if max_leverage < 1.0 or max_leverage > 20.0:
        raise ValueError("max_leverage must be between 1.0 and 20.0 under JASTX guardrails.")

    account_type, key_env, secret_env = _VENUE_CONFIG[v]
    return CexNodeSpec(
        trader_id=f"JASTX-{v}-{'TESTNET' if paper_mode else 'LIVE'}",
        venue=v,
        symbol=symbol.strip().upper(),
        strategy_id=strategy_id,
        account_type=account_type,
        testnet=paper_mode,
        api_key_env=key_env,
        api_secret_env=secret_env,
        guardrails=CexRiskGuardrails(paper_mode=paper_mode, max_leverage=max_leverage),
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="JASTX Market CEX Futures TradingNode Runner")
    parser.add_argument("--venue", default="BINANCE_FUTURES", choices=list(_VENUE_CONFIG.keys()))
    parser.add_argument("--symbol", default="BTCUSDT-PERP")
    parser.add_argument("--strategy", default="ema_cross")
    parser.add_argument("--max-leverage", type=float, default=10.0)
    parser.add_argument("--live", action="store_true", help="Disable testnet and use live CEX API")
    parser.add_argument("--dry-run", action="store_true", help="Print validated node spec and exit")
    args = parser.parse_args()

    spec = build_cex_node_spec(
        venue=args.venue,
        symbol=args.symbol,
        strategy_id=args.strategy,
        paper_mode=not args.live,
        max_leverage=args.max_leverage,
    )

    if args.dry_run:
        print(json.dumps(asdict(spec), indent=2))
        return

    api_key = os.getenv(spec.api_key_env, "")
    api_secret = os.getenv(spec.api_secret_env, "")
    if not api_key or not api_secret:
        raise SystemExit(
            f"Missing credentials: set {spec.api_key_env} and {spec.api_secret_env} before starting node."
        )

    if spec.venue == "BINANCE_FUTURES":
        from nautilus_trader.adapters.binance.common.enums import BinanceAccountType
        from nautilus_trader.adapters.binance.config import (
            BinanceDataClientConfig,
            BinanceExecClientConfig,
        )
        from nautilus_trader.config import TradingNodeConfig
        from nautilus_trader.live.node import TradingNode

        node_config = TradingNodeConfig(
            trader_id=spec.trader_id,
            data_clients={
                "BINANCE": BinanceDataClientConfig(
                    api_key=api_key,
                    api_secret=api_secret,
                    account_type=BinanceAccountType.USDT_FUTURE,
                    testnet=spec.testnet,
                )
            },
            exec_clients={
                "BINANCE": BinanceExecClientConfig(
                    api_key=api_key,
                    api_secret=api_secret,
                    account_type=BinanceAccountType.USDT_FUTURE,
                    testnet=spec.testnet,
                )
            },
        )
        node = TradingNode(config=node_config)
        print(f"Starting NautilusTrader CEX TradingNode ({spec.trader_id}) for {spec.symbol}...")
        node.build()
        node.run()
    else:
        raise SystemExit(
            f"Runner spec validated for {spec.venue}. Attach native NautilusTrader {spec.venue} "
            "client config in production deployment."
        )


if __name__ == "__main__":
    main()
