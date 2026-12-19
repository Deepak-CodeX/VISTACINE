from datetime import datetime

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.enums import (
    AuditoriumSection,
    DataSourceMode,
    ExhibitionFormatCode,
    SeatCategory,
    VenueOperatingStatus,
)
from app.domain.seating import CANONICAL_SEAT_ID_PATTERN, ROW_LABEL_REGEX
from app.schemas.movies import (
    CANONICAL_SLUG_PATTERN,
    AttributionInfo,
    PaginationMetaSchema,
)


class SeatSchema(BaseModel):
    id: str = Field(min_length=1)
    seat_code: str = Field(pattern=CANONICAL_SEAT_ID_PATTERN)
    row_label: str = Field(min_length=1, max_length=3)
    seat_number: int = Field(ge=1, le=999)
    row_index: int = Field(ge=0)
    col_index: int = Field(ge=0)
    section: AuditoriumSection
    seat_category: SeatCategory
    is_accessible: bool
    companion_seat_code: str | None = Field(
        default=None,
        pattern=CANONICAL_SEAT_ID_PATTERN,
    )
    is_aisle_left: bool = False
    is_aisle_right: bool = False
    is_active: bool = True

    @field_validator("row_label")
    @classmethod
    def check_row_label(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not ROW_LABEL_REGEX.match(normalized):
            raise ValueError(f"Row label must match ^[A-Z]{{1,3}}$, got '{value}'")
        return normalized

    @model_validator(mode="after")
    def check_accessibility_invariant(self) -> "SeatSchema":
        if self.seat_category == SeatCategory.ACCESSIBLE and not self.is_accessible:
            raise ValueError("Accessible seat category requires is_accessible=True")
        return self


class AuditoriumCapacitySummarySchema(BaseModel):
    declared_capacity: int = Field(gt=0)
    total_physical_seats: int = Field(ge=0)
    active_seats: int = Field(ge=0)
    accessible_seats: int = Field(ge=0)
    category_counts: dict[str, int] = Field(default_factory=dict)
    section_counts: dict[str, int] = Field(default_factory=dict)
    is_capacity_consistent: bool


class AuditoriumSummarySchema(BaseModel):
    id: str = Field(min_length=1)
    venue_id: str = Field(min_length=1)
    venue_slug: str = Field(pattern=CANONICAL_SLUG_PATTERN)
    slug: str = Field(pattern=CANONICAL_SLUG_PATTERN)
    screen_number: int = Field(ge=1)
    name: str = Field(min_length=1)
    primary_format: ExhibitionFormatCode
    operating_status: VenueOperatingStatus
    declared_capacity: int = Field(gt=0)
    layout_rows: int = Field(gt=0)
    layout_columns: int = Field(gt=0)
    has_balcony: bool = False
    projection_system: str | None = None
    audio_system: str | None = None
    screen_width_meters: float | None = Field(default=None, gt=0)
    capacity_summary: AuditoriumCapacitySummarySchema
    data_source: DataSourceMode
    is_sample_fixture: bool
    last_synced_at: datetime | None = None
    attribution: AttributionInfo | None = None


class AuditoriumDetailSchema(AuditoriumSummarySchema):
    seats: list[SeatSchema] = Field(default_factory=list)


class AuditoriumListResponseSchema(BaseModel):
    items: list[AuditoriumSummarySchema]
    pagination: PaginationMetaSchema
    data_source: DataSourceMode
    attribution: AttributionInfo
