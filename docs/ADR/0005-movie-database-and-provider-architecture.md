# ADR 0005: Movie Database, Provider Abstraction & TMDB Licensing Gate

- **Status:** Accepted
- **Date:** 2026-12-12
- **Blueprint Ref:** `VST-ARCH-001` Sections 4A, 5, 8, & 9

## Context

Phase 2 introduces backend movie discovery (`apps/api`) capable of serving development fixtures today, supporting TMDB metadata once commercially licensed, and accommodating future operator-supplied film catalogues without rewriting service logic or frontend contracts.

## Decision

1. **Normalized Relational Schema (`apps/api/app/models/movie.py`):**
   - Model `genres`, `people`, `movies`, `movie_genres`, `movie_media`, and `movie_credits` using SQLAlchemy 2.0 `Uuid` primary keys, explicit `ON DELETE CASCADE` foreign keys, check constraints (`runtime_minutes > 0`, valid `status`, `data_source`, `media_type`, `credit_type`), and composite unique constraints (`uq_movie_genres_movie_genre`, `uq_movies_external_provider_external_id`, `uq_people_external_provider_external_id`).
   - Avoid default eager loading on list queries to prevent unnecessary joins and N+1 traps.
2. **Alembic Migrations (`20261212_0001`):**
   - Manage schema evolution strictly via reversible Alembic migrations (`upgrade` / `downgrade`), never auto-creating tables at FastAPI startup.
3. **Provider Abstraction (`app/integrations/movies/`):**
   - Define a `MovieCatalogProvider` protocol (`list_movies`, `get_movie_by_slug`, `list_genres`) returning Pydantic schemas mirrored 1:1 with `@vistacine/contracts`.
   - Default to `FixtureMovieProvider` (`data_source="fixture"`, `is_sample_fixture=True`) for deterministic zero-network local development and testing.
4. **TMDB Commercial Licensing Gate (`TmdbMovieProvider` & `Settings`):**
   - TMDB's free API tier is restricted to non-commercial applications; commercial cinema ticketing requires a commercial license (`sales@themoviedb.org`) and attribution rules.
   - Live TMDB requests remain blocked unless **both** `TMDB_ENABLED=true` **and** `TMDB_COMMERCIAL_LICENSE_APPROVED=true` with a valid server-side `TMDB_ACCESS_TOKEN` (`SecretStr`). Automated tests verify the adapter purely via `httpx.MockTransport`.
5. **Resilient TTL Caching (`MovieCache`):**
   - Cache validated Pydantic responses in Redis when reachable (`REDIS_URL`), falling back transparently to a bounded in-memory `OrderedDict` LRU+TTL cache (`movie_cache_max_entries`) when Redis is unavailable. Cache keys include the active `DataSourceMode` to prevent cross-provider contamination.

## Consequences

- Switching between `fixture` and a licensed external provider requires zero changes to `MovieService` or FastAPI endpoints.
- Local and CI verification runs reliably without live Postgres, live Redis, or external TMDB network calls.

## Known Limitations

- Local verification of the Alembic migration runs against SQLite (`upgrade`/`downgrade`) plus offline PostgreSQL SQL script generation (`--sql`), because Docker/PostgreSQL is not installed on the local workstation. Live PostgreSQL DDL execution must be verified when a Postgres container or instance is attached.
- `TmdbMovieProvider` has been verified against `httpx.MockTransport` fixtures; live TMDB API connectivity remains unexecuted by design until commercial licensing is approved.
