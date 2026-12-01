from app.core.config import Settings
from app.core.enums import BookingStatus, SeatCategory, SeatStatus, UserRole


def test_default_settings_are_safe_for_local_dev() -> None:
    settings = Settings()
    assert settings.app_name == "VISTACINÉ"
    assert settings.api_prefix == "/api/v1"
    assert settings.seat_hold_ttl_seconds == 600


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
