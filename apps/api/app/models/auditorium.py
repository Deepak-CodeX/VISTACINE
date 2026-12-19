import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.core.enums import (
    AuditoriumSection,
    DataSourceMode,
    ExhibitionFormatCode,
    SeatCategory,
    VenueOperatingStatus,
)
from app.domain.seating import ROW_LABEL_REGEX, validate_canonical_seat_id
from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.venue import Venue

_DATA_SOURCE_SQL = ", ".join(f"'{m.value}'" for m in DataSourceMode)
_OPERATING_STATUS_SQL = ", ".join(f"'{m.value}'" for m in VenueOperatingStatus)
_FORMAT_CODE_SQL = ", ".join(f"'{m.value}'" for m in ExhibitionFormatCode)
_SECTION_SQL = ", ".join(f"'{m.value}'" for m in AuditoriumSection)
_SEAT_CATEGORY_SQL = ", ".join(f"'{m.value}'" for m in SeatCategory)


class Auditorium(Base, TimestampMixin):
    """Physical cinema screening room belonging to a cinema venue."""

    __tablename__ = "auditoriums"
    __table_args__ = (
        CheckConstraint("screen_number >= 1", name="screen_number_positive"),
        CheckConstraint("declared_capacity > 0", name="declared_capacity_positive"),
        CheckConstraint("layout_rows > 0", name="layout_rows_positive"),
        CheckConstraint("layout_columns > 0", name="layout_columns_positive"),
        CheckConstraint(
            "screen_width_meters IS NULL OR screen_width_meters > 0",
            name="screen_width_positive",
        ),
        CheckConstraint(
            f"primary_format IN ({_FORMAT_CODE_SQL})",
            name="primary_format_valid",
        ),
        CheckConstraint(
            f"operating_status IN ({_OPERATING_STATUS_SQL})",
            name="operating_status_valid",
        ),
        CheckConstraint(
            f"data_source IN ({_DATA_SOURCE_SQL})",
            name="data_source_valid",
        ),
        UniqueConstraint("venue_id", "slug", name="uq_auditoriums_venue_slug"),
        UniqueConstraint(
            "venue_id",
            "screen_number",
            name="uq_auditoriums_venue_screen_number",
        ),
        UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_auditoriums_external_provider_external_id",
        ),
        Index(
            "ix_auditoriums_venue_status_screen",
            "venue_id",
            "operating_status",
            "screen_number",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    venue_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("venues.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    slug: Mapped[str] = mapped_column(String(120), nullable=False)
    screen_number: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    primary_format: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        default=ExhibitionFormatCode.STANDARD_2D.value,
        index=True,
    )
    operating_status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=VenueOperatingStatus.ACTIVE.value,
        index=True,
    )
    declared_capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    layout_rows: Mapped[int] = mapped_column(Integer, nullable=False)
    layout_columns: Mapped[int] = mapped_column(Integer, nullable=False)
    has_balcony: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    projection_system: Mapped[str | None] = mapped_column(String(120), nullable=True)
    audio_system: Mapped[str | None] = mapped_column(String(120), nullable=True)
    screen_width_meters: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    data_source: Mapped[str] = mapped_column(
        String(32), nullable=False, default=DataSourceMode.OPERATOR.value, index=True
    )
    external_provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    external_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_sample_fixture: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_synced_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    venue: Mapped["Venue"] = relationship(back_populates="auditoriums")
    seats: Mapped[list["Seat"]] = relationship(
        back_populates="auditorium",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="(Seat.row_index, Seat.col_index)",
    )


class Seat(Base, TimestampMixin):
    """Canonical physical seat within an auditorium seating topology."""

    __tablename__ = "seats"
    __table_args__ = (
        CheckConstraint(
            "seat_number >= 1 AND seat_number <= 999",
            name="seat_number_range",
        ),
        CheckConstraint("row_index >= 0", name="row_index_non_negative"),
        CheckConstraint("col_index >= 0", name="col_index_non_negative"),
        CheckConstraint(
            f"section IN ({_SECTION_SQL})",
            name="section_valid",
        ),
        CheckConstraint(
            f"seat_category IN ({_SEAT_CATEGORY_SQL})",
            name="seat_category_valid",
        ),
        CheckConstraint(
            "seat_category != 'accessible' OR is_accessible",
            name="accessible_category_flag",
        ),
        UniqueConstraint("auditorium_id", "seat_code", name="uq_seats_auditorium_seat_code"),
        UniqueConstraint(
            "auditorium_id",
            "row_index",
            "col_index",
            name="uq_seats_auditorium_grid_coord",
        ),
        Index(
            "ix_seats_auditorium_section_category",
            "auditorium_id",
            "section",
            "seat_category",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    auditorium_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("auditoriums.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    seat_code: Mapped[str] = mapped_column(String(16), nullable=False)
    row_label: Mapped[str] = mapped_column(String(4), nullable=False)
    seat_number: Mapped[int] = mapped_column(Integer, nullable=False)
    row_index: Mapped[int] = mapped_column(Integer, nullable=False)
    col_index: Mapped[int] = mapped_column(Integer, nullable=False)
    section: Mapped[str] = mapped_column(
        String(32), nullable=False, default=AuditoriumSection.ORCHESTRA.value
    )
    seat_category: Mapped[str] = mapped_column(
        String(32), nullable=False, default=SeatCategory.STANDARD.value
    )
    is_accessible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    companion_seat_code: Mapped[str | None] = mapped_column(String(16), nullable=True)
    is_aisle_left: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_aisle_right: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    auditorium: Mapped[Auditorium] = relationship(back_populates="seats")

    @validates("seat_code")
    def _validate_seat_code(self, _key: str, value: str) -> str:
        return validate_canonical_seat_id(value)

    @validates("companion_seat_code")
    def _validate_companion_seat_code(self, _key: str, value: str | None) -> str | None:
        if value is None:
            return None
        return validate_canonical_seat_id(value)

    @validates("row_label")
    def _validate_row_label(self, _key: str, value: str) -> str:
        normalized = value.strip().upper()
        if not ROW_LABEL_REGEX.match(normalized):
            raise ValueError(f"Row label must be 1-3 uppercase letters, got '{value}'")
        return normalized
