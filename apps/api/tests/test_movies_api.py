from fastapi.testclient import TestClient

from app.core.enums import DataSourceMode
from app.integrations.movies import (
    MovieListQuery,
    ProviderDisabledError,
    ProviderRateLimitError,
)
from app.main import app
from app.services.movie_cache import MovieCache
from app.services.movie_service import MovieService, get_movie_service

client = TestClient(app)


def test_list_movies_endpoint_with_filters_and_pagination() -> None:
    response = client.get("/api/v1/movies?status=now_showing&page=1&page_size=2")
    assert response.status_code == 200
    payload = response.json()
    assert payload["data_source"] == "fixture"
    assert payload["attribution"]["commercial_cleared"] is True
    assert len(payload["items"]) == 2
    assert payload["pagination"]["total_items"] == 4
    assert payload["pagination"]["has_next"] is True

    filtered = client.get("/api/v1/movies?q=Monsoon&city=mumbai")
    assert filtered.status_code == 200
    assert [m["slug"] for m in filtered.json()["items"]] == ["monsoon-meridian"]


def test_movie_detail_and_genres_endpoints() -> None:
    detail_res = client.get("/api/v1/movies/monsoon-meridian")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["title"] == "Monsoon Meridian"
    assert detail["is_sample_fixture"] is True
    assert len(detail["cast"]) >= 1
    assert len(detail["crew"]) >= 1
    assert len(detail["media"]) >= 1

    genres_res = client.get("/api/v1/genres")
    assert genres_res.status_code == 200
    genres_payload = genres_res.json()
    assert genres_payload["data_source"] == "fixture"
    assert any(g["slug"] == "drama" for g in genres_payload["items"])


def test_movie_api_structured_errors() -> None:
    invalid_slug = client.get("/api/v1/movies/INVALID_SLUG")
    assert invalid_slug.status_code == 400
    assert invalid_slug.json()["code"] == "INVALID_SLUG"

    missing_movie = client.get("/api/v1/movies/nonexistent-film")
    assert missing_movie.status_code == 404
    assert missing_movie.json()["code"] == "MOVIE_NOT_FOUND"

    invalid_page = client.get("/api/v1/movies?page=0")
    assert invalid_page.status_code == 422
    assert invalid_page.json()["code"] == "VALIDATION_ERROR"


def test_movie_api_maps_provider_gate_and_rate_limit_errors() -> None:
    class DisabledProvider:
        provider_name = DataSourceMode.TMDB

        async def list_movies(self, _query: MovieListQuery):
            raise ProviderDisabledError("TMDB commercial license not approved.")

        async def get_movie_by_slug(self, _slug: str):
            raise ProviderRateLimitError("Rate limited.")

        async def list_genres(self):
            raise ProviderDisabledError("TMDB disabled.")

    override_service = MovieService(
        provider=DisabledProvider(),  # type: ignore[arg-type]
        cache=MovieCache(redis_url=None),
    )
    app.dependency_overrides[get_movie_service] = lambda: override_service
    try:
        res_disabled = client.get("/api/v1/movies")
        assert res_disabled.status_code == 503
        assert res_disabled.json()["code"] == "PROVIDER_DISABLED"

        res_rate_limit = client.get("/api/v1/movies/tmdb-42")
        assert res_rate_limit.status_code == 429
        assert res_rate_limit.json()["code"] == "PROVIDER_RATE_LIMITED"
    finally:
        app.dependency_overrides.clear()
