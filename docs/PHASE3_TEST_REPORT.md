# VISTACINÉ — Phase 3 Test & Verification Report

**Branch:** `feature/phase-3-theatre-discovery`  
**Scope Executed:** Phase 3 — Milestone 1 (City & Geographical), Milestone 2 (CinemaChain & Venue), Milestone 3 (Auditorium & Seating Architecture) + Phase 1/2 Regression

## 1. Execution Summary

| Check | Command | Scope & Outcome |
| :--- | :--- | :--- |
| **Workspace Verification** | `npm run verify` | **Passed (Exit 0)** — TypeScript, ESLint, Vitest, Next.js build, Ruff, `pytest` |
| **TypeScript (`tsc --noEmit`)** | `npm run typecheck` | **Passed** across `@vistacine/web`, `@vistacine/api-client`, `@vistacine/contracts`, `@vistacine/design-tokens` |
| **ESLint** | `npm run lint` | **Passed** (`@vistacine/web`) |
| **JS/TS Unit Tests (Vitest)** | `npm run test:js` | **35 passed across 7 files** (`@vistacine/web` 12, `@vistacine/api-client` 8, `@vistacine/contracts` 12, `@vistacine/design-tokens` 3) |
| **Next.js Production Build** | `npm run build` | **Passed** — 21/21 routes built (`next 16.4.6` Turbopack) |
| **Python Lint (Ruff)** | `uv run --no-sync --directory apps/api ruff check .` | **Passed** — All checks passed |
| **Python Compilation** | `uv run --no-sync --directory apps/api python -m compileall -q app` | **Passed** — Exit 0 |
| **Alembic Head Check** | `uv run --no-sync --directory apps/api alembic heads` | **Passed** — `20261220_0004 (head)` |
| **Backend Tests (`pytest`)** | `npm run verify` / `pytest` | **42 passed** (0 skipped, 0 failed) |
| **Full-Stack E2E (Playwright)** | `npm run test:e2e --workspace=@vistacine/web` (with loopback `NO_PROXY`) | **2 passed** (`e2e/phase1.spec.ts`) in 20.2s against Uvicorn (`127.0.0.1:8000`) + Next.js (`127.0.0.1:4310`) |

## 2. Milestone 3 Test Coverage Details

### Domain, ORM, Constraints & Migrations (`apps/api/tests/test_auditorium_models.py` — 4 tests)
- `test_reusable_seating_topology_builder_and_capacity_validator`: Verifies `SeatingTopologySpec`, `SeatRowTemplate`, `build_seats_from_topology` aisle column gaps, balcony tiering, accessible bay + companion seat pairing, active/inactive seat tallies, and `validate_auditorium_seat_topology` `AuditoriumCapacitySummary`.
- `test_seating_topology_validator_rejects_corrupt_layouts`: Verifies `format_canonical_seat_id` and rejection of mismatched declared capacity, missing companion seat references, and duplicate `(row_index, col_index)` coordinate collisions.
- `test_auditorium_and_seat_orm_relationships_fk_policies_and_constraints`: Verifies `Venue -> Auditorium -> Seat` ordering, `ON DELETE RESTRICT` when deleting a `Venue` with auditoriums, `ON DELETE CASCADE` when deleting an `Auditorium`, unique `(venue_id, screen_number)`, ORM rejection of malformed `ROW-NN` seat codes, and SQL `CheckConstraint` (`seat_category != 'accessible' OR is_accessible`).
- `test_phase3_auditorium_alembic_migration_upgrade_downgrade_and_postgres_sql`: Runs SQLite `alembic upgrade head` -> `downgrade 20261219_0003` -> `upgrade head` and validates offline PostgreSQL DDL emission (`alembic upgrade 20261219_0003:head --sql`).

### Backend Auditorium API Tests (`apps/api/tests/test_auditoriums_api.py` — 3 tests)
- `test_list_venue_auditoriums_filters_and_capacity_summary`: Verifies `format`, `has_balcony`, `accessible_only`, explicit `status=temporarily_closed` filtering, and `is_capacity_consistent` detection (`True` when consistent, `False` when inactive seat leaves active count below `declared_capacity`).
- `test_get_venue_auditorium_detail_seats_and_errors`: Verifies ordered canonical `seats` list, `companion_seat_code`, `is_accessible`, `is_aisle_left`/`is_aisle_right`, `404 VENUE_NOT_FOUND`, `404 AUDITORIUM_NOT_FOUND`, and `400 INVALID_SLUG`.
- `test_auditoriums_api_returns_503_when_database_unavailable`: Verifies structured `503 DATABASE_UNAVAILABLE` error response on SQLAlchemy `OperationalError`.

### Shared Contracts & API Client (`packages/`)
- `packages/contracts/tests/contracts.test.ts`: Added schema validation & accessibility-flag rejection tests (`AuditoriumSectionSchema`, `SeatSchema`, `AuditoriumDetailSchema`, `AuditoriumListResponseSchema`).
- `packages/api-client/tests/api-client.test.ts`: Added `listVenueAuditoriums()` filter serialization and `getVenueAuditorium()` detail validation + `INVALID_SLUG` rejection tests.

## 3. Environment Constraints & Honest Scope Disclosure

- **Live PostgreSQL & Redis:** Neither PostgreSQL 16 nor Docker is installed/running locally on this Windows host. Relational FK/constraint/migration checks executed against isolated SQLite (`PRAGMA foreign_keys=ON`) complemented by offline PostgreSQL `--sql` DDL emission. Live PostgreSQL verification must run in CI or a Docker environment prior to Phase 3 final release (Milestone 6).
- **Playwright:** Executed locally with `NO_PROXY=127.0.0.1,localhost` and cleared proxy variables so local loopback traffic reaches Uvicorn and Next.js directly.
