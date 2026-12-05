"""Pydantic request and response schemas for JASTX Market API."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class BacktestRunRequest(BaseModel):
    symbol: str = Field(default="AAPL", min_length=1, max_length=12, description="US equity or ETF ticker")
    strategy_id: Literal["ema_cross", "rsi_reversion"] = Field(default="ema_cross")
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


class BacktestRunResponse(BaseModel):
    engine: str
    symbol: str
    venue: str
    strategy_id: str
    start_date: str
    end_date: str
    bars_processed: int
    metrics: BacktestMetrics
    equity_curve: list[EquityPoint]
    trades: list[TradeRecord]
