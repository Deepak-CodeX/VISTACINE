# Contributing to VISTACINÉ

Thank you for contributing to VISTACINÉ (`VST-ARCH-001`). Please follow these engineering standards across every pull request.

## Engineering Standards

1. **Inspect before modifying:** Understand existing modules, contracts, and tests before editing.
2. **Respect module boundaries:**
   - Keep domain rules, booking invariants, and payment verification in `apps/api` (`domain/`, `services/`).
   - Keep `apps/web` focused on Server Components by default; isolate `"use client"` to interactive controls.
   - Share wire schemas and canonical constants via `@vistacine/contracts` and visual tokens via `@vistacine/design-tokens`.
3. **No fabricated integrations:** Clearly label sample fixture datasets (`isSampleFixture: true`) and never fake live inventory, payments, or authentication.
4. **Never commit secrets:** Keep `.env` files out of Git; document new keys in `.env.example`.

## Local Workflow

```bash
# Install JS/TS workspace packages
npm install

# Sync Python backend environment
uv sync --directory apps/api

# Run all verification checks (typecheck, lint, Vitest, Next.js build, Ruff, pytest)
npm run verify
```

## Commit & PR Checklist

- [ ] `npm run verify` passes with zero errors.
- [ ] New UI components support keyboard navigation and `prefers-reduced-motion`.
- [ ] Documentation (`docs/YATRA.md`, ADRs) is updated if scope or architecture changed.
