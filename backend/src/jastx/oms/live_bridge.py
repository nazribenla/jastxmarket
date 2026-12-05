"""Live NautilusTrader Bridge Registry connecting UnifiedOMS to IBKR & CEX TradingNodes."""

from __future__ import annotations

import os
from dataclasses import asdict, dataclass
from typing import Any

from jastx.ledger.models import ExecutionVenue, utc_now_iso
from jastx.live.cex_runner import build_cex_node_spec
from jastx.live.ibkr_runner import build_ibkr_node_spec


@dataclass
class BridgeSessionStatus:
    venue: str
    mode: str
    connected: bool
    credentials_configured: bool
    runner_command: str
    nautilus_spec: dict[str, Any]
    checked_at: str


class NautilusLiveBridge:
    """Inspects and prepares live/paper NautilusTrader TradingNode bridges for all venues."""

    def __init__(self, paper_mode: bool = True) -> None:
        self.paper_mode = paper_mode

    def get_bridge_status(self, venue: ExecutionVenue, symbol: str | None = None) -> BridgeSessionStatus:
        mode = "PAPER_SANDBOX" if self.paper_mode else "LIVE_PRODUCTION"

        if venue == ExecutionVenue.IBKR:
            sym = (symbol or "AAPL").strip().upper()
            ib_host = os.getenv("JASTX_IBKR_HOST", "127.0.0.1")
            ib_port = int(os.getenv("JASTX_IBKR_PORT", "7497" if self.paper_mode else "7496"))
            spec = asdict(
                build_ibkr_node_spec(
                    symbol=sym,
                    ib_host=ib_host,
                    ib_port=ib_port,
                    paper_mode=self.paper_mode,
                )
            )
            cmd = (
                f"python -m jastx.live.ibkr_runner --symbol {sym} "
                f"--host {ib_host} --port {ib_port}"
                + ("" if self.paper_mode else " --live")
            )
            return BridgeSessionStatus(
                venue=venue.value,
                mode=mode,
                connected=False,
                credentials_configured=bool(os.getenv("JASTX_IBKR_ACCOUNT")),
                runner_command=cmd,
                nautilus_spec=spec,
                checked_at=utc_now_iso(),
            )

        sym = (symbol or "BTCUSDT-PERP").strip().upper()
        cex_spec = build_cex_node_spec(
            venue=venue.value,
            symbol=sym,
            paper_mode=self.paper_mode,
        )
        creds_ok = bool(os.getenv(cex_spec.api_key_env) and os.getenv(cex_spec.api_secret_env))
        cmd = (
            f"python -m jastx.live.cex_runner --venue {venue.value} --symbol {sym}"
            + ("" if self.paper_mode else " --live")
        )
        return BridgeSessionStatus(
            venue=venue.value,
            mode=mode,
            connected=False,
            credentials_configured=creds_ok,
            runner_command=cmd,
            nautilus_spec=asdict(cex_spec),
            checked_at=utc_now_iso(),
        )

    def list_all_bridges(self) -> list[dict[str, Any]]:
        return [
            asdict(self.get_bridge_status(venue))
            for venue in (
                ExecutionVenue.IBKR,
                ExecutionVenue.BINANCE_FUTURES,
                ExecutionVenue.BYBIT_FUTURES,
                ExecutionVenue.OKX_FUTURES,
            )
        ]
