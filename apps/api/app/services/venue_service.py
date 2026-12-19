from math import ceil
from typing import Annotated

from fastapi import Depends
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.enums import DataSourceMode, VenueOperatingStatus
from app.core.exceptions import ApiDomainError, DatabaseUnavailableError
from app.models.venue import CinemaChain, Venue
from app.repositories.venue_repository import (
    CinemaChainListQuery,
    CinemaChainRepository,
    VenueListQuery,
    VenueRepository,
)
from app.schemas.geography import CitySchema, CountrySchema, StateRegionSchema
from app.schemas.movies import (
    CANONICAL_SLUG_REGEX,
    AttributionInfo,
    PaginationMetaSchema,
)
from app.schemas.venue import (
    CinemaChainListResponseSchema,
    CinemaChainSchema,
    VenueDetailSchema,
    VenueFacilitySchema,
    VenueFormatSchema,
    VenueListResponseSchema,
    VenueSummarySchema,
)

VENUE_FIXTURE_ATTRIBUTION = AttributionInfo(
    provider=DataSourceMode.FIXTURE,
    required=False,
    notice="Development fixture cinema/venue dataset persisted in database.",
    commercial_cleared=True,
)

VENUE_OPERATOR_ATTRIBUTION = AttributionInfo(
    provider=DataSourceMode.OPERATOR,
    required=False,
    notice="Database-backed authorized operator cinema venue directory.",
    commercial_cleared=True,
)


class InvalidChainSlugError(ApiDomainError):
    code = "INVALID_SLUG"
    status_code = 400


class CinemaChainNotFoundError(ApiDomainError):
    code = "CHAIN_NOT_FOUND"
    status_code = 404


class InvalidVenueSlugError(ApiDomainError):
    code = "INVALID_SLUG"
    status_code = 400


class VenueNotFoundError(ApiDomainError):
    code = "VENUE_NOT_FOUND"
    status_code = 404


class InvalidVenueFilterError(ApiDomainError):
    code = "INVALID_FILTER"
    status_code = 400


def _attribution_for(is_sample_fixture: bool) -> AttributionInfo:
    return VENUE_FIXTURE_ATTRIBUTION if is_sample_fixture else VENUE_OPERATOR_ATTRIBUTION


def _map_chain(chain: CinemaChain) -> CinemaChainSchema:
    hq = chain.headquarters_country
    return CinemaChainSchema(
        id=str(chain.id),
        slug=chain.slug,
        name=chain.name,
        legal_name=chain.legal_name,
        website_url=chain.website_url,
        headquarters_country=(
            CountrySchema(id=str(hq.id), iso_code=hq.iso_code, name=hq.name)
            if hq is not None
            else None
        ),
        is_active=chain.is_active,
        data_source=DataSourceMode(chain.data_source),
        is_sample_fixture=chain.is_sample_fixture,
        attribution=_attribution_for(chain.is_sample_fixture),
    )


def _map_city(venue: Venue) -> CitySchema:
    city = venue.city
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
        data_source=DataSourceMode(city.data_source),
        is_sample_fixture=city.is_sample_fixture,
        attribution=_attribution_for(city.is_sample_fixture),
    )


def _venue_base_kwargs(venue: Venue) -> dict:
    return {
        "id": str(venue.id),
        "slug": venue.slug,
        "name": venue.name,
        "operating_status": VenueOperatingStatus(venue.operating_status),
        "city": _map_city(venue),
        "chain": _map_chain(venue.chain) if venue.chain is not None else None,
        "is_independent": venue.is_independent,
        "district": venue.district,
        "address_line1": venue.address_line1,
        "latitude": float(venue.latitude) if venue.latitude is not None else None,
        "longitude": float(venue.longitude) if venue.longitude is not None else None,
        "iana_timezone": venue.iana_timezone,
        "image_url": venue.image_url,
        "signature_feature": venue.signature_feature,
        "supported_formats": [
            VenueFormatSchema(
                format_code=fmt.format_code,
                display_name=fmt.display_name,
            )
            for fmt in venue.supported_formats
        ],
        "facilities": [
            VenueFacilitySchema(
                facility_code=fac.facility_code,
                display_name=fac.display_name,
                details=fac.details,
                is_accessible_feature=fac.is_accessible_feature,
            )
            for fac in venue.facilities
        ],
        "data_source": DataSourceMode(venue.data_source),
        "external_provider": venue.external_provider,
        "is_sample_fixture": venue.is_sample_fixture,
        "last_synced_at": venue.last_synced_at,
        "attribution": _attribution_for(venue.is_sample_fixture),
    }


def _map_venue_summary(venue: Venue) -> VenueSummarySchema:
    return VenueSummarySchema(**_venue_base_kwargs(venue))


def _map_venue_detail(venue: Venue) -> VenueDetailSchema:
    return VenueDetailSchema(
        **_venue_base_kwargs(venue),
        address_line2=venue.address_line2,
        postal_code=venue.postal_code,
        phone_number=venue.phone_number,
        website_url=venue.website_url,
    )


class VenueService:
    """Application service orchestrating database-backed chain and venue discovery."""

    def __init__(
        self,
        chain_repository: CinemaChainRepository,
        venue_repository: VenueRepository,
    ) -> None:
        self._chain_repository = chain_repository
        self._venue_repository = venue_repository

    def list_chains(self, query: CinemaChainListQuery) -> CinemaChainListResponseSchema:
        try:
            rows, total_items = self._chain_repository.list_chains(query)
        except SQLAlchemyError as exc:
            raise DatabaseUnavailableError(
                "Unable to query cinema chains from the configured database."
            ) from exc

        items = [_map_chain(row) for row in rows]
        total_pages = ceil(total_items / query.page_size) if total_items > 0 else 0
        has_fixtures = any(item.is_sample_fixture for item in items)
        data_source = items[0].data_source if items else DataSourceMode.OPERATOR
        attribution = (
            VENUE_FIXTURE_ATTRIBUTION
            if has_fixtures
            else VENUE_OPERATOR_ATTRIBUTION
        )

        return CinemaChainListResponseSchema(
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

    def get_chain_by_slug(self, slug: str) -> CinemaChainSchema:
        normalized = slug.strip()
        if not CANONICAL_SLUG_REGEX.match(normalized):
            raise InvalidChainSlugError(f"Invalid cinema chain slug: '{slug}'")

        try:
            chain = self._chain_repository.get_by_slug(normalized)
        except SQLAlchemyError as exc:
            raise DatabaseUnavailableError(
                "Unable to query cinema chain details from the configured database."
            ) from exc

        if chain is None:
            raise CinemaChainNotFoundError(f"Cinema chain '{normalized}' was not found.")

        return _map_chain(chain)

    def list_venues(self, query: VenueListQuery) -> VenueListResponseSchema:
        if query.independent_only and query.chain and query.chain.strip():
            raise InvalidVenueFilterError(
                "Cannot combine 'chain' filter with 'independent_only=true'."
            )

        if query.city and query.city.strip():
            city_slug = query.city.strip().lower()
            if not CANONICAL_SLUG_REGEX.match(city_slug):
                raise InvalidVenueFilterError(
                    f"Invalid city slug filter: '{query.city}'"
                )

        if query.chain and query.chain.strip():
            chain_slug = query.chain.strip().lower()
            if not CANONICAL_SLUG_REGEX.match(chain_slug):
                raise InvalidVenueFilterError(
                    f"Invalid cinema chain slug filter: '{query.chain}'"
                )

        try:
            rows, total_items = self._venue_repository.list_venues(query)
        except SQLAlchemyError as exc:
            raise DatabaseUnavailableError(
                "Unable to query cinema venues from the configured database."
            ) from exc

        items = [_map_venue_summary(row) for row in rows]
        total_pages = ceil(total_items / query.page_size) if total_items > 0 else 0
        has_fixtures = any(item.is_sample_fixture for item in items)
        data_source = items[0].data_source if items else DataSourceMode.OPERATOR
        attribution = (
            VENUE_FIXTURE_ATTRIBUTION
            if has_fixtures
            else VENUE_OPERATOR_ATTRIBUTION
        )

        return VenueListResponseSchema(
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

    def get_venue_by_slug(self, slug: str) -> VenueDetailSchema:
        normalized = slug.strip()
        if not CANONICAL_SLUG_REGEX.match(normalized):
            raise InvalidVenueSlugError(f"Invalid venue slug: '{slug}'")

        try:
            venue = self._venue_repository.get_by_slug(normalized)
        except SQLAlchemyError as exc:
            raise DatabaseUnavailableError(
                "Unable to query cinema venue details from the configured database."
            ) from exc

        if venue is None:
            raise VenueNotFoundError(f"Venue '{normalized}' was not found.")

        return _map_venue_detail(venue)


def get_venue_service(
    db: Annotated[Session, Depends(get_db)],
) -> VenueService:
    """FastAPI dependency providing a database-backed VenueService."""
    return VenueService(
        chain_repository=CinemaChainRepository(db),
        venue_repository=VenueRepository(db),
    )
