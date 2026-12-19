# VISTACINÉ

**Document ID:** `VST-ARCH-001`  
**Status:** Phase 2 Complete · Phase 3 Milestones 1–3 Complete (`feature/phase-3-theatre-discovery`)

VISTACINÉ is a cinema discovery, exhibition, and transactional ticket booking platform combining a fast, accessible conventional interface with an optional 3D auditorium experience.

## Repository Structure

```text
.
├── apps/
│   ├── web/              # Next.js App Router + React + TypeScript + Tailwind CSS
│   └── api/              # FastAPI modular monolith + Pydantic + SQLAlchemy + Alembic
├── packages/
│   ├── api-client/       # Typed HTTP client using Zod contract validation
│   ├── contracts/        # Canonical enums, seat ID validators & wire schemas
│   ├── design-tokens/    # Obsidian/Champagne/Ivory palette, typography & motion tokens
│   └── shared-config/    # Shared TypeScript compiler configurations
├── docs/                 # Architecture, domain, security, testing & ADR documentation
├── infrastructure/
│   └── docker/           # Local PostgreSQL + Redis development services
├── scripts/              # Cross-platform verification and developer scripts
├── .env.example          # Environment variable template (no real secrets)
└── package.json          # npm workspaces root
```

## Prerequisites

- **Node.js** `>= 20` and **npm** `>= 10`
- **Python** `>= 3.11` and **uv** (`uv sync --directory apps/api`)
- **Docker** (optional for local PostgreSQL 16 & Redis 7 via `infrastructure/docker/docker-compose.yml`)

## Quickstart

1. Copy `.env.example` to `.env` (or `apps/web/.env.local` and `apps/api/.env`).
2. Install JavaScript/TypeScript workspace dependencies:
   ```bash
   npm install
   ```
3. Sync Python backend dependencies:
   ```bash
   uv sync --directory apps/api
   ```
4. Start the local database and cache (optional for Phase 0 health/unit checks):
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml up -d
   ```
5. Run development servers:
   ```bash
   npm run dev:web
   npm run dev:api
   ```

## Verification

Run the full Phase 0 verification suite (typecheck, lint, unit tests, Next.js production build, Ruff, and pytest):

```bash
npm run verify
```
