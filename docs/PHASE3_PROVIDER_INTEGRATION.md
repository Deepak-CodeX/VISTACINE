# VISTACINÉ — Phase 3 Provider Integration & Data Provenance Policy

## 1. Governing Policy

VISTACINÉ never represents development fixtures as live cinema inventory, never scrapes ticket-booking platforms, and preserves all Phase 2 TMDB commercial licensing gates (`MOVIE_PROVIDER=fixture`, `TMDB_ENABLED=false`, `TMDB_COMMERCIAL_LICENSE_APPROVED=false`).

## 2. Geographical & Venue Provenance Fields

Every persisted geographical and exhibitor record (`City`, `CinemaChain`, `Venue`) carries explicit provenance metadata carried through to API responses (`Venue` also tracks `last_synced_at`):

| Field | Purpose | Milestone 1 Default / Usage |
| :--- | :--- | :--- |
| `data_source` | `DataSourceMode` enum (`fixture`, `tmdb`, `operator`) | `"fixture"` for development sample cities; future `"operator"` for authorized theatre partners |
| `external_provider` | Upstream feed slug (`nullable`) | `"fixture"` (paired with `external_id` in unique constraint `uq_cities_external_provider_external_id`) |
| `external_id` | Provider-stable upstream key (`nullable`) | e.g. `"city-mumbai"` |
| `is_sample_fixture` | Explicit boolean guard preventing accidental production display as live data | `true` for development fixture records |

## 3. Fixture Seeding Behavior (Milestone 1)

`seed_fixture_cities(session)` in `apps/api/app/repositories/city_repository.py` is idempotent and inserts 5 clearly labelled sample Indian cities (`Mumbai`, `New Delhi`, `Bengaluru`, `Hyderabad`, `Pune` with `Asia/Kolkata` IANA timezone and WGS-84 coordinates) only when explicitly called by development setup/tests.

Production environments should leave `is_sample_fixture=False` and ingest verified city/venue records from authorized operator feeds or administrative onboarding tools (Phase 7).

## 4. Future Provider Adapter Requirements (Milestones 2–4)

When authorized theatre operator integrations or exhibition feeds are onboarded:
1. Adapters must map external identifiers onto `external_provider` + `external_id` uniqueness constraints for deduplication.
2. Synchronization jobs must record provenance, sync timestamps, and health status without blocking customer reads.
3. Conflicting external venue or schedule updates must fail safe (reject invalid timezones, zero-capacity auditoriums, or overlapping screenings) before committing.
