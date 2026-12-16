# Security & Reliability Baseline

**Document:** `docs/SECURITY.md`  
**Blueprint Ref:** `VST-ARCH-001` Section 8  

## Mandatory Controls

- **Secrets:** Never commit `.env` files, API keys, JWT signing keys, or gateway secrets. Keep all external provider credentials (`TMDB_ACCESS_TOKEN`, `RAZORPAY_*`) strictly server-side in `apps/api` using Pydantic `SecretStr` so tokens never leak into logs, `repr()`, or client bundles.
- **TMDB Licensing & Access Gate:** Live TMDB integration remains blocked by default (`MOVIE_PROVIDER=fixture`, `TMDB_ENABLED=false`, `TMDB_COMMERCIAL_LICENSE_APPROVED=false`). Both configuration validation and `TmdbMovieProvider` enforce dual-flag commercial approval plus valid credentials before any upstream request is allowed.
- **Upstream & URL Safety:** Enforce explicit `https://` provider URLs, strict image path validation, YouTube video key regex checks, bounded HTTP timeouts, and explicit mapping of upstream `401`/`403`/`429`/`5xx` errors without leaking raw credentials.
- **Authorization:** Enforce server-side RBAC (`customer`, `operator`, `admin`) on every privileged endpoint (Phase 6/7).
- **Payments & Webhooks (Phase 6):**
  - Never store raw card numbers or CVV.
  - Verify Razorpay payment signatures and webhook HMAC signatures server-side.
  - Enforce idempotency keys on payment creation, booking confirmation, and webhook event processing.
- **Seat Inventory Safety (Phase 5):**
  - Use database transactions and row/constraint locking for seat holds.
  - Enforce explicit TTL expiration on `SeatHold` records.
- **API Docs Exposure:** OpenAPI/Swagger UI (`/docs`, `/redoc`) is disabled automatically when `APP_ENV=production`.
