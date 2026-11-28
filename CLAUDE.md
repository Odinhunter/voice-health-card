@AGENTS.md

# Project rules

- Next.js 16 with breaking changes: read `node_modules/next/dist/docs/` before using an API.
- The app must start and show its main screen with no API keys. Never read keys at build time; only via `src/lib/server/config.ts` (server-only).
- The browser must never call third-party APIs directly; all outside calls go through our API routes (CSP `connect-src 'self'`).
- Validate every API route input (type, size, allowed values) and return generic errors; never echo the key or upstream error bodies.
- No inline `style=` attributes or inline scripts (strict CSP). Use CSS modules.
- Pin dependencies exactly (`.npmrc` has `save-exact`). Run `npm run check` and `npm run build` before committing.
- Non-English UI strings must be marked for native-speaker review.
- The app never gives medical advice and never invents a dose, timing or duration.
