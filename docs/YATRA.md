# YATRA — Engineering Roadmap & Milestone Tracker

**Document:** `docs/YATRA.md`  
**Blueprint Ref:** `VST-ARCH-001` Section 11  

## Roadmap Overview

| Phase | Scope | Dependencies | Status |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Architecture & repository foundation, tokens, contracts, docs, verification scripts | None | **Completed** |
| **Phase 1** | Brand & experience foundation: responsive nav, homepage, movie/venue discovery fixtures, search, city selector, optional panorama | Phase 0 | **Completed** |
| **Phase 2** | Movie discovery: TMDB API adapter, live search/filters, media pipeline | Phase 1 | Planned |
| **Phase 3** | Theatre discovery: city/venue models, auditoriums, screening schedules (UTC + IANA TZ) | Phase 2 | Planned |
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
- Verified with Vitest unit/component tests, Next.js production build, and Playwright browser checks on desktop and mobile viewports.
