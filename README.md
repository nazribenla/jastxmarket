# JASTX Market — Open-Source Quantitative Stock Trading Platform

[![CI](https://github.com/nazribenla/jastxmarket/actions/workflows/ci.yml/badge.svg)](https://github.com/nazribenla/jastxmarket/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Engine: NautilusTrader](https://img.shields.io/badge/Engine-NautilusTrader%20Rust-0ea5e9.svg)](https://github.com/nautechsystems/nautilus_trader)
[![Storage: Man Group ArcticDB](https://img.shields.io/badge/Storage-Man%20Group%20ArcticDB-8b5cf6.svg)](https://github.com/man-group/ArcticDB)
[![Website](https://img.shields.io/badge/Website-jastxmarket.com-10b981.svg)](https://www.jastxmarket.com/)

**JASTX Market v0.3** is an open-source, Wall Street-grade **AI Risk-Aware Quantitative Stock Trading Terminal** combining:
- **[NautilusTrader](https://github.com/nautechsystems/nautilus_trader)** (Rust-native deterministic event-driven trading engine with 7 built-in strategies including SuperTrend, Connors RSI-2, Donchian Turtle & Bollinger Breakout)
- **Pine Lab (TradingView → Rust Transpiler)**: Paste any TradingView Pine Script v4/v5/v6 strategy (`POST /api/v1/pine/transpile`) to auto-compile into NautilusTrader Python and backtest offline with zero paywalls
- **[Man Group ArcticDB](https://github.com/man-group/ArcticDB)** (institutional versioned financial DataFrame database)
- **4-Agent AI Investment Committee** (Macro VIX Regime Sentinel · Technical RSI-2 Scanner · GS-Style Risk Officer · Natural-Language AI Strategy Architect)
- **Bloomberg-Style Dark Neon Quant Cockpit** (Live US Ticker Radar · TradingView Real-Time Charts · Monthly Returns Heatmap · VaR/CVaR/Kelly Risk Matrix)

> Official Website: **[https://www.jastxmarket.com/](https://www.jastxmarket.com/)**

---

## Why JASTX Market?

While **NautilusTrader** delivers deterministic, nanosecond-grade Rust/Python backtest-to-live parity, setting up equity data pipelines, strategy parameter tuning, and visual performance dashboards still requires heavy boilerplate. **JASTX Market** solves this out of the box:

- **Rust-Native Event-Driven Core**: Powered by `nautilus_trader` for realistic order fills, portfolio accounting, and zero look-ahead bias.
- **US Equities & ETF Data Pipeline**: One-click Yahoo Finance ingestion (`AAPL`, `NVDA`, `MSFT`, `SPY`, `QQQ`, etc.) with local **Apache Parquet** caching and automatic conversion to Nautilus `Equity` instruments & `Bar` streams.
- **Modern Dark Financial Web UI**: Next.js 15 + Tailwind CSS + Recharts workbench featuring interactive **Equity Curve vs. Buy & Hold**, **Underwater Drawdown**, **KPI Scorecards** (CAGR, Sharpe Ratio, Max Drawdown, Win Rate), and **Order Fills Ledger**.
- **Built-In Nautilus Strategies**:
  - `Connors RSI-2 + EMA Trend Filter` (`Rsi2ConnorsStrategy` — Wall Street high-win-rate pullback)
  - `EMA Trend Crossover` (`EmaCrossStrategy`)
  - `RSI Mean Reversion` (`RsiReversionStrategy`)
  - `MACD Momentum Crossover` (`MacdMomentumStrategy`)
- **4-Agent AI Quant Desk & VIX Macro Regime**: Live `^VIX` + `SPY EMA200` macro regime engine (`RISK_ON` / `CAUTIOUS` / `RISK_OFF`) with dynamic cash floor, US Signal Screener radar, and natural-language strategy execution.
- **Goldman-Style Institutional Risk Matrix**: 1D VaR (95%), CVaR / Expected Shortfall, Sortino Ratio, Calmar Ratio, Annualized Volatility, Half-Kelly Sizing, Monthly Returns Heatmap, and strict Look-Ahead Bias Audit telemetry.
- **Live Market Quotes & TradingView Charts**: Embedded **TradingView** real-time US equity charts paired with a **Finnhub** multi-key round-robin quote adapter (with zero-config automatic fallback to Yahoo Finance).
- **Multi-Asset Portfolio Backtesting**: Simulate equal-weight US equity/ETF baskets (`AAPL`, `NVDA`, `MSFT`, `SPY`, etc.) with aggregated equity curves, portfolio Sharpe/Drawdown, and per-asset PnL attribution.
- **One-Click Grid Optimization**: Fast in-memory parameter grid search ranked by Sharpe Ratio, Total Return, or CAGR with one-click *Apply & Run*.
- **MIT Licensed & Extensible**: Clean decoupled architecture ready for Interactive Brokers (IBKR), custom factor pipelines, and AI strategy copilots.

---

## Architecture

```mermaid
flowchart LR
    UI["Next.js Web Workbench<br/>(Strategy Config · Charts · Orders)"] -->|REST API| API["FastAPI Server<br/>(/api/v1/backtest/run)"]
    API --> Engine["NautilusTrader BacktestEngine<br/>(Rust Core · OMS · Portfolio)"]
    Data["US Equity Data Pipeline<br/>(Yahoo Finance -> Parquet Cache)"] --> Engine
    Strat["Strategy Modules<br/>(EMA Cross · RSI Reversion · Custom)"] --> Engine
```

```text
jastxmarket/
├── backend/                     # Python 3.11 + NautilusTrader + FastAPI
│   ├── pyproject.toml
│   ├── src/jastx/
│   │   ├── api/                 # FastAPI routes & Pydantic schemas
│   │   ├── data/                # Yahoo Finance -> Parquet -> Nautilus Bar adapter
│   │   ├── engine/              # NautilusTrader BacktestEngine orchestrator & metrics
│   │   └── strategies/          # Event-driven NautilusTrader strategies
│   └── tests/                   # Pytest unit & API test suite
├── frontend/                    # Next.js 15 + React 19 + Tailwind CSS + Recharts
│   └── src/components/QuantWorkbench.tsx
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## Quick Start

### Prerequisites

- **Python 3.11+** & **[uv](https://docs.astral.sh/uv/)** (recommended) or `pip`
- **Node.js 20+** & `npm`

### 0. One-Click Docker Compose (Fastest)

```bash
cp .env.example .env
docker compose up --build -d
```

Then open **[http://localhost:3000](http://localhost:3000)** (Web Workbench) and **[http://localhost:8000/docs](http://localhost:8000/docs)** (Swagger API).

### 1. Start the Backend (NautilusTrader + FastAPI)

```bash
cd backend
uv venv --python 3.11
uv pip install -e ".[dev]"

# Run the API server on http://localhost:8000
.venv/Scripts/uvicorn jastx.api.app:app --reload --port 8000
# macOS / Linux:
# .venv/bin/uvicorn jastx.api.app:app --reload --port 8000
```

Run backend tests:

```bash
cd backend
.venv/Scripts/pytest -v
```

### 2. Start the Web Workbench (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser, pick a US stock or ETF (`AAPL`, `NVDA`, `SPY`, `QQQ`), configure strategy parameters, and click **Run Backtest**.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Health check & NautilusTrader engine version |
| `GET` | `/api/v1/market/watchlist` | Popular US equities & ETFs watchlist |
| `GET` | `/api/v1/market/quote/{symbol}` | Latest US equity quote (Finnhub multi-key + Yahoo fallback) |
| `GET` | `/api/v1/strategies` | Available strategies and parameter schemas |
| `POST` | `/api/v1/backtest/run` | Execute an event-driven NautilusTrader backtest |
| `POST` | `/api/v1/backtest/optimize` | Run a parameter grid search and rank top sets |
| `POST` | `/api/v1/portfolio/backtest` | Run a multi-symbol portfolio backtest with per-asset attribution |
| `POST` | `/api/v1/ai/analyze` | AI Quant Attribution & strategy diagnostics report |

---

## Roadmap

- [x] **Phase 1 (MVP)**: NautilusTrader engine wrapper, Yahoo Finance Parquet cache, EMA & RSI strategies, FastAPI + Next.js interactive backtesting workbench.
- [x] **Phase 2 (Market Data & Portfolio)**: TradingView real-time charts, Finnhub multi-key quote adapter with Yahoo fallback, MACD strategy, grid parameter optimizer, multi-asset portfolio backtesting, and Docker Compose.
- [x] **Phase 3 (Paper/Live Execution & AI Diagnostics)**: Interactive Brokers (IBKR) `TradingNode` runner with safety risk guardrails (`python -m jastx.live.ibkr_runner --dry-run`) and AI Quant Attribution diagnostics.
- [ ] **Phase 4 (Enterprise & Community)**: Polygon.io / Databento tick & minute feeds, walk-forward validation, and live WebSocket order blotter.

---

## Contributing

Contributions, issues, and feature requests are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Disclaimer

This software is provided for educational, research, and quantitative engineering purposes only and does not constitute financial or investment advice. Algorithmic trading carries substantial risk of loss.

## License

Released under the [MIT License](LICENSE). Built with [NautilusTrader](https://github.com/nautechsystems/nautilus_trader).
