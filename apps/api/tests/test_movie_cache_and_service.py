import pytest
from pydantic import SecretStr
from redis.exceptions import ConnectionError as RedisConnectionError

from app.core.config import Settings
from app.core.enums import DataSourceMode
from app.integrations.movies import (
    FixtureMovieProvider,
    InvalidSlugError,
    MovieListQuery,
    ProviderDisabledError,
)
from app.schemas.movies import GenreListResponseSchema, GenreSchema
from app.services.movie_cache import MovieCache
from app.services.movie_service import MovieService, build_movie_provider


class FakeClock:
    def __init__(self) -> None:
        self.now = 100.0

    def __call__(self) -> float:
        return self.now


class FailingRedis:
    async def get(self, _key: str) -> str | None:
        raise RedisConnectionError("Redis offline")

    async def set(self, _key: str, _value: str, ex: int | None = None) -> None:
        raise RedisConnectionError("Redis offline")


class CountingProvider(FixtureMovieProvider):
    def __init__(self) -> None:
        self.list_calls = 0

    async def list_movies(self, query: MovieListQuery):
        self.list_calls += 1
        return await super().list_movies(query)


@pytest.mark.anyio
async def test_movie_cache_hit_miss_ttl_lru_and_provider_isolation() -> None:
    clock = FakeClock()
    cache = MovieCache(redis_url=None, ttl_seconds=60, max_entries=2, clock=clock)

    k_fixture = cache.build_key(DataSourceMode.FIXTURE, "genres", {"lang": "en"})
    k_tmdb = cache.build_key(DataSourceMode.TMDB, "genres", {"lang": "en"})
    assert k_fixture != k_tmdb

    sample = GenreListResponseSchema(
        items=[GenreSchema(id="g-1", slug="drama", name="Drama")],
        data_source=DataSourceMode.FIXTURE,
    )
    assert await cache.get_model(k_fixture, GenreListResponseSchema) is None

    await cache.set_model(k_fixture, sample)
    hit = await cache.get_model(k_fixture, GenreListResponseSchema)
    assert hit is not None
    assert hit.items[0].slug == "drama"
    assert await cache.get_model(k_tmdb, GenreListResponseSchema) is None

    # TTL expiry
    clock.now += 61.0
    assert await cache.get_model(k_fixture, GenreListResponseSchema) is None

    # Bounded LRU eviction (max_entries=2)
    await cache.set_model("k1", sample)
    await cache.set_model("k2", sample)
    await cache.set_model("k3", sample)
    assert await cache.get_model("k1", GenreListResponseSchema) is None
    assert await cache.get_model("k2", GenreListResponseSchema) is not None
    assert await cache.get_model("k3", GenreListResponseSchema) is not None


@pytest.mark.anyio
async def test_movie_cache_falls_back_gracefully_when_redis_fails() -> None:
    cache = MovieCache(
        redis_url=None,
        ttl_seconds=60,
        redis_client=FailingRedis(),
    )
    sample = GenreListResponseSchema(
        items=[GenreSchema(id="g-1", slug="drama", name="Drama")],
        data_source=DataSourceMode.FIXTURE,
    )
    await cache.set_model("genres:key", sample)
    loaded = await cache.get_model("genres:key", GenreListResponseSchema)
    assert loaded is not None
    assert loaded.items[0].name == "Drama"


@pytest.mark.anyio
async def test_movie_service_caches_results_and_validates_slug() -> None:
    provider = CountingProvider()
    cache = MovieCache(redis_url=None, ttl_seconds=120)
    service = MovieService(provider=provider, cache=cache)

    first = await service.list_movies(MovieListQuery(query="monsoon"))
    second = await service.list_movies(MovieListQuery(query="monsoon"))
    assert first.items[0].slug == second.items[0].slug
    assert provider.list_calls == 1

    with pytest.raises(InvalidSlugError):
        await service.get_movie_by_slug("Bad Slug!")


def test_build_movie_provider_blocks_unpermitted_tmdb() -> None:
    settings = Settings.model_construct(
        movie_provider="tmdb",
        tmdb_enabled=True,
        tmdb_commercial_license_approved=False,
        tmdb_access_token=SecretStr("token"),
    )
    with pytest.raises(ProviderDisabledError):
        build_movie_provider(settings)
