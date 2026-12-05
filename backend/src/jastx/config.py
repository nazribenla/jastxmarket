"""Application settings for JASTX Market backend."""

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="JASTX_", env_file=".env", extra="ignore")

    app_name: str = "JASTX Market Quantitative Trading API"
    app_version: str = "0.4.0"
    api_prefix: str = "/api/v1"
    data_cache_dir: Path = Path(__file__).resolve().parents[2] / "data_cache"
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
    ]


settings = Settings()
settings.data_cache_dir.mkdir(parents=True, exist_ok=True)
