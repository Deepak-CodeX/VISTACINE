from math import ceil

from app.core.enums import CreditRoleType, DataSourceMode, MovieMediaKind, MovieStatus
from app.integrations.movies.base import (
    InvalidSlugError,
    MovieListQuery,
    MovieNotFoundError,
)
from app.schemas.movies import (
    AttributionInfo,
    GenreListResponseSchema,
    GenreSchema,
    MovieDetailSchema,
    MovieListResponseSchema,
    MovieMediaSchema,
    MovieSummarySchema,
    PaginationMetaSchema,
    PersonCreditSchema,
)

FIXTURE_ATTRIBUTION = AttributionInfo(
    provider=DataSourceMode.FIXTURE,
    required=False,
    notice="Development fixture dataset. Not live theatre inventory or external metadata.",
    commercial_cleared=True,
)

_GENRES: dict[str, GenreSchema] = {
    "drama": GenreSchema(id="genre-drama", slug="drama", name="Drama"),
    "mystery": GenreSchema(id="genre-mystery", slug="mystery", name="Mystery"),
    "thriller": GenreSchema(id="genre-thriller", slug="thriller", name="Thriller"),
    "neo-noir": GenreSchema(id="genre-neo-noir", slug="neo-noir", name="Neo-Noir"),
    "musical": GenreSchema(id="genre-musical", slug="musical", name="Musical"),
    "sci-fi": GenreSchema(id="genre-sci-fi", slug="sci-fi", name="Sci-Fi"),
    "adventure": GenreSchema(id="genre-adventure", slug="adventure", name="Adventure"),
    "romance": GenreSchema(id="genre-romance", slug="romance", name="Romance"),
    "period": GenreSchema(id="genre-period", slug="period", name="Period"),
}

_FIXTURE_MOVIES: tuple[MovieDetailSchema, ...] = (
    MovieDetailSchema(
        id="mov-sample-01",
        slug="monsoon-meridian",
        title="Monsoon Meridian",
        original_title="Monsoon Meridian",
        tagline="Across coastal rails, memory keeps its own schedule.",
        synopsis=(
            "Sample fixture synopsis: An architectural restorer returns to a harbour town "
            "before the first rains to document a vanished seafront theatre before redevelopment."
        ),
        language="Hindi / English",
        genres=[_GENRES["drama"], _GENRES["mystery"]],
        runtime_minutes=138,
        certification="UA",
        release_date=None,
        release_label="Sample Fixture · Now Showing",
        status=MovieStatus.NOW_SHOWING,
        poster_url="/posters/monsoon-meridian.svg",
        backdrop_url="/cinemas/hero-stage.svg",
        formats=["Standard 2D", "VISTACINÉ Luxe"],
        cities=["mumbai", "new-delhi", "bengaluru", "pune"],
        featured_in_hero=True,
        data_source=DataSourceMode.FIXTURE,
        is_sample_fixture=True,
        attribution=FIXTURE_ATTRIBUTION,
        cast=[
            PersonCreditSchema(
                id="per-fixture-01",
                name="Aarav Menon",
                role_type=CreditRoleType.CAST,
                character_name="Kabir Deshmukh",
                billing_order=0,
            ),
            PersonCreditSchema(
                id="per-fixture-02",
                name="Tara Kulkarni",
                role_type=CreditRoleType.CAST,
                character_name="Nandini Rao",
                billing_order=1,
            ),
        ],
        crew=[
            PersonCreditSchema(
                id="per-fixture-03",
                name="Meera Nair",
                role_type=CreditRoleType.CREW,
                job="Director",
                department="Directing",
            ),
        ],
        media=[
            MovieMediaSchema(
                id="med-fixture-01",
                kind=MovieMediaKind.POSTER,
                url="/posters/monsoon-meridian.svg",
                title="Primary Poster (Sample)",
                aspect_ratio="2:3",
                is_primary=True,
            ),
            MovieMediaSchema(
                id="med-fixture-02",
                kind=MovieMediaKind.BACKDROP,
                url="/cinemas/hero-stage.svg",
                title="Stage Backdrop (Sample)",
                aspect_ratio="16:9",
                is_primary=True,
            ),
        ],
    ),
    MovieDetailSchema(
        id="mov-sample-02",
        slug="glass-nocturne",
        title="Glass Nocturne",
        original_title="Glass Nocturne",
        tagline="A sound engineer uncovers an acoustic anomaly inside a brutalist hall.",
        synopsis=(
            "Sample fixture synopsis: Over three sleepless nights in a metropolitan observatory, "
            "an acoustician traces a resonant signal hidden in archival vinyl masters."
        ),
        language="English",
        genres=[_GENRES["thriller"], _GENRES["neo-noir"]],
        runtime_minutes=124,
        certification="UA",
        release_date=None,
        release_label="Sample Fixture · Now Showing",
        status=MovieStatus.NOW_SHOWING,
        poster_url="/posters/glass-nocturne.svg",
        backdrop_url="/cinemas/atelier-indiranagar.svg",
        formats=["Standard 2D", "Large Format (Illustrative)"],
        cities=["mumbai", "bengaluru", "hyderabad"],
        featured_in_hero=True,
        data_source=DataSourceMode.FIXTURE,
        is_sample_fixture=True,
        attribution=FIXTURE_ATTRIBUTION,
        cast=[
            PersonCreditSchema(
                id="per-fixture-04",
                name="Rohan Bedi",
                role_type=CreditRoleType.CAST,
                character_name="Vikram Sethi",
                billing_order=0,
            ),
        ],
        crew=[
            PersonCreditSchema(
                id="per-fixture-05",
                name="Devika Sen",
                role_type=CreditRoleType.CREW,
                job="Director",
                department="Directing",
            ),
        ],
        media=[
            MovieMediaSchema(
                id="med-fixture-03",
                kind=MovieMediaKind.POSTER,
                url="/posters/glass-nocturne.svg",
                title="Primary Poster (Sample)",
                aspect_ratio="2:3",
                is_primary=True,
            ),
        ],
    ),
    MovieDetailSchema(
        id="mov-sample-03",
        slug="bombay-rhapsody",
        title="Bombay Rhapsody",
        original_title="Bombay Rhapsody",
        tagline="Three generations of orchestral arrangers share one final recording session.",
        synopsis=(
            "Sample fixture synopsis: Set inside an Art Deco studio, a celebrated composer "
            "reunites estranged session musicians for an unforgettable nocturnal suite."
        ),
        language="Hindi",
        genres=[_GENRES["musical"], _GENRES["drama"]],
        runtime_minutes=146,
        certification="U",
        release_date=None,
        release_label="Sample Fixture · Now Showing",
        status=MovieStatus.NOW_SHOWING,
        poster_url="/posters/bombay-rhapsody.svg",
        backdrop_url="/cinemas/palais-colaba.svg",
        formats=["Standard 2D", "VISTACINÉ Luxe"],
        cities=["mumbai", "new-delhi", "pune"],
        featured_in_hero=True,
        data_source=DataSourceMode.FIXTURE,
        is_sample_fixture=True,
        attribution=FIXTURE_ATTRIBUTION,
        cast=[
            PersonCreditSchema(
                id="per-fixture-06",
                name="Zoya Irani",
                role_type=CreditRoleType.CAST,
                character_name="Meher Wadia",
                billing_order=0,
            ),
        ],
        crew=[
            PersonCreditSchema(
                id="per-fixture-07",
                name="Farhan Merchant",
                role_type=CreditRoleType.CREW,
                job="Director",
                department="Directing",
            ),
        ],
        media=[
            MovieMediaSchema(
                id="med-fixture-04",
                kind=MovieMediaKind.POSTER,
                url="/posters/bombay-rhapsody.svg",
                title="Primary Poster (Sample)",
                aspect_ratio="2:3",
                is_primary=True,
            ),
        ],
    ),
    MovieDetailSchema(
        id="mov-sample-04",
        slug="solar-archive",
        title="Solar Archive",
        original_title="Solar Archive",
        tagline="Orbiting telemetry carries the last analog film reel from deep space.",
        synopsis=(
            "Sample fixture synopsis: An international flight-dynamics team races against solar "
            "interference to reconstruct photographic plates from a decommissioned probe."
        ),
        language="Tamil / English",
        genres=[_GENRES["sci-fi"], _GENRES["adventure"]],
        runtime_minutes=152,
        certification="UA",
        release_date=None,
        release_label="Sample Fixture · Now Showing",
        status=MovieStatus.NOW_SHOWING,
        poster_url="/posters/solar-archive.svg",
        backdrop_url="/cinemas/imperial-chanakya.svg",
        formats=["Large Format (Illustrative)", "VISTACINÉ Luxe"],
        cities=["bengaluru", "hyderabad", "mumbai", "new-delhi"],
        featured_in_hero=True,
        data_source=DataSourceMode.FIXTURE,
        is_sample_fixture=True,
        attribution=FIXTURE_ATTRIBUTION,
        cast=[
            PersonCreditSchema(
                id="per-fixture-08",
                name="Karthik Subramanian",
                role_type=CreditRoleType.CAST,
                character_name="Dr. Arjun Sundaram",
                billing_order=0,
            ),
        ],
        crew=[
            PersonCreditSchema(
                id="per-fixture-09",
                name="Ananya Krishnan",
                role_type=CreditRoleType.CREW,
                job="Director",
                department="Directing",
            ),
        ],
        media=[
            MovieMediaSchema(
                id="med-fixture-05",
                kind=MovieMediaKind.POSTER,
                url="/posters/solar-archive.svg",
                title="Primary Poster (Sample)",
                aspect_ratio="2:3",
                is_primary=True,
            ),
        ],
    ),
    MovieDetailSchema(
        id="mov-sample-05",
        slug="velvet-horizon",
        title="Velvet Horizon",
        original_title="Velvet Horizon",
        tagline="Two cartographers map an unrecorded valley across shifting seasons.",
        synopsis=(
            "Sample fixture synopsis: A quiet character study following a botanical illustrator "
            "and a surveyor charting high-altitude tea estates."
        ),
        language="Malayalam",
        genres=[_GENRES["drama"], _GENRES["romance"]],
        runtime_minutes=None,
        certification=None,
        release_date=None,
        release_label="Sample Fixture · Upcoming Window",
        status=MovieStatus.COMING_SOON,
        poster_url="/posters/velvet-horizon.svg",
        backdrop_url=None,
        formats=["Standard 2D"],
        cities=["bengaluru", "mumbai"],
        featured_in_hero=False,
        data_source=DataSourceMode.FIXTURE,
        is_sample_fixture=True,
        attribution=FIXTURE_ATTRIBUTION,
        cast=[],
        crew=[],
        media=[
            MovieMediaSchema(
                id="med-fixture-06",
                kind=MovieMediaKind.POSTER,
                url="/posters/velvet-horizon.svg",
                title="Primary Poster (Sample)",
                aspect_ratio="2:3",
                is_primary=True,
            ),
        ],
    ),
    MovieDetailSchema(
        id="mov-sample-06",
        slug="amber-overture",
        title="Amber Overture",
        original_title="Amber Overture",
        tagline="When the curtain rises, every alibi in the opera house shifts.",
        synopsis=(
            "Sample fixture synopsis: On opening night of a restored heritage stage, a stage "
            "manager pieces together a missing score and a decades-old rivalry."
        ),
        language="English / Hindi",
        genres=[_GENRES["mystery"], _GENRES["period"]],
        runtime_minutes=None,
        certification=None,
        release_date=None,
        release_label="Sample Fixture · Upcoming Window",
        status=MovieStatus.COMING_SOON,
        poster_url="/posters/amber-overture.svg",
        backdrop_url=None,
        formats=["VISTACINÉ Luxe", "Standard 2D"],
        cities=["new-delhi", "mumbai", "pune"],
        featured_in_hero=False,
        data_source=DataSourceMode.FIXTURE,
        is_sample_fixture=True,
        attribution=FIXTURE_ATTRIBUTION,
        cast=[],
        crew=[],
        media=[
            MovieMediaSchema(
                id="med-fixture-07",
                kind=MovieMediaKind.POSTER,
                url="/posters/amber-overture.svg",
                title="Primary Poster (Sample)",
                aspect_ratio="2:3",
                is_primary=True,
            ),
        ],
    ),
)

_MOVIES_BY_SLUG: dict[str, MovieDetailSchema] = {m.slug: m for m in _FIXTURE_MOVIES}


class FixtureMovieProvider:
    """Deterministic zero-network development fixture movie provider."""

    @property
    def provider_name(self) -> DataSourceMode:
        return DataSourceMode.FIXTURE

    async def list_movies(self, query: MovieListQuery) -> MovieListResponseSchema:
        filtered: list[MovieDetailSchema] = []
        q_term = query.query.strip().lower() if query.query else ""
        lang_term = query.language.strip().lower() if query.language else ""
        genre_term = query.genre.strip().lower() if query.genre else ""
        city_term = query.city.strip().lower() if query.city else ""

        for movie in _FIXTURE_MOVIES:
            if query.status is not None and movie.status != query.status:
                continue
            if city_term and city_term != "all" and city_term not in movie.cities:
                continue
            if lang_term and lang_term != "all" and lang_term not in movie.language.lower():
                continue
            if genre_term and genre_term != "all":
                if not any(
                    g.slug == genre_term or g.name.lower() == genre_term for g in movie.genres
                ):
                    continue
            if q_term:
                searchable = " ".join(
                    [
                        movie.title,
                        movie.tagline or "",
                        movie.language,
                        *(g.name for g in movie.genres),
                        *movie.formats,
                    ]
                ).lower()
                if q_term not in searchable:
                    continue
            filtered.append(movie)

        total_items = len(filtered)
        total_pages = ceil(total_items / query.page_size) if total_items > 0 else 0
        start = (query.page - 1) * query.page_size
        end = start + query.page_size
        page_items = [
            MovieSummarySchema.model_validate(item.model_dump())
            for item in filtered[start:end]
        ]

        return MovieListResponseSchema(
            items=page_items,
            pagination=PaginationMetaSchema(
                page=query.page,
                page_size=query.page_size,
                total_items=total_items,
                total_pages=total_pages,
                has_next=query.page < total_pages,
                has_previous=query.page > 1 and total_pages > 0,
            ),
            data_source=DataSourceMode.FIXTURE,
            attribution=FIXTURE_ATTRIBUTION,
        )

    async def get_movie_by_slug(self, slug: str) -> MovieDetailSchema:
        from app.schemas.movies import CANONICAL_SLUG_REGEX

        normalized = slug.strip()
        if not CANONICAL_SLUG_REGEX.match(normalized):
            raise InvalidSlugError(f"Invalid movie slug: '{slug}'")

        movie = _MOVIES_BY_SLUG.get(normalized)
        if movie is None:
            raise MovieNotFoundError(f"Movie '{normalized}' was not found.")
        return movie

    async def list_genres(self) -> GenreListResponseSchema:
        return GenreListResponseSchema(
            items=list(_GENRES.values()),
            data_source=DataSourceMode.FIXTURE,
        )
