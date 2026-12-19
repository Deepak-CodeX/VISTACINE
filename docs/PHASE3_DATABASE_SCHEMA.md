# VISTACINÉ — Phase 3 Database Schema

**Migration Head:** `20261220_0004` (Revises `20261219_0003`)  
**Migration Files:** `20261217_0002_phase3_city_geography.py`, `20261219_0003_phase3_cinema_chains_venues.py`, `20261220_0004_phase3_auditoriums_seats.py`

## 1. Implemented Tables (Milestone 1)

### `countries`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `Uuid` | `PK` | UUID primary key |
| `iso_code` | `String(2)` | `NOT NULL`, `UNIQUE`, `INDEX`, `CHECK length(iso_code) = 2` | Uppercase ISO 3166-1 alpha-2 code (e.g. `IN`, `GB`) |
| `name` | `String(120)` | `NOT NULL`, `UNIQUE` | Country display name |
| `created_at` | `DateTime(timezone=True)` | `NOT NULL`, `server_default=now()` | Audit creation timestamp |
| `updated_at` | `DateTime(timezone=True)` | `NOT NULL`, `server_default=now()` | Audit update timestamp |

### `states`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `Uuid` | `PK` | UUID primary key |
| `country_id` | `Uuid` | `NOT NULL`, `FK countries.id ON DELETE RESTRICT`, `INDEX` | Owning country |
| `code` | `String(16)` | `NOT NULL` | Region/state code (e.g. `MH`, `DL`) |
| `name` | `String(120)` | `NOT NULL` | State/region display name |
| `created_at` / `updated_at` | `DateTime(timezone=True)` | `NOT NULL`, `server_default=now()` | Timestamps |

- Composite unique constraints: `uq_states_country_code (country_id, code)`, `uq_states_country_name (country_id, name)`.

### `cities`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `Uuid` | `PK` | UUID primary key |
| `country_id` | `Uuid` | `NOT NULL`, `FK countries.id ON DELETE RESTRICT`, `INDEX` | Owning country |
| `state_id` | `Uuid` | `NULL`, `FK states.id ON DELETE SET NULL`, `INDEX` | Optional state/province |
| `slug` | `String(120)` | `NOT NULL`, `UNIQUE`, `INDEX` | Canonical URL slug (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) |
| `name` | `String(120)` | `NOT NULL`, `INDEX` | City display name |
| `latitude` | `Numeric(9, 6)` | `NOT NULL`, `CHECK latitude >= -90 AND latitude <= 90` | WGS-84 latitude |
| `longitude` | `Numeric(9, 6)` | `NOT NULL`, `CHECK longitude >= -180 AND longitude <= 180` | WGS-84 longitude |
| `iana_timezone` | `String(64)` | `NOT NULL`, `INDEX` | Canonical IANA TZ validated by `ZoneInfo` |
| `is_active` | `Boolean` | `NOT NULL`, `INDEX` | Discovery visibility toggle |
| `data_source` | `String(32)` | `NOT NULL`, `INDEX`, `CHECK data_source IN ('fixture', 'tmdb', 'operator')` | Provenance mode |
| `external_provider` | `String(32)` | `NULL` | Upstream provider slug (for deduplication) |
| `external_id` | `String(64)` | `NULL` | Upstream provider ID |
| `is_sample_fixture` | `Boolean` | `NOT NULL` | Explicit fixture safety marker |
| `created_at` / `updated_at` | `DateTime(timezone=True)` | `NOT NULL`, `server_default=now()` | Timestamps |

- Composite unique constraint: `uq_cities_external_provider_external_id (external_provider, external_id)`.
- Composite index: `ix_cities_country_active_name (country_id, is_active, name)`.

## 1B. Implemented Tables (Milestone 2)

### `cinema_chains`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `Uuid` | `PK` | UUID primary key |
| `headquarters_country_id` | `Uuid` | `NULL`, `FK countries.id ON DELETE SET NULL`, `INDEX` | Optional HQ country |
| `slug` | `String(120)` | `NOT NULL`, `UNIQUE`, `INDEX` | Canonical chain slug |
| `name` | `String(160)` | `NOT NULL`, `UNIQUE`, `INDEX` | Brand / exhibitor name |
| `legal_name` | `String(200)` | `NULL` | Registered entity name |
| `website_url` / `support_email` | `String(512)` / `String(254)` | `NULL` | Validated `http(s)` URL; `support_email` stays internal |
| `is_active` | `Boolean` | `NOT NULL`, `INDEX` | Chain visibility status |
| `data_source` / `external_provider` / `external_id` / `is_sample_fixture` | `String` / `Boolean` | `CHECK data_source IN ('fixture', 'tmdb', 'operator')`, `UQ (external_provider, external_id)` | Provenance & deduplication |

### `venues`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `Uuid` | `PK` | UUID primary key |
| `city_id` | `Uuid` | `NOT NULL`, `FK cities.id ON DELETE RESTRICT`, `INDEX` | Owning geographical city |
| `chain_id` | `Uuid` | `NULL`, `FK cinema_chains.id ON DELETE RESTRICT`, `INDEX` | `NULL` denotes an independent cinema |
| `slug` | `String(160)` | `NOT NULL`, `UNIQUE`, `INDEX` | Canonical URL slug |
| `name` | `String(200)` | `NOT NULL`, `INDEX` | Venue display name |
| `operating_status` | `String(32)` | `NOT NULL`, `INDEX`, `CHECK IN ('active','coming_soon','temporarily_closed','inactive')` | Current venue status |
| `address_line1` / `address_line2` / `district` / `postal_code` | `String` | `address_line1 NOT NULL`, `district INDEX` | Structured street & neighbourhood address |
| `latitude` / `longitude` | `Numeric(9, 6)` | `NULL`, `CHECK [-90,90]` / `[-180,180]` | Optional precise coordinates |
| `iana_timezone` | `String(64)` | `NOT NULL`, `INDEX` | Canonical IANA TZ validated via `ZoneInfo` |
| `data_source` / `external_provider` / `external_id` / `is_sample_fixture` / `last_synced_at` | `String` / `Boolean` / `DateTime(tz=True)` | `CHECK data_source`, `UQ (external_provider, external_id)` | Provenance & sync timestamp |

### `venue_formats` & `venue_facilities`
- **`venue_formats`**: `(id PK, venue_id FK venues.id ON DELETE CASCADE, format_code CHECK IN ('standard_2d','imax','dolby_cinema','4dx','luxe','directors_salon','laser_projection'), display_name)`, unique per `(venue_id, format_code)`.
- **`venue_facilities`**: `(id PK, venue_id FK venues.id ON DELETE CASCADE, facility_code CHECK IN ('wheelchair_access','companion_seating','assistive_listening','closed_captioning','elevators','valet_parking','accessible_parking','gourmet_lounge','recliner_seating','fnb_service'), display_name, details, is_accessible_feature)`, unique per `(venue_id, facility_code)`.

## 1C. Implemented Tables (Milestone 3)

### `auditoriums`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `Uuid` | `PK` | UUID primary key |
| `venue_id` | `Uuid` | `NOT NULL`, `FK venues.id ON DELETE RESTRICT`, `INDEX` | Owning cinema venue |
| `slug` | `String(120)` | `NOT NULL`, `UQ (venue_id, slug)` | Canonical auditorium slug per venue |
| `screen_number` | `Integer` | `NOT NULL`, `CHECK >= 1`, `UQ (venue_id, screen_number)` | Unique screen number within venue |
| `name` | `String(120)` | `NOT NULL` | Display hall name |
| `primary_format` | `String(40)` | `NOT NULL`, `CHECK IN ExhibitionFormatCode`, `INDEX` | Primary exhibition format |
| `operating_status` | `String(32)` | `NOT NULL`, `CHECK IN VenueOperatingStatus`, `INDEX` | Operational availability |
| `declared_capacity` / `layout_rows` / `layout_columns` | `Integer` | `NOT NULL`, `CHECK > 0` | Capacity & grid dimensions |
| `has_balcony` | `Boolean` | `NOT NULL` | Indicates multi-tier balcony seating |
| `projection_system` / `audio_system` / `screen_width_meters` | `String(120)` / `Numeric(5,2)` | `NULL`, `CHECK screen_width > 0` | Technical hall specs |
| `data_source` / `external_provider` / `external_id` / `is_sample_fixture` / `last_synced_at` | `String` / `Boolean` / `DateTime(tz=True)` | `CHECK data_source`, `UQ (external_provider, external_id)` | Provenance & sync timestamp |

### `seats`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `Uuid` | `PK` | UUID primary key |
| `auditorium_id` | `Uuid` | `NOT NULL`, `FK auditoriums.id ON DELETE CASCADE`, `INDEX` | Owning auditorium |
| `seat_code` | `String(16)` | `NOT NULL`, `UQ (auditorium_id, seat_code)` | Canonical `ROW-NN` identifier (`^[A-Z]{1,3}-\d{2,3}$`) |
| `row_label` / `seat_number` | `String(4)` / `Integer` | `NOT NULL`, `CHECK seat_number BETWEEN 1 AND 999` | Human row & seat components |
| `row_index` / `col_index` | `Integer` | `NOT NULL`, `CHECK >= 0`, `UQ (auditorium_id, row_index, col_index)` | Zero-based grid coordinates (aisles leave empty columns) |
| `section` | `String(32)` | `NOT NULL`, `CHECK IN ('orchestra','mezzanine','balcony')` | Auditorium tier |
| `seat_category` | `String(32)` | `NOT NULL`, `CHECK IN ('standard','premium','recliner','couple','accessible')` | Seat tier |
| `is_accessible` | `Boolean` | `NOT NULL`, `CHECK (seat_category != 'accessible' OR is_accessible)` | Accessibility guarantee |
| `companion_seat_code` | `String(16)` | `NULL` | Canonical `ROW-NN` partner seat for accessible bays |
| `is_aisle_left` / `is_aisle_right` / `is_active` | `Boolean` | `NOT NULL` | Aisle adjacency & physical usability |

## 2. Deletion Policies & Referential Integrity

- Deleting a `Country` referenced by any `StateRegion` or `City` is rejected (`ON DELETE RESTRICT`).
- Deleting a `StateRegion` referenced by a `City` preserves the `City` and sets `state_id = NULL` (`ON DELETE SET NULL`).
- Deleting a `Country` cascades cleanly only to unused child `StateRegion` rows (`cascade="all, delete-orphan"` at ORM level).

## 3. Dialect Notes & Verification Scope

- Production target is **PostgreSQL 16** with native UUID/NUMERIC/timezone-aware types and `server_default=func.now()`.
- Because PostgreSQL and Docker were not installed on the local verification host, automated migration checks ran against:
  1. Live SQLite upgrade/downgrade cycle (`20261212_0001 -> 20261217_0002 -> 20261212_0001 -> 20261217_0002`) with `PRAGMA foreign_keys=ON`.
  2. Offline PostgreSQL SQL generation (`alembic upgrade 20261212_0001:head --sql`) inspecting emitted DDL (`CREATE TABLE countries/states/cities`, `CHECK`, `FOREIGN KEY`, `INDEX`).

## 4. Planned Schema Additions (Milestone 4)

- **Milestone 4:** `screenings` (linked to `movies.id` and `auditoriums.id`, UTC `starts_at`/`ends_at`, positive-interval check, operational buffer overlap exclusion/validation).
