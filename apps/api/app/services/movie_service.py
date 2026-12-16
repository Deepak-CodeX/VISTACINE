from dataclasses import asdict
from functools import lru_cache

from app.core.config import Settings, get_settings
from app.integrations.movies import (
    FixtureMovieProvider,
    InvalidSlugError,
    MovieCatalogProvider,
    MovieListQuery,
    ProviderDisabledError,
    TmdbMovieProvider,
)
from app.schemas.movies import (
    CANONICAL_SLUG_REGEX,
    GenreListResponseSchema,
    MovieDetailSchema,
    MovieListResponseSchema,
)
from app.services.movie_cache import MovieCache


def build_movie_provider(settings: Settings) -> MovieCatalogProvider:
    """Instantiate the configured movie provider while enforcing TMDB licensing gates."""
    if settings.movie_provider == "tmdb":
        if not settings.is_tmdb_permitted:
            raise ProviderDisabledError(
                "Live TMDB integration is disabled until TMDB_ENABLED=true, "
                "TMDB_COMMERCIAL_LICENSE_APPROVED=true, and TMDB_ACCESS_TOKEN are set."
            )
        return TmdbMovieProvider(
            enabled=settings.tmdb_enabled,
            commercial_license_approved=settings.tmdb_commercial_license_approved,
            access_token=settings.tmdb_access_token,
            base_url=settings.tmdb_base_url,
            image_base_url=settings.tmdb_image_base_url,
            region=settings.tmdb_region,
            timeout_seconds=settings.http_timeout_seconds,
        )

    return FixtureMovieProvider()


class MovieService:
    """Application service coordinating provider queries, caching, and validation."""

    def __init__(self, provider: MovieCatalogProvider, cache: MovieCache) -> None:
        self._provider = provider
        self._cache = cache

    async def list_movies(self, query: MovieListQuery) -> MovieListResponseSchema:
        cache_key = self._cache.build_key(
            self._provider.provider_name,
            "list",
            asdict(query),
        )
        cached = await self._cache.get_model(cache_key, MovieListResponseSchema)
        if cached is not None:
            return cached

        response = await self._provider.list_movies(query)
        await self._cache.set_model(cache_key, response)
        return response

    async def get_movie_by_slug(self, slug: str) -> MovieDetailSchema:
        normalized = slug.strip()
        if not CANONICAL_SLUG_REGEX.match(normalized):
            raise InvalidSlugError(f"Invalid movie slug: '{slug}'")

        cache_key = self._cache.build_key(
            self._provider.provider_name,
            "detail",
            {"slug": normalized},
        )
        cached = await self._cache.get_model(cache_key, MovieDetailSchema)
        if cached is not None:
            return cached

        detail = await self._provider.get_movie_by_slug(normalized)
        await self._cache.set_model(cache_key, detail)
        return detail

    async def list_genres(self) -> GenreListResponseSchema:
        cache_key = self._cache.build_key(
            self._provider.provider_name,
            "genres",
        )
        cached = await self._cache.get_model(cache_key, GenreListResponseSchema)
        if cached is not None:
            return cached

        genres = await self._provider.list_genres()
        await self._cache.set_model(cache_key, genres)
        return genres


@lru_cache
def _get_shared_movie_cache() -> MovieCache:
    settings = get_settings()
    return MovieCache(
        redis_url=settings.redis_url,
        ttl_seconds=settings.movie_cache_ttl_seconds,
        max_entries=settings.movie_cache_max_entries,
    )


def get_movie_service() -> MovieService:
    """FastAPI dependency returning the configured MovieService."""
    settings = get_settings()
    provider = build_movie_provider(settings)
    return MovieService(provider=provider, cache=_get_shared_movie_cache())
