"""Multi-symbol portfolio backtesting orchestrator powered by NautilusTrader."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
import pandas as pd

from jastx.engine.backtester import BacktestRequestParams, run_backtest


def _safe_float(val: Any, default: float = 0.0) -> float:
    try:
        f = float(val)
        return default if (math.isnan(f) or math.isinf(f)) else f
    except Exception:
        return default


def run_portfolio_backtest(
    symbols: list[str],
    strategy_id: str,
    start_date: str,
    end_date: str,
    initial_capital: float = 100_000.0,
    params: dict[str, Any] | None = None,
    data_source: str = "yahoo",
) -> dict[str, Any]:
    """Execute an equal-weight multi-symbol portfolio backtest on NautilusTrader."""
    cleaned = list(dict.fromkeys(s.strip().upper() for s in symbols if s.strip()))
    if len(cleaned) < 2:
        raise ValueError("Portfolio backtest requires at least 2 distinct symbols.")
    if len(cleaned) > 10:
        raise ValueError("Portfolio backtest supports at most 10 symbols per run.")

    per_symbol_capital = initial_capital / len(cleaned)
    per_symbol_results: list[dict[str, Any]] = []
    equity_frames: list[pd.Series] = []
    benchmark_frames: list[pd.Series] = []

    for sym in cleaned:
        res = run_backtest(
            BacktestRequestParams(
                symbol=sym,
                strategy_id=strategy_id,
                start_date=start_date,
                end_date=end_date,
                initial_capital=per_symbol_capital,
                params=params,
                data_source=data_source,
            )
        )
        m = res["metrics"]
        per_symbol_results.append(
            {
                "symbol": sym,
                "allocated_capital": round(per_symbol_capital, 2),
                "final_equity": m["final_equity"],
                "pnl": round(m["final_equity"] - per_symbol_capital, 2),
                "total_return_pct": m["total_return_pct"],
                "sharpe_ratio": m["sharpe_ratio"],
                "max_drawdown_pct": m["max_drawdown_pct"],
                "win_rate_pct": m["win_rate_pct"],
                "total_orders": m["total_orders"],
            }
        )

        curve_df = pd.DataFrame(res["equity_curve"]).set_index("date")
        equity_frames.append(curve_df["equity"].rename(sym))
        benchmark_frames.append(curve_df["benchmark"].rename(sym))

    # Align dates across all symbols (forward-fill missing holidays if any)
    eq_df = pd.concat(equity_frames, axis=1).sort_index().ffill().bfill()
    bh_df = pd.concat(benchmark_frames, axis=1).sort_index().ffill().bfill()

    total_eq = eq_df.sum(axis=1)
    total_bh = bh_df.sum(axis=1)

    peak = initial_capital
    equity_curve: list[dict[str, Any]] = []
    for dt in total_eq.index:
        eq = _safe_float(total_eq.loc[dt], initial_capital)
        bh = _safe_float(total_bh.loc[dt], initial_capital)
        peak = max(peak, eq)
        dd_pct = ((eq - peak) / peak) * 100.0 if peak > 0 else 0.0
        equity_curve.append(
            {
                "date": str(dt),
                "equity": round(eq, 2),
                "benchmark": round(bh, 2),
                "drawdown_pct": round(dd_pct, 2),
            }
        )

    final_equity = float(total_eq.iloc[-1])
    bh_final = float(total_bh.iloc[-1])
    total_return_pct = ((final_equity - initial_capital) / initial_capital) * 100.0
    benchmark_return_pct = ((bh_final - initial_capital) / initial_capital) * 100.0

    daily_returns = total_eq.pct_change().dropna()
    sharpe_ratio = (
        float((daily_returns.mean() / daily_returns.std()) * np.sqrt(252))
        if len(daily_returns) > 1 and daily_returns.std() > 0
        else 0.0
    )

    years = max(len(total_eq), 1) / 252.0
    cagr_pct = (
        ((final_equity / initial_capital) ** (1.0 / years) - 1.0) * 100.0
        if years > 0 and final_equity > 0
        else 0.0
    )
    max_drawdown_pct = min((pt["drawdown_pct"] for pt in equity_curve), default=0.0)

    return {
        "engine": "NautilusTrader",
        "strategy_id": strategy_id,
        "symbols": cleaned,
        "start_date": equity_curve[0]["date"],
        "end_date": equity_curve[-1]["date"],
        "metrics": {
            "initial_capital": round(initial_capital, 2),
            "final_equity": round(final_equity, 2),
            "total_return_pct": round(_safe_float(total_return_pct), 2),
            "benchmark_return_pct": round(_safe_float(benchmark_return_pct), 2),
            "cagr_pct": round(_safe_float(cagr_pct), 2),
            "sharpe_ratio": round(_safe_float(sharpe_ratio), 2),
            "max_drawdown_pct": round(_safe_float(max_drawdown_pct), 2),
            "total_orders": sum(r["total_orders"] for r in per_symbol_results),
        },
        "allocations": per_symbol_results,
        "equity_curve": equity_curve,
    }
