from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, model_validator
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
    redis_url: str | None = "redis://localhost:6379/0"

    secret_key: str = "replace-with-a-long-random-secret-at-least-32-chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=30, ge=1, le=1440)
    seat_hold_ttl_seconds: int = Field(default=600, ge=60, le=3600)

    # Movie provider & TMDB licensing gate (live TMDB disabled by default)
    movie_provider: Literal["fixture", "tmdb"] = "fixture"
    tmdb_enabled: bool = False
    tmdb_commercial_license_approved: bool = False
    tmdb_access_token: SecretStr | None = None
    tmdb_base_url: str = "https://api.themoviedb.org/3"
    tmdb_image_base_url: str = "https://image.tmdb.org/t/p"
    tmdb_region: str = Field(default="IN", pattern=r"^[A-Z]{2}$")

    movie_cache_ttl_seconds: int = Field(default=300, ge=1, le=86400)
    movie_cache_max_entries: int = Field(default=512, ge=16, le=10000)
    http_timeout_seconds: float = Field(default=8.0, gt=0.1, le=60.0)

    @property
    def is_tmdb_permitted(self) -> bool:
        """Return True only when TMDB is enabled, commercially cleared, and has a token."""
        token = (
            self.tmdb_access_token.get_secret_value().strip()
            if self.tmdb_access_token is not None
            else ""
        )
        return (
            self.tmdb_enabled
            and self.tmdb_commercial_license_approved
            and bool(token)
        )

    @model_validator(mode="after")
    def validate_provider_gates(self) -> "Settings":
        if self.movie_provider == "tmdb":
            if not self.tmdb_enabled:
                raise ValueError(
                    "TMDB_ENABLED must be true when MOVIE_PROVIDER='tmdb'."
                )
            if not self.tmdb_commercial_license_approved:
                raise ValueError(
                    "TMDB_COMMERCIAL_LICENSE_APPROVED must be true before enabling "
                    "live TMDB integration."
                )
            token = (
                self.tmdb_access_token.get_secret_value().strip()
                if self.tmdb_access_token is not None
                else ""
            )
            if not token:
                raise ValueError(
                    "TMDB_ACCESS_TOKEN must be configured when MOVIE_PROVIDER='tmdb'."
                )
        return self


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
