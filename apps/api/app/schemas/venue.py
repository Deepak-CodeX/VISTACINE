from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.core.enums import (
    DataSourceMode,
    ExhibitionFormatCode,
    VenueFacilityCode,
    VenueOperatingStatus,
)
from app.core.timezone import validate_iana_timezone
from app.core.urls import validate_safe_url_or_asset_path
from app.schemas.geography import CitySchema, CountrySchema
from app.schemas.movies import (
    CANONICAL_SLUG_PATTERN,
    AttributionInfo,
    PaginationMetaSchema,
)


class CinemaChainSchema(BaseModel):
    id: str = Field(min_length=1)
    slug: str = Field(pattern=CANONICAL_SLUG_PATTERN)
    name: str = Field(min_length=1)
    legal_name: str | None = None
    website_url: str | None = None
    headquarters_country: CountrySchema | None = None
    is_active: bool
    data_source: DataSourceMode
    is_sample_fixture: bool
    attribution: AttributionInfo | None = None

    @field_validator("website_url")
    @classmethod
    def check_website_url(cls, value: str | None) -> str | None:
        return validate_safe_url_or_asset_path(value, allow_relative_path=False)


class CinemaChainListResponseSchema(BaseModel):
    items: list[CinemaChainSchema]
    pagination: PaginationMetaSchema
    data_source: DataSourceMode
    attribution: AttributionInfo


class VenueFormatSchema(BaseModel):
    format_code: ExhibitionFormatCode
    display_name: str = Field(min_length=1)


class VenueFacilitySchema(BaseModel):
    facility_code: VenueFacilityCode
    display_name: str = Field(min_length=1)
    details: str | None = None
    is_accessible_feature: bool = False


class VenueSummarySchema(BaseModel):
    id: str = Field(min_length=1)
    slug: str = Field(pattern=CANONICAL_SLUG_PATTERN)
    name: str = Field(min_length=1)
    operating_status: VenueOperatingStatus
    city: CitySchema
    chain: CinemaChainSchema | None = None
    is_independent: bool
    district: str | None = None
    address_line1: str = Field(min_length=1)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    iana_timezone: str
    image_url: str | None = None
    signature_feature: str | None = None
    supported_formats: list[VenueFormatSchema] = Field(default_factory=list)
    facilities: list[VenueFacilitySchema] = Field(default_factory=list)
    data_source: DataSourceMode
    external_provider: str | None = None
    is_sample_fixture: bool
    last_synced_at: datetime | None = None
    attribution: AttributionInfo | None = None

    @field_validator("iana_timezone")
    @classmethod
    def check_iana_timezone(cls, value: str) -> str:
        return validate_iana_timezone(value)

    @field_validator("image_url")
    @classmethod
    def check_image_url(cls, value: str | None) -> str | None:
        return validate_safe_url_or_asset_path(value, allow_relative_path=True)


class VenueDetailSchema(VenueSummarySchema):
    address_line2: str | None = None
    postal_code: str | None = None
    phone_number: str | None = None
    website_url: str | None = None

    @field_validator("website_url")
    @classmethod
    def check_website_url(cls, value: str | None) -> str | None:
        return validate_safe_url_or_asset_path(value, allow_relative_path=False)


class VenueListResponseSchema(BaseModel):
    items: list[VenueSummarySchema]
    pagination: PaginationMetaSchema
    data_source: DataSourceMode
    attribution: AttributionInfo
