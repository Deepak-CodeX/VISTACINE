import re
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError, available_timezones

_FIXED_OFFSET_RE = re.compile(
    r"^(?:UTC|GMT)?[+-]\d{1,2}(?::?\d{2})?$|^Etc/GMT",
    re.IGNORECASE,
)


def validate_iana_timezone(value: str) -> str:
    """
    Validate that value is a canonical IANA timezone identifier (e.g. 'Asia/Kolkata'),
    explicitly rejecting fixed offsets such as '+05:30', 'UTC+5', or 'Etc/GMT+5'.
    """
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Timezone identifier must not be empty.")
    if _FIXED_OFFSET_RE.match(cleaned):
        raise ValueError(
            f"Fixed offset timezone '{cleaned}' is not permitted; use an IANA identifier."
        )
    if cleaned != "UTC" and "/" not in cleaned:
        raise ValueError(
            f"Timezone '{cleaned}' must be a canonical Region/City IANA identifier."
        )

    valid_zones = available_timezones()
    if valid_zones and cleaned not in valid_zones:
        raise ValueError(f"Unknown IANA timezone identifier: '{cleaned}'.")

    try:
        ZoneInfo(cleaned)
    except ZoneInfoNotFoundError as exc:
        raise ValueError(f"Unknown IANA timezone identifier: '{cleaned}'.") from exc

    return cleaned
