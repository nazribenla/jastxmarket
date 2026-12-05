# Market & Data Source Support

JASTX Market combines **free, zero-config market feeds** with institutional **Man Group ArcticDB** local versioning and **Interactive Brokers (IBKR)** live/paper execution.

| Market / Asset Class | Live Charting (TradingView Embed) | Quotes (Finnhub / Yahoo) | Historical Backtest (ArcticDB + Yahoo) | Paper / Live Execution (IBKR) |
| :--- | :---: | :---: | :---: | :---: |
| **US Equities (NYSE, NASDAQ, AMEX)** | Real-Time | Real-Time (Finnhub) / Daily (Yahoo) | Daily OHLCV (Auto-Adjusted) | Supported (`SMART` routing) |
| **US ETFs (`SPY`, `QQQ`, `IWM`, `DIA`)** | Real-Time | Real-Time (Finnhub) / Daily (Yahoo) | Daily OHLCV (Auto-Adjusted) | Supported (`SMART` routing) |
| **Macro Benchmarks (`^VIX`, `SPY`)** | Real-Time | Live Regime Engine | Daily OHLCV | Reference Index |
| **Global Equities (HK, EU, JP, CA)** | Delayed / Symbol-dependent | Yahoo Finance | Daily OHLCV (`.HK`, `.TO`, `.DE`) | Supported via IBKR |
| **Crypto Pairs (`BTC-USD`, `ETH-USD`)** | Real-Time | Yahoo / Finnhub | Daily OHLCV | Extensible via Nautilus Adapters |

## Data Freshness & Storage Architecture

1. **Historical Backtest Data**: Stored locally in **Man Group ArcticDB** (`lmdb://backend/data_cache/arcticdb`) with automatic snapshot versioning and sub-millisecond reads.
2. **Quote Caching**: Quotes are cached in memory for `JASTX_QUOTE_CACHE_TTL_SECONDS` (default `60s`). Add multiple comma-separated free keys in `JASTX_FINNHUB_API_KEYS` to scale throughput (`60 req/min` per key).
3. **Offline / CI Mode**: Pass `"data_source": "synthetic"` to any backtest, optimizer, portfolio, or AI Desk endpoint for deterministic offline verification without network access.
