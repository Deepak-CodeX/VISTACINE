from math import ceil
from typing import Annotated

from fastapi import Depends
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.enums import (
    AuditoriumSection,
    DataSourceMode,
    ExhibitionFormatCode,
    SeatCategory,
    VenueOperatingStatus,
)
from app.core.exceptions import ApiDomainError, DatabaseUnavailableError
from app.domain.seating import (
    SeatingTopologyValidationError,
    validate_auditorium_seat_topology,
)
from app.models.auditorium import Auditorium, Seat
from app.repositories.auditorium_repository import (
    AuditoriumListQuery,
    AuditoriumRepository,
)
from app.schemas.auditorium import (
    AuditoriumCapacitySummarySchema,
    AuditoriumDetailSchema,
    AuditoriumListResponseSchema,
    AuditoriumSummarySchema,
    SeatSchema,
)
from app.schemas.movies import (
    CANONICAL_SLUG_REGEX,
    AttributionInfo,
    PaginationMetaSchema,
)
from app.services.venue_service import InvalidVenueSlugError, VenueNotFoundError

AUDITORIUM_FIXTURE_ATTRIBUTION = AttributionInfo(
    provider=DataSourceMode.FIXTURE,
    required=False,
    notice="Development fixture auditorium & seating topology persisted in database.",
    commercial_cleared=True,
)

AUDITORIUM_OPERATOR_ATTRIBUTION = AttributionInfo(
    provider=DataSourceMode.OPERATOR,
    required=False,
    notice="Database-backed cinema auditorium & seating topology.",
    commercial_cleared=True,
)


class InvalidAuditoriumSlugError(ApiDomainError):
    code = "INVALID_SLUG"
    status_code = 400


class AuditoriumNotFoundError(ApiDomainError):
    code = "AUDITORIUM_NOT_FOUND"
    status_code = 404


class InvalidAuditoriumTopologyError(ApiDomainError):
    code = "INVALID_AUDITORIUM_TOPOLOGY"
    status_code = 500


def _attribution_for(is_sample_fixture: bool) -> AttributionInfo:
    return (
        AUDITORIUM_FIXTURE_ATTRIBUTION
        if is_sample_fixture
        else AUDITORIUM_OPERATOR_ATTRIBUTION
    )


def _build_capacity_summary(auditorium: Auditorium) -> AuditoriumCapacitySummarySchema:
    try:
        summary = validate_auditorium_seat_topology(
            declared_capacity=auditorium.declared_capacity,
            layout_rows=auditorium.layout_rows,
            layout_columns=auditorium.layout_columns,
            seats=auditorium.seats,
            strict_capacity_match=False,
        )
    except SeatingTopologyValidationError as exc:
        raise InvalidAuditoriumTopologyError(
            f"Auditorium '{auditorium.slug}' has invalid seating topology: {exc}"
        ) from exc

    return AuditoriumCapacitySummarySchema(
        declared_capacity=summary.declared_capacity,
        total_physical_seats=summary.total_physical_seats,
        active_seats=summary.active_seats,
        accessible_seats=summary.accessible_seats,
        category_counts=summary.category_counts,
        section_counts=summary.section_counts,
        is_capacity_consistent=summary.is_capacity_consistent,
    )


def _map_seat(seat: Seat) -> SeatSchema:
    return SeatSchema(
        id=str(seat.id),
        seat_code=seat.seat_code,
        row_label=seat.row_label,
        seat_number=seat.seat_number,
        row_index=seat.row_index,
        col_index=seat.col_index,
        section=AuditoriumSection(seat.section),
        seat_category=SeatCategory(seat.seat_category),
        is_accessible=seat.is_accessible,
        companion_seat_code=seat.companion_seat_code,
        is_aisle_left=seat.is_aisle_left,
        is_aisle_right=seat.is_aisle_right,
        is_active=seat.is_active,
    )


def _summary_kwargs(auditorium: Auditorium) -> dict:
    return {
        "id": str(auditorium.id),
        "venue_id": str(auditorium.venue_id),
        "venue_slug": auditorium.venue.slug,
        "slug": auditorium.slug,
        "screen_number": auditorium.screen_number,
        "name": auditorium.name,
        "primary_format": ExhibitionFormatCode(auditorium.primary_format),
        "operating_status": VenueOperatingStatus(auditorium.operating_status),
        "declared_capacity": auditorium.declared_capacity,
        "layout_rows": auditorium.layout_rows,
        "layout_columns": auditorium.layout_columns,
        "has_balcony": auditorium.has_balcony,
        "projection_system": auditorium.projection_system,
        "audio_system": auditorium.audio_system,
        "screen_width_meters": (
            float(auditorium.screen_width_meters)
            if auditorium.screen_width_meters is not None
            else None
        ),
        "capacity_summary": _build_capacity_summary(auditorium),
        "data_source": DataSourceMode(auditorium.data_source),
        "is_sample_fixture": auditorium.is_sample_fixture,
        "last_synced_at": auditorium.last_synced_at,
        "attribution": _attribution_for(auditorium.is_sample_fixture),
    }


def _map_auditorium_summary(auditorium: Auditorium) -> AuditoriumSummarySchema:
    return AuditoriumSummarySchema(**_summary_kwargs(auditorium))


def _map_auditorium_detail(auditorium: Auditorium) -> AuditoriumDetailSchema:
    ordered_seats = sorted(auditorium.seats, key=lambda s: (s.row_index, s.col_index))
    return AuditoriumDetailSchema(
        **_summary_kwargs(auditorium),
        seats=[_map_seat(seat) for seat in ordered_seats],
    )


class AuditoriumService:
    """Application service orchestrating venue auditorium and seating discovery."""

    def __init__(self, repository: AuditoriumRepository) -> None:
        self._repository = repository

    def list_venue_auditoriums(
        self, query: AuditoriumListQuery
    ) -> AuditoriumListResponseSchema:
        normalized_venue = query.venue_slug.strip()
        if not CANONICAL_SLUG_REGEX.match(normalized_venue):
            raise InvalidVenueSlugError(f"Invalid venue slug: '{query.venue_slug}'")

        normalized_query = AuditoriumListQuery(
            venue_slug=normalized_venue,
            format_code=query.format_code,
            status=query.status,
            active_only=query.active_only,
            has_balcony=query.has_balcony,
            accessible_only=query.accessible_only,
            page=query.page,
            page_size=query.page_size,
        )

        try:
            if not self._repository.venue_exists(normalized_venue):
                raise VenueNotFoundError(f"Venue '{normalized_venue}' was not found.")
            rows, total_items = self._repository.list_by_venue(normalized_query)
        except SQLAlchemyError as exc:
            raise DatabaseUnavailableError(
                "Unable to query auditoriums from the configured database."
            ) from exc

        items = [_map_auditorium_summary(row) for row in rows]
        total_pages = ceil(total_items / query.page_size) if total_items > 0 else 0
        has_fixtures = any(item.is_sample_fixture for item in items)
        data_source = items[0].data_source if items else DataSourceMode.OPERATOR
        attribution = (
            AUDITORIUM_FIXTURE_ATTRIBUTION
            if has_fixtures
            else AUDITORIUM_OPERATOR_ATTRIBUTION
        )

        return AuditoriumListResponseSchema(
            items=items,
            pagination=PaginationMetaSchema(
                page=query.page,
                page_size=query.page_size,
                total_items=total_items,
                total_pages=total_pages,
                has_next=query.page < total_pages,
                has_previous=query.page > 1 and total_pages > 0,
            ),
            data_source=data_source,
            attribution=attribution,
        )

    def get_venue_auditorium(
        self, venue_slug: str, auditorium_slug: str
    ) -> AuditoriumDetailSchema:
        normalized_venue = venue_slug.strip()
        if not CANONICAL_SLUG_REGEX.match(normalized_venue):
            raise InvalidVenueSlugError(f"Invalid venue slug: '{venue_slug}'")

        normalized_audi = auditorium_slug.strip()
        if not CANONICAL_SLUG_REGEX.match(normalized_audi):
            raise InvalidAuditoriumSlugError(
                f"Invalid auditorium slug: '{auditorium_slug}'"
            )

        try:
            if not self._repository.venue_exists(normalized_venue):
                raise VenueNotFoundError(f"Venue '{normalized_venue}' was not found.")
            auditorium = self._repository.get_by_venue_and_slug(
                normalized_venue, normalized_audi
            )
        except SQLAlchemyError as exc:
            raise DatabaseUnavailableError(
                "Unable to query auditorium topology from the configured database."
            ) from exc

        if auditorium is None:
            raise AuditoriumNotFoundError(
                f"Auditorium '{normalized_audi}' at venue '{normalized_venue}' was not found."
            )

        return _map_auditorium_detail(auditorium)


def get_auditorium_service(
    db: Annotated[Session, Depends(get_db)],
) -> AuditoriumService:
    """FastAPI dependency providing a database-backed AuditoriumService."""
    return AuditoriumService(repository=AuditoriumRepository(db))
