from math import ceil
from typing import Annotated

from fastapi import Depends
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.enums import DataSourceMode
from app.core.exceptions import ApiDomainError, DatabaseUnavailableError
from app.models.geography import City
from app.repositories.city_repository import CityListQuery, CityRepository
from app.schemas.geography import (
    CityListResponseSchema,
    CitySchema,
    CountrySchema,
    StateRegionSchema,
)
from app.schemas.movies import CANONICAL_SLUG_REGEX, AttributionInfo, PaginationMetaSchema

CITY_FIXTURE_ATTRIBUTION = AttributionInfo(
    provider=DataSourceMode.FIXTURE,
    required=False,
    notice="Development fixture city dataset persisted in database.",
    commercial_cleared=True,
)

CITY_OPERATOR_ATTRIBUTION = AttributionInfo(
    provider=DataSourceMode.OPERATOR,
    required=False,
    notice="Database-backed city catalogue.",
    commercial_cleared=True,
)


class InvalidCitySlugError(ApiDomainError):
    code = "INVALID_SLUG"
    status_code = 400


class CityNotFoundError(ApiDomainError):
    code = "CITY_NOT_FOUND"
    status_code = 404


def _map_city(city: City) -> CitySchema:
    source = DataSourceMode(city.data_source)
    attribution = (
        CITY_FIXTURE_ATTRIBUTION if city.is_sample_fixture else CITY_OPERATOR_ATTRIBUTION
    )
    return CitySchema(
        id=str(city.id),
        slug=city.slug,
        name=city.name,
        country=CountrySchema(
            id=str(city.country.id),
            iso_code=city.country.iso_code,
            name=city.country.name,
        ),
        state=(
            StateRegionSchema(
                id=str(city.state.id),
                code=city.state.code,
                name=city.state.name,
            )
            if city.state is not None
            else None
        ),
        latitude=float(city.latitude),
        longitude=float(city.longitude),
        iana_timezone=city.iana_timezone,
        is_active=city.is_active,
        data_source=source,
        is_sample_fixture=city.is_sample_fixture,
        attribution=attribution,
    )


class CityService:
    """Application service orchestrating database-backed city discovery."""

    def __init__(self, repository: CityRepository) -> None:
        self._repository = repository

    def list_cities(self, query: CityListQuery) -> CityListResponseSchema:
        try:
            rows, total_items = self._repository.list_cities(query)
        except SQLAlchemyError as exc:
            raise DatabaseUnavailableError(
                "Unable to query city directory from the configured database."
            ) from exc

        items = [_map_city(row) for row in rows]
        total_pages = ceil(total_items / query.page_size) if total_items > 0 else 0
        has_fixtures = any(item.is_sample_fixture for item in items)
        data_source = (
            items[0].data_source if items else DataSourceMode.FIXTURE
        )
        attribution = (
            CITY_FIXTURE_ATTRIBUTION
            if has_fixtures or not items
            else CITY_OPERATOR_ATTRIBUTION
        )

        return CityListResponseSchema(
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

    def get_city_by_slug(self, slug: str) -> CitySchema:
        normalized = slug.strip()
        if not CANONICAL_SLUG_REGEX.match(normalized):
            raise InvalidCitySlugError(f"Invalid city slug: '{slug}'")

        try:
            city = self._repository.get_by_slug(normalized)
        except SQLAlchemyError as exc:
            raise DatabaseUnavailableError(
                "Unable to query city details from the configured database."
            ) from exc

        if city is None:
            raise CityNotFoundError(f"City '{normalized}' was not found.")

        return _map_city(city)


def get_city_service(
    db: Annotated[Session, Depends(get_db)],
) -> CityService:
    """FastAPI dependency providing a database-backed CityService."""
    return CityService(repository=CityRepository(db))
