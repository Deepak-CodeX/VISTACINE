from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.enums import ExhibitionFormatCode, VenueOperatingStatus
from app.repositories.auditorium_repository import AuditoriumListQuery
from app.schemas.auditorium import AuditoriumDetailSchema, AuditoriumListResponseSchema
from app.schemas.movies import ApiErrorResponse
from app.services.auditorium_service import (
    AuditoriumService,
    get_auditorium_service,
)

router = APIRouter(tags=["auditoriums"])


@router.get(
    "/venues/{venue_slug}/auditoriums",
    response_model=AuditoriumListResponseSchema,
    responses={
        400: {"model": ApiErrorResponse},
        404: {"model": ApiErrorResponse},
        503: {"model": ApiErrorResponse},
    },
    summary="List auditoriums and verified seating capacity summaries for a venue",
)
def list_venue_auditoriums(
    venue_slug: str,
    service: Annotated[AuditoriumService, Depends(get_auditorium_service)],
    format: Annotated[ExhibitionFormatCode | None, Query()] = None,
    status: Annotated[VenueOperatingStatus | None, Query()] = None,
    active_only: Annotated[bool, Query()] = True,
    has_balcony: Annotated[bool | None, Query()] = None,
    accessible_only: Annotated[bool, Query()] = False,
    page: Annotated[int, Query(ge=1, le=500)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> AuditoriumListResponseSchema:
    query = AuditoriumListQuery(
        venue_slug=venue_slug,
        format_code=format,
        status=status,
        active_only=active_only,
        has_balcony=has_balcony,
        accessible_only=accessible_only,
        page=page,
        page_size=page_size,
    )
    return service.list_venue_auditoriums(query)


@router.get(
    "/venues/{venue_slug}/auditoriums/{auditorium_slug}",
    response_model=AuditoriumDetailSchema,
    responses={
        400: {"model": ApiErrorResponse},
        404: {"model": ApiErrorResponse},
        500: {"model": ApiErrorResponse},
        503: {"model": ApiErrorResponse},
    },
    summary="Retrieve full auditorium metadata and ordered canonical seat topology",
)
def get_venue_auditorium(
    venue_slug: str,
    auditorium_slug: str,
    service: Annotated[AuditoriumService, Depends(get_auditorium_service)],
) -> AuditoriumDetailSchema:
    return service.get_venue_auditorium(venue_slug, auditorium_slug)
