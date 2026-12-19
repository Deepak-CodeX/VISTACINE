# VISTACINÉ — Phase 3 Architecture (Theatre Discovery & Venue Intelligence)

**Branch:** `feature/phase-3-theatre-discovery`  
**Status:** Milestones 1–3 Implemented; Milestones 4–6 Planned

## 1. Architectural Overview

Phase 3 extends VISTACINÉ's modular monolith (`apps/api`, `apps/web`, `packages/contracts`, `packages/api-client`) from movie discovery into **geographical & venue intelligence**, structured across six controlled milestones:

| Milestone | Scope | Implementation Status |
| :--- | :--- | :--- |
| **Milestone 1** | City & Geographical Domain (`Country`, `StateRegion`, `City`, IANA TZ validation, `/api/v1/cities`) | **Implemented** |
| **Milestone 2** | Cinema Chain & Venue Domain (`CinemaChain`, `Venue`, facilities, supported formats, operating status) | **Implemented** |
| **Milestone 3** | Auditorium & Seating Architecture (`Auditorium`, `Seat` row/col/category/accessibility topology) | **Implemented** |
| **Milestone 4** | Screening Schedule Engine (`Screening`, UTC instants, venue IANA TZ conversion, DST safety, overlap prevention) | Planned |
| **Milestone 5** | Backend & Frontend Integration (remaining theatre/screening routes, Server Component pages, interactive filters) | Planned |
| **Milestone 6** | QA, Security & Release Checkpoint (full verification, E2E suite, security audit) | Planned |

## 2. Implemented Milestone 1 Module Boundaries

### Domain & Persistence (`apps/api`)
- **Models (`app/models/geography.py`):** Normalized relational hierarchy:
  - `Country` (`countries`) `1:N` `StateRegion` (`states`) and `1:N` `City` (`cities`) with `ON DELETE RESTRICT`
  - `StateRegion` (`states`) `1:N` `City` (`cities`) with nullable `state_id` and `ON DELETE SET NULL` (supporting city-states and jurisdictions without provinces)
- **Timezone Enforcement (`app/core/timezone.py`):** `validate_iana_timezone()` trims whitespace, rejects fixed offsets (`+05:30`, `UTC+5`, `Etc/GMT*`), enforces canonical IANA identifier shape, and validates availability against Python's `zoneinfo.ZoneInfo` / `tzdata`. Enforced both on ORM `@validates("iana_timezone")` and Pydantic `CitySchema`.
- **Exception Hierarchy (`app/core/exceptions.py`, `app/main.py`):** Extracted shared `ApiDomainError` and `DatabaseUnavailableError` out of movie-specific providers so city, venue, auditorium, screening, and movie modules emit consistent HTTP error envelopes (`{ "code", "message", "request_id" }`).
- **Repository & Service (`app/repositories/city_repository.py`, `app/services/city_service.py`):**
  - `CityRepository` queries PostgreSQL/SQLAlchemy directly using explicit `joinedload(City.country)` and `joinedload(City.state)` to avoid N+1 queries.
  - `seed_fixture_cities(session)` idempotently seeds 5 explicitly tagged sample Indian cities (`mumbai`, `new-delhi`, `bengaluru`, `hyderabad`, `pune` under `data_source="fixture"`, `is_sample_fixture=True`) when invoked.
  - `CityService` validates canonical slugs (`CANONICAL_SLUG_PATTERN`), translates `SQLAlchemyError` infrastructure failures to `DatabaseUnavailableError` (`503 DATABASE_UNAVAILABLE`), computes `PaginationMetaSchema`, and attaches truthful provider attribution (`AttributionInfo`).

### Shared Contracts & Typed Client (`packages/`)
- **`@vistacine/contracts` (`packages/contracts/src/geography.ts`):** `IsoCountryCodeSchema`, `IanaTimezoneSchema`, `CountrySchema`, `StateRegionSchema`, `CitySchema`, `CityListResponseSchema`.
- **`@vistacine/api-client` (`packages/api-client/src/index.ts`):** `VistacineApiClient.listCities(params)` and `VistacineApiClient.getCityBySlug(slug)` with client-side parameter validation, uppercase ISO country normalization, URL encoding, Zod response validation, and typed `ApiClientError`.

## 2B. Implemented Milestone 2 Module Boundaries (CinemaChain & Venue Domain)

### Domain & Persistence (`apps/api`)
- **Models (`app/models/venue.py`):** Normalized relational hierarchy:
  - `CinemaChain` (`cinema_chains`) with optional `headquarters_country_id` (`ON DELETE SET NULL`), safe `website_url` validation, and `ON DELETE RESTRICT` when referenced by active `Venue` rows.
  - `Venue` (`venues`) belonging to a `City` (`city_id NOT NULL ON DELETE RESTRICT`) and optionally a `CinemaChain` (`nullable chain_id ON DELETE RESTRICT`, supporting both chain multiplexes and independent cinemas via `is_independent`). Enforces canonical IANA timezone validation (`validate_iana_timezone`), WGS-84 coordinate bounds, `VenueOperatingStatus` checks, safe URL/image path validation (`app/core/urls.py`), and `last_synced_at` provenance timestamps.
  - `VenueFormat` (`venue_formats`) & `VenueFacility` (`venue_facilities`): normalized child tables (`ON DELETE CASCADE`) enforcing validated `ExhibitionFormatCode` and `VenueFacilityCode` enums with per-venue uniqueness.
- **Repository & Service (`app/repositories/venue_repository.py`, `app/services/venue_service.py`):**
  - `CinemaChainRepository` & `VenueRepository` query PostgreSQL/SQLAlchemy directly without hardcoded production venues, using `joinedload` for parent M:1 entities and `selectinload` for `supported_formats` and `facilities` to eliminate N+1 queries and pagination row multiplication.
  - `VenueService` validates slugs and mutually exclusive filters (`chain` + `independent_only=true` -> `400 INVALID_FILTER`), maps internal database fields cleanly (omitting internal `support_email`), and converts `SQLAlchemyError` to `503 DATABASE_UNAVAILABLE`.
- **Shared Contracts & Typed Client:** `@vistacine/contracts` (`packages/contracts/src/venues.ts`) and `@vistacine/api-client` (`listChains`, `getChainBySlug`, `listVenues`, `getVenueBySlug`).

## 2C. Implemented Milestone 3 Module Boundaries (Auditorium & Seating Architecture)

### Domain, Persistence & Contracts
- **Seating Topology Domain Engine (`app/domain/seating.py`):** Pure Python topology builder and validator (`format_canonical_seat_id`, `validate_canonical_seat_id`, `SeatingTopologySpec`, `SeatRowTemplate`, `build_seats_from_topology`, `validate_auditorium_seat_topology`) generating deterministic `(row_index, col_index)` grids with aisle column gaps, balcony/mezzanine/orchestra sections, accessible/companion seat validation, duplicate coordinate checks, and declared-capacity integrity verification.
- **Models (`app/models/auditorium.py`):**
  - `Auditorium` (`auditoriums`): belongs to `Venue` (`venue_id FK venues.id ON DELETE RESTRICT`), unique `(venue_id, slug)` and `(venue_id, screen_number)`, `primary_format` (`ExhibitionFormatCode`), `operating_status` (`VenueOperatingStatus`), `declared_capacity > 0`, `layout_rows > 0`, `layout_columns > 0`, `has_balcony`, projection/audio/screen specs, and provenance (`data_source`, `external_provider`, `external_id`, `is_sample_fixture`, `last_synced_at`).
  - `Seat` (`seats`): belongs to `Auditorium` (`auditorium_id FK auditoriums.id ON DELETE CASCADE`), canonical `ROW-NN` `seat_code`, `(row_index, col_index)` unique coordinate pair, `AuditoriumSection`, `SeatCategory`, accessible flag invariant (`seat_category != 'accessible' OR is_accessible`), `companion_seat_code`, `is_aisle_left`/`is_aisle_right`, and physical `is_active`.
- **Repository, Service & API (`app/repositories/auditorium_repository.py`, `app/services/auditorium_service.py`, `app/api/v1/auditoriums.py`):** Zero-N+1 queries (`joinedload(Auditorium.venue)`, `selectinload(Auditorium.seats)`), honest capacity summary surfacing (`is_capacity_consistent`), `VenueNotFoundError` / `AuditoriumNotFoundError` / `InvalidAuditoriumSlugError`, and `503 DATABASE_UNAVAILABLE` handling.
- **Shared Contracts & Typed Client:** `@vistacine/contracts` (`packages/contracts/src/core.ts`, `packages/contracts/src/auditoriums.ts`) and `@vistacine/api-client` (`listVenueAuditoriums`, `getVenueAuditorium`).
- **Scope Guard:** No `Screening`, `SeatHold`, or reservation state tables exist in Milestone 3 (deferred cleanly to Milestone 4 and Phase 5).

## 3. Target Data Flow for Subsequent Milestones (2–4)

```text
Country ──1:N──> City ──1:N──> Venue ──1:N──> Auditorium ──1:N──> Seat
                  │              │               │
                  │              │               └──1:N──> Screening (UTC start/end + Movie FK)
                  └─ IANA TZ ────┴── inherits/validates venue local display & DST scheduling
```

Screenings will persist `starts_at` and `ends_at` strictly in **UTC** while deriving display wall-clock times and daily boundary filters through `City.iana_timezone` / `Venue.iana_timezone` using `zoneinfo.ZoneInfo`.
