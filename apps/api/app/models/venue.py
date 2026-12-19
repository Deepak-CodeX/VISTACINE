import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.core.enums import (
    DataSourceMode,
    ExhibitionFormatCode,
    VenueFacilityCode,
    VenueOperatingStatus,
)
from app.core.timezone import validate_iana_timezone
from app.core.urls import validate_safe_url_or_asset_path
from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.auditorium import Auditorium
    from app.models.geography import City, Country

_DATA_SOURCE_SQL = ", ".join(f"'{m.value}'" for m in DataSourceMode)
_OPERATING_STATUS_SQL = ", ".join(f"'{m.value}'" for m in VenueOperatingStatus)
_FORMAT_CODE_SQL = ", ".join(f"'{m.value}'" for m in ExhibitionFormatCode)
_FACILITY_CODE_SQL = ", ".join(f"'{m.value}'" for m in VenueFacilityCode)


class CinemaChain(Base, TimestampMixin):
    """Commercial or independent exhibitor group operating cinema venues."""

    __tablename__ = "cinema_chains"
    __table_args__ = (
        CheckConstraint(
            f"data_source IN ({_DATA_SOURCE_SQL})",
            name="data_source_valid",
        ),
        UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_cinema_chains_external_provider_external_id",
        ),
        Index("ix_cinema_chains_active_name", "is_active", "name"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    headquarters_country_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("countries.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    legal_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    website_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    support_email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    data_source: Mapped[str] = mapped_column(
        String(32), nullable=False, default=DataSourceMode.OPERATOR.value, index=True
    )
    external_provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    external_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_sample_fixture: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    headquarters_country: Mapped["Country | None"] = relationship()
    venues: Mapped[list["Venue"]] = relationship(
        back_populates="chain",
        passive_deletes="all",
    )

    @validates("website_url")
    def _validate_website_url(self, _key: str, value: str | None) -> str | None:
        return validate_safe_url_or_asset_path(value, allow_relative_path=False)


class Venue(Base, TimestampMixin):
    """Physical cinema venue belonging to a city and optionally a cinema chain."""

    __tablename__ = "venues"
    __table_args__ = (
        CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name="latitude_range",
        ),
        CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name="longitude_range",
        ),
        CheckConstraint(
            f"operating_status IN ({_OPERATING_STATUS_SQL})",
            name="operating_status_valid",
        ),
        CheckConstraint(
            f"data_source IN ({_DATA_SOURCE_SQL})",
            name="data_source_valid",
        ),
        UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_venues_external_provider_external_id",
        ),
        Index("ix_venues_city_status_name", "city_id", "operating_status", "name"),
        Index("ix_venues_chain_status", "chain_id", "operating_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    city_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("cities.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    chain_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("cinema_chains.id", ondelete="RESTRICT"),
        index=True,
        nullable=True,
    )
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    operating_status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=VenueOperatingStatus.ACTIVE.value,
        index=True,
    )
    address_line1: Mapped[str] = mapped_column(String(255), nullable=False)
    address_line2: Mapped[str | None] = mapped_column(String(255), nullable=True)
    district: Mapped[str | None] = mapped_column(String(120), index=True, nullable=True)
    postal_code: Mapped[str | None] = mapped_column(String(32), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Numeric(9, 6), nullable=True)
    longitude: Mapped[float | None] = mapped_column(Numeric(9, 6), nullable=True)
    iana_timezone: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    phone_number: Mapped[str | None] = mapped_column(String(40), nullable=True)
    website_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    image_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    signature_feature: Mapped[str | None] = mapped_column(String(300), nullable=True)
    data_source: Mapped[str] = mapped_column(
        String(32), nullable=False, default=DataSourceMode.OPERATOR.value, index=True
    )
    external_provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    external_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_sample_fixture: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_synced_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    city: Mapped["City"] = relationship(back_populates="venues")
    chain: Mapped[CinemaChain | None] = relationship(back_populates="venues")
    supported_formats: Mapped[list["VenueFormat"]] = relationship(
        back_populates="venue",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="VenueFormat.format_code",
    )
    facilities: Mapped[list["VenueFacility"]] = relationship(
        back_populates="venue",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="VenueFacility.facility_code",
    )
    auditoriums: Mapped[list["Auditorium"]] = relationship(
        back_populates="venue",
        passive_deletes="all",
        order_by="Auditorium.screen_number",
    )

    @property
    def is_independent(self) -> bool:
        return self.chain_id is None

    @validates("iana_timezone")
    def _validate_tz(self, _key: str, value: str) -> str:
        return validate_iana_timezone(value)

    @validates("website_url")
    def _validate_website_url(self, _key: str, value: str | None) -> str | None:
        return validate_safe_url_or_asset_path(value, allow_relative_path=False)

    @validates("image_url")
    def _validate_image_url(self, _key: str, value: str | None) -> str | None:
        return validate_safe_url_or_asset_path(value, allow_relative_path=True)


class VenueFormat(Base, TimestampMixin):
    """Normalized exhibition format capability declared for a cinema venue."""

    __tablename__ = "venue_formats"
    __table_args__ = (
        CheckConstraint(
            f"format_code IN ({_FORMAT_CODE_SQL})",
            name="format_code_valid",
        ),
        UniqueConstraint("venue_id", "format_code", name="uq_venue_formats_venue_code"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    venue_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("venues.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    format_code: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(80), nullable=False)

    venue: Mapped[Venue] = relationship(back_populates="supported_formats")


class VenueFacility(Base, TimestampMixin):
    """Normalized facility or accessibility feature available at a cinema venue."""

    __tablename__ = "venue_facilities"
    __table_args__ = (
        CheckConstraint(
            f"facility_code IN ({_FACILITY_CODE_SQL})",
            name="facility_code_valid",
        ),
        UniqueConstraint("venue_id", "facility_code", name="uq_venue_facilities_venue_code"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    venue_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("venues.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    facility_code: Mapped[str] = mapped_column(String(48), index=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    details: Mapped[str | None] = mapped_column(String(240), nullable=True)
    is_accessible_feature: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    venue: Mapped[Venue] = relationship(back_populates="facilities")
