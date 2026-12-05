# JASTX Market API Reference

Base URL (local): `http://localhost:8000/api/v1`  
Interactive Swagger UI: `http://localhost:8000/docs`

---

## 1. System & Security

### `GET /api/v1/health`
Returns service health along with live **NautilusTrader** and **Man Group ArcticDB** engine versions.

### `GET /api/v1/vault/status?data_source=yahoo`
Returns isolated **Capital Vault** state, IBKR execution gate status, and active hard-coded risk circuit breakers linked to the live VIX macro regime.

---

## 2. Market Data & Screening

### `GET /api/v1/market/watchlist`
Returns the default US equities & ETFs watchlist (`AAPL`, `NVDA`, `MSFT`, `TSLA`, `AMZN`, `META`, `GOOGL`, `SPY`, `QQQ`, `IWM`).

### `GET /api/v1/market/quote/{symbol}`
Returns latest price, daily change, high/low, and previous close. Uses **Finnhub** multi-key round-robin rotation when `JASTX_FINNHUB_API_KEYS` is set, with zero-config automatic fallback to **Yahoo Finance** and TTL caching.

### `GET /api/v1/ai/regime?data_source=yahoo`
Computes live US market regime (`RISK_ON`, `CAUTIOUS`, `RISK_OFF`) from `^VIX` and `SPY` vs `EMA(200)`, outputting dynamic cash floor (`10%–50%`) and position sizing scalar.

### `GET /api/v1/ai/screener?data_source=yahoo`
Scans top US equities for `Connors RSI-2` pullback setups, `EMA(200)` trend filter alignment, and confidence scores.

---

## 3. Quantitative Backtesting & Optimization

### `GET /api/v1/strategies`
Lists all 7 built-in NautilusTrader strategies and their parameter schemas.

### `POST /api/v1/backtest/run`
Executes a deterministic event-driven NautilusTrader backtest and returns equity curve, Buy & Hold benchmark, underwater drawdown, Goldman-style risk metrics (`VaR 95%`, `CVaR 95%`, `Sortino`, `Calmar`, `Kelly`), monthly return heatmap, order fills, and ArcticDB/engine telemetry.

```json
{
  "symbol": "NVDA",
  "strategy_id": "rsi2_connors",
  "start_date": "2024-01-01",
  "end_date": "2025-12-31",
  "initial_capital": 100000,
  "params": { "trend_ema_period": 100, "rsi_period": 2, "rsi_entry_level": 15 },
  "data_source": "yahoo"
}
```

### `POST /api/v1/backtest/optimize`
Runs an in-memory parameter grid search over the chosen strategy and returns the top 10 parameter sets ranked by `sharpe_ratio`, `total_return_pct`, or `cagr_pct`.

### `POST /api/v1/portfolio/backtest`
Simulates an equal-weight multi-asset basket (2 to 10 symbols) on NautilusTrader with aligned portfolio equity curve and per-asset PnL/Sharpe/Drawdown attribution.

---

## 4. AI Quant Desk & Pine Lab

### `POST /api/v1/ai/desk`
Translates natural-language strategy intent into concrete NautilusTrader parameters, runs a verified backtest, and returns structured opinions from the **4-Agent AI Investment Committee** (`Macro Regime Sentinel`, `Technical & RSI-2 Scanner`, `GS Chief Risk Officer`, `AI Strategy Architect`) with a 0–100 consensus score.

### `POST /api/v1/pine/transpile`
Parses TradingView Pine Script v4/v5/v6 code, extracts indicators and `input.*` parameters, generates executable **NautilusTrader Python** strategy code, and optionally executes a live backtest.
