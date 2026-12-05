# JASTX System Research Overview

### Core Manifesto: Retail Trades Noise. We Trade AI & Deterministic Code.

Born from the core engineering and quantitative DNA of TradingView, **JASTX Market** (developed by the **NOKI Automated Quantitative Research Group**) is a 100% open-source, institutional-grade AI-native quantitative trading infrastructure.

For years, independent systematic traders have been trapped by three structural fractures:
1. The divide between charting research and live execution;
2. The tail risks of unguarded LLM hallucinations;
3. The prohibitive paywalls of proprietary institutional software.

Built from first principles, **JASTX** unifies **multi-dimensional market perception**, **autonomous multi-agent reasoning**, **deterministic Rust execution**, and a **hard-coded capital risk vault** into a single cohesive architecture—eliminating the technological divide between top-tier hedge funds and independent builders.

- **Project Homepage**: [https://jastx.com](https://jastx.com)
- **Trading Portal**: [https://www.jastxmarket.com/](https://www.jastxmarket.com/)
- **Source Code**: [https://github.com/nazribenla/jastxmarket](https://github.com/nazribenla/jastxmarket)

---

## I. Six Core Architectural Pillars

### 1. PineLab — Full-Spectrum TradingView Fusion & Pine Script → Rust Transpiler
Paste any TradingView Pine Script v4/v5/v6 strategy to compile it directly into production-ready **NautilusTrader** Python/Rust modules. Natively bundled with 7 institutional strategies (including `ATR SuperTrend`, `Connors RSI-2`, `Donchian Turtle`, and `Bollinger Breakout`) and TradingView's dynamic benchmarks, PineLab unlocks multi-year, zero-look-ahead-bias local backtesting with zero chart paywalls.

### 2. 60 FPS TradingView-Native Liquidity Heatmap
An X-ray radar for institutional order flow. By ingesting multi-venue open interest and order-book depth across US equities, ETFs, and crypto derivatives, our high-FPS **Viridis Liquidity Engine** projects forced liquidation clusters and stop-hunt zones directly behind your candles—detecting stop-sweep absorption in real time and alerting the AI Desk before price reacts.

### 3. AI-Desk — 4-Agent Autonomous Investment Committee
Instead of letting a single LLM blindly place trades, JASTX orchestrates four specialized agents in a structured adversarial workflow:
- **Macro VIX Regime Sentinel**: Monitors live VIX volatility and cross-market liquidity to classify `RISK_ON`, `CAUTIOUS`, and `RISK_OFF` regimes.
- **Technical RSI-2 & Structure Scanner**: Screens high-conviction pullback and breakout setups across US equities.
- **Chief Risk Officer**: Audits tail risk and drawdown exposure with deterministic veto power.
- **AI Strategy Architect**: Translates natural-language research intent into verified Rust/Python backtests.

### 4. NautilusTrader Rust-Native Deterministic Execution Core
Powered by a nanosecond-class, event-driven Rust Order Management System (OMS) and backtester, JASTX guarantees **100% backtest-to-live code parity** and strict zero-look-ahead-bias enforcement.

### 5. Man Group ArcticDB Versioned Data Store
Built on **ArcticDB**—the institutional DataFrame engine pioneered by Man Group—providing local storage for US equities and ETFs with automatic snapshot versioning and sub-millisecond reads for full research reproducibility.

### 6. Capital Vault — Defense-in-Depth Risk & Custody Gate
Every autonomous order routed to **Interactive Brokers (IBKR)** must pass through an isolated, deterministic risk firewall featuring:
- Real-time **1D VaR (95%)**, **CVaR** tail-risk analytics, **Sortino** & **Calmar** ratios, and **Half-Kelly** position sizing;
- Hard-coded single-order notional caps, daily loss circuit breakers, dynamic VIX-indexed cash floors (`10%–50%`), and strict Paper/Live port isolation.

---

## II. Open-Source Foundation & Institutional Acceleration

- **100% MIT-Licensed Open-Source Core** ([github.com/nazribenla/jastxmarket](https://github.com/nazribenla/jastxmarket)): Deploy the entire stack locally via Docker Compose in 60 seconds with your own LLM API keys.
- **Pro Quant (`$999/yr`) & Institutional Desk (`$2,999/yr`)** ([jastx.com/#pricing](https://jastx.com/#pricing) · [jastxmarket.com](https://www.jastxmarket.com/)): Unlock dedicated low-latency US tick feeds, unlimited 4-Agent reasoning compute, full Pine Script → Rust auto-transpilation, isolated Capital Vault custody, and direct IBKR live execution pipelines engineered to maximize systematic alpha.
