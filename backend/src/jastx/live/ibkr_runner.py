"""Interactive Brokers (IBKR) Paper & Live Trading Runner for NautilusTrader.

Usage (dry-run config verification without TWS/IB Gateway):
    python -m jastx.live.ibkr_runner --symbol AAPL --strategy ema_cross --dry-run

Usage (paper trading against local IB Gateway on port 4002 / TWS on port 7497):
    python -m jastx.live.ibkr_runner --symbol AAPL --strategy ema_cross --host 127.0.0.1 --port 7497
"""

from __future__ import annotations

import argparse
import json
from dataclasses import asdict, dataclass


@dataclass
class IbkrRiskGuardrails:
    paper_mode: bool = True
    max_order_notional_usd: float = 25_000.0
    max_position_shares: int = 500
    daily_loss_limit_usd: float = 2_000.0


@dataclass
class IbkrNodeSpec:
    trader_id: str
    symbol: str
    exchange: str
    strategy_id: str
    ib_host: str
    ib_port: int
    ib_client_id: int
    guardrails: IbkrRiskGuardrails


def build_ibkr_node_spec(
    symbol: str,
    strategy_id: str = "ema_cross",
    ib_host: str = "127.0.0.1",
    ib_port: int = 7497,
    ib_client_id: int = 1,
    paper_mode: bool = True,
) -> IbkrNodeSpec:
    """Construct a validated Interactive Brokers NautilusTrader TradingNode specification."""
    if not paper_mode and ib_port in (7497, 4002):
        raise ValueError("Port 7497/4002 are IBKR Paper Trading ports; set paper_mode=True.")
    if paper_mode and ib_port in (7496, 4001):
        raise ValueError("Refusing to connect to IBKR Live port (7496/4001) while paper_mode=True.")

    return IbkrNodeSpec(
        trader_id="JASTX-IBKR-PAPER" if paper_mode else "JASTX-IBKR-LIVE",
        symbol=symbol.strip().upper(),
        exchange="SMART",
        strategy_id=strategy_id,
        ib_host=ib_host,
        ib_port=ib_port,
        ib_client_id=ib_client_id,
        guardrails=IbkrRiskGuardrails(paper_mode=paper_mode),
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="JASTX Market IBKR TradingNode Runner")
    parser.add_argument("--symbol", default="AAPL", help="US Equity/ETF ticker (e.g. AAPL, SPY)")
    parser.add_argument(
        "--strategy",
        default="ema_cross",
        choices=["ema_cross", "rsi_reversion", "macd_momentum"],
    )
    parser.add_argument("--host", default="127.0.0.1", help="IB Gateway / TWS host")
    parser.add_argument("--port", type=int, default=7497, help="7497=TWS Paper, 4002=Gateway Paper")
    parser.add_argument("--client-id", type=int, default=1)
    parser.add_argument("--live", action="store_true", help="Enable live trading (requires live port)")
    parser.add_argument("--dry-run", action="store_true", help="Print validated node config and exit")
    args = parser.parse_args()

    spec = build_ibkr_node_spec(
        symbol=args.symbol,
        strategy_id=args.strategy,
        ib_host=args.host,
        ib_port=args.port,
        ib_client_id=args.client_id,
        paper_mode=not args.live,
    )

    if args.dry_run:
        print(json.dumps(asdict(spec), indent=2))
        return

    try:
        from nautilus_trader.adapters.interactive_brokers.config import (
            InteractiveBrokersDataClientConfig,
            InteractiveBrokersExecClientConfig,
        )
        from nautilus_trader.config import TradingNodeConfig
        from nautilus_trader.live.node import TradingNode
    except ImportError as exc:
        raise SystemExit(
            "IBKR adapter dependencies are not installed. Install with: uv pip install 'nautilus_trader[ib]'"
        ) from exc

    node_config = TradingNodeConfig(
        trader_id=spec.trader_id,
        data_clients={
            "IB": InteractiveBrokersDataClientConfig(
                ibg_host=spec.ib_host,
                ibg_port=spec.ib_port,
                ibg_client_id=spec.ib_client_id,
            )
        },
        exec_clients={
            "IB": InteractiveBrokersExecClientConfig(
                ibg_host=spec.ib_host,
                ibg_port=spec.ib_port,
                ibg_client_id=spec.ib_client_id + 1,
            )
        },
    )
    node = TradingNode(config=node_config)
    print(f"Starting NautilusTrader TradingNode ({spec.trader_id}) for {spec.symbol}...")
    node.build()
    node.run()


if __name__ == "__main__":
    main()
