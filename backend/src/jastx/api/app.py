"""FastAPI application entrypoint for JASTX Market."""

from __future__ import annotations

import arcticdb
import nautilus_trader
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from jastx import __version__
from jastx.ai.analyst import analyze_backtest_result
from jastx.ai.pine_transpiler import transpile_pine_to_nautilus
from jastx.ai.quant_desk import run_multi_agent_desk, scan_market_signals
from jastx.ai.regime import get_market_regime
from jastx.api.oms_router import create_oms_router
from jastx.api.schemas import (
    AiAnalyzeRequest,
    AiAnalyzeResponse,
    AiDeskRequest,
    BacktestRunRequest,
    BacktestRunResponse,
    OptimizeRequest,
    OptimizeResponse,
    PineTranspileRequest,
    PortfolioBacktestRequest,
    PortfolioBacktestResponse,
)
from jastx.config import settings
from jastx.data.quotes import get_crypto_perp_quote, get_unified_quote
from jastx.data.vault_reserves import get_vault_reserves
from jastx.data.yahoo import POPULAR_US_SYMBOLS
from jastx.engine.backtester import (
    STRATEGY_CATALOG,
    BacktestRequestParams,
    optimize_strategy_grid,
    run_backtest,
)
from jastx.engine.portfolio import run_portfolio_backtest

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="JASTX Market — Open-source AI-native quantitative trading platform built by the NOKI Automated Quantitative Research Group.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(create_oms_router())


@app.get(f"{settings.api_prefix}/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "engine": "NautilusTrader",
        "engine_version": nautilus_trader.__version__,
        "storage": "Man Group ArcticDB",
        "storage_version": arcticdb.__version__,
    }


@app.get(f"{settings.api_prefix}/vault/status")
def vault_status(data_source: str = "yahoo") -> dict:
    regime = get_market_regime(use_live=(data_source == "yahoo"))
    return {
        "vault_state": "ISOLATED_PROTECTED",
        "execution_gate": "PAPER_LOCKED (IBKR Port Guard Active)",
        "regime": regime["regime"],
        "dynamic_cash_floor_pct": regime["cash_floor_pct"],
        "circuit_breakers": [
            {"rule": "Max Daily Loss Limit", "threshold": "-2.0% / $2,000", "status": "ARMED"},
            {"rule": "Max Single-Order Notional", "threshold": "$25,000 USD", "status": "ARMED"},
            {"rule": "VIX Dynamic Cash Floor", "threshold": f">= {regime['cash_floor_pct']}% Cash", "status": "ACTIVE"},
            {"rule": "Look-Ahead Bias Guard", "threshold": "Strict Event-Driven", "status": "VERIFIED"},
        ],
    }


@app.get(f"{settings.api_prefix}/vault/reserves")
def vault_reserves() -> dict:
    """Privacy-safe live on-chain custody reserves (no wallet address exposed)."""
    return get_vault_reserves()


@app.get(f"{settings.api_prefix}/market/watchlist")
def get_watchlist() -> dict:
    return {"symbols": POPULAR_US_SYMBOLS}


@app.get(f"{settings.api_prefix}/market/quote/{{symbol}}")
def get_quote(symbol: str, asset_class: str = "AUTO") -> dict:
    try:
        return get_unified_quote(symbol, asset_class=asset_class)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to fetch quote: {exc}") from exc


@app.get(f"{settings.api_prefix}/market/crypto/quote/{{symbol}}")
def get_crypto_quote(symbol: str) -> dict:
    try:
        return get_crypto_perp_quote(symbol)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to fetch crypto quote: {exc}") from exc


@app.get(f"{settings.api_prefix}/market/quotes/batch")
def get_batch_quotes(symbols: str) -> dict:
    """Fetch live quotes for a comma-separated list of US equities & crypto perps."""
    items = [s.strip().upper() for s in symbols.split(",") if s.strip()][:25]
    quotes: dict[str, dict] = {}
    errors: dict[str, str] = {}
    for sym in items:
        try:
            quotes[sym] = get_unified_quote(sym)
        except Exception as exc:
            errors[sym] = str(exc)
    return {"quotes": quotes, "errors": errors}


@app.get(f"{settings.api_prefix}/strategies")
def list_strategies() -> dict:
    return {"strategies": STRATEGY_CATALOG}


@app.post(f"{settings.api_prefix}/backtest/run", response_model=BacktestRunResponse)
def execute_backtest(payload: BacktestRunRequest) -> dict:
    try:
        return run_backtest(
            BacktestRequestParams(
                symbol=payload.symbol,
                strategy_id=payload.strategy_id,
                start_date=payload.start_date,
                end_date=payload.end_date,
                initial_capital=payload.initial_capital,
                params=payload.params,
                data_source=payload.data_source,
            )
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Backtest execution failed: {exc}") from exc


@app.post(f"{settings.api_prefix}/backtest/optimize", response_model=OptimizeResponse)
def execute_optimization(payload: OptimizeRequest) -> dict:
    try:
        return optimize_strategy_grid(
            symbol=payload.symbol,
            strategy_id=payload.strategy_id,
            start_date=payload.start_date,
            end_date=payload.end_date,
            initial_capital=payload.initial_capital,
            data_source=payload.data_source,
            sort_by=payload.sort_by,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Optimization failed: {exc}") from exc


@app.post(f"{settings.api_prefix}/portfolio/backtest", response_model=PortfolioBacktestResponse)
def execute_portfolio_backtest(payload: PortfolioBacktestRequest) -> dict:
    try:
        return run_portfolio_backtest(
            symbols=payload.symbols,
            strategy_id=payload.strategy_id,
            start_date=payload.start_date,
            end_date=payload.end_date,
            initial_capital=payload.initial_capital,
            params=payload.params,
            data_source=payload.data_source,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Portfolio backtest failed: {exc}") from exc


@app.post(f"{settings.api_prefix}/ai/analyze", response_model=AiAnalyzeResponse)
def execute_ai_analysis(payload: AiAnalyzeRequest) -> dict:
    return analyze_backtest_result(
        symbol=payload.symbol,
        strategy_id=payload.strategy_id,
        metrics=payload.metrics,
    )


@app.get(f"{settings.api_prefix}/ai/regime")
def market_regime(data_source: str = "yahoo") -> dict:
    return get_market_regime(use_live=(data_source == "yahoo"))


@app.get(f"{settings.api_prefix}/ai/screener")
def market_screener(data_source: str = "yahoo") -> dict:
    return scan_market_signals(data_source=data_source)


@app.post(f"{settings.api_prefix}/ai/desk")
def execute_ai_desk(payload: AiDeskRequest) -> dict:
    try:
        return run_multi_agent_desk(
            symbol=payload.symbol,
            prompt=payload.prompt,
            start_date=payload.start_date,
            end_date=payload.end_date,
            initial_capital=payload.initial_capital,
            data_source=payload.data_source,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"AI Quant Desk failed: {exc}") from exc


@app.post(f"{settings.api_prefix}/pine/transpile")
def execute_pine_transpile(payload: PineTranspileRequest) -> dict:
    try:
        return transpile_pine_to_nautilus(
            pine_code=payload.pine_code,
            symbol=payload.symbol,
            start_date=payload.start_date,
            end_date=payload.end_date,
            initial_capital=payload.initial_capital,
            data_source=payload.data_source,
            execute_backtest=payload.execute_backtest,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Pine transpilation failed: {exc}") from exc
