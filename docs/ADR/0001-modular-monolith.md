# ADR 0001: Modular Monolith & Polyglot Monorepo

- **Status:** Accepted
- **Date:** 2026-12-02
- **Blueprint Ref:** `VST-ARCH-001` Sections 2 & 3

## Context

VISTACINÉ requires rich interactive web rendering (Next.js, Tailwind CSS, Three.js / R3F) paired with strict transactional integrity for seat inventory, holds, payment verification, and domain algorithms (Python / FastAPI / PostgreSQL).

## Decision

1. Structure the codebase as a **polyglot npm-workspace monorepo** with `apps/web` (Next.js), `apps/api` (FastAPI managed via `uv`), and shared frontend/contract packages under `packages/`.
2. Implement `apps/api` as a **modular monolith** organized by domain boundaries (`api/`, `domain/`, `models/`, `schemas/`, `repositories/`, `services/`, `integrations/`) backed by a single authoritative PostgreSQL database.
3. Defer microservices until justified by independent scaling, team ownership, or deployment boundaries.

## Consequences

- Transactional seat holds and booking confirmations execute in single ACID database transactions without distributed sagas.
- Shared TypeScript contracts and design tokens stay synchronized at the monorepo root.
