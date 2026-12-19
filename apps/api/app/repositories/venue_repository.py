from dataclasses import dataclass

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.enums import (
    ExhibitionFormatCode,
    VenueFacilityCode,
    VenueOperatingStatus,
)
from app.models.geography import City, Country
from app.models.venue import CinemaChain, Venue, VenueFacility, VenueFormat


@dataclass(frozen=True)
class CinemaChainListQuery:
    """Normalized filter and pagination parameters for cinema chain discovery."""

    query: str | None = None
    country: str | None = None
    active_only: bool = True
    page: int = 1
    page_size: int = 20


@dataclass(frozen=True)
class VenueListQuery:
    """Normalized filter and pagination parameters for cinema venue discovery."""

    query: str | None = None
    city: str | None = None
    country: str | None = None
    chain: str | None = None
    independent_only: bool = False
    format_code: ExhibitionFormatCode | None = None
    facility_code: VenueFacilityCode | None = None
    accessible_only: bool = False
    status: VenueOperatingStatus | None = None
    active_only: bool = True
    page: int = 1
    page_size: int = 20


class CinemaChainRepository:
    """Database-backed repository for CinemaChain persistence queries."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_chains(self, params: CinemaChainListQuery) -> tuple[list[CinemaChain], int]:
        stmt = (
            select(CinemaChain)
            .outerjoin(CinemaChain.headquarters_country)
            .options(joinedload(CinemaChain.headquarters_country))
        )
        count_stmt = (
            select(func.count(CinemaChain.id))
            .select_from(CinemaChain)
            .outerjoin(CinemaChain.headquarters_country)
        )

        conditions = []
        if params.active_only:
            conditions.append(CinemaChain.is_active.is_(True))

        if params.country and params.country.strip():
            conditions.append(Country.iso_code == params.country.strip().upper())

        if params.query and params.query.strip():
            q_like = f"%{params.query.strip()}%"
            conditions.append(
                or_(
                    CinemaChain.name.ilike(q_like),
                    CinemaChain.slug.ilike(q_like),
                    CinemaChain.legal_name.ilike(q_like),
                )
            )

        if conditions:
            stmt = stmt.where(*conditions)
            count_stmt = count_stmt.where(*conditions)

        total_items = int(self._session.scalar(count_stmt) or 0)
        offset = (params.page - 1) * params.page_size
        stmt = stmt.order_by(CinemaChain.name.asc()).offset(offset).limit(params.page_size)
        items = list(self._session.scalars(stmt).unique().all())
        return items, total_items

    def get_by_slug(self, slug: str) -> CinemaChain | None:
        stmt = (
            select(CinemaChain)
            .options(joinedload(CinemaChain.headquarters_country))
            .where(CinemaChain.slug == slug)
        )
        return self._session.scalars(stmt).first()


class VenueRepository:
    """Database-backed repository for Venue, VenueFormat, and VenueFacility queries."""

    def __init__(self, session: Session) -> None:
        self._session = session

    @staticmethod
    def _venue_load_options() -> tuple:
        return (
            joinedload(Venue.city).joinedload(City.country),
            joinedload(Venue.city).joinedload(City.state),
            joinedload(Venue.chain).joinedload(CinemaChain.headquarters_country),
            selectinload(Venue.supported_formats),
            selectinload(Venue.facilities),
        )

    def list_venues(self, params: VenueListQuery) -> tuple[list[Venue], int]:
        stmt = (
            select(Venue)
            .join(Venue.city)
            .join(City.country)
            .outerjoin(Venue.chain)
            .options(*self._venue_load_options())
        )
        count_stmt = (
            select(func.count(Venue.id))
            .select_from(Venue)
            .join(Venue.city)
            .join(City.country)
            .outerjoin(Venue.chain)
        )

        conditions = []

        if params.status is not None:
            conditions.append(Venue.operating_status == params.status.value)
        elif params.active_only:
            conditions.append(Venue.operating_status == VenueOperatingStatus.ACTIVE.value)

        if params.city and params.city.strip():
            conditions.append(City.slug == params.city.strip().lower())

        if params.country and params.country.strip():
            conditions.append(Country.iso_code == params.country.strip().upper())

        if params.independent_only:
            conditions.append(Venue.chain_id.is_(None))
        elif params.chain and params.chain.strip():
            conditions.append(CinemaChain.slug == params.chain.strip().lower())

        if params.format_code is not None:
            conditions.append(
                Venue.supported_formats.any(
                    VenueFormat.format_code == params.format_code.value
                )
            )

        if params.facility_code is not None:
            conditions.append(
                Venue.facilities.any(
                    VenueFacility.facility_code == params.facility_code.value
                )
            )

        if params.accessible_only:
            conditions.append(
                Venue.facilities.any(VenueFacility.is_accessible_feature.is_(True))
            )

        if params.query and params.query.strip():
            q_like = f"%{params.query.strip()}%"
            conditions.append(
                or_(
                    Venue.name.ilike(q_like),
                    Venue.slug.ilike(q_like),
                    Venue.district.ilike(q_like),
                    Venue.address_line1.ilike(q_like),
                    City.name.ilike(q_like),
                    CinemaChain.name.ilike(q_like),
                )
            )

        if conditions:
            stmt = stmt.where(*conditions)
            count_stmt = count_stmt.where(*conditions)

        total_items = int(self._session.scalar(count_stmt) or 0)
        offset = (params.page - 1) * params.page_size
        stmt = stmt.order_by(Venue.name.asc()).offset(offset).limit(params.page_size)
        items = list(self._session.scalars(stmt).unique().all())
        return items, total_items

    def get_by_slug(self, slug: str) -> Venue | None:
        stmt = (
            select(Venue)
            .options(*self._venue_load_options())
            .where(Venue.slug == slug)
        )
        return self._session.scalars(stmt).first()
