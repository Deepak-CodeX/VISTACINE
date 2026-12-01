# RACHANA — System Architecture

**Document:** `docs/RACHANA.md`  
**Blueprint Ref:** `VST-ARCH-001` Sections 2, 3, & 7  

## 1. Architectural Style

VISTACINÉ is structured as a **polyglot modular monolith** inside an npm-workspace repository:

- **Frontend (`apps/web`):** Next.js App Router, React 19, TypeScript, Tailwind CSS v4. Server Components render data-driven views; Client Components (`"use client"`) are scoped strictly to interactive discovery controls, navigation drawers, city preferences, and the isolated panorama experiment.
- **Backend (`apps/api`):** Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic. Enforces domain invariants (`domain/`, `services/`, `repositories/`) and exposes `/health` and `/api/v1/*`.
- **Shared Packages (`packages/`):**
  - `@vistacine/design-tokens`: Colors, typography/heading/spacing scales, radii, elevation, breakpoints, interactive state tokens, and CSS custom properties.
  - `@vistacine/contracts`: Zod schemas, canonical enums, and `ROW-NN` seat ID validation.
  - `@vistacine/api-client`: Typed HTTP client with runtime Zod validation.
  - `@vistacine/shared-config`: Base strict TypeScript configurations.

## 2. Module Boundaries & Data Flow

```text
Browser (Next.js App Router)
   ├── Server Components ──> Catalog Repository Interface (Phase 1: Fixtures; Phase 2+: API/TMDB)
   ├── Client Controls   ──> Search, Filters, City Preference, Navigation Drawers
   └── HTTP / JSON       ──> @vistacine/api-client ──> FastAPI (/api/v1/*)
                                                              ├── Domain & Services (Phase 5+)
                                                              ├── PostgreSQL (Authoritative Store)
                                                              └── Redis (Optional Cache/Coordination)
```

## 3. Deferred Modules (Documented, Not Prematurely Built)

- `packages/api-client` booking/payment methods (Phase 5/6)
- `apps/api/app/integrations/` TMDB & Razorpay adapters (Phase 2 & 6)
- `assets/models/` & `assets/textures/` Blender auditorium GLB scenes (Phase 4)
- `infrastructure/deployment/` & `infrastructure/monitoring/` (Phase 8)

## 4. Integration Strategy

All external providers (TMDB metadata, Razorpay payments) must sit behind server-side adapter interfaces in `apps/api/app/integrations/`. On the frontend, `CatalogRepository` (`apps/web/src/lib/catalog/types.ts`) decouples UI components from the Phase 1 fixture data source so future API adapters drop in without rewriting UI components.
