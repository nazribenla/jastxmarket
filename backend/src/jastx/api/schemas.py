"""Pydantic request and response schemas for JASTX Market API."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


StrategyLiteral = Literal[
    "ema_cross",
    "rsi_reversion",
    "macd_momentum",
    "rsi2_connors",
    "supertrend",
    "donchian_turtle",
    "bollinger_breakout",
]


class BacktestRunRequest(BaseModel):
    symbol: str = Field(default="AAPL", min_length=1, max_length=12, description="US equity or ETF ticker")
    strategy_id: StrategyLiteral = Field(default="ema_cross")
    start_date: str = Field(default="2024-01-01", pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(default="2025-12-31", pattern=r"^\d{4}-\d{2}-\d{2}$")
    initial_capital: float = Field(default=100_000.0, gt=0, le=100_000_000)
    params: dict[str, Any] = Field(default_factory=dict)
    data_source: Literal["yahoo", "synthetic"] = Field(default="yahoo")


class BacktestMetrics(BaseModel):
    initial_capital: float
    final_equity: float
    total_return_pct: float
    benchmark_return_pct: float
    cagr_pct: float
    sharpe_ratio: float
    max_drawdown_pct: float
    win_rate_pct: float
    total_orders: int
    closed_positions: int
    var_95_pct: float = 0.0
    cvar_95_pct: float = 0.0
    sortino_ratio: float = 0.0
    calmar_ratio: float = 0.0
    annual_volatility_pct: float = 0.0
    kelly_fraction_pct: float = 0.0


class EquityPoint(BaseModel):
    date: str
    equity: float
    benchmark: float
    drawdown_pct: float
    close: float


class TradeRecord(BaseModel):
    date: str
    side: str
    quantity: float
    price: float
    status: str


class MonthlyReturnCell(BaseModel):
    year: int
    month: int
    label: str
    return_pct: float


class AiDeskRequest(BaseModel):
    symbol: str = Field(default="NVDA", min_length=1, max_length=12)
    prompt: str = Field(default="Design a risk-aware trend pullback strategy", max_length=500)
    start_date: str = Field(default="2024-01-01", pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(default="2025-12-31", pattern=r"^\d{4}-\d{2}-\d{2}$")
    initial_capital: float = Field(default=100_000.0, gt=0, le=100_000_000)
    data_source: Literal["yahoo", "synthetic"] = Field(default="yahoo")


class BacktestRunResponse(BaseModel):
    engine: str
    symbol: str
    venue: str
    strategy_id: str
    start_date: str
    end_date: str
    bars_processed: int
    telemetry: dict[str, Any] = Field(default_factory=dict)
    metrics: BacktestMetrics
    monthly_returns: list[MonthlyReturnCell] = Field(default_factory=list)
    equity_curve: list[EquityPoint]
    trades: list[TradeRecord]


class OptimizeRequest(BaseModel):
    symbol: str = Field(default="AAPL", min_length=1, max_length=12)
    strategy_id: StrategyLiteral = Field(default="ema_cross")
    start_date: str = Field(default="2024-01-01", pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(default="2025-12-31", pattern=r"^\d{4}-\d{2}-\d{2}$")
    initial_capital: float = Field(default=100_000.0, gt=0, le=100_000_000)
    data_source: Literal["yahoo", "synthetic"] = Field(default="yahoo")
    sort_by: Literal["sharpe_ratio", "total_return_pct", "cagr_pct"] = Field(default="sharpe_ratio")


class OptimizationEntry(BaseModel):
    params: dict[str, Any]
    total_return_pct: float
    cagr_pct: float
    sharpe_ratio: float
    max_drawdown_pct: float
    win_rate_pct: float
    total_orders: int
    final_equity: float


class OptimizeResponse(BaseModel):
    engine: str
    symbol: str
    strategy_id: str
    evaluated_sets: int
    sort_by: str
    results: list[OptimizationEntry]


class PortfolioBacktestRequest(BaseModel):
    symbols: list[str] = Field(default=["AAPL", "NVDA", "MSFT", "SPY"], min_length=2, max_length=10)
    strategy_id: StrategyLiteral = Field(default="ema_cross")
    start_date: str = Field(default="2024-01-01", pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(default="2025-12-31", pattern=r"^\d{4}-\d{2}-\d{2}$")
    initial_capital: float = Field(default=100_000.0, gt=0, le=100_000_000)
    params: dict[str, Any] = Field(default_factory=dict)
    data_source: Literal["yahoo", "synthetic"] = Field(default="yahoo")


class SymbolAllocationResult(BaseModel):
    symbol: str
    allocated_capital: float
    final_equity: float
    pnl: float
    total_return_pct: float
    sharpe_ratio: float
    max_drawdown_pct: float
    win_rate_pct: float
    total_orders: int


class PortfolioMetrics(BaseModel):
    initial_capital: float
    final_equity: float
    total_return_pct: float
    benchmark_return_pct: float
    cagr_pct: float
    sharpe_ratio: float
    max_drawdown_pct: float
    total_orders: int


class PortfolioEquityPoint(BaseModel):
    date: str
    equity: float
    benchmark: float
    drawdown_pct: float


class PortfolioBacktestResponse(BaseModel):
    engine: str
    strategy_id: str
    symbols: list[str]
    start_date: str
    end_date: str
    metrics: PortfolioMetrics
    allocations: list[SymbolAllocationResult]
    equity_curve: list[PortfolioEquityPoint]


class AiAnalyzeRequest(BaseModel):
    symbol: str = Field(min_length=1, max_length=64)
    strategy_id: str = Field(min_length=1, max_length=64)
    metrics: dict[str, Any]


class AiAnalyzeResponse(BaseModel):
    provider: str
    grade: str
    alpha_pct: float
    summary: str
    strengths: list[str]
    risks: list[str]
    recommendations: list[str]


class PineTranspileRequest(BaseModel):
    pine_code: str = Field(min_length=5, max_length=20000)
    symbol: str = Field(default="NVDA", min_length=1, max_length=12)
    start_date: str = Field(default="2024-01-01", pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(default="2025-12-31", pattern=r"^\d{4}-\d{2}-\d{2}$")
    initial_capital: float = Field(default=100_000.0, gt=0, le=100_000_000)
    data_source: Literal["yahoo", "synthetic"] = Field(default="yahoo")
    execute_backtest: bool = Field(default=True)
