"""Application settings for JASTX Market backend."""

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="JASTX_", env_file=".env", extra="ignore")

    app_name: str = "JASTX Market Quantitative Trading API"
    app_version: str = "0.4.0"
    api_prefix: str = "/api/v1"
    data_cache_dir: Path = Path(__file__).resolve().parents[2] / "data_cache"
    ledger_db_path: Path = Path(__file__).resolve().parents[2] / "data_cache" / "jastx_ledger.db"
    oms_paper_mode: bool = True
    oms_max_single_order_usd: float = 50_000.0
    deposit_webhook_secret: str = "jastx-dev-webhook-secret-change-in-prod"
    wallet_challenge_ttl_seconds: int = 300
    treasury_wallet_address: str = ""
    eth_rpc_urls: str = (
        "https://ethereum-rpc.publicnode.com,"
        "https://eth.merkle.io,"
        "https://1rpc.io/eth,"
        "https://eth.drpc.org"
    )
    finnhub_api_keys: str = ""  # Comma-separated Finnhub free keys for round-robin rotation
    quote_cache_ttl_seconds: int = 60
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"
    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://jastx.com",
        "https://www.jastx.com",
        "https://www.jastxmarket.com",
        "https://jastxmarket.com",
        "https://nazribenla.github.io",
    ]


settings = Settings()
settings.data_cache_dir.mkdir(parents=True, exist_ok=True)
