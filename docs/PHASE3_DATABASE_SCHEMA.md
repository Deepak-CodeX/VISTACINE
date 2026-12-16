# VISTACINÉ — Phase 3 Database Schema

**Migration Head:** `20261217_0002` (Revises `20261212_0001`)  
**Migration File:** `apps/api/migrations/versions/20261217_0002_phase3_city_geography.py`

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

## 2. Deletion Policies & Referential Integrity

- Deleting a `Country` referenced by any `StateRegion` or `City` is rejected (`ON DELETE RESTRICT`).
- Deleting a `StateRegion` referenced by a `City` preserves the `City` and sets `state_id = NULL` (`ON DELETE SET NULL`).
- Deleting a `Country` cascades cleanly only to unused child `StateRegion` rows (`cascade="all, delete-orphan"` at ORM level).

## 3. Dialect Notes & Verification Scope

- Production target is **PostgreSQL 16** with native UUID/NUMERIC/timezone-aware types and `server_default=func.now()`.
- Because PostgreSQL and Docker were not installed on the local verification host, automated migration checks ran against:
  1. Live SQLite upgrade/downgrade cycle (`20261212_0001 -> 20261217_0002 -> 20261212_0001 -> 20261217_0002`) with `PRAGMA foreign_keys=ON`.
  2. Offline PostgreSQL SQL generation (`alembic upgrade 20261212_0001:head --sql`) inspecting emitted DDL (`CREATE TABLE countries/states/cities`, `CHECK`, `FOREIGN KEY`, `INDEX`).

## 4. Planned Schema Additions (Milestones 2–4)

- **Milestone 2:** `cinema_chains`, `venues` (linked to `cities.id` and nullable `cinema_chains.id`), `venue_formats` / facilities metadata.
- **Milestone 3:** `auditoriums` (linked to `venues.id`), `seats` (linked to `auditoriums.id`, canonical `ROW-NN` code + row/column grid coordinates + category + accessibility metadata + capacity integrity).
- **Milestone 4:** `screenings` (linked to `movies.id` and `auditoriums.id`, UTC `starts_at`/`ends_at`, positive-interval check, operational buffer overlap exclusion/validation).
