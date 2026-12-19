import uuid
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    ForeignKey,
    Index,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.core.enums import DataSourceMode
from app.core.timezone import validate_iana_timezone
from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.venue import Venue


class Country(Base, TimestampMixin):
    """ISO 3166-1 country entity for cinema and city classification."""

    __tablename__ = "countries"
    __table_args__ = (
        CheckConstraint("length(iso_code) = 2", name="iso_code_length"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    iso_code: Mapped[str] = mapped_column(String(2), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)

    states: Mapped[list["StateRegion"]] = relationship(
        back_populates="country",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    cities: Mapped[list["City"]] = relationship(back_populates="country")


class StateRegion(Base, TimestampMixin):
    """State, province, or administrative region within a country."""

    __tablename__ = "states"
    __table_args__ = (
        UniqueConstraint("country_id", "code", name="uq_states_country_code"),
        UniqueConstraint("country_id", "name", name="uq_states_country_name"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    country_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("countries.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    code: Mapped[str] = mapped_column(String(16), nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)

    country: Mapped[Country] = relationship(back_populates="states")
    cities: Mapped[list["City"]] = relationship(back_populates="state")


class City(Base, TimestampMixin):
    """Canonical geographical city supporting theatre discovery and IANA timezone scheduling."""

    __tablename__ = "cities"
    __table_args__ = (
        CheckConstraint("latitude >= -90 AND latitude <= 90", name="latitude_range"),
        CheckConstraint("longitude >= -180 AND longitude <= 180", name="longitude_range"),
        CheckConstraint(
            "data_source IN ('fixture', 'tmdb', 'operator')",
            name="data_source_valid",
        ),
        UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_cities_external_provider_external_id",
        ),
        Index("ix_cities_country_active_name", "country_id", "is_active", "name"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    country_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("countries.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    state_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("states.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    latitude: Mapped[float] = mapped_column(Numeric(9, 6), nullable=False)
    longitude: Mapped[float] = mapped_column(Numeric(9, 6), nullable=False)
    iana_timezone: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    data_source: Mapped[str] = mapped_column(
        String(32), nullable=False, default=DataSourceMode.FIXTURE.value, index=True
    )
    external_provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    external_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_sample_fixture: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    country: Mapped[Country] = relationship(back_populates="cities")
    state: Mapped[StateRegion | None] = relationship(back_populates="cities")
    venues: Mapped[list["Venue"]] = relationship(
        back_populates="city",
        passive_deletes="all",
    )

    @validates("iana_timezone")
    def _validate_tz(self, _key: str, value: str) -> str:
        return validate_iana_timezone(value)
