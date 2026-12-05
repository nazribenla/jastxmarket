"""AI Quant Analyst — LLM-powered backtest attribution with deterministic quant fallback."""

from __future__ import annotations

from typing import Any

import requests

from jastx.config import settings


def _deterministic_analysis(
    symbol: str,
    strategy_id: str,
    metrics: dict[str, Any],
) -> dict[str, Any]:
    total_ret = float(metrics.get("total_return_pct", 0.0))
    bh_ret = float(metrics.get("benchmark_return_pct", 0.0))
    alpha = round(total_ret - bh_ret, 2)
    sharpe = float(metrics.get("sharpe_ratio", 0.0))
    max_dd = float(metrics.get("max_drawdown_pct", 0.0))
    win_rate = float(metrics.get("win_rate_pct", 0.0))
    orders = int(metrics.get("total_orders", 0))

    if sharpe >= 1.5 and max_dd > -15:
        grade = "A"
    elif sharpe >= 1.0 and total_ret > 0:
        grade = "B+"
    elif total_ret > 0:
        grade = "B"
    elif total_ret > -10:
        grade = "C"
    else:
        grade = "D"

    strengths: list[str] = []
    risks: list[str] = []
    recommendations: list[str] = []

    if alpha > 0:
        strengths.append(f"Outperformed Buy & Hold benchmark by +{alpha}% excess return on {symbol}.")
    else:
        risks.append(f"Trailed Buy & Hold by {alpha}% — trend/entry lag reduced upside capture.")

    if sharpe >= 1.0:
        strengths.append(f"Strong risk-adjusted return profile (Sharpe Ratio {sharpe:.2f}).")
    else:
        risks.append(f"Sub-optimal risk-adjusted efficiency (Sharpe Ratio {sharpe:.2f} < 1.0).")

    if abs(max_dd) <= 15.0:
        strengths.append(f"Well-contained peak-to-trough drawdown ({max_dd:.2f}%).")
    else:
        risks.append(f"Elevated drawdown exposure ({max_dd:.2f}%) requires tighter risk controls.")

    if orders < 4:
        recommendations.append("Low trade count increases statistical noise; test a wider date range or faster lookback.")
    elif orders > 60:
        recommendations.append("High turnover may erode live net returns via slippage; consider widening signal thresholds.")

    if strategy_id == "ema_cross":
        recommendations.append("Run Grid Optimize to balance fast/slow EMA lag, or add a 200-day regime filter.")
    elif strategy_id == "rsi_reversion":
        recommendations.append("Combine RSI entries with an uptrend filter to avoid catching falling knives in bear regimes.")
    elif strategy_id == "macd_momentum":
        recommendations.append("Test MACD signal smoothing (7 vs 12) and validate across a Multi-Asset Portfolio basket.")

    if abs(max_dd) > 15.0:
        recommendations.append("Consider reducing capital allocation_pct to 0.70–0.80 or adding an ATR trailing stop.")

    summary = (
        f"[{grade}] {strategy_id} on {symbol} delivered {total_ret:+.2f}% total return "
        f"(Sharpe {sharpe:.2f}, Max Drawdown {max_dd:.2f}%, Win Rate {win_rate:.1f}% across {orders} orders)."
    )

    return {
        "provider": "jastx-quant-engine",
        "grade": grade,
        "alpha_pct": alpha,
        "summary": summary,
        "strengths": strengths,
        "risks": risks,
        "recommendations": recommendations,
    }


def analyze_backtest_result(
    symbol: str,
    strategy_id: str,
    metrics: dict[str, Any],
) -> dict[str, Any]:
    """Generate structured backtest attribution using optional LLM API or deterministic quant engine."""
    base = _deterministic_analysis(symbol=symbol, strategy_id=strategy_id, metrics=metrics)

    if settings.openai_api_key:
        try:
            prompt = (
                f"You are a senior quantitative portfolio manager. Give a concise 2-sentence institutional "
                f"assessment of this NautilusTrader backtest on {symbol} using {strategy_id}: {metrics}"
            )
            res = requests.post(
                f"{settings.openai_base_url.rstrip('/')}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.openai_model,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.2,
                    "max_tokens": 180,
                },
                timeout=12,
            )
            if res.ok:
                content = res.json()["choices"][0]["message"]["content"].strip()
                if content:
                    base["provider"] = f"llm:{settings.openai_model}"
                    base["summary"] = content
        except Exception:
            pass

    return base
