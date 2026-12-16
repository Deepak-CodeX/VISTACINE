# VISTACINÉ — Phase 3 Test & Verification Report

**Branch:** `feature/phase-3-theatre-discovery`  
**Scope Executed:** Phase 3 — Milestone 1 (City & Geographical Domain) + Phase 1/2 Regression

## 1. Execution Summary

| Check | Command | Scope & Outcome |
| :--- | :--- | :--- |
| **Workspace Verification** | `npm run verify` | **Passed (Exit 0)** — TypeScript, ESLint, Vitest, Next.js build, Ruff, `pytest` |
| **TypeScript (`tsc --noEmit`)** | `npm run typecheck` | **Passed** across `@vistacine/web`, `@vistacine/api-client`, `@vistacine/contracts`, `@vistacine/design-tokens` |
| **ESLint** | `npm run lint` | **Passed** (`@vistacine/web`) |
| **JS/TS Unit Tests (Vitest)** | `npm run test:js` | **29 passed across 7 files** (`@vistacine/web` 12, `@vistacine/api-client` 6, `@vistacine/contracts` 8, `@vistacine/design-tokens` 3) |
| **Next.js Production Build** | `npm run build` | **Passed** — 21/21 routes built (`next 16.4.6` Turbopack) |
| **Python Lint (Ruff)** | `uv run --no-sync --directory apps/api ruff check .` | **Passed** — All checks passed |
| **Python Compilation** | `uv run --no-sync --directory apps/api python -m compileall -q app` | **Passed** — Exit 0 |
| **Alembic Head Check** | `uv run --no-sync --directory apps/api alembic heads` | **Passed** — `20261217_0002 (head)` |
| **Backend Tests (`pytest`)** | `uv run --no-sync --directory apps/api pytest -v` | **28 passed** (0 skipped, 0 failed) |
| **Full-Stack E2E (Playwright)** | `npm run test:e2e --workspace=@vistacine/web` (with loopback `NO_PROXY`) | **2 passed** (`e2e/phase1.spec.ts`) against Uvicorn (`127.0.0.1:8000`) + Next.js (`127.0.0.1:4310`) |

## 2. Milestone 1 Test Coverage Details

### Backend Unit & Integration Tests (`apps/api/tests/`)
- `tests/test_geography_models.py` (4 tests):
  - `test_city_country_state_relationships_and_fk_policies`: Verifies `Country`/`StateRegion`/`City` persistence, `ON DELETE RESTRICT` when deleting a referenced `Country`, and `ON DELETE SET NULL` on `City.state_id` when deleting a `StateRegion` (with SQLite `PRAGMA foreign_keys=ON`).
  - `test_city_timezone_coordinate_and_uniqueness_constraints`: Verifies ORM rejection of fixed offsets (`+05:30`, `UTC+1`, `Etc/GMT+5`, `IST`, `Mars/Olympus`, empty string), DB `CheckConstraint` on out-of-range coordinates (`latitude=95.0`), and unique `slug` enforcement.
  - `test_seed_fixture_cities_is_idempotent`: Verifies `seed_fixture_cities()` inserts 5 fixture cities on first run and 0 on repeat invocation.
  - `test_phase3_city_alembic_migration_upgrade_downgrade_and_postgres_sql`: Executes live SQLite `alembic upgrade head` -> `downgrade 20261212_0001` -> `upgrade head` and validates offline PostgreSQL DDL generation (`alembic upgrade 20261212_0001:head --sql`).
- `tests/test_cities_api.py` (3 tests):
  - `test_list_cities_filtering_and_pagination`: Verifies pagination (`page`, `page_size`, `has_next`), case-insensitive country/state filter (`country=in&state=MH`), substring search (`q=karnataka`), IANA timezone filter with international zone (`timezone=Europe/London`), and `active_only=false` inclusion.
  - `test_get_city_by_slug_and_validation_errors`: Verifies `GET /api/v1/cities/mumbai` (`200`), missing city (`404 CITY_NOT_FOUND`), invalid slug (`400 INVALID_SLUG`), and fixed-offset timezone filter (`400 INVALID_TIMEZONE`).
  - `test_cities_api_returns_503_when_database_unavailable`: Verifies `503 DATABASE_UNAVAILABLE` structured error response when SQLAlchemy raises `OperationalError`.

### Contracts & API Client Tests (`packages/`)
- `packages/contracts/tests/contracts.test.ts`: Added schema validation & rejection tests for `CountrySchema`, `StateRegionSchema`, `CitySchema`, `CityListResponseSchema`, `IanaTimezoneSchema` (rejecting `+05:30`, `UTC+5`, `Etc/GMT+5`), `IsoCountryCodeSchema`, coordinates, and canonical slug guards.
- `packages/api-client/tests/api-client.test.ts`: Added `listCities()` query parameter serialization (`country` uppercasing, `active_only`, pagination), `getCityBySlug()`, invalid slug (`400 INVALID_SLUG`), and invalid country (`400 INVALID_QUERY_PARAMS`) tests.

## 3. Environment Constraints & Honest Scope Disclosure

- **Live PostgreSQL & Redis:** Docker and standalone PostgreSQL 16 / Redis servers are not installed/running on this local Windows machine. API tests (`test_cities_api.py`, `test_geography_models.py`) ran against isolated SQLite with `PRAGMA foreign_keys=ON` plus offline PostgreSQL `--sql` DDL emission. Live PostgreSQL integration execution must be run in CI or a Docker/PostgreSQL environment before Phase 3 final release (Milestone 6).
- **Playwright:** Executed locally with `NO_PROXY=127.0.0.1,localhost` and cleared proxy variables so local loopback traffic reaches Uvicorn and Next.js directly.
