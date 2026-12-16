import re
from datetime import date
from math import ceil
from urllib.parse import urlparse

import httpx
from pydantic import SecretStr

from app.core.enums import CreditRoleType, DataSourceMode, MovieMediaKind, MovieStatus
from app.integrations.movies.base import (
    InvalidSlugError,
    MovieListQuery,
    MovieNotFoundError,
    ProviderDisabledError,
    ProviderRateLimitError,
    ProviderUpstreamError,
)
from app.schemas.movies import (
    AttributionInfo,
    GenreListResponseSchema,
    GenreSchema,
    MovieDetailSchema,
    MovieExternalIdsSchema,
    MovieListResponseSchema,
    MovieMediaSchema,
    MovieSummarySchema,
    PaginationMetaSchema,
    PersonCreditSchema,
)

TMDB_ATTRIBUTION = AttributionInfo(
    provider=DataSourceMode.TMDB,
    required=True,
    notice=(
        "This website uses TMDB and the TMDB APIs but is not endorsed, "
        "certified, or otherwise approved by TMDB."
    ),
    logo_alt="TMDB",
    commercial_cleared=True,
)

_SLUG_CLEAN_RE = re.compile(r"[^a-z0-9]+")
_TMDB_SLUG_RE = re.compile(r"^tmdb-(\d+)(?:-[a-z0-9-]+)?$")
_YOUTUBE_KEY_RE = re.compile(r"^[A-Za-z0-9_-]{6,32}$")
_SAFE_IMAGE_PATH_RE = re.compile(r"^/[A-Za-z0-9_.-]+\.(?:jpg|jpeg|png|webp)$", re.IGNORECASE)


def _slugify(text: str) -> str:
    cleaned = _SLUG_CLEAN_RE.sub("-", text.lower()).strip("-")
    return cleaned or "film"


def _parse_iso_date(raw: object) -> date | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    try:
        return date.fromisoformat(raw.strip())
    except ValueError:
        return None


def _validate_https_url(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ProviderUpstreamError("Unsafe provider base URL scheme; https is required.")
    return url.rstrip("/")


class TmdbMovieProvider:
    """
    Commercially gated TMDB v3/v4 Bearer-authenticated adapter.

    Live requests remain blocked unless enabled=True,
    commercial_license_approved=True, and a valid Bearer token is provided.
    """

    def __init__(
        self,
        *,
        enabled: bool,
        commercial_license_approved: bool,
        access_token: SecretStr | None,
        base_url: str = "https://api.themoviedb.org/3",
        image_base_url: str = "https://image.tmdb.org/t/p",
        region: str = "IN",
        timeout_seconds: float = 8.0,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._enabled = enabled
        self._commercial_license_approved = commercial_license_approved
        self._access_token = access_token
        self._base_url = _validate_https_url(base_url)
        self._default_image_base_url = _validate_https_url(image_base_url)
        self._region = region
        self._timeout_seconds = timeout_seconds
        self._transport = transport
        self._cached_image_base_url: str | None = None
        self._cached_genres: dict[int, GenreSchema] | None = None

    def __repr__(self) -> str:
        return (
            f"TmdbMovieProvider(enabled={self._enabled}, "
            f"commercial_license_approved={self._commercial_license_approved}, "
            f"region={self._region!r})"
        )

    @property
    def provider_name(self) -> DataSourceMode:
        return DataSourceMode.TMDB

    def _get_token_or_raise(self) -> str:
        if not self._enabled:
            raise ProviderDisabledError("Live TMDB integration is disabled (TMDB_ENABLED=false).")
        if not self._commercial_license_approved:
            raise ProviderDisabledError(
                "Live TMDB integration is blocked until TMDB_COMMERCIAL_LICENSE_APPROVED=true."
            )
        token = (
            self._access_token.get_secret_value().strip()
            if self._access_token is not None
            else ""
        )
        if not token:
            raise ProviderDisabledError("TMDB access token is not configured.")
        return token

    async def _request_json(
        self,
        path: str,
        params: dict[str, str | int] | None = None,
    ) -> dict[str, object]:
        token = self._get_token_or_raise()
        headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/json",
        }
        try:
            async with httpx.AsyncClient(
                base_url=self._base_url,
                timeout=self._timeout_seconds,
                transport=self._transport,
            ) as client:
                response = await client.get(path, params=params, headers=headers)
        except httpx.TimeoutException as exc:
            raise ProviderUpstreamError("TMDB request timed out.") from exc
        except httpx.HTTPError as exc:
            raise ProviderUpstreamError("Unable to reach TMDB upstream service.") from exc

        if response.status_code == 404:
            raise MovieNotFoundError("Movie record was not found on TMDB.")
        if response.status_code == 429:
            raise ProviderRateLimitError("TMDB rate limit exceeded. Please retry shortly.")
        if response.status_code in (401, 403):
            raise ProviderUpstreamError("TMDB authentication or authorization failed.")
        if response.status_code >= 400:
            raise ProviderUpstreamError(
                f"TMDB upstream returned HTTP {response.status_code}."
            )

        try:
            data = response.json()
        except ValueError as exc:
            raise ProviderUpstreamError("TMDB returned malformed JSON payload.") from exc

        if not isinstance(data, dict):
            raise ProviderUpstreamError("Unexpected TMDB payload shape.")
        return data

    async def _ensure_image_base_url(self) -> str:
        if self._cached_image_base_url is not None:
            return self._cached_image_base_url

        payload = await self._request_json("/configuration")
        images = payload.get("images")
        if isinstance(images, dict):
            secure_base = images.get("secure_base_url")
            if isinstance(secure_base, str) and secure_base.startswith("https://"):
                self._cached_image_base_url = secure_base.rstrip("/")
                return self._cached_image_base_url

        self._cached_image_base_url = self._default_image_base_url
        return self._cached_image_base_url

    def _build_image_url(
        self,
        image_base_url: str,
        size: str,
        file_path: object,
    ) -> str | None:
        if not isinstance(file_path, str):
            return None
        cleaned = file_path.strip()
        if not _SAFE_IMAGE_PATH_RE.match(cleaned):
            return None
        return f"{image_base_url}/{size}{cleaned}"

    async def _get_genre_map(self) -> dict[int, GenreSchema]:
        if self._cached_genres is not None:
            return self._cached_genres

        payload = await self._request_json("/genre/movie/list", params={"language": "en-US"})
        raw_genres = payload.get("genres")
        if not isinstance(raw_genres, list):
            raise ProviderUpstreamError("TMDB genre payload missing 'genres' list.")

        genres: dict[int, GenreSchema] = {}
        for item in raw_genres:
            if not isinstance(item, dict):
                continue
            gid = item.get("id")
            name = item.get("name")
            if isinstance(gid, int) and gid > 0 and isinstance(name, str) and name.strip():
                genres[gid] = GenreSchema(
                    id=f"tmdb-genre-{gid}",
                    slug=_slugify(name),
                    name=name.strip(),
                    external_id=str(gid),
                )
        self._cached_genres = genres
        return genres

    async def list_genres(self) -> GenreListResponseSchema:
        self._get_token_or_raise()
        genre_map = await self._get_genre_map()
        return GenreListResponseSchema(
            items=list(genre_map.values()),
            data_source=DataSourceMode.TMDB,
        )

    async def list_movies(self, query: MovieListQuery) -> MovieListResponseSchema:
        self._get_token_or_raise()
        image_base_url = await self._ensure_image_base_url()
        genre_map = await self._get_genre_map()

        if query.query and query.query.strip():
            endpoint = "/search/movie"
            params: dict[str, str | int] = {
                "query": query.query.strip(),
                "page": query.page,
                "include_adult": "false",
                "region": self._region,
            }
        elif query.status == MovieStatus.COMING_SOON:
            endpoint = "/movie/upcoming"
            params = {"page": query.page, "region": self._region}
        else:
            endpoint = "/movie/now_playing"
            params = {"page": query.page, "region": self._region}

        payload = await self._request_json(endpoint, params=params)
        raw_results = payload.get("results")
        if not isinstance(raw_results, list):
            raise ProviderUpstreamError("TMDB movie list payload missing 'results'.")

        status_value = query.status or MovieStatus.NOW_SHOWING
        summaries: list[MovieSummarySchema] = []
        for raw in raw_results:
            if not isinstance(raw, dict):
                continue
            tmdb_id = raw.get("id")
            title = raw.get("title")
            if not isinstance(tmdb_id, int) or tmdb_id <= 0 or not isinstance(title, str):
                continue

            genre_ids = raw.get("genre_ids")
            genres: list[GenreSchema] = []
            if isinstance(genre_ids, list):
                for gid in genre_ids:
                    if isinstance(gid, int) and gid in genre_map:
                        genres.append(genre_map[gid])

            if query.genre and query.genre.lower() != "all":
                target_genre = query.genre.lower()
                if not any(
                    g.slug == target_genre or g.name.lower() == target_genre for g in genres
                ):
                    continue

            orig_lang = str(raw.get("original_language") or "en").upper()
            if (
                query.language
                and query.language.lower() != "all"
                and query.language.lower() not in orig_lang.lower()
            ):
                continue

            poster_url = (
                self._build_image_url(image_base_url, "w500", raw.get("poster_path"))
                or "/posters/monsoon-meridian.svg"
            )
            backdrop_url = self._build_image_url(
                image_base_url, "w1280", raw.get("backdrop_path")
            )
            release_dt = _parse_iso_date(raw.get("release_date"))
            release_label = (
                release_dt.isoformat()
                if release_dt is not None
                else "Release schedule pending"
            )

            summaries.append(
                MovieSummarySchema(
                    id=f"tmdb-{tmdb_id}",
                    slug=f"tmdb-{tmdb_id}-{_slugify(title)}",
                    title=title.strip(),
                    tagline=None,
                    language=orig_lang,
                    genres=genres,
                    runtime_minutes=None,
                    certification=None,
                    release_date=release_dt,
                    release_label=release_label,
                    status=status_value,
                    poster_url=poster_url,
                    backdrop_url=backdrop_url,
                    formats=[],
                    cities=[],
                    featured_in_hero=False,
                    data_source=DataSourceMode.TMDB,
                    is_sample_fixture=False,
                    attribution=TMDB_ATTRIBUTION,
                )
            )

        raw_total = payload.get("total_results")
        total_items = raw_total if isinstance(raw_total, int) and raw_total >= 0 else len(summaries)
        raw_total_pages = payload.get("total_pages")
        total_pages = (
            raw_total_pages
            if isinstance(raw_total_pages, int) and raw_total_pages >= 0
            else ceil(total_items / query.page_size)
        )

        return MovieListResponseSchema(
            items=summaries[: query.page_size],
            pagination=PaginationMetaSchema(
                page=query.page,
                page_size=query.page_size,
                total_items=total_items,
                total_pages=total_pages,
                has_next=query.page < total_pages,
                has_previous=query.page > 1 and total_pages > 0,
            ),
            data_source=DataSourceMode.TMDB,
            attribution=TMDB_ATTRIBUTION,
        )

    async def get_movie_by_slug(self, slug: str) -> MovieDetailSchema:
        self._get_token_or_raise()
        match = _TMDB_SLUG_RE.match(slug.strip())
        if not match:
            raise InvalidSlugError(
                "TMDB movie slug must start with 'tmdb-<numeric_id>'."
            )
        tmdb_id = int(match.group(1))
        image_base_url = await self._ensure_image_base_url()

        raw = await self._request_json(
            f"/movie/{tmdb_id}",
            params={"append_to_response": "credits,videos,release_dates"},
        )
        title = raw.get("title")
        if not isinstance(title, str) or not title.strip():
            raise ProviderUpstreamError("TMDB detail payload missing 'title'.")

        genres: list[GenreSchema] = []
        raw_genres = raw.get("genres")
        if isinstance(raw_genres, list):
            for item in raw_genres:
                if isinstance(item, dict):
                    gid = item.get("id")
                    name = item.get("name")
                    if isinstance(gid, int) and isinstance(name, str) and name.strip():
                        genres.append(
                            GenreSchema(
                                id=f"tmdb-genre-{gid}",
                                slug=_slugify(name),
                                name=name.strip(),
                                external_id=str(gid),
                            )
                        )

        cast_items: list[PersonCreditSchema] = []
        crew_items: list[PersonCreditSchema] = []
        credits_raw = raw.get("credits")
        if isinstance(credits_raw, dict):
            for idx, member in enumerate(credits_raw.get("cast", [])[:12]):
                if not isinstance(member, dict):
                    continue
                name = member.get("name")
                pid = member.get("id")
                if not isinstance(name, str) or not isinstance(pid, int):
                    continue
                cast_items.append(
                    PersonCreditSchema(
                        id=f"tmdb-person-{pid}",
                        name=name.strip(),
                        role_type=CreditRoleType.CAST,
                        character_name=(
                            str(member.get("character")).strip()
                            if member.get("character")
                            else None
                        ),
                        profile_url=self._build_image_url(
                            image_base_url, "w185", member.get("profile_path")
                        ),
                        billing_order=member.get("order")
                        if isinstance(member.get("order"), int)
                        else idx,
                    )
                )

            for member in credits_raw.get("crew", [])[:12]:
                if not isinstance(member, dict):
                    continue
                name = member.get("name")
                pid = member.get("id")
                if not isinstance(name, str) or not isinstance(pid, int):
                    continue
                crew_items.append(
                    PersonCreditSchema(
                        id=f"tmdb-person-{pid}",
                        name=name.strip(),
                        role_type=CreditRoleType.CREW,
                        job=str(member.get("job")).strip() if member.get("job") else None,
                        department=(
                            str(member.get("department")).strip()
                            if member.get("department")
                            else None
                        ),
                        profile_url=self._build_image_url(
                            image_base_url, "w185", member.get("profile_path")
                        ),
                    )
                )

        poster_url = (
            self._build_image_url(image_base_url, "w500", raw.get("poster_path"))
            or "/posters/monsoon-meridian.svg"
        )
        backdrop_url = self._build_image_url(
            image_base_url, "w1280", raw.get("backdrop_path")
        )

        media_items: list[MovieMediaSchema] = [
            MovieMediaSchema(
                id=f"tmdb-poster-{tmdb_id}",
                kind=MovieMediaKind.POSTER,
                url=poster_url,
                aspect_ratio="2:3",
                is_primary=True,
                provider_key=str(raw.get("poster_path") or ""),
            )
        ]
        if backdrop_url:
            media_items.append(
                MovieMediaSchema(
                    id=f"tmdb-backdrop-{tmdb_id}",
                    kind=MovieMediaKind.BACKDROP,
                    url=backdrop_url,
                    aspect_ratio="16:9",
                    is_primary=True,
                    provider_key=str(raw.get("backdrop_path") or ""),
                )
            )

        videos_raw = raw.get("videos")
        if isinstance(videos_raw, dict):
            for vid in videos_raw.get("results", []):
                if not isinstance(vid, dict):
                    continue
                site = vid.get("site")
                key = vid.get("key")
                vtype = str(vid.get("type") or "").lower()
                if site == "YouTube" and isinstance(key, str) and _YOUTUBE_KEY_RE.match(key):
                    kind = (
                        MovieMediaKind.TEASER
                        if vtype == "teaser"
                        else MovieMediaKind.TRAILER
                    )
                    media_items.append(
                        MovieMediaSchema(
                            id=f"tmdb-video-{vid.get('id') or key}",
                            kind=kind,
                            url=f"https://www.youtube.com/watch?v={key}",
                            title=str(vid.get("name") or "Trailer"),
                            aspect_ratio="16:9",
                            is_primary=vtype == "trailer",
                            provider_key=key,
                        )
                    )

        runtime_raw = raw.get("runtime")
        runtime_minutes = runtime_raw if isinstance(runtime_raw, int) and runtime_raw > 0 else None
        release_dt = _parse_iso_date(raw.get("release_date"))
        overview = str(raw.get("overview") or "").strip() or "Synopsis unavailable."

        return MovieDetailSchema(
            id=f"tmdb-{tmdb_id}",
            slug=f"tmdb-{tmdb_id}-{_slugify(title)}",
            title=title.strip(),
            original_title=(
                str(raw.get("original_title")).strip()
                if raw.get("original_title")
                else None
            ),
            tagline=str(raw.get("tagline")).strip() if raw.get("tagline") else None,
            synopsis=overview,
            language=str(raw.get("original_language") or "en").upper(),
            genres=genres,
            runtime_minutes=runtime_minutes,
            certification=None,
            release_date=release_dt,
            release_label=release_dt.isoformat() if release_dt else "Release date pending",
            status=MovieStatus.NOW_SHOWING,
            poster_url=poster_url,
            backdrop_url=backdrop_url,
            formats=[],
            cities=[],
            featured_in_hero=False,
            data_source=DataSourceMode.TMDB,
            is_sample_fixture=False,
            attribution=TMDB_ATTRIBUTION,
            cast=cast_items,
            crew=crew_items,
            media=media_items,
            external_ids=MovieExternalIdsSchema(
                tmdb_id=tmdb_id,
                imdb_id=str(raw.get("imdb_id")) if raw.get("imdb_id") else None,
            ),
        )
