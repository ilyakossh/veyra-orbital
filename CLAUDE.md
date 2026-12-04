# Veyra Orbital — notes for Claude

Launch site + reservation flow for a fictional orbital hotel (NexaPay test task).

## Layout
- `packages/shared` — catalogue (tiers, cabins, prices) and Zod schemas. **Single source of truth** for both apps. Rebuild with `npm run build -w @veyra/shared` after edits (postinstall does it too).
- `apps/api` — Express 5 + Drizzle + PostgreSQL. `DATABASE_URL` unset → embedded PGlite (real Postgres in WASM).
- `apps/web` — React 18 + Vite + Tailwind v4 + Framer Motion + three.js (R3F v8), TanStack Query, React Hook Form + Zod.

## Rules
- Money is integer euros. Never floats, never trust a price from the client — the API recomputes it.
- Every booking POST carries an `Idempotency-Key`; same key + same body → replay, different body → 409.
- Capacity check happens inside a transaction after `SELECT … FOR UPDATE` on the mission row. Keep it there.
- Validation lives in `packages/shared/src/schemas.ts`; the web form validates per step with the same schemas.
- Every animation must respect reduced motion: Framer via `<MotionConfig reducedMotion="user">`, canvas/WebGL loops check `prefers-reduced-motion` themselves.
- three.js is lazy-loaded (IntersectionObserver + `React.lazy`). Do not import it from anything on the critical path.
- No images to download: hero, journey and Earth are CSS/SVG/shaders. Keep it that way unless there is a clear win.
- Design tokens are in `apps/web/src/styles.css` (`@theme`). Use them, not raw hex, in components.
- Responsive range 375–1920 px. Check 375 px after any layout change.

## Commands
- `npm run dev` — API on :3001 + Vite on :5173 (proxy `/api`).
- `npm test` — Vitest in all workspaces (API tests run against in-memory PGlite).
- `npm run typecheck`, `npm run build`.
- `npm run db:generate -w @veyra/api` after changing `apps/api/src/db/schema.ts`.

## Skills and hooks (`.claude/`)
- `visual-qa`: browser pass at 375 and 1440 px. Run it after any UI change, before calling it done.
- `new-section`: how a section or component is built here (tokens, motion, lazy loading, a11y).
- `booking-api`: the invariants and workflow for API, schema and validation changes.
- A `Stop` hook runs `npm run typecheck`, so a session cannot end on a type error.
- Design system: tokens in `apps/web/src/styles.css` and `apps/web/src/design/motion.ts`, rendered live at `/styleguide`.
