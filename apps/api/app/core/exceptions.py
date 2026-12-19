class ApiDomainError(Exception):
    """Base domain exception mapped to structured ApiErrorResponse JSON."""

    code: str = "DOMAIN_ERROR"
    status_code: int = 500

    def __init__(
        self,
        message: str,
        *,
        code: str | None = None,
        status_code: int | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        if code is not None:
            self.code = code
        if status_code is not None:
            self.status_code = status_code


class DatabaseUnavailableError(ApiDomainError):
    code = "DATABASE_UNAVAILABLE"
    status_code = 503
