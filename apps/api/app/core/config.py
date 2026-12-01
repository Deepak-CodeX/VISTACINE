from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "VISTACINÉ"
    app_env: Literal["development", "staging", "production", "test"] = "development"
    api_version: str = "0.1.0"
    api_prefix: str = "/api/v1"
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    database_url: str = (
        "postgresql+psycopg://vistacine:vistacine_dev@localhost:5432/vistacine"
    )
    redis_url: str = "redis://localhost:6379/0"

    secret_key: str = "replace-with-a-long-random-secret-at-least-32-chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    seat_hold_ttl_seconds: int = 600


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
