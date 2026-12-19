from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.enums import ExhibitionFormatCode, VenueOperatingStatus
from app.models.auditorium import Auditorium, Seat
from app.models.venue import Venue


@dataclass(frozen=True)
class AuditoriumListQuery:
    """Normalized filter and pagination parameters for venue auditorium discovery."""

    venue_slug: str
    format_code: ExhibitionFormatCode | None = None
    status: VenueOperatingStatus | None = None
    active_only: bool = True
    has_balcony: bool | None = None
    accessible_only: bool = False
    page: int = 1
    page_size: int = 20


class AuditoriumRepository:
    """Database-backed repository for Auditorium and Seat topology queries."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def venue_exists(self, venue_slug: str) -> bool:
        stmt = select(Venue.id).where(Venue.slug == venue_slug)
        return self._session.scalar(stmt) is not None

    def list_by_venue(self, params: AuditoriumListQuery) -> tuple[list[Auditorium], int]:
        stmt = (
            select(Auditorium)
            .join(Auditorium.venue)
            .options(
                joinedload(Auditorium.venue),
                selectinload(Auditorium.seats),
            )
        )
        count_stmt = (
            select(func.count(Auditorium.id))
            .select_from(Auditorium)
            .join(Auditorium.venue)
        )

        conditions = [Venue.slug == params.venue_slug]

        if params.status is not None:
            conditions.append(Auditorium.operating_status == params.status.value)
        elif params.active_only:
            conditions.append(
                Auditorium.operating_status == VenueOperatingStatus.ACTIVE.value
            )

        if params.format_code is not None:
            conditions.append(Auditorium.primary_format == params.format_code.value)

        if params.has_balcony is not None:
            conditions.append(Auditorium.has_balcony.is_(params.has_balcony))

        if params.accessible_only:
            conditions.append(
                Auditorium.seats.any(Seat.is_accessible.is_(True) & Seat.is_active.is_(True))
            )

        stmt = stmt.where(*conditions)
        count_stmt = count_stmt.where(*conditions)

        total_items = int(self._session.scalar(count_stmt) or 0)
        offset = (params.page - 1) * params.page_size
        stmt = (
            stmt.order_by(Auditorium.screen_number.asc())
            .offset(offset)
            .limit(params.page_size)
        )
        items = list(self._session.scalars(stmt).unique().all())
        return items, total_items

    def get_by_venue_and_slug(
        self, venue_slug: str, auditorium_slug: str
    ) -> Auditorium | None:
        stmt = (
            select(Auditorium)
            .join(Auditorium.venue)
            .options(
                joinedload(Auditorium.venue),
                selectinload(Auditorium.seats),
            )
            .where(Venue.slug == venue_slug, Auditorium.slug == auditorium_slug)
        )
        return self._session.scalars(stmt).first()
