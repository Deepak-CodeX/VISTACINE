# ADR 0002: Canonical Seat Identifiers & Authoritative Inventory

- **Status:** Accepted
- **Date:** 2026-12-02
- **Blueprint Ref:** `VST-ARCH-001` Modules D, E, F

## Context

VISTACINÉ exposes seat selection through both a conventional 2D grid and a 3D Three.js auditorium scene, while enforcing allocation uniqueness in PostgreSQL.

## Decision

1. Standardize canonical seat identifiers in `ROW-NN` format (e.g., `A-01`, `BB-14`), validated by `@vistacine/contracts` (`CanonicalSeatIdSchema`).
2. Require Blender/glTF seat meshes, 2D UI grids, and backend `Seat` entities to reference the exact same canonical seat identifier.
3. Treat PostgreSQL as the single authoritative source of seat availability; browser state and 3D scene state are purely presentational projections.

## Consequences

- Raycast hits in the 3D auditorium map deterministically to backend `ScreeningSeat` records.
- Prevents divergence between visual seat labels and ticketed seat assignments.
