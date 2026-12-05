"""Unit and API tests for JASTX Market NautilusTrader backend."""

from fastapi.testclient import TestClient

from jastx.api.app import app
from jastx.engine.backtester import BacktestRequestParams, run_backtest

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["engine"] == "NautilusTrader"


def test_strategies_and_watchlist():
    res_s = client.get("/api/v1/strategies")
    assert res_s.status_code == 200
    ids = [s["id"] for s in res_s.json()["strategies"]]
    assert "ema_cross" in ids
    assert "rsi_reversion" in ids

    res_w = client.get("/api/v1/market/watchlist")
    assert res_w.status_code == 200
    symbols = [item["symbol"] for item in res_w.json()["symbols"]]
    assert "AAPL" in symbols
    assert "SPY" in symbols


def test_ema_cross_backtest_synthetic():
    result = run_backtest(
        BacktestRequestParams(
            symbol="AAPL",
            strategy_id="ema_cross",
            start_date="2024-01-01",
            end_date="2024-12-31",
            initial_capital=100_000.0,
            params={"fast_ema_period": 8, "slow_ema_period": 21},
            data_source="synthetic",
        )
    )
    assert result["engine"] == "NautilusTrader"
    assert result["bars_processed"] > 200
    assert len(result["equity_curve"]) > 200
    assert result["metrics"]["total_orders"] > 0
    assert result["metrics"]["final_equity"] > 0


def test_rsi_reversion_api_synthetic():
    res = client.post(
        "/api/v1/backtest/run",
        json={
            "symbol": "SPY",
            "strategy_id": "rsi_reversion",
            "start_date": "2024-01-01",
            "end_date": "2024-12-31",
            "initial_capital": 50000,
            "params": {"rsi_period": 14, "oversold": 40, "overbought": 60},
            "data_source": "synthetic",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["symbol"] == "SPY"
    assert body["metrics"]["initial_capital"] == 50000.0
    assert len(body["equity_curve"]) > 200


def test_macd_momentum_and_grid_optimizer():
    res = client.post(
        "/api/v1/backtest/run",
        json={
            "symbol": "NVDA",
            "strategy_id": "macd_momentum",
            "start_date": "2024-01-01",
            "end_date": "2024-12-31",
            "initial_capital": 100000,
            "params": {"fast_period": 12, "slow_period": 26, "signal_period": 9},
            "data_source": "synthetic",
        },
    )
    assert res.status_code == 200
    assert res.json()["bars_processed"] > 200

    opt = client.post(
        "/api/v1/backtest/optimize",
        json={
            "symbol": "AAPL",
            "strategy_id": "macd_momentum",
            "start_date": "2024-01-01",
            "end_date": "2024-12-31",
            "initial_capital": 100000,
            "data_source": "synthetic",
            "sort_by": "sharpe_ratio",
        },
    )
    assert opt.status_code == 200
    body = opt.json()
    assert body["evaluated_sets"] == 9
    assert len(body["results"]) == 9
    assert body["results"][0]["sharpe_ratio"] >= body["results"][-1]["sharpe_ratio"]


def test_portfolio_backtest_api_synthetic():
    res = client.post(
        "/api/v1/portfolio/backtest",
        json={
            "symbols": ["AAPL", "MSFT", "SPY"],
            "strategy_id": "ema_cross",
            "start_date": "2024-01-01",
            "end_date": "2024-12-31",
            "initial_capital": 150000,
            "params": {"fast_ema_period": 10, "slow_ema_period": 30},
            "data_source": "synthetic",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert len(body["symbols"]) == 3
    assert len(body["allocations"]) == 3
    assert body["metrics"]["initial_capital"] == 150000.0
    assert len(body["equity_curve"]) > 200


def test_ai_analyze_and_ibkr_guardrails():
    from jastx.live.ibkr_runner import build_ibkr_node_spec

    spec = build_ibkr_node_spec(symbol="AAPL", strategy_id="ema_cross", ib_port=7497, paper_mode=True)
    assert spec.trader_id == "JASTX-IBKR-PAPER"
    assert spec.guardrails.paper_mode is True

    res = client.post(
        "/api/v1/ai/analyze",
        json={
            "symbol": "AAPL",
            "strategy_id": "ema_cross",
            "metrics": {
                "total_return_pct": 24.5,
                "benchmark_return_pct": 18.2,
                "sharpe_ratio": 1.35,
                "max_drawdown_pct": -11.4,
                "win_rate_pct": 58.0,
                "total_orders": 14,
            },
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["grade"] in ("A", "B+", "B", "C", "D")
    assert body["alpha_pct"] == 6.3
    assert len(body["recommendations"]) >= 1


def test_rsi2_and_multi_agent_ai_desk_and_screener():
    desk = client.post(
        "/api/v1/ai/desk",
        json={
            "symbol": "NVDA",
            "prompt": "Run Connors RSI-2 pullback strategy on NVDA",
            "start_date": "2024-01-01",
            "end_date": "2024-12-31",
            "initial_capital": 100000,
            "data_source": "synthetic",
        },
    )
    assert desk.status_code == 200
    body = desk.json()
    assert body["selected_strategy_id"] == "rsi2_connors"
    assert len(body["agents"]) == 4
    assert "var_95_pct" in body["backtest"]["metrics"]
    assert body["backtest"]["telemetry"]["lookahead_audit"].startswith("PASSED")

    scr = client.get("/api/v1/ai/screener?data_source=synthetic")
    assert scr.status_code == 200
    assert scr.json()["scanned"] >= 5


def test_pine_transpiler_and_new_tv_strategies():
    pine_sample = '''
    //@version=5
    strategy("SuperTrend ATR US Equities", overlay=true)
    atrPeriod = input.int(10, "ATR Length")
    factor = input.float(3.0, "Factor")
    [supertrend, direction] = ta.supertrend(factor, atrPeriod)
    if ta.change(direction) < 0
        strategy.entry("Long", strategy.long)
    '''
    res = client.post(
        "/api/v1/pine/transpile",
        json={
            "pine_code": pine_sample,
            "symbol": "NVDA",
            "start_date": "2024-01-01",
            "end_date": "2024-12-31",
            "data_source": "synthetic",
            "execute_backtest": True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["mapped_strategy_id"] == "supertrend"
    assert "SuperTrendStrategy" in body["nautilus_python_code"]
    assert body["backtest"]["bars_processed"] > 200

    for sid in ("donchian_turtle", "bollinger_breakout"):
        bt = client.post(
            "/api/v1/backtest/run",
            json={
                "symbol": "AAPL",
                "strategy_id": sid,
                "start_date": "2024-01-01",
                "end_date": "2024-12-31",
                "data_source": "synthetic",
            },
        )
        assert bt.status_code == 200
        assert bt.json()["bars_processed"] > 200
