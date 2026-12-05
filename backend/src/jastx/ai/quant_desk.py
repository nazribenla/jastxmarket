"""4-Agent Risk-Aware AI Quant Desk & US Equity Technical Signal Screener."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import numpy as np
import pandas as pd

from jastx.ai.analyst import analyze_backtest_result
from jastx.ai.regime import get_market_regime
from jastx.data.yahoo import POPULAR_US_SYMBOLS, fetch_equity_ohlcv, generate_synthetic_ohlcv
from jastx.engine.backtester import BacktestRequestParams, run_backtest


def _compute_rsi(series: pd.Series, period: int) -> float:
    delta = series.diff()
    gain = delta.clip(lower=0.0).ewm(alpha=1.0 / period, adjust=False).mean()
    loss = (-delta.clip(upper=0.0)).ewm(alpha=1.0 / period, adjust=False).mean()
    rs = gain / loss.replace(0, np.nan)
    rsi = 100.0 - (100.0 / (1.0 + rs))
    val = rsi.iloc[-1]
    return round(float(val), 1) if pd.notna(val) else 50.0


def _parse_nl_intent(prompt: str, regime_scalar: float) -> tuple[str, dict[str, Any], str]:
    """Translate natural-language strategy intent into concrete NautilusTrader strategy & parameters."""
    p = prompt.lower()
    alloc = round(min(0.95, max(0.40, 0.95 * regime_scalar)), 2)

    if any(k in p for k in ("supertrend", "atr", "trailing")):
        return (
            "supertrend",
            {"atr_period": 10, "multiplier": 3.0, "allocation_pct": alloc},
            "Selected ATR SuperTrend strategy with dynamic volatility trailing stops.",
        )
    if any(k in p for k in ("turtle", "donchian", "channel")):
        return (
            "donchian_turtle",
            {"entry_period": 20, "exit_period": 10, "allocation_pct": alloc},
            "Selected Donchian Turtle 20/10 channel breakout strategy.",
        )
    if any(k in p for k in ("bollinger", "squeeze", "volatility breakout")):
        return (
            "bollinger_breakout",
            {"bb_period": 20, "std_dev": 2.0, "allocation_pct": alloc},
            "Selected Bollinger Bands volatility expansion breakout strategy.",
        )
    if any(k in p for k in ("rsi-2", "rsi2", "connors", "pullback", "dip")):
        return (
            "rsi2_connors",
            {"trend_ema_period": 100, "rsi_period": 2, "rsi_entry_level": 15.0, "allocation_pct": alloc},
            "Selected Connors RSI-2 + EMA trend-filtered pullback strategy for high win-rate dip entries.",
        )
    if any(k in p for k in ("macd", "momentum", "swing")):
        return (
            "macd_momentum",
            {"fast_period": 12, "slow_period": 26, "signal_period": 9, "allocation_pct": alloc},
            "Selected MACD Momentum Crossover to capture medium-term directional swings.",
        )
    if any(k in p for k in ("low drawdown", "defensive", "conservative", "risk-controlled")):
        return (
            "ema_cross",
            {"fast_ema_period": 15, "slow_ema_period": 50, "allocation_pct": round(min(0.65, alloc), 2)},
            "Selected slower EMA(15/50) trend filter with reduced capital allocation to cap drawdown.",
        )
    if any(k in p for k in ("reversion", "mean-reversion", "rsi")):
        return (
            "rsi_reversion",
            {"rsi_period": 14, "oversold": 32.0, "overbought": 68.0, "allocation_pct": alloc},
            "Selected RSI(14) Mean Reversion tailored for range-bound mean-reverting setups.",
        )
    return (
        "ema_cross",
        {"fast_ema_period": 10, "slow_ema_period": 30, "allocation_pct": alloc},
        "Selected adaptive EMA(10/30) Trend Crossover calibrated with macro regime position sizing.",
    )


def run_multi_agent_desk(
    symbol: str,
    prompt: str = "Design a risk-aware trend strategy",
    start_date: str = "2024-01-01",
    end_date: str = "2025-12-31",
    initial_capital: float = 100_000.0,
    data_source: str = "yahoo",
) -> dict[str, Any]:
    """Run a 4-Agent Wall Street Investment Committee analysis + live NautilusTrader backtest."""
    sym = symbol.strip().upper()
    regime = get_market_regime(use_live=(data_source == "yahoo"))
    strategy_id, params, architect_rationale = _parse_nl_intent(prompt, regime["position_scalar"])

    # Execute actual NautilusTrader backtest with the AI-selected configuration
    bt = run_backtest(
        BacktestRequestParams(
            symbol=sym,
            strategy_id=strategy_id,
            start_date=start_date,
            end_date=end_date,
            initial_capital=initial_capital,
            params=params,
            data_source=data_source,
        )
    )
    m = bt["metrics"]
    tel = bt["telemetry"]
    ai_attr = analyze_backtest_result(symbol=sym, strategy_id=strategy_id, metrics=m)

    # Compute latest technical snapshot from equity curve close prices
    closes = pd.Series([pt["close"] for pt in bt["equity_curve"]], dtype=float)
    last_close = float(closes.iloc[-1])
    ema50 = float(closes.ewm(span=min(50, len(closes)), adjust=False).mean().iloc[-1])
    ema200 = float(closes.ewm(span=min(200, len(closes)), adjust=False).mean().iloc[-1])
    rsi2 = _compute_rsi(closes, 2)
    rsi14 = _compute_rsi(closes, 14)

    # Agent 1: Macro Regime Sentinel
    macro_score = 80 if regime["regime"] == "RISK_ON" else (55 if regime["regime"] == "CAUTIOUS" else 30)
    macro_stance = "BULLISH" if regime["regime"] == "RISK_ON" else ("NEUTRAL" if regime["regime"] == "CAUTIOUS" else "DEFENSIVE")

    # Agent 2: Technical & RSI-2 Scanner
    above_200 = last_close >= ema200
    above_50 = last_close >= ema50
    if above_200 and rsi2 <= 20:
        tech_stance, tech_score = "BULLISH", 86
        tech_msg = f"{sym} is in a structural uptrend (Close ${last_close:.2f} > EMA200 ${ema200:.2f}) with short-term RSI(2)={rsi2} pullback setup."
    elif above_200 and above_50:
        tech_stance, tech_score = "BULLISH", 74
        tech_msg = f"{sym} trades above both EMA50 (${ema50:.2f}) and EMA200 (${ema200:.2f}); RSI(14)={rsi14} shows healthy momentum."
    elif not above_200:
        tech_stance, tech_score = "BEARISH", 35
        tech_msg = f"{sym} trades below EMA200 (${ema200:.2f}); trend filter advises patience or tighter risk limits."
    else:
        tech_stance, tech_score = "NEUTRAL", 55
        tech_msg = f"{sym} is consolidating between EMA50 (${ema50:.2f}) and EMA200 (${ema200:.2f}); RSI(14)={rsi14}."

    # Agent 3: GS-Style Chief Risk Officer
    sharpe = m["sharpe_ratio"]
    max_dd = m["max_drawdown_pct"]
    var95 = m["var_95_pct"]
    cvar95 = m["cvar_95_pct"]
    kelly = m["kelly_fraction_pct"]
    if sharpe >= 1.0 and abs(max_dd) <= 18.0:
        risk_stance, risk_score = "APPROVED", 82
    elif abs(max_dd) <= 28.0:
        risk_stance, risk_score = "CAUTIOUS", 60
    else:
        risk_stance, risk_score = "VETO_RISK", 32
    risk_msg = (
        f"1-Day VaR(95%): {var95}% | CVaR: {cvar95}% | Sortino: {m['sortino_ratio']} | "
        f"Max DD: {max_dd}% | Half-Kelly Sizing: {kelly}%. Cash floor locked at {regime['cash_floor_pct']}%."
    )

    # Agent 4: AI Strategy Architect
    strat_score = min(92, max(25, int(55 + sharpe * 20)))
    strat_stance = "BUY" if m["total_return_pct"] > 0 and sharpe >= 0.7 else "HOLD"
    strat_msg = (
        f"{architect_rationale} NautilusTrader Rust backtest ({tel['engine_runtime_ms']}ms, {tel['lookahead_audit']}): "
        f"{m['total_return_pct']:+.2f}% return (Sharpe {sharpe:.2f})."
    )

    consensus_score = int(round(macro_score * 0.2 + tech_score * 0.25 + risk_score * 0.3 + strat_score * 0.25))
    if consensus_score >= 75:
        verdict = "STRONG BUY"
    elif consensus_score >= 60:
        verdict = "ACCUMULATE"
    elif consensus_score >= 45:
        verdict = "HOLD / WATCH"
    else:
        verdict = "DEFENSIVE / REDUCE"

    return {
        "symbol": sym,
        "prompt": prompt,
        "verdict": verdict,
        "consensus_score": consensus_score,
        "selected_strategy_id": strategy_id,
        "selected_params": params,
        "regime": regime,
        "agents": [
            {
                "role": "Macro Regime Sentinel",
                "badge": "MACRO",
                "stance": macro_stance,
                "score": macro_score,
                "message": f"VIX={regime['vix']} · SPY {'above' if regime['spy_above_ema200'] else 'below'} EMA200. {regime['summary']}",
            },
            {
                "role": "Technical & RSI-2 Scanner",
                "badge": "TECH",
                "stance": tech_stance,
                "score": tech_score,
                "message": tech_msg,
            },
            {
                "role": "GS Chief Risk Officer",
                "badge": "RISK",
                "stance": risk_stance,
                "score": risk_score,
                "message": risk_msg,
            },
            {
                "role": "AI Strategy Architect",
                "badge": "QUANT",
                "stance": strat_stance,
                "score": strat_score,
                "message": strat_msg,
            },
        ],
        "attribution": ai_attr,
        "backtest": bt,
    }


def scan_market_signals(data_source: str = "yahoo") -> dict[str, Any]:
    """Scan popular US equities & ETFs for today's RSI-2, trend, and momentum signals."""
    end_dt = datetime.now(timezone.utc).date()
    start_dt = end_dt - timedelta(days=365)
    start_str, end_str = start_dt.isoformat(), end_dt.isoformat()

    signals: list[dict[str, Any]] = []
    for item in POPULAR_US_SYMBOLS[:8]:
        sym = item["symbol"]
        try:
            df = (
                generate_synthetic_ohlcv(sym, start_str, end_str, seed=abs(hash(sym)) % 1000)
                if data_source == "synthetic"
                else fetch_equity_ohlcv(sym, start_str, end_str, use_cache=True)
            )
            if len(df) < 30:
                continue
            closes = df["close"]
            last = float(closes.iloc[-1])
            prev = float(closes.iloc[-2])
            chg_pct = ((last - prev) / prev) * 100.0 if prev else 0.0
            ema200 = float(closes.ewm(span=min(200, len(closes)), adjust=False).mean().iloc[-1])
            rsi2 = _compute_rsi(closes, 2)
            rsi14 = _compute_rsi(closes, 14)

            if last > ema200 and rsi2 <= 18.0:
                signal, score = "RSI-2 DIP BUY", 88
            elif last > ema200 and rsi14 >= 72.0:
                signal, score = "OVERBOUGHT", 42
            elif last > ema200:
                signal, score = "TREND BULLISH", 72
            else:
                signal, score = "BELOW EMA200", 35

            signals.append(
                {
                    "symbol": sym,
                    "name": item["name"],
                    "price": round(last, 2),
                    "change_pct": round(chg_pct, 2),
                    "rsi2": rsi2,
                    "rsi14": rsi14,
                    "above_ema200": last >= ema200,
                    "signal": signal,
                    "confidence": score,
                }
            )
        except Exception:
            continue

    signals.sort(key=lambda x: x["confidence"], reverse=True)
    return {"scanned": len(signals), "signals": signals}
