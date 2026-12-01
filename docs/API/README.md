# VISTACINÉ API Conventions

**Base Prefix:** `/api/v1`  
**Health Endpoints:** `GET /health` and `GET /api/v1/health`

## Conventions

- **Validation:** Request and response payloads are validated via Pydantic v2 schemas in `apps/api/app/schemas/` and mirrored in `@vistacine/contracts`.
- **Timestamps:** All API datetimes are serialized in UTC ISO-8601 format.
- **Error Envelope:** Structured API errors expose `{ "code": string, "message": string, "request_id"?: string }`.
- **Idempotency:** Payment and booking mutations (Phase 5/6) require explicit idempotency keys.
