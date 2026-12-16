from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.timezone import validate_iana_timezone
from app.repositories.city_repository import CityListQuery
from app.schemas.geography import CityListResponseSchema, CitySchema
from app.schemas.movies import ApiErrorResponse
from app.services.city_service import (
    CityService,
    InvalidCitySlugError,
    get_city_service,
)

router = APIRouter(tags=["cities"])


@router.get(
    "/cities",
    response_model=CityListResponseSchema,
    responses={
        400: {"model": ApiErrorResponse},
        503: {"model": ApiErrorResponse},
    },
    summary="List, search, and filter cities with geographical & timezone metadata",
)
def list_cities(
    service: Annotated[CityService, Depends(get_city_service)],
    q: Annotated[str | None, Query(max_length=100)] = None,
    country: Annotated[str | None, Query(pattern=r"^[A-Za-z]{2}$")] = None,
    state: Annotated[str | None, Query(max_length=80)] = None,
    timezone: Annotated[str | None, Query(max_length=64)] = None,
    active_only: Annotated[bool, Query()] = True,
    page: Annotated[int, Query(ge=1, le=500)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> CityListResponseSchema:
    normalized_tz: str | None = None
    if timezone is not None and timezone.strip():
        try:
            normalized_tz = validate_iana_timezone(timezone)
        except ValueError as exc:
            raise InvalidCitySlugError(str(exc), code="INVALID_TIMEZONE") from exc

    query = CityListQuery(
        query=q,
        country=country.upper() if country else None,
        state=state,
        timezone=normalized_tz,
        active_only=active_only,
        page=page,
        page_size=page_size,
    )
    return service.list_cities(query)


@router.get(
    "/cities/{slug}",
    response_model=CitySchema,
    responses={
        400: {"model": ApiErrorResponse},
        404: {"model": ApiErrorResponse},
        503: {"model": ApiErrorResponse},
    },
    summary="Retrieve a single city by canonical slug",
)
def get_city_by_slug(
    slug: str,
    service: Annotated[CityService, Depends(get_city_service)],
) -> CitySchema:
    return service.get_city_by_slug(slug)
