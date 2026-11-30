from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ORVEX API"
    environment: str = "development"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    supabase_url: str | None = None
    supabase_publishable_key: str | None = None
    default_country: str = "IN"
    default_currency: str = "INR"
    gemini_api_key: SecretStr | None = None
    gemini_primary_model: str = "gemini-3.1-flash-lite"
    openrouter_api_key: SecretStr | None = None
    openrouter_model: str = "openrouter/free"
    groq_api_key: SecretStr | None = None
    groq_model: str = "openai/gpt-oss-20b"
    groq_enabled: bool = False
    # Groq models may be billable on Developer accounts. Enable calls only after
    # the operator has confirmed the API key belongs to a zero-cost account.
    groq_zero_cost_confirmed: bool = False
    ai_default_provider: Literal["gemini", "openrouter", "groq"] = "gemini"
    ai_fallback_enabled: bool = True
    ai_paid_models_allowed: bool = False
    ai_monthly_budget_usd: float = Field(default=0, ge=0, le=0)
    ai_daily_user_limit: int = Field(default=10, ge=1, le=100)
    ai_daily_global_limit: int = Field(default=100, ge=1, le=1000)
    ai_max_output_tokens: int = Field(default=1500, ge=64, le=4096)
    ai_max_concurrent_requests: int = Field(default=2, ge=1, le=10)
    ai_cache_enabled: bool = True
    ai_cache_ttl_hours: int = Field(default=24, ge=1, le=72)

    model_config = SettingsConfigDict(
        env_file=str(Path(__file__).resolve().parents[3] / ".env"),
        env_ignore_empty=True,
        extra="ignore",
        case_sensitive=False,
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
