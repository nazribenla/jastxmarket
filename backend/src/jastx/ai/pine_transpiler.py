"""TradingView Pine Script (v4/v5/v6) -> NautilusTrader Strategy Transpiler."""

from __future__ import annotations

import re
from typing import Any

from jastx.engine.backtester import BacktestRequestParams, run_backtest


def _extract_first_int(code: str, patterns: list[str], default: int) -> int:
    for pat in patterns:
        m = re.search(pat, code, re.IGNORECASE)
        if m:
            try:
                return int(float(m.group(1)))
            except Exception:
                pass
    return default


def _extract_first_float(code: str, patterns: list[str], default: float) -> float:
    for pat in patterns:
        m = re.search(pat, code, re.IGNORECASE)
        if m:
            try:
                return float(m.group(1))
            except Exception:
                pass
    return default


def _detect_strategy_name(code: str) -> str:
    m = re.search(r'strategy\s*\(\s*["\']([^"\']+)["\']', code)
    return m.group(1).strip() if m else "CustomPineStrategy"


def transpile_pine_to_nautilus(
    pine_code: str,
    symbol: str = "NVDA",
    start_date: str = "2024-01-01",
    end_date: str = "2025-12-31",
    initial_capital: float = 100_000.0,
    data_source: str = "yahoo",
    execute_backtest: bool = True,
) -> dict[str, Any]:
    """Parse TradingView Pine Script, generate NautilusTrader Python strategy code, and optionally backtest."""
    code = pine_code.strip()
    if not code:
        raise ValueError("Pine Script code cannot be empty.")

    lower = code.lower()
    strategy_name = _detect_strategy_name(code)
    detected_indicators: list[str] = []

    if "supertrend" in lower or "ta.supertrend" in lower:
        detected_indicators.extend(["ta.supertrend", "ta.atr"])
        mapped_id = "supertrend"
        atr_p = _extract_first_int(code, [r"atr\w*\s*=\s*input\.int\(\s*(\d+)", r"supertrend\(\s*[\d.]+\s*,\s*(\d+)"], 10)
        mult = _extract_first_float(code, [r"factor\w*\s*=\s*input\.float\(\s*([\d.]+)", r"mult\w*\s*=\s*input\.float\(\s*([\d.]+)", r"supertrend\(\s*([\d.]+)"], 3.0)
        extracted_params = {"atr_period": atr_p, "multiplier": mult, "allocation_pct": 0.95}
        generated_code = f'''"""Auto-transpiled from TradingView Pine Script: {strategy_name}"""
from nautilus_trader.config import StrategyConfig
from jastx.strategies.supertrend import SuperTrendConfig, SuperTrendStrategy

# Pine Script -> NautilusTrader Rust-Native Engine Mapping
# Detected Indicators: ta.supertrend({mult}, {atr_p}), ta.atr({atr_p})
config = SuperTrendConfig(
    instrument_id="{symbol.upper()}.XNAS",
    bar_type="{symbol.upper()}.XNAS-1-DAY-LAST-EXTERNAL",
    atr_period={atr_p},
    multiplier={mult},
    allocation_pct=0.95,
)
strategy = SuperTrendStrategy(config=config)
'''
    elif ("highest" in lower and "lowest" in lower) or "donchian" in lower or "turtle" in lower:
        detected_indicators.extend(["ta.highest", "ta.lowest", "DonchianChannel"])
        mapped_id = "donchian_turtle"
        entry_p = _extract_first_int(code, [r"entry\w*\s*=\s*input\.int\(\s*(\d+)", r"highest\(\s*high\s*,\s*(\d+)"], 20)
        exit_p = _extract_first_int(code, [r"exit\w*\s*=\s*input\.int\(\s*(\d+)", r"lowest\(\s*low\s*,\s*(\d+)"], 10)
        extracted_params = {"entry_period": entry_p, "exit_period": exit_p, "allocation_pct": 0.95}
        generated_code = f'''"""Auto-transpiled from TradingView Pine Script: {strategy_name}"""
from jastx.strategies.donchian_turtle import DonchianTurtleConfig, DonchianTurtleStrategy

# Pine Script -> NautilusTrader Rust-Native Engine Mapping
# Detected Indicators: ta.highest(high, {entry_p}), ta.lowest(low, {exit_p})
config = DonchianTurtleConfig(
    instrument_id="{symbol.upper()}.XNAS",
    bar_type="{symbol.upper()}.XNAS-1-DAY-LAST-EXTERNAL",
    entry_period={entry_p},
    exit_period={exit_p},
    allocation_pct=0.95,
)
strategy = DonchianTurtleStrategy(config=config)
'''
    elif "ta.bb(" in lower or "bollinger" in lower or "stdev" in lower:
        detected_indicators.extend(["ta.bb", "ta.sma", "ta.stdev"])
        mapped_id = "bollinger_breakout"
        bb_p = _extract_first_int(code, [r"length\w*\s*=\s*input\.int\(\s*(\d+)", r"bb\(\s*close\s*,\s*(\d+)"], 20)
        std_d = _extract_first_float(code, [r"mult\w*\s*=\s*input\.float\(\s*([\d.]+)", r"bb\(\s*close\s*,\s*\d+\s*,\s*([\d.]+)"], 2.0)
        extracted_params = {"bb_period": bb_p, "std_dev": std_d, "allocation_pct": 0.95}
        generated_code = f'''"""Auto-transpiled from TradingView Pine Script: {strategy_name}"""
from jastx.strategies.bollinger_breakout import BollingerBreakoutConfig, BollingerBreakoutStrategy

# Pine Script -> NautilusTrader Rust-Native Engine Mapping
# Detected Indicators: ta.bb(close, {bb_p}, {std_d})
config = BollingerBreakoutConfig(
    instrument_id="{symbol.upper()}.XNAS",
    bar_type="{symbol.upper()}.XNAS-1-DAY-LAST-EXTERNAL",
    bb_period={bb_p},
    std_dev={std_d},
    allocation_pct=0.95,
)
strategy = BollingerBreakoutStrategy(config=config)
'''
    elif ("rsi" in lower and ("200" in lower or "ema" in lower or "rsi-2" in lower or "rsilength" in lower)):
        detected_indicators.extend(["ta.ema", "ta.rsi"])
        mapped_id = "rsi2_connors"
        ema_p = _extract_first_int(code, [r"malength\s*=\s*input\.int\(\s*(\d+)", r"ema\(\s*close\s*,\s*(\d+)"], 100)
        rsi_p = _extract_first_int(code, [r"rsilength\s*=\s*input\.int\(\s*(\d+)", r"rsi\(\s*close\s*,\s*(\d+)"], 2)
        rsi_lvl = _extract_first_float(code, [r"rsilevel\s*=\s*input\.(?:int|float)\(\s*([\d.]+)"], 15.0)
        extracted_params = {
            "trend_ema_period": ema_p,
            "rsi_period": rsi_p,
            "rsi_entry_level": rsi_lvl,
            "allocation_pct": 0.95,
        }
        generated_code = f'''"""Auto-transpiled from TradingView Pine Script: {strategy_name}"""
from jastx.strategies.rsi2_connors import Rsi2ConnorsConfig, Rsi2ConnorsStrategy

# Pine Script -> NautilusTrader Rust-Native Engine Mapping
# Detected Indicators: ta.ema(close, {ema_p}), ta.rsi(close, {rsi_p}) < {rsi_lvl}
config = Rsi2ConnorsConfig(
    instrument_id="{symbol.upper()}.XNAS",
    bar_type="{symbol.upper()}.XNAS-1-DAY-LAST-EXTERNAL",
    trend_ema_period={ema_p},
    rsi_period={rsi_p},
    rsi_entry_level={rsi_lvl},
    allocation_pct=0.95,
)
strategy = Rsi2ConnorsStrategy(config=config)
'''
    elif "macd" in lower:
        detected_indicators.extend(["ta.macd", "ta.ema"])
        mapped_id = "macd_momentum"
        fast_p = _extract_first_int(code, [r"fast\w*\s*=\s*input\.int\(\s*(\d+)"], 12)
        slow_p = _extract_first_int(code, [r"slow\w*\s*=\s*input\.int\(\s*(\d+)"], 26)
        sig_p = _extract_first_int(code, [r"signal\w*\s*=\s*input\.int\(\s*(\d+)"], 9)
        extracted_params = {"fast_period": fast_p, "slow_period": slow_p, "signal_period": sig_p, "allocation_pct": 0.95}
        generated_code = f'''"""Auto-transpiled from TradingView Pine Script: {strategy_name}"""
from jastx.strategies.macd_momentum import MacdMomentumConfig, MacdMomentumStrategy

# Pine Script -> NautilusTrader Rust-Native Engine Mapping
# Detected Indicators: ta.macd(close, {fast_p}, {slow_p}, {sig_p})
config = MacdMomentumConfig(
    instrument_id="{symbol.upper()}.XNAS",
    bar_type="{symbol.upper()}.XNAS-1-DAY-LAST-EXTERNAL",
    fast_period={fast_p},
    slow_period={slow_p},
    signal_period={sig_p},
    allocation_pct=0.95,
)
strategy = MacdMomentumStrategy(config=config)
'''
    else:
        detected_indicators.extend(["ta.ema", "ta.crossover"])
        mapped_id = "ema_cross"
        fast_p = _extract_first_int(code, [r"fast\w*\s*=\s*input\.int\(\s*(\d+)"], 10)
        slow_p = _extract_first_int(code, [r"slow\w*\s*=\s*input\.int\(\s*(\d+)"], 30)
        if fast_p >= slow_p:
            fast_p, slow_p = 10, 30
        extracted_params = {"fast_ema_period": fast_p, "slow_ema_period": slow_p, "allocation_pct": 0.95}
        generated_code = f'''"""Auto-transpiled from TradingView Pine Script: {strategy_name}"""
from jastx.strategies.ema_cross import EmaCrossConfig, EmaCrossStrategy

# Pine Script -> NautilusTrader Rust-Native Engine Mapping
# Detected Indicators: ta.ema(close, {fast_p}), ta.ema(close, {slow_p})
config = EmaCrossConfig(
    instrument_id="{symbol.upper()}.XNAS",
    bar_type="{symbol.upper()}.XNAS-1-DAY-LAST-EXTERNAL",
    fast_ema_period={fast_p},
    slow_ema_period={slow_p},
    allocation_pct=0.95,
)
strategy = EmaCrossStrategy(config=config)
'''

    backtest_result = None
    if execute_backtest:
        backtest_result = run_backtest(
            BacktestRequestParams(
                symbol=symbol,
                strategy_id=mapped_id,
                start_date=start_date,
                end_date=end_date,
                initial_capital=initial_capital,
                params=extracted_params,
                data_source=data_source,
            )
        )

    return {
        "strategy_name": strategy_name,
        "mapped_strategy_id": mapped_id,
        "detected_indicators": detected_indicators,
        "extracted_params": extracted_params,
        "nautilus_python_code": generated_code,
        "backtest": backtest_result,
    }
