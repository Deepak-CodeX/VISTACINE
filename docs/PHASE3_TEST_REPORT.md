# VISTACINÉ — Phase 3 Test & Verification Report

**Branch:** `feature/phase-3-theatre-discovery`  
**Scope Executed:** Phase 3 — Milestone 1 (City & Geographical Domain) + Milestone 2 (CinemaChain & Venue Domain) + Phase 1/2 Regression

## 1. Execution Summary

| Check | Command | Scope & Outcome |
| :--- | :--- | :--- |
| **Workspace Verification** | `npm run verify` | **Passed (Exit 0)** — TypeScript, ESLint, Vitest, Next.js build, Ruff, `pytest` |
| **TypeScript (`tsc --noEmit`)** | `npm run typecheck` | **Passed** across `@vistacine/web`, `@vistacine/api-client`, `@vistacine/contracts`, `@vistacine/design-tokens` |
| **ESLint** | `npm run lint` | **Passed** (`@vistacine/web`) |
| **JS/TS Unit Tests (Vitest)** | `npm run test:js` | **32 passed across 7 files** (`@vistacine/web` 12, `@vistacine/api-client` 7, `@vistacine/contracts` 10, `@vistacine/design-tokens` 3) |
| **Next.js Production Build** | `npm run build` | **Passed** — 21/21 routes built (`next 16.4.6` Turbopack) |
| **Python Lint (Ruff)** | `uv run --no-sync --directory apps/api ruff check .` | **Passed** — All checks passed |
| **Python Compilation** | `uv run --no-sync --directory apps/api python -m compileall -q app` | **Passed** — Exit 0 |
| **Alembic Head Check** | `uv run --no-sync --directory apps/api alembic heads` | **Passed** — `20261219_0003 (head)` |
| **Backend Tests (`pytest`)** | `npm run verify` / `pytest` | **35 passed** (0 skipped, 0 failed) |
| **Full-Stack E2E (Playwright)** | `npm run test:e2e --workspace=@vistacine/web` (with loopback `NO_PROXY`) | **2 passed** (`e2e/phase1.spec.ts`) in 15.1s against Uvicorn (`127.0.0.1:8000`) + Next.js (`127.0.0.1:4310`) |

## 2. Milestone 2 Test Coverage Details

### Backend Unit & Integration Tests (`apps/api/tests/`)
- `tests/test_venue_models.py` (3 tests):
  - `test_chain_venue_relationships_and_deletion_policies`: Verifies `CinemaChain`, chain-affiliated `Venue`, independent `Venue` (`chain_id=None`), `VenueFormat`, `VenueFacility`, `ON DELETE RESTRICT` when deleting referenced `City` or `CinemaChain` (`passive_deletes="all"`), `ON DELETE SET NULL` when deleting `CinemaChain.headquarters_country`, and `ON DELETE CASCADE` for `VenueFormat`/`VenueFacility`.
  - `test_venue_constraints_reject_invalid_tz_coords_statuses_urls_and_duplicates`: Verifies `ValueError` on fixed-offset/unknown `iana_timezone` (`+05:30`, `Etc/GMT+5`, `UTC+0`, `Mars/Olympus`) and unsafe URLs (`javascript:alert(1)`, `//evil.example.com/poster.png`), DB `CheckConstraint` on `operating_status` and coordinates, duplicate `VenueFormat`, and duplicate `(external_provider, external_id)`.
  - `test_phase3_venue_alembic_migration_upgrade_downgrade_and_postgres_sql`: Executes SQLite `alembic upgrade head` -> `downgrade 20261217_0002` -> `upgrade head` and validates offline PostgreSQL DDL generation (`alembic upgrade 20261217_0002:head --sql`).
- `tests/test_venues_api.py` (4 tests):
  - `test_list_and_get_cinema_chains`: Verifies pagination, case-insensitive country filter, `active_only=false`, omission of internal `support_email`, `404 CHAIN_NOT_FOUND`, and `400 INVALID_SLUG`.
  - `test_list_venues_filtering_independent_formats_facilities_and_status`: Verifies default active filtering, `independent_only=true`, `city`, `format`, `facility`, `accessible_only`, `status=coming_soon`, `country=gb` (`Europe/London`), and `400 INVALID_FILTER` on contradictory `independent_only`+`chain` or invalid slug filters.
  - `test_get_venue_detail_and_error_handling`: Verifies `VenueDetailSchema` fields (`address_line2`, `postal_code`, `last_synced_at`, nested `city` & `chain`, formats, facilities), `404 VENUE_NOT_FOUND`, and `400 INVALID_SLUG`.
  - `test_venues_and_chains_api_return_503_when_database_unavailable`: Verifies `503 DATABASE_UNAVAILABLE` structured error response on `/api/v1/chains` and `/api/v1/venues`.

### Contracts & API Client Tests (`packages/`)
- `packages/contracts/tests/contracts.test.ts`: Added schema validation & rejection tests for `CinemaChainSchema`, `CinemaChainListResponseSchema`, `VenueDetailSchema`, `VenueListResponseSchema`, `VenueOperatingStatusSchema`, `ExhibitionFormatCodeSchema`, and `VenueFacilityCodeSchema`.
- `packages/api-client/tests/api-client.test.ts`: Added `listChains()`, `getChainBySlug()`, `listVenues()`, and `getVenueBySlug()` query parameter serialization, contradiction rejection (`INVALID_QUERY_PARAMS`), and invalid slug guards (`INVALID_SLUG`).

## 3. Environment Constraints & Honest Scope Disclosure

- **Live PostgreSQL & Redis:** Docker and standalone PostgreSQL 16 / Redis servers are not installed/running on this local Windows machine. Model FK policies, API endpoint tests, and Alembic `upgrade`/`downgrade` cycles ran against isolated SQLite (`PRAGMA foreign_keys=ON`) complemented by offline PostgreSQL `--sql` DDL emission. Live PostgreSQL integration execution must be run in CI or a Docker/PostgreSQL environment before Phase 3 final release (Milestone 6).
- **Playwright:** Executed locally with `NO_PROXY=127.0.0.1,localhost` and cleared proxy variables so local loopback traffic reaches Uvicorn and Next.js directly.
