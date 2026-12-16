import pytest
from pydantic import SecretStr, ValidationError

from app.core.config import Settings
from app.core.enums import BookingStatus, SeatCategory, SeatStatus, UserRole


def test_default_settings_are_safe_for_local_dev() -> None:
    settings = Settings()
    assert settings.app_name == "VISTACINÉ"
    assert settings.api_prefix == "/api/v1"
    assert settings.seat_hold_ttl_seconds == 600
    assert settings.movie_provider == "fixture"
    assert settings.tmdb_enabled is False
    assert settings.tmdb_commercial_license_approved is False
    assert settings.is_tmdb_permitted is False
    assert settings.movie_cache_ttl_seconds == 300


def test_tmdb_licensing_gate_rejects_partial_or_unlicensed_configuration() -> None:
    with pytest.raises(ValidationError, match="TMDB_ENABLED"):
        Settings(movie_provider="tmdb", tmdb_enabled=False)

    with pytest.raises(ValidationError, match="TMDB_COMMERCIAL_LICENSE_APPROVED"):
        Settings(
            movie_provider="tmdb",
            tmdb_enabled=True,
            tmdb_commercial_license_approved=False,
            tmdb_access_token=SecretStr("secret-token-value"),
        )

    with pytest.raises(ValidationError, match="TMDB_ACCESS_TOKEN"):
        Settings(
            movie_provider="tmdb",
            tmdb_enabled=True,
            tmdb_commercial_license_approved=True,
            tmdb_access_token=SecretStr("   "),
        )


def test_valid_tmdb_configuration_redacts_secret_in_repr() -> None:
    raw_secret = "super-sensitive-tmdb-bearer-token"
    settings = Settings(
        movie_provider="tmdb",
        tmdb_enabled=True,
        tmdb_commercial_license_approved=True,
        tmdb_access_token=SecretStr(raw_secret),
    )
    assert settings.is_tmdb_permitted is True
    assert raw_secret not in repr(settings)


def test_invalid_region_and_ttl_rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(tmdb_region="india")

    with pytest.raises(ValidationError):
        Settings(movie_cache_ttl_seconds=0)


def test_domain_enums_match_blueprint_contracts() -> None:
    assert [c.value for c in SeatCategory] == [
        "standard",
        "premium",
        "recliner",
        "couple",
        "accessible",
    ]
    assert [s.value for s in SeatStatus] == [
        "available",
        "held",
        "booked",
        "blocked",
        "unavailable",
    ]
    assert BookingStatus.SEATS_HELD.value == "seats_held"
    assert BookingStatus.CONFIRMED.value == "confirmed"
    assert UserRole.OPERATOR.value == "operator"
