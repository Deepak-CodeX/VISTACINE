from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.enums import (
    ExhibitionFormatCode,
    VenueFacilityCode,
    VenueOperatingStatus,
)
from app.repositories.venue_repository import CinemaChainListQuery, VenueListQuery
from app.schemas.movies import ApiErrorResponse
from app.schemas.venue import (
    CinemaChainListResponseSchema,
    CinemaChainSchema,
    VenueDetailSchema,
    VenueListResponseSchema,
)
from app.services.venue_service import VenueService, get_venue_service

router = APIRouter(tags=["venues"])


@router.get(
    "/chains",
    response_model=CinemaChainListResponseSchema,
    responses={
        400: {"model": ApiErrorResponse},
        503: {"model": ApiErrorResponse},
    },
    summary="List, search, and filter cinema chains",
)
def list_cinema_chains(
    service: Annotated[VenueService, Depends(get_venue_service)],
    q: Annotated[str | None, Query(max_length=100)] = None,
    country: Annotated[str | None, Query(pattern=r"^[A-Za-z]{2}$")] = None,
    active_only: Annotated[bool, Query()] = True,
    page: Annotated[int, Query(ge=1, le=500)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> CinemaChainListResponseSchema:
    query = CinemaChainListQuery(
        query=q,
        country=country.upper() if country else None,
        active_only=active_only,
        page=page,
        page_size=page_size,
    )
    return service.list_chains(query)


@router.get(
    "/chains/{slug}",
    response_model=CinemaChainSchema,
    responses={
        400: {"model": ApiErrorResponse},
        404: {"model": ApiErrorResponse},
        503: {"model": ApiErrorResponse},
    },
    summary="Retrieve a cinema chain by canonical slug",
)
def get_cinema_chain_by_slug(
    slug: str,
    service: Annotated[VenueService, Depends(get_venue_service)],
) -> CinemaChainSchema:
    return service.get_chain_by_slug(slug)


@router.get(
    "/venues",
    response_model=VenueListResponseSchema,
    responses={
        400: {"model": ApiErrorResponse},
        503: {"model": ApiErrorResponse},
    },
    summary="List, search, and filter cinema venues by city, chain, format, facility, or status",
)
def list_venues(
    service: Annotated[VenueService, Depends(get_venue_service)],
    q: Annotated[str | None, Query(max_length=120)] = None,
    city: Annotated[str | None, Query(max_length=120)] = None,
    country: Annotated[str | None, Query(pattern=r"^[A-Za-z]{2}$")] = None,
    chain: Annotated[str | None, Query(max_length=120)] = None,
    independent_only: Annotated[bool, Query()] = False,
    format: Annotated[ExhibitionFormatCode | None, Query()] = None,
    facility: Annotated[VenueFacilityCode | None, Query()] = None,
    accessible_only: Annotated[bool, Query()] = False,
    status: Annotated[VenueOperatingStatus | None, Query()] = None,
    active_only: Annotated[bool, Query()] = True,
    page: Annotated[int, Query(ge=1, le=500)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> VenueListResponseSchema:
    query = VenueListQuery(
        query=q,
        city=city,
        country=country.upper() if country else None,
        chain=chain,
        independent_only=independent_only,
        format_code=format,
        facility_code=facility,
        accessible_only=accessible_only,
        status=status,
        active_only=active_only,
        page=page,
        page_size=page_size,
    )
    return service.list_venues(query)


@router.get(
    "/venues/{slug}",
    response_model=VenueDetailSchema,
    responses={
        400: {"model": ApiErrorResponse},
        404: {"model": ApiErrorResponse},
        503: {"model": ApiErrorResponse},
    },
    summary="Retrieve full cinema venue details by canonical slug",
)
def get_venue_by_slug(
    slug: str,
    service: Annotated[VenueService, Depends(get_venue_service)],
) -> VenueDetailSchema:
    return service.get_venue_by_slug(slug)
