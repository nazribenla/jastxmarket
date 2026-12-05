"""Goldman-style Institutional Risk Engine (VaR, CVaR, Sortino, Calmar, Kelly, Monthly Heatmap)."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
import pandas as pd


def _safe(val: Any, default: float = 0.0) -> float:
    try:
        f = float(val)
        return default if (math.isnan(f) or math.isinf(f)) else f
    except Exception:
        return default


def compute_institutional_risk(
    equity_curve: list[dict[str, Any]],
    cagr_pct: float,
    max_drawdown_pct: float,
    win_rate_pct: float,
) -> dict[str, Any]:
    """Compute institutional risk analytics & monthly return heatmap from daily equity series."""
    if len(equity_curve) < 5:
        return {
            "var_95_pct": 0.0,
            "cvar_95_pct": 0.0,
            "sortino_ratio": 0.0,
            "calmar_ratio": 0.0,
            "annual_volatility_pct": 0.0,
            "kelly_fraction_pct": 0.0,
            "monthly_returns": [],
        }

    df = pd.DataFrame(equity_curve)
    df["dt"] = pd.to_datetime(df["date"])
    df = df.sort_values("dt").set_index("dt")
    rets = df["equity"].pct_change().dropna()

    if len(rets) < 2:
        return {
            "var_95_pct": 0.0,
            "cvar_95_pct": 0.0,
            "sortino_ratio": 0.0,
            "calmar_ratio": 0.0,
            "annual_volatility_pct": 0.0,
            "kelly_fraction_pct": 0.0,
            "monthly_returns": [],
        }

    # Historical 1-day VaR & CVaR at 95% confidence
    var_95 = float(np.percentile(rets, 5)) * 100.0
    tail = rets[rets <= np.percentile(rets, 5)]
    cvar_95 = float(tail.mean()) * 100.0 if len(tail) > 0 else var_95

    # Annualized volatility & Sortino ratio
    ann_vol = float(rets.std() * np.sqrt(252)) * 100.0
    downside = rets[rets < 0]
    downside_std = float(downside.std()) if len(downside) > 1 else 0.0
    sortino = float((rets.mean() / downside_std) * np.sqrt(252)) if downside_std > 0 else 0.0

    # Calmar ratio
    calmar = (cagr_pct / abs(max_drawdown_pct)) if abs(max_drawdown_pct) > 0.01 else 0.0

    # Half-Kelly optimal sizing estimate from daily win/loss payoff ratio
    pos = rets[rets > 0]
    neg = rets[rets < 0]
    if len(pos) > 0 and len(neg) > 0:
        p = len(pos) / len(rets)
        payoff = float(pos.mean() / abs(neg.mean()))
        kelly = (p - (1.0 - p) / payoff) if payoff > 0 else 0.0
        half_kelly_pct = max(0.0, min(100.0, (kelly * 0.5) * 100.0))
    else:
        half_kelly_pct = max(0.0, min(50.0, win_rate_pct * 0.5))

    # Monthly return heatmap matrix
    monthly_eq = df["equity"].resample("ME").last().dropna()
    monthly_rets = monthly_eq.pct_change().dropna()
    heatmap: list[dict[str, Any]] = []
    for ts, val in monthly_rets.items():
        heatmap.append(
            {
                "year": int(ts.year),
                "month": int(ts.month),
                "label": ts.strftime("%Y-%m"),
                "return_pct": round(_safe(val * 100.0), 2),
            }
        )

    return {
        "var_95_pct": round(_safe(var_95), 2),
        "cvar_95_pct": round(_safe(cvar_95), 2),
        "sortino_ratio": round(_safe(sortino), 2),
        "calmar_ratio": round(_safe(calmar), 2),
        "annual_volatility_pct": round(_safe(ann_vol), 2),
        "kelly_fraction_pct": round(_safe(half_kelly_pct), 1),
        "monthly_returns": heatmap,
    }
