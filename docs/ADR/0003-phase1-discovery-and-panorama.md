# ADR 0003: Phase 1 Discovery Adapter & Isolated Panorama Experiment

- **Status:** Accepted
- **Date:** 2026-12-02
- **Blueprint Ref:** `VST-ARCH-001` Sections 4, 5, & 7; Phase 1 Master Prompt Sections 4.4 & 5

## Context

Phase 1 requires a working movie and cinema discovery UI backed by development fixtures, plus an optional lightweight 3D featured-movie panorama experiment—without introducing premature TMDB dependencies or destabilizing 2D booking usability with a heavy WebGL scene.

## Decision

1. Define a typed `CatalogRepository` interface (`apps/web/src/lib/catalog/types.ts`) implemented initially by `fixtureCatalogRepository` (`apps/web/src/lib/catalog/fixtures.ts`), with explicit `isSampleFixture` flags on records.
2. Bundle local SVG editorial artwork in `apps/web/public/` and `assets/brand/` so `next/image` and production builds succeed 100% deterministically offline without unverified external image URLs.
3. Implement the optional featured-movie panorama (`FeaturedPanorama`) as a lazy-loaded (`next/dynamic`) interactive 3D-perspective stage using pointer/touch drag, snap-to-item physics, keyboard controls, and automatic flat fallback under `prefers-reduced-motion`, deferring full Three.js/R3F auditorium scenes to Phase 4.

## Consequences

- Phase 2 can swap in an HTTP/TMDB-backed `CatalogRepository` without rewriting `MovieCard` or discovery grids.
- Zero WebGL overhead or context-loss risk during Phase 1 mobile/headless browser testing.
