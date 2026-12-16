from dataclasses import dataclass
from typing import Protocol

from app.core.enums import DataSourceMode, MovieStatus
from app.schemas.movies import (
    GenreListResponseSchema,
    MovieDetailSchema,
    MovieListResponseSchema,
)


class MovieProviderError(Exception):
    """Base domain exception for movie catalog providers."""

    code: str = "PROVIDER_ERROR"
    status_code: int = 502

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


class ProviderDisabledError(MovieProviderError):
    code = "PROVIDER_DISABLED"
    status_code = 503


class MovieNotFoundError(MovieProviderError):
    code = "MOVIE_NOT_FOUND"
    status_code = 404


class InvalidSlugError(MovieProviderError):
    code = "INVALID_SLUG"
    status_code = 400


class ProviderRateLimitError(MovieProviderError):
    code = "PROVIDER_RATE_LIMITED"
    status_code = 429


class ProviderUpstreamError(MovieProviderError):
    code = "PROVIDER_UNAVAILABLE"
    status_code = 502


@dataclass(frozen=True)
class MovieListQuery:
    """Normalized filter & pagination parameters across all movie providers."""

    status: MovieStatus | None = None
    query: str | None = None
    language: str | None = None
    genre: str | None = None
    city: str | None = None
    page: int = 1
    page_size: int = 20


class MovieCatalogProvider(Protocol):
    """Provider-independent contract implemented by fixture, TMDB, and operator sources."""

    @property
    def provider_name(self) -> DataSourceMode: ...

    async def list_movies(self, query: MovieListQuery) -> MovieListResponseSchema: ...

    async def get_movie_by_slug(self, slug: str) -> MovieDetailSchema: ...

    async def list_genres(self) -> GenreListResponseSchema: ...
