import re
from datetime import date

from pydantic import BaseModel, Field

from app.core.enums import CreditRoleType, DataSourceMode, MovieMediaKind, MovieStatus

CANONICAL_SLUG_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"
CANONICAL_SLUG_REGEX = re.compile(CANONICAL_SLUG_PATTERN)


class ApiErrorResponse(BaseModel):
    """Structured error envelope matching @vistacine/contracts ApiErrorSchema."""

    code: str
    message: str
    request_id: str | None = None


class AttributionInfo(BaseModel):
    provider: DataSourceMode
    required: bool
    notice: str | None = None
    logo_alt: str | None = None
    commercial_cleared: bool = False


class GenreSchema(BaseModel):
    id: str = Field(min_length=1)
    slug: str = Field(pattern=CANONICAL_SLUG_PATTERN)
    name: str = Field(min_length=1)
    external_id: str | None = None


class PersonCreditSchema(BaseModel):
    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    role_type: CreditRoleType
    character_name: str | None = None
    job: str | None = None
    department: str | None = None
    profile_url: str | None = None
    billing_order: int | None = Field(default=None, ge=0)


class MovieMediaSchema(BaseModel):
    id: str = Field(min_length=1)
    kind: MovieMediaKind
    url: str = Field(min_length=1)
    title: str | None = None
    aspect_ratio: str | None = None
    is_primary: bool = False
    provider_key: str | None = None


class MovieExternalIdsSchema(BaseModel):
    tmdb_id: int | None = Field(default=None, gt=0)
    imdb_id: str | None = None


class MovieSummarySchema(BaseModel):
    id: str = Field(min_length=1)
    slug: str = Field(pattern=CANONICAL_SLUG_PATTERN)
    title: str = Field(min_length=1)
    tagline: str | None = None
    language: str = Field(min_length=1)
    genres: list[GenreSchema]
    runtime_minutes: int | None = Field(default=None, gt=0)
    certification: str | None = None
    release_date: date | None = None
    release_label: str = Field(min_length=1)
    status: MovieStatus
    poster_url: str = Field(min_length=1)
    backdrop_url: str | None = None
    formats: list[str] = Field(default_factory=list)
    cities: list[str] = Field(default_factory=list)
    featured_in_hero: bool = False
    data_source: DataSourceMode
    is_sample_fixture: bool
    attribution: AttributionInfo | None = None


class MovieDetailSchema(MovieSummarySchema):
    synopsis: str = Field(min_length=1)
    original_title: str | None = None
    cast: list[PersonCreditSchema] = Field(default_factory=list)
    crew: list[PersonCreditSchema] = Field(default_factory=list)
    media: list[MovieMediaSchema] = Field(default_factory=list)
    external_ids: MovieExternalIdsSchema | None = None


class PaginationMetaSchema(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1, le=100)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)
    has_next: bool
    has_previous: bool


class MovieListResponseSchema(BaseModel):
    items: list[MovieSummarySchema]
    pagination: PaginationMetaSchema
    data_source: DataSourceMode
    attribution: AttributionInfo


class GenreListResponseSchema(BaseModel):
    items: list[GenreSchema]
    data_source: DataSourceMode
