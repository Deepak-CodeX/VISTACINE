# YATRA — Engineering Roadmap & Milestone Tracker

**Document:** `docs/YATRA.md`  
**Blueprint Ref:** `VST-ARCH-001` Section 11  

## Roadmap Overview

| Phase | Scope | Dependencies | Status |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Architecture & repository foundation, tokens, contracts, docs, verification scripts | None | **Completed** |
| **Phase 1** | Brand & experience foundation: responsive nav, homepage, movie/venue discovery fixtures, search, city selector, optional panorama | Phase 0 | **Completed** |
| **Phase 2** | Movie discovery: contracts/client (M1), backend config/DB/providers/cache/API (M2), frontend integration (M3) | Phase 1 | **Completed** |
| **Phase 3** | Theatre discovery: city/venue models, auditoriums, screening schedules (UTC + IANA TZ) | Phase 2 | **In Progress** (M1–M3 Complete) |
| **Phase 4** | Cinema 3D experience: Blender GLB assets, Three.js / R3F auditoriums, raycasting, 2D fallback | Phase 3 | Planned |
| **Phase 5** | Inventory & booking: PostgreSQL seat inventory, holds with TTL, best-seat algorithm, lifecycle | Phase 3 | Planned |
| **Phase 6** | Payments & ticketing: Razorpay adapter, signed webhooks, idempotency, QR tickets, auth/RBAC | Phase 5 | Planned |
| **Phase 7** | Operator ecosystem: venue administration, screen management, scheduling, reporting | Phase 6 | Planned |
| **Phase 8** | Production hardening: security review, load testing, monitoring, accessibility audit, deployment | Phases 4–7 | Planned |

## Completed Milestones & Acceptance Criteria

### Phase 0 — Project Foundation
- Monorepo initialized (`apps/web`, `apps/api`, `packages/design-tokens`, `packages/contracts`, `packages/api-client`, `packages/shared-config`).
- Engineering documentation (`DRISHTI.md`, `RACHANA.md`, `YATRA.md`, `TATTVA.md`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `TESTING.md`, ADRs).
- Automated checks (`npm run verify`) covering TypeScript, ESLint, Vitest, Next.js build, Ruff, and `pytest`.

### Phase 1 — Visual & Application Foundation
- Design tokens expanded with typography scale, spacing, radii, elevation, breakpoints, and reduced-motion rules.
- Responsive desktop + dedicated mobile navigation (`Home`, `Movies`, `Cinemas`, `Offers`, `Search`, `City Selector`, `Account`).
- Full editorial homepage (`Hero`, `Now Showing`, `Coming Soon`, `Premium Cinemas`, `Formats & Experiences`, `Brand Experience`, `Footer`).
- Typed `CatalogRepository` interface backed by explicitly labelled sample development fixtures (`isSampleFixture: true`) and local SVG artwork.
- Dedicated routes (`/movies/[slug]`, `/cinemas`, `/offers`, `/account`, `/info/[slug]`) with zero dead links.
- Isolated, lazy-loaded 3D-perspective featured film panorama (`FeaturedPanorama`) supporting drag/swipe, snap, keyboard arrows, and `prefers-reduced-motion` fallback.

### Phase 2 — Movie Discovery & Data Integration
- **Milestone 1 (Complete):** Canonical movie contracts (`@vistacine/contracts`) and typed API client methods (`@vistacine/api-client`: `listMovies`, `getMovieBySlug`, `listGenres`) with Zod validation.
- **Milestone 2 (Complete):** Backend `Settings` with TMDB commercial licensing gate (`MOVIE_PROVIDER=fixture`, `TMDB_ENABLED=false`, `TMDB_COMMERCIAL_LICENSE_APPROVED=false`), normalized SQLAlchemy models (`Genre`, `Person`, `Movie`, `MovieGenre`, `MovieMedia`, `MovieCredit`), reversible Alembic migration (`20261212_0001`), `MovieCatalogProvider` abstraction (`FixtureMovieProvider` + mocked-transport-verified `TmdbMovieProvider`), Redis + bounded LRU/TTL `MovieCache`, `MovieService`, and `/api/v1/movies*` + `/api/v1/genres` routes.
- **Milestone 3 (Complete):** Frontend `apps/web` integrated with `@vistacine/contracts` and `@vistacine/api-client`, dedicated `/movies` route, upgraded `/movies/[slug]` detail view (backdrop, cast, crew, trailers, attribution banner), loading/error/retry/empty states, pagination, and full-stack Vitest + Playwright verification.

### Phase 3 — Theatre Discovery & Venue Intelligence
- **Milestone 1 (Complete):** City & Geographical Domain — `Country`, `StateRegion`, `City` SQLAlchemy models with `ON DELETE RESTRICT`/`SET NULL` policies and coordinate constraints; `validate_iana_timezone()` rejecting fixed offsets via `zoneinfo.ZoneInfo`; reversible Alembic migration `20261217_0002`; database-backed `CityRepository` + `CityService`; `GET /api/v1/cities` and `GET /api/v1/cities/{slug}` endpoints; shared `@vistacine/contracts` schemas and `@vistacine/api-client` methods (`listCities`, `getCityBySlug`). See [PHASE3_ARCHITECTURE.md](PHASE3_ARCHITECTURE.md) and [PHASE3_TEST_REPORT.md](PHASE3_TEST_REPORT.md).
- **Milestone 2 (Complete):** CinemaChain & Venue Domain — `CinemaChain`, `Venue`, `VenueFormat`, `VenueFacility` SQLAlchemy models supporting chain multiplexes and independent cinemas (`chain_id = NULL`), `VenueOperatingStatus`, normalized `ExhibitionFormatCode` and `VenueFacilityCode` capabilities, safe URL/image validation, `last_synced_at` provenance, reversible Alembic migration `20261219_0003`, database-backed `CinemaChainRepository`/`VenueRepository`/`VenueService`, `GET /api/v1/chains*` and `GET /api/v1/venues*` endpoints, plus synchronized `@vistacine/contracts` & `@vistacine/api-client` support.
- **Milestone 3 (Complete):** Auditorium & Seating Architecture — Pure seating topology domain engine (`app/domain/seating.py` generating reusable row/aisle/balcony/accessible/companion layouts and enforcing declared-capacity integrity), `Auditorium` & `Seat` SQLAlchemy models with `ON DELETE RESTRICT`/`CASCADE` and canonical `ROW-NN` + grid coordinate uniqueness, reversible Alembic migration `20261220_0004`, zero-N+1 `AuditoriumRepository`/`AuditoriumService`, `GET /api/v1/venues/{venue_slug}/auditoriums*` endpoints, plus `@vistacine/contracts` & `@vistacine/api-client` integration.
- **Milestones 4–6 (Planned):** Screening Schedule engine with UTC/IANA DST safety (M4), Full-stack backend & frontend integration (M5), QA & release checkpoint (M6).
