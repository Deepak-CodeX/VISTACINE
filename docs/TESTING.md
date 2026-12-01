# Testing Strategy

**Document:** `docs/TESTING.md`  
**Blueprint Ref:** `VST-ARCH-001` Section 10  

## Test Pyramid

1. **Shared Packages (`packages/*`):** Vitest unit tests verifying design tokens, Zod schemas, canonical seat ID helpers, and API client error handling.
2. **Frontend (`apps/web`):** Vitest + React Testing Library for components, hooks, stores, and accessibility behavior.
3. **Backend (`apps/api`):** `pytest` for domain algorithms (e.g., best-seat recommendation), API integration, RBAC authorization, PostgreSQL transactional seat-hold concurrency, and webhook signature verification.
4. **End-to-End (Phase 2+):** Playwright covering search -> venue -> screening -> seat hold -> simulated payment -> ticket verification -> hold expiration & duplicate-allocation prevention.

## Running Tests

- All checks: `npm run verify`
- JS/TS tests: `npm run test:js`
- Python tests: `npm run test:api`
