from urllib.parse import urlparse


def validate_safe_url_or_asset_path(
    value: str | None,
    *,
    allow_relative_path: bool = False,
) -> str | None:
    """Validate that an external URL or local asset path uses a safe scheme."""
    if value is None:
        return None
    normalized = value.strip()
    if not normalized:
        return None

    if allow_relative_path and normalized.startswith("/"):
        if normalized.startswith("//") or "\\" in normalized:
            raise ValueError(f"Unsafe relative asset path: '{value}'")
        return normalized

    parsed = urlparse(normalized)
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
        raise ValueError(
            f"URL must use http(s) with a valid host: '{value}'"
        )
    return normalized
