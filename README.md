<div align="center">

<img src="docs/banner.svg" alt="JASTX Market — AI-Native Quantitative Stock Trading Platform" width="100%" />

<br />

[![CI](https://github.com/nazribenla/jastxmarket/actions/workflows/ci.yml/badge.svg)](https://github.com/nazribenla/jastxmarket/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/nazribenla/jastxmarket?color=10b981)](https://github.com/nazribenla/jastxmarket/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![NautilusTrader](https://img.shields.io/badge/Core-NautilusTrader%20Rust-0ea5e9.svg)](https://github.com/nautechsystems/nautilus_trader)
[![ArcticDB](https://img.shields.io/badge/Storage-Man%20Group%20ArcticDB-8b5cf6.svg)](https://github.com/man-group/ArcticDB)
[![Project Homepage](https://img.shields.io/badge/Project%20Home-jastx.com-00f5a0.svg)](https://jastx.com)
[![Trading Portal](https://img.shields.io/badge/Trading%20Portal-jastxmarket.com-2563eb.svg)](https://www.jastxmarket.com/)

</div>

---

# JASTX Market
Born from the Core DNA of TradingView. Pioneering the AI Era of Global Quantitative Trading.

We are the JASTX Automated Quantitative Research Group—an elite engineering and quant team rooted directly within the TradingView ecosystem. For years, we have built and witnessed the charting and automated execution infrastructure relied upon by tens of millions of traders worldwide. Yet, as large language models and autonomous agents reshape the technological landscape, legacy rule-based frameworks are reaching their limits. Rising to meet this paradigm shift, we made a bold decision: to break free from conventional constraints, architect a next-generation AI quantitative trading platform from the ground up, and release it 100% open-source to empower the global developer and trading community.

JASTX is far more than a trading tool—it is a full-stack intelligent execution engine bridging premier financial data with frontier AI intelligence:

Native Fusion of Full-Spectrum TradingView Indicators & Dynamic Standards: Backed by our native heritage, the platform natively unifies TradingView’s exhaustive library of technical indicators, multi-timeframe pattern algorithms, and real-time dynamic market benchmarks. Rather than reacting to fragmented price ticks, your AI operates with a panoramic, institutional-grade view of the entire market.

Flagship High-Throughput AI Data Engine: Purpose-built for low-latency financial reasoning, our core data engine ingests, normalizes, and vectorizes massive streams of multi-dimensional market signals in real time—enabling frontier AI models to synthesize market sentiment, evaluate complex factors, and formulate high-conviction execution decisions within milliseconds.

Institutional-Grade Security & Ultra-Resilient Capital Vault: Speed means nothing without absolute trust. Engineered with defense-in-depth security protocols, deterministic hard-coded risk circuit breakers, and an isolated, high-security Capital Vault, NOKI safeguards every API execution, portfolio rebalance, and asset custody workflow under strict cryptographic and programmatic control.

From real-time market perception and autonomous reasoning to frictionless automated execution, JASTX is eliminating the technological divide between institutions and independent builders—accelerating the future of AI-driven trading automation.
The codebase is open. The new era begins now. Join JASTX and help us forge the next global standard in intelligent trading.
**Institutional AI quant & TradingView automation, minus the paywall.**  
**JASTX Market** is an open-source, full-stack AI quantitative trading platform built by the **JASTX Automated Quantitative Research Group**—unifying **TradingView Pine Script transpilation**, **NautilusTrader Rust execution**, **Man Group ArcticDB versioned storage**, a **4-Agent AI Investment Committee**, and an isolated **Capital Vault**. - **Project Homepage**: **[https://jastx.com](https://jastx.com)**
- **Trading Portal**: **[https://www.jastxmarket.com/](https://www.jastxmarket.com/)**
- **System Research Whitepaper**: **[docs/RESEARCH_OVERVIEW.md](docs/RESEARCH_OVERVIEW.md)**

Use our official portals above, or self-host your own copy with every feature unlocked.

> [!NOTE]
> JASTX Market is an open-source quantitative engineering platform and not a registered brokerage. Market data freshness depends on your configured data provider (Finnhub / Yahoo Finance / IBKR). Nothing in this repository constitutes financial or investment advice.

---

## 📋 Table of Contents

1. [🔋 Features](#-features)
2. [📸 Live Terminal Screenshots](#-live-terminal-screenshots)
3. [⏱️ How Fresh Is the Data](#️-how-fresh-is-the-data)
4. [🏗️ Panoramic Architecture](#️-panoramic-architecture)
5. [⚙️ Tech Stack](#️-tech-stack)
6. [🚀 Quick Start](#-quick-start)
7. [🔐 Environment Variables](#-environment-variables)
8. [🐳 Self-Hosting: Docker, Railway, Vercel](#-self-hosting-docker-railway-vercel)
9. [🧱 Project Structure](#-project-structure)
10. [🌍 Market Support](#-market-support)
11. [🧪 Scripts and Tests](#-scripts-and-tests)
12. [🛡️ Security & Capital Vault](#️-security--capital-vault)
13. [💎 Plans & Managed Subscriptions](#-plans--managed-subscriptions)
14. [🌱 NOKI Research Group Manifesto](#-noki-research-group-manifesto)
15. [🤝 Contributing, License & Acknowledgements](#-contributing-license--acknowledgements)

---

## 🔋 Features

- **🤖 4-Agent AI Investment Committee (`AI Quant Desk`)** — Enter any US ticker and a natural-language strategy objective; four specialized agents (*Macro Regime Sentinel*, *Technical & RSI-2 Scanner*, *GS Chief Risk Officer*, *AI Strategy Architect*) collaborate, execute a live **NautilusTrader** backtest, and return a `0–100` consensus verdict.
- **🧬 Pine Lab (TradingView → Rust Transpiler)** — Paste any TradingView Pine Script v4/v5/v6 strategy to auto-compile into **NautilusTrader Python** and run offline US equity backtests with zero TradingView paywalls.
- **⚡ 7 Built-In Battle-Tested Strategies** — `ATR SuperTrend`, `Connors RSI-2 + EMA200`, `Donchian Turtle Breakout`, `Bollinger Volatility Breakout`, `EMA Trend Crossover`, `MACD Momentum`, and `RSI(14) Mean Reversion`.
- **🗄️ Man Group ArcticDB Storage** — Institutional versioned DataFrame storage (`lmdb://`) with automatic snapshot versioning and sub-millisecond reads.
- **📊 Goldman-Style Institutional Risk Matrix** — 1D VaR (95%), CVaR / Expected Shortfall, Sortino Ratio, Calmar Ratio, Annualized Volatility, Half-Kelly optimal sizing, Monthly Returns Heatmap, and strict Look-Ahead Bias Audit telemetry.
- **📡 US Equity Signal Radar & Live TradingView Charts** — Real-time embedded TradingView charting, Finnhub multi-key round-robin quotes (with automatic Yahoo Finance fallback), and live `^VIX` + `SPY EMA200` Macro Regime detection.
- **🧩 Grid Parameter Optimizer & Multi-Asset Portfolio** — In-memory parameter grid search ranked by Sharpe/Return with one-click *Apply & Run*, plus equal-weight multi-symbol basket backtesting with per-asset attribution.
- **🔒 Isolated Capital Vault & IBKR Runner** — Hard-coded risk circuit breakers (`GET /api/v1/vault/status`) and a paper-first Interactive Brokers `TradingNode` runner (`python -m jastx.live.ibkr_runner --dry-run`).

---

## 📸 Live Terminal Screenshots & Video Showcase

### Product Showcase Videos

**01 · AI Quantitative Execution & Terminal Overview**

https://github.com/user-attachments/assets/13576756-7146-43c3-a3ff-fc758bc70631

**02 · Real-Time Market Signals & Strategy Analytics**

https://github.com/user-attachments/assets/e0506d38-c92f-48f8-a0eb-a0e553bfc3e9

**03 · Autonomous AI Trading Workflow**

https://github.com/user-attachments/assets/ff328b13-659e-42fd-9e35-60d514cb4d2a

### AI Quant Desk — 4-Agent Investment Committee, TradingView Live Feed & Capital Vault
<img src="docs/screenshots/ai-desk.png" alt="JASTX Market AI Quant Desk" width="100%" />

### Pine Lab — TradingView Pine Script v5 → NautilusTrader Rust Transpiler & Backtest
<img src="docs/screenshots/pine-lab.png" alt="JASTX Market Pine Lab Transpiler" width="100%" />

---

## ⏱️ How Fresh Is the Data

- **Live Charts**: Real-time US equity candles via TradingView embeds (`NASDAQ`, `NYSE`, `AMEX`).
- **Quotes**: Cached for `60s` by default (`JASTX_QUOTE_CACHE_TTL_SECONDS`). Configure multiple comma-separated free keys in `JASTX_FINNHUB_API_KEYS` for round-robin rotation (`60 req/min` per key); falls back automatically to free Yahoo Finance if unconfigured.
- **Backtest Historical Bars**: Stored locally in **Man Group ArcticDB** with versioned snapshots and millisecond telemetry.
- **Offline / CI Mode**: Pass `data_source: "synthetic"` for 100% deterministic offline testing.

---

## 🏗️ Panoramic Architecture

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

## ⚙️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Execution & Backtest Core** | [NautilusTrader](https://github.com/nautechsystems/nautilus_trader) (Rust + Python 3.11) |
| **Financial Time-Series DB** | [Man Group ArcticDB](https://github.com/man-group/ArcticDB) (`lmdb://` versioned store) |
| **API Orchestrator** | FastAPI, Pydantic v2, Uvicorn |
| **Frontend Terminal** | Next.js 15, React 19, TypeScript, Tailwind CSS v4, Recharts, TradingView Embeds |
| **Market Data & Broker** | Finnhub (multi-key), Yahoo Finance (`yfinance`), Interactive Brokers (`TradingNode`) |
| **DevOps & CI** | Docker Compose, GitHub Actions (`ubuntu-22.04` + Node 20), Vercel, Railway |

---

## 🚀 Quick Start

```bash
# 1. Verify local prerequisites (Python 3.11+, uv, Node 20+)
node scripts/check-env.mjs

# 2. Start the Backend (NautilusTrader + ArcticDB + FastAPI)
cd backend
uv venv --python 3.11
uv pip install -e ".[dev]"
.venv/Scripts/uvicorn jastx.api.app:app --reload --port 8000
# macOS / Linux: .venv/bin/uvicorn jastx.api.app:app --reload --port 8000

# 3. Start the Frontend Terminal (in a second terminal)
cd frontend
npm install
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** (`JASTX.COM` System Homepage), **[http://localhost:3000/terminal](http://localhost:3000/terminal)** (AI Quant Terminal), **[http://localhost:3000/manifesto](http://localhost:3000/manifesto)** (NOKI Manifesto), and **[http://localhost:8000/docs](http://localhost:8000/docs)** (Swagger API). See [API_DOCS.md](API_DOCS.md) for full endpoint documentation.

---

## 🔐 Environment Variables

Copy `.env.example` to `.env`. Everything runs out of the box with **zero API keys required**; optional keys unlock live Finnhub quotes and LLM-enhanced summaries:

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `JASTX_FINNHUB_API_KEYS` | No | `""` | Comma-separated Finnhub keys for round-robin rotation (`60 req/min` each) |
| `JASTX_QUOTE_CACHE_TTL_SECONDS` | No | `60` | Quote memory cache TTL in seconds |
| `JASTX_OPENAI_API_KEY` | No | `""` | Optional OpenAI-compatible key for LLM-enhanced attribution reports |
| `JASTX_OPENAI_BASE_URL` | No | `https://api.openai.com/v1` | Custom OpenAI-compatible endpoint (OpenRouter, DeepSeek, local vLLM, etc.) |
| `JASTX_OPENAI_MODEL` | No | `gpt-4o-mini` | Model ID used when `JASTX_OPENAI_API_KEY` is configured |
| `NEXT_PUBLIC_API_BASE` | No | `http://localhost:8000/api/v1` | Backend API URL consumed by Next.js frontend |

---

## 🐳 Self-Hosting: Docker, Railway, Vercel

- **Docker Compose (Full Stack)**:
  ```bash
  cp .env.example .env
  docker compose up --build -d
  ```
- **Railway (Backend)**: Pre-configured via [railway.json](railway.json) using `backend/Dockerfile` with `/api/v1/health` healthcheck.
- **Vercel (Frontend)**: Pre-configured via [vercel.json](vercel.json) pointing to `frontend/`. Set `NEXT_PUBLIC_API_BASE` to your deployed backend URL.

---

## 🧱 Project Structure

```text
jastxmarket/
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug report & feature request templates
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/ci.yml         # Automated Pytest (Nautilus + ArcticDB) & Next.js build CI
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml
│   ├── src/jastx/
│   │   ├── ai/                  # 4-Agent Quant Desk, VIX Regime, Pine Transpiler, AI Analyst
│   │   ├── api/                 # FastAPI endpoints & Pydantic v2 schemas
│   │   ├── data/                # Man Group ArcticDB store, Finnhub/Yahoo quotes, OHLCV adapters
│   │   ├── engine/              # NautilusTrader BacktestEngine, Risk Engine, Portfolio orchestrator
│   │   ├── live/                # Interactive Brokers (IBKR) paper/live runner with guardrails
│   │   └── strategies/          # 7 native NautilusTrader strategies (SuperTrend, RSI-2, Turtle, etc.)
│   └── tests/                   # Pytest unit & API integration suite
├── frontend/
│   ├── Dockerfile
│   └── src/
│       ├── app/                 # Quant Terminal (/) & NOKI Manifesto (/manifesto)
│       └── components/          # QuantWorkbench, PineLabPanel, TradingViewChart
├── docs/
│   ├── banner.svg               # Custom hero banner
│   └── screenshots/             # Live terminal HD screenshots
├── scripts/
│   ├── check-env.mjs            # Environment preflight check
│   └── seed-arcticdb.py         # Pre-warm ArcticDB with US equities
├── API_DOCS.md                  # REST API reference
├── CHANGELOG.md                 # Version history
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── MARKET_SUPPORT.md            # Global market & feed coverage matrix
├── Makefile                     # Common dev/test/docker shortcuts
├── SECURITY.md                  # Capital Vault security policy
├── docker-compose.yml
├── railway.json
└── vercel.json
```

---

## 🌍 Market Support

Full exchange and data-feed coverage matrix is documented in [MARKET_SUPPORT.md](MARKET_SUPPORT.md).

---

## 🧪 Scripts and Tests

```bash
# Check local toolchain
node scripts/check-env.mjs

# Run all 9 backend unit & API tests (NautilusTrader + ArcticDB + Pine Lab + AI Desk)
cd backend && .venv/Scripts/pytest -v

# Pre-warm ArcticDB with top US equities & ETFs
cd backend && .venv/Scripts/python ../scripts/seed-arcticdb.py

# Dry-run Interactive Brokers paper trading configuration
cd backend && .venv/Scripts/python -m jastx.live.ibkr_runner --symbol AAPL --strategy rsi2_connors --dry-run

# Verify Next.js production build
cd frontend && npm run build
```

---

## 🛡️ Security & Capital Vault

JASTX Market enforces paper-first broker port guards, hard-coded max daily loss & order notional limits, and VIX-driven dynamic cash floors. See [SECURITY.md](SECURITY.md) for architecture details and responsible vulnerability disclosure.

---

## 💎 Plans & Managed Subscriptions

JASTX Market follows an **Open-Core** model: the full backtesting engine, Pine Lab transpiler, and local terminal are **100% open-source (MIT)** forever. For active traders and institutional desks who want managed low-latency infrastructure, dedicated data feeds, and SLA-backed execution support, we offer managed plans on **[jastx.com/#pricing](https://jastx.com/#pricing)** and **[jastxmarket.com](https://www.jastxmarket.com/)**:

| Capability | Open-Source (`$0` / forever) | Pro Quant (`$999` / year) | Institutional Desk (`$2,999` / year) |
| :--- | :---: | :---: | :---: |
| **NautilusTrader Rust Core & 7 Built-In Strategies** | ✅ Included | ✅ Included | ✅ Included |
| **Local Man Group ArcticDB & Docker Self-Host** | ✅ Included | ✅ Included | ✅ Managed S3 Cluster |
| **Pine Lab (TradingView Pine v4/v5/v6 → Rust)** | ✅ Standard | ✅ Full Auto-Transpiler | ✅ Bespoke Porting by NOKI |
| **4-Agent AI Investment Committee** | BYO API Key | ✅ Unlimited Managed LLM | ✅ Dedicated Private Models |
| **Live US Market Feeds & Liquidity Heatmap** | Free Tier (Yahoo / BYO Finnhub) | ✅ Managed Low-Latency Feeds | ✅ Multi-Venue Institutional Feeds |
| **IBKR Paper/Live Execution & Capital Vault** | Self-Managed | ✅ Managed Bridge + Alerts | ✅ Isolated Multi-Account Vault |
| **Engineering Support & SLA** | GitHub Community | Priority Updates | ✅ 1-on-1 NOKI Quant Support |

- **Compare Plans**: **[https://jastx.com/#pricing](https://jastx.com/#pricing)**
- **Activate Subscription / Trading Portal**: **[https://www.jastxmarket.com/](https://www.jastxmarket.com/)**

---

## 🌱 NOKI Research Group Manifesto

> **Born from the Core DNA of TradingView. Pioneering the AI Era of Global Quantitative Trading.**
>
> We are the **NOKI Automated Quantitative Research Group**—an elite engineering and quant team rooted directly within the TradingView ecosystem. For years, we have built and witnessed the charting and automated execution infrastructure relied upon by tens of millions of traders worldwide. Yet, as large language models and autonomous agents reshape the technological landscape, legacy rule-based frameworks are reaching their limits.
>
> Rising to meet this paradigm shift, we made a bold decision: to break free from conventional constraints, architect **JASTX Market** from the ground up, and release it **100% open-source** to empower the global developer and trading community.
>
> From real-time market perception and autonomous reasoning to frictionless automated execution, **JASTX Market** is eliminating the technological divide between institutions and independent builders—accelerating the future of AI-driven trading automation.
>
> **The codebase is open. The new era begins now. Join us and help forge the next global standard in intelligent trading.**

---

## 🤝 Contributing, License & Acknowledgements

- **Maintainer**: [@nazribenla](https://github.com/nazribenla) · **NOKI Automated Quantitative Research Group**
- **Contributing**: Pull requests, new NautilusTrader strategies, Pine transpiler rules, and broker adapters are warmly welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- **Changelog**: See [CHANGELOG.md](CHANGELOG.md).
- **License**: Released under the [MIT License](LICENSE).
- **Acknowledgements**: Built on the shoulders of [NautilusTrader](https://github.com/nautechsystems/nautilus_trader), [Man Group ArcticDB](https://github.com/man-group/ArcticDB), [TradingView](https://www.tradingview.com/), [Finnhub](https://finnhub.io/), [FastAPI](https://fastapi.tiangolo.com/), and [Next.js](https://nextjs.org/).
