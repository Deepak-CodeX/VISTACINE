from pydantic import BaseModel, Field, field_validator

from app.core.enums import DataSourceMode
from app.core.timezone import validate_iana_timezone
from app.schemas.movies import (
    CANONICAL_SLUG_PATTERN,
    AttributionInfo,
    PaginationMetaSchema,
)


class CountrySchema(BaseModel):
    id: str = Field(min_length=1)
    iso_code: str = Field(pattern=r"^[A-Z]{2}$")
    name: str = Field(min_length=1)


class StateRegionSchema(BaseModel):
    id: str = Field(min_length=1)
    code: str = Field(min_length=1, max_length=16)
    name: str = Field(min_length=1)


class CitySchema(BaseModel):
    id: str = Field(min_length=1)
    slug: str = Field(pattern=CANONICAL_SLUG_PATTERN)
    name: str = Field(min_length=1)
    country: CountrySchema
    state: StateRegionSchema | None = None
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    iana_timezone: str
    is_active: bool
    data_source: DataSourceMode
    is_sample_fixture: bool
    attribution: AttributionInfo | None = None

    @field_validator("iana_timezone")
    @classmethod
    def check_iana_timezone(cls, value: str) -> str:
        return validate_iana_timezone(value)


class CityListResponseSchema(BaseModel):
    items: list[CitySchema]
    pagination: PaginationMetaSchema
    data_source: DataSourceMode
    attribution: AttributionInfo
