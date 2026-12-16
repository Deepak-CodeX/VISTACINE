import httpx
import pytest
from pydantic import SecretStr

from app.core.enums import DataSourceMode, MovieStatus
from app.integrations.movies import (
    FixtureMovieProvider,
    InvalidSlugError,
    MovieListQuery,
    MovieNotFoundError,
    ProviderDisabledError,
    ProviderRateLimitError,
    ProviderUpstreamError,
    TmdbMovieProvider,
)


@pytest.mark.anyio
async def test_fixture_provider_filtering_pagination_and_details() -> None:
    provider = FixtureMovieProvider()
    assert provider.provider_name == DataSourceMode.FIXTURE

    page1 = await provider.list_movies(
        MovieListQuery(status=MovieStatus.NOW_SHOWING, page=1, page_size=2)
    )
    assert len(page1.items) == 2
    assert page1.pagination.total_items == 4
    assert page1.pagination.total_pages == 2
    assert page1.pagination.has_next is True
    assert page1.data_source == DataSourceMode.FIXTURE
    assert all(item.is_sample_fixture for item in page1.items)

    search_result = await provider.list_movies(MovieListQuery(query="solar", genre="sci-fi"))
    assert [m.slug for m in search_result.items] == ["solar-archive"]

    detail = await provider.get_movie_by_slug("monsoon-meridian")
    assert detail.title == "Monsoon Meridian"
    assert len(detail.cast) >= 1
    assert len(detail.crew) >= 1
    assert len(detail.media) >= 1

    genres = await provider.list_genres()
    assert len(genres.items) >= 5

    with pytest.raises(InvalidSlugError):
        await provider.get_movie_by_slug("../bad-slug")

    with pytest.raises(MovieNotFoundError):
        await provider.get_movie_by_slug("unknown-film")


@pytest.mark.anyio
async def test_tmdb_provider_enforces_licensing_gate_without_network_calls() -> None:
    calls = 0

    def fail_if_called(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(200, json={})

    transport = httpx.MockTransport(fail_if_called)

    disabled_provider = TmdbMovieProvider(
        enabled=False,
        commercial_license_approved=True,
        access_token=SecretStr("token-123"),
        transport=transport,
    )
    with pytest.raises(ProviderDisabledError):
        await disabled_provider.list_movies(MovieListQuery())

    unlicensed_provider = TmdbMovieProvider(
        enabled=True,
        commercial_license_approved=False,
        access_token=SecretStr("token-123"),
        transport=transport,
    )
    with pytest.raises(ProviderDisabledError):
        await unlicensed_provider.get_movie_by_slug("tmdb-11")

    assert calls == 0


@pytest.mark.anyio
async def test_tmdb_provider_maps_mocked_responses_and_errors_safely() -> None:
    secret_token = "tmdb-secret-read-token"

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("Authorization") == f"Bearer {secret_token}"
        path = request.url.path

        if path == "/3/configuration":
            return httpx.Response(
                200,
                json={"images": {"secure_base_url": "https://image.tmdb.org/t/p/"}},
            )
        if path == "/3/genre/movie/list":
            return httpx.Response(
                200,
                json={
                    "genres": [
                        {"id": 18, "name": "Drama"},
                        {"id": 878, "name": "Science Fiction"},
                    ]
                },
            )
        if path == "/3/movie/now_playing":
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "id": 42,
                            "title": "Orbital Waltz",
                            "original_language": "en",
                            "genre_ids": [18, 878],
                            "release_date": "2026-10-15",
                            "poster_path": "/poster42.jpg",
                            "backdrop_path": "/backdrop42.jpg",
                        }
                    ],
                    "total_results": 1,
                    "total_pages": 1,
                },
            )
        if path == "/3/movie/42":
            return httpx.Response(
                200,
                json={
                    "id": 42,
                    "title": "Orbital Waltz",
                    "original_title": "Orbital Waltz",
                    "tagline": "Quiet telemetry.",
                    "overview": "A satellite archivist traces a lost transmission.",
                    "original_language": "en",
                    "runtime": 131,
                    "release_date": "2026-10-15",
                    "poster_path": "/poster42.jpg",
                    "backdrop_path": "/backdrop42.jpg",
                    "imdb_id": "tt1234567",
                    "genres": [{"id": 18, "name": "Drama"}],
                    "credits": {
                        "cast": [
                            {
                                "id": 7,
                                "name": "Elena Vance",
                                "character": "Dr. Rao",
                                "order": 0,
                            }
                        ],
                        "crew": [
                            {
                                "id": 8,
                                "name": "Vikram Sen",
                                "job": "Director",
                                "department": "Directing",
                            }
                        ],
                    },
                    "videos": {
                        "results": [
                            {
                                "id": "v1",
                                "site": "YouTube",
                                "key": "dQw4w9WgXcQ",
                                "type": "Trailer",
                                "name": "Teaser",
                            }
                        ]
                    },
                },
            )
        if path == "/3/movie/999":
            return httpx.Response(404, json={"status_message": "Not found"})
        if path == "/3/movie/429":
            return httpx.Response(429, json={"status_message": "Rate limit"})
        return httpx.Response(401, json={"status_message": "Invalid token"})

    provider = TmdbMovieProvider(
        enabled=True,
        commercial_license_approved=True,
        access_token=SecretStr(secret_token),
        transport=httpx.MockTransport(handler),
    )
    assert secret_token not in repr(provider)

    listed = await provider.list_movies(MovieListQuery())
    assert listed.data_source == DataSourceMode.TMDB
    assert listed.attribution.required is True
    assert listed.items[0].slug == "tmdb-42-orbital-waltz"
    assert listed.items[0].poster_url == "https://image.tmdb.org/t/p/w500/poster42.jpg"
    assert listed.items[0].is_sample_fixture is False

    detail = await provider.get_movie_by_slug("tmdb-42-orbital-waltz")
    assert detail.runtime_minutes == 131
    assert detail.cast[0].name == "Elena Vance"
    assert detail.crew[0].job == "Director"
    assert any(m.kind == "trailer" for m in detail.media)

    with pytest.raises(MovieNotFoundError):
        await provider.get_movie_by_slug("tmdb-999")

    with pytest.raises(ProviderRateLimitError):
        await provider.get_movie_by_slug("tmdb-429")

    with pytest.raises(ProviderUpstreamError) as exc_info:
        await provider.get_movie_by_slug("tmdb-401")
    assert secret_token not in str(exc_info.value)
