# JASTX Market — AI-Native Global Quantitative Trading Platform

[![CI](https://github.com/nazribenla/jastxmarket/actions/workflows/ci.yml/badge.svg)](https://github.com/nazribenla/jastxmarket/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Engine: NautilusTrader](https://img.shields.io/badge/Engine-NautilusTrader%20Rust-0ea5e9.svg)](https://github.com/nautechsystems/nautilus_trader)
[![Storage: Man Group ArcticDB](https://img.shields.io/badge/Storage-Man%20Group%20ArcticDB-8b5cf6.svg)](https://github.com/man-group/ArcticDB)
[![Website](https://img.shields.io/badge/Website-jastxmarket.com-10b981.svg)](https://www.jastxmarket.com/)

### Born from the Core DNA of TradingView. Pioneering the AI Era of Global Quantitative Trading.

We are the **NOKI Automated Quantitative Research Group**—an elite engineering and quant team rooted directly within the TradingView ecosystem. For years, we have built and witnessed the charting and automated execution infrastructure relied upon by tens of millions of traders worldwide. Yet, as large language models and autonomous agents reshape the technological landscape, legacy rule-based frameworks are reaching their limits. Rising to meet this paradigm shift, we made a bold decision: to break free from conventional constraints, architect a next-generation AI quantitative trading platform from the ground up, and release it **100% open-source** to empower the global developer and trading community.

> Official Website: **[https://www.jastxmarket.com/](https://www.jastxmarket.com/)**

---

## Three Core Pillars of JASTX Market

**JASTX Market** (built by the **NOKI Automated Quantitative Research Group**) is far more than a trading tool—it is a full-stack intelligent execution engine bridging premier financial data with frontier AI intelligence:

### 1. Native Fusion of Full-Spectrum TradingView Indicators & Dynamic Standards
Backed by our native heritage, **JASTX Market** unifies TradingView's exhaustive library of technical indicators, multi-timeframe pattern algorithms, and real-time dynamic market benchmarks:
- **Pine Lab (TradingView → Rust Transpiler)**: Paste any TradingView Pine Script v4/v5/v6 strategy (`POST /api/v1/pine/transpile`) to compile into Rust-backed **NautilusTrader** Python code and backtest offline with zero paywalls.
- **7 Built-In Battle-Tested Strategies**: `ATR SuperTrend`, `Connors RSI-2 + EMA200`, `Donchian Turtle Breakout`, `Bollinger Volatility Breakout`, `EMA Trend Crossover`, `MACD Momentum`, and `RSI(14) Mean Reversion`.
- **Live TradingView Charting & US Signal Radar**: Panoramic view combining real-time TradingView embeds, Finnhub multi-key quotes (with automatic Yahoo Finance fallback), and automated US equity signal screening.

### 2. Flagship High-Throughput AI Data Engine
Purpose-built for low-latency financial reasoning, **JASTX Market** ingests, normalizes, and evaluates multi-dimensional market signals in milliseconds:
- **NautilusTrader Rust Core**: Deterministic event-driven execution with strict Look-Ahead Bias Audit telemetry and millisecond profiling.
- **Man Group ArcticDB Storage**: Institutional versioned DataFrame storage (`lmdb://`) with sub-millisecond reads and snapshot version auditing.
- **4-Agent AI Investment Committee**: Macro VIX Regime Sentinel, Technical & RSI-2 Scanner, GS-Style Chief Risk Officer, and Natural-Language AI Strategy Architect collaborating to formulate high-conviction decisions.

### 3. Institutional-Grade Security & Ultra-Resilient Capital Vault
Speed means nothing without absolute trust:
- **Isolated Capital Vault & Hard-Coded Circuit Breakers** (`GET /api/v1/vault/status`): Deterministic daily loss limits, max single-order notional caps, dynamic VIX-driven cash floors (`10%–50%`), and strict Paper/Live cryptographic execution gates.
- **Goldman-Style Risk Matrix**: 1D VaR (95%), CVaR / Expected Shortfall, Sortino Ratio, Calmar Ratio, Annualized Volatility, Half-Kelly optimal sizing, and Monthly Returns Heatmap.
- **Interactive Brokers (IBKR) Execution Runner**: Production-ready `TradingNode` runner (`python -m jastx.live.ibkr_runner --dry-run`) with built-in port & risk guardrails.

---

## Architecture

```mermaid
flowchart TB
    subgraph L1["1. Perception & TradingView Native Fusion"]
        TV["TradingView Real-Time Charts<br/>& Full-Spectrum Indicators"]
        Pine["Pine Lab Transpiler<br/>(Pine v4/v5/v6 -> Nautilus Python)"]
        Feed["Multi-Key Finnhub + Yahoo Feed<br/>& US Equity Signal Radar"]
    end

    subgraph L2["2. High-Throughput AI & Data Engine"]
        Arctic["Man Group ArcticDB<br/>(Versioned Time-Series Store)"]
        Agents["4-Agent AI Investment Committee<br/>(Macro VIX · Tech RSI-2 · GS Risk · Architect)"]
        Rust["NautilusTrader Rust Core<br/>(Strict Event-Driven · Zero Look-Ahead)"]
    end

    subgraph L3["3. Institutional Security & Capital Vault"]
        Risk["GS-Style Risk Matrix<br/>(VaR 95% · CVaR · Sortino · Calmar · Kelly)"]
        Vault["Isolated Capital Vault<br/>(Daily Loss Breaker · Dynamic Cash Floor)"]
        Exec["Execution Gate<br/>(IBKR Paper/Live TradingNode)"]
    end

    TV --> Agents
    Pine --> Rust
    Feed --> Arctic
    Arctic --> Rust
    Agents --> Rust
    Rust --> Risk
    Risk --> Vault
    Vault --> Exec
```

---

## Quick Start

### 1. One-Click Docker Compose

```bash
cp .env.example .env
docker compose up --build -d
```

Open **[http://localhost:3000](http://localhost:3000)** (JASTX Market Terminal) and **[http://localhost:8000/docs](http://localhost:8000/docs)** (OpenAPI).

### 2. Local Development

```bash
# Backend (NautilusTrader + ArcticDB + FastAPI)
cd backend
uv venv --python 3.11
uv pip install -e ".[dev]"
.venv/Scripts/uvicorn jastx.api.app:app --reload --port 8000
# macOS / Linux: .venv/bin/uvicorn jastx.api.app:app --reload --port 8000

# Frontend (Next.js 15 JASTX Market Terminal)
cd frontend
npm install
npm run dev
```

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Health check, NautilusTrader & ArcticDB versions |
| `GET` | `/api/v1/vault/status` | Capital Vault isolation & hard-coded risk circuit breakers |
| `GET` | `/api/v1/ai/regime` | Live VIX + SPY EMA200 macro regime & dynamic cash floor |
| `GET` | `/api/v1/ai/screener` | US equity technical & RSI-2 signal radar |
| `POST` | `/api/v1/ai/desk` | 4-Agent AI Investment Committee + live NautilusTrader backtest |
| `POST` | `/api/v1/pine/transpile` | Compile TradingView Pine Script to NautilusTrader Python & backtest |
| `POST` | `/api/v1/backtest/run` | Execute event-driven backtest with GS-style risk & heatmap |
| `POST` | `/api/v1/backtest/optimize` | Fast parameter grid search ranked by Sharpe / Return / CAGR |
| `POST` | `/api/v1/portfolio/backtest` | Multi-asset portfolio backtest with per-asset PnL attribution |

---

## Join JASTX Market & NOKI Research Group

From real-time market perception and autonomous reasoning to frictionless automated execution, **JASTX Market** by the **NOKI Automated Quantitative Research Group** is eliminating the technological divide between institutions and independent builders—accelerating the future of AI-driven trading automation.

**The codebase is open. The new era begins now. Join us and help forge the next global standard in intelligent trading.**

See [CONTRIBUTING.md](CONTRIBUTING.md) to get started. Released under the [MIT License](LICENSE).
