# Security & Reliability Baseline

**Document:** `docs/SECURITY.md`  
**Blueprint Ref:** `VST-ARCH-001` Section 8  

## Mandatory Controls

- **Secrets:** Never commit `.env` files, API keys, JWT signing keys, or gateway secrets. Keep all external provider credentials (TMDB, Razorpay) strictly server-side in `apps/api`.
- **Authorization:** Enforce server-side RBAC (`customer`, `operator`, `admin`) on every privileged endpoint.
- **Payments & Webhooks:**
  - Never store raw card numbers or CVV.
  - Verify Razorpay payment signatures and webhook HMAC signatures server-side.
  - Enforce idempotency keys on payment creation, booking confirmation, and webhook event processing.
- **Seat Inventory Safety:**
  - Use database transactions and row/constraint locking for seat holds.
  - Enforce explicit TTL expiration on `SeatHold` records.
- **API Docs Exposure:** OpenAPI/Swagger UI (`/docs`, `/redoc`) is disabled automatically when `APP_ENV=production`.
