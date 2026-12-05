# Security Policy & Capital Vault Architecture

## Defense-in-Depth Execution Controls

JASTX Market is engineered by the **NOKI Automated Quantitative Research Group** with strict programmatic safeguards to protect trading capital and API credentials:

1. **Paper-First Port Guard**: `jastx.live.ibkr_runner` enforces `paper_mode=True` by default and refuses to connect to Interactive Brokers live ports (`7496` / `4001`) unless `--live` is explicitly passed.
2. **Hard-Coded Risk Circuit Breakers**:
   - **Max Daily Loss Limit**: Configurable hard stop (`$2,000` / `-2.0%` default).
   - **Max Single-Order Notional Cap**: Prevents fat-finger or hallucinated LLM order sizing (`$25,000` default).
   - **VIX Dynamic Cash Floor**: Automatically enforces `10%` (`RISK_ON`), `30%` (`CAUTIOUS`), or `50%` (`RISK_OFF`) cash reserves based on live market volatility.
3. **Zero-Secret Repository Hygiene**: All API keys (`JASTX_FINNHUB_API_KEYS`, `JASTX_OPENAI_API_KEY`, broker credentials) are loaded exclusively from environment variables or local `.env` files ignored by Git.

## Reporting a Vulnerability

If you discover a security vulnerability, please **do not** open a public GitHub issue. Contact the maintainers privately via GitHub Security Advisories or email `support@jastockglobal.com`. We aim to acknowledge reports within 48 hours.
