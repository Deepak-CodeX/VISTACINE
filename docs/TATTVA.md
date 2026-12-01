# TATTVA — Technical Principles & Data Integrity

**Document:** `docs/TATTVA.md`  
**Blueprint Ref:** `VST-ARCH-001` Sections 4, 5, 7, 8, & 12  

## 1. Technical Principles

1. **Right Tool per Layer:** Next.js/React/TypeScript for editorial & interactive UI; Python/FastAPI/PostgreSQL for transactional domain logic; Three.js/R3F/Blender GLB for Phase 4 auditoriums.
2. **Server-First Rendering:** Keep pages as Server Components unless interactive browser APIs or state are genuinely required.
3. **Honest Boundaries:** Development fixtures carry explicit `isSampleFixture: true` metadata and clear UI labeling; no mock checkouts or fake live schedules.

## 2. Data Integrity Rules

- **Authoritative Inventory:** PostgreSQL transactions and unique constraints (`Screening` + `Seat`) govern seat holds and allocations; browser state is never authoritative.
- **Canonical Seat Identifiers:** 2D UI, 3D glTF meshes, and backend `Seat` records share `ROW-NN` identifiers (`A-01`).
- **Timezones:** Store timestamps in UTC alongside the venue's IANA timezone identifier.
- **Booking Lifecycle:** `DRAFT -> SEATS_HELD -> PAYMENT_PENDING -> CONFIRMED` (plus `EXPIRED`, `CANCELLED`, `PAYMENT_FAILED`, `REFUND_PENDING`, `REFUNDED`). Confirmations happen only after server-side payment/webhook verification.

## 3. Performance Principles

- Lazy-load optional spatial/3D components (`next/dynamic`) and never block initial 2D discovery.
- Use local optimized imagery (`next/image`) with fixed aspect ratios (`2:3` posters, `16:9` venues) to eliminate layout shift (CLS).
- Respect `prefers-reduced-motion` across all CSS transitions and interactive stages; avoid scroll-jacking and continuous background animations.

## 4. Security Principles

- Never commit `.env` secrets or expose provider keys (`TMDB_API_KEY`, `RAZORPAY_*`) to client bundles.
- Validate untrusted client storage (`localStorage` city preference) against strict Zod schemas with safe defaults.
- Enforce server-side RBAC (`customer`, `operator`, `admin`), payment idempotency, and HMAC webhook signature verification in Phases 5–6.

## 5. Architectural Assumptions

- Local Phase 0/1 verification must run cleanly offline without requiring external font servers, Docker, or live third-party APIs.
- Redis remains optional supporting infrastructure and never replaces PostgreSQL as the transactional record of truth.
