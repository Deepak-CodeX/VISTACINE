# VISTACINÉ API Conventions & Phase 2 Endpoints

**Base Prefix:** `/api/v1`  
**Health Endpoints:** `GET /health` and `GET /api/v1/health`

## Movie Discovery Endpoints (Phase 2 Milestone 2)

- `GET /api/v1/movies`
  - Query parameters: `status` (`now_showing` | `coming_soon`), `q`, `language`, `genre`, `city`, `page` (`>=1`), `page_size` (`1..100`).
  - Returns `MovieListResponseSchema` (`items`, `pagination`, `data_source`, `attribution`).
- `GET /api/v1/movies/{slug}`
  - Validates canonical slug (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
  - Returns `MovieDetailSchema` with `synopsis`, `cast`, `crew`, `media`, `data_source`, `is_sample_fixture`, and `attribution`.
- `GET /api/v1/genres`
  - Returns `GenreListResponseSchema` (`items`, `data_source`).

## City & Geographical Discovery Endpoints (Phase 3 Milestone 1)

- `GET /api/v1/cities`
  - Query parameters: `q`, `country` (`^[A-Za-z]{2}$`), `state`, `timezone` (canonical IANA identifier), `active_only` (`true`), `page` (`>=1`), `page_size` (`1..100`).
  - Returns `CityListResponseSchema` (`items`, `pagination`, `data_source`, `attribution`).
- `GET /api/v1/cities/{slug}`
  - Validates canonical slug (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
  - Returns `CitySchema` with nested `country`, optional `state`, `latitude`, `longitude`, canonical `iana_timezone`, and provenance metadata.

## CinemaChain & Venue Discovery Endpoints (Phase 3 Milestone 2)

- `GET /api/v1/chains`
  - Query parameters: `q`, `country` (`^[A-Za-z]{2}$`), `active_only` (`true`), `page` (`>=1`), `page_size` (`1..100`).
  - Returns `CinemaChainListResponseSchema` (internal `support_email` omitted).
- `GET /api/v1/chains/{slug}`
  - Returns `CinemaChainSchema` by canonical slug.
- `GET /api/v1/venues`
  - Query parameters: `q`, `city`, `country` (`^[A-Za-z]{2}$`), `chain`, `independent_only` (`false`), `format` (`ExhibitionFormatCode`), `facility` (`VenueFacilityCode`), `accessible_only` (`false`), `status` (`VenueOperatingStatus`), `active_only` (`true`), `page` (`>=1`), `page_size` (`1..100`).
  - Returns `VenueListResponseSchema`.
- `GET /api/v1/venues/{slug}`
  - Returns `VenueDetailSchema` including nested `city`, optional `chain`, `supported_formats`, `facilities`, `last_synced_at`, and attribution.

## Auditorium & Seating Topology Endpoints (Phase 3 Milestone 3)

- `GET /api/v1/venues/{venue_slug}/auditoriums`
  - Query parameters: `format` (`ExhibitionFormatCode`), `status` (`VenueOperatingStatus`), `active_only` (`true`), `has_balcony`, `accessible_only` (`false`), `page` (`>=1`), `page_size` (`1..100`).
  - Returns `AuditoriumListResponseSchema` with `capacity_summary`.
- `GET /api/v1/venues/{venue_slug}/auditoriums/{auditorium_slug}`
  - Returns `AuditoriumDetailSchema` including ordered canonical `seats` (`ROW-NN`), grid coordinates, aisle flags, accessibility, and companion seat links.

## Conventions

- **Validation:** Request and response payloads are validated via Pydantic v2 schemas in `apps/api/app/schemas/` and matched by Zod contracts in `@vistacine/contracts`.
- **Timestamps & Dates:** Datetimes serialize in UTC ISO-8601; movie release dates serialize in `YYYY-MM-DD`.
- **Error Envelope:** All domain and validation errors return `{ "code": string, "message": string, "request_id"?: string }`.
- **Provider Attribution:** Every list/detail payload exposes `data_source` (`fixture`, `tmdb`, `operator`), `is_sample_fixture`, and `attribution`.
- **Idempotency:** Payment and booking mutations (Phase 5/6) require explicit idempotency keys.
