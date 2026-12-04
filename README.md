# Veyra Orbital

Launch website and reservation flow for **Veyra Orbital**, a fictional company selling week-long stays on a private station in low Earth orbit. Built as the NexaPay Full-Stack test task.

**Live:** _add the deployed URL here_

## What's in it

**Landing page**
- Hero with a CSS-only planet limb and sunrise. It paints in the first frame, with no image or WebGL on the critical path, plus a live T-minus countdown to the first launch.
- Scroll-driven journey in four stages (launch → orbit → station → return). An SVG trajectory is drawn by scroll position, and altitude and velocity readouts update without React re-renders.
- Station section with cabin plans scaled to each cabin's real floor area, plus views and experiences.
- **Interactive centrepiece:** a procedural 3D Earth (simplex-noise continents, drifting clouds, city lights on the night side, sun glint, atmospheric scattering) with Veyra Station on a 51.6° orbit. You can drag the globe, change the time of day, ride alongside the station, and see live sub-satellite coordinates and day/night status. No textures are downloaded.
- Three mission tiers, FAQ (Radix Accordion) and footer.

**Reserve a seat**
- Four steps: mission date → cabin → guest details → confirmation. One React Hook Form instance, with a per-step resolver that uses the same Zod schemas as the API.
- Live pricing, availability per cabin, sold-out states, age-on-launch-day check.
- Loading, error and success states. Server errors are mapped back to the step and field they belong to. A sold-out race sends the guest back to the cabin step with fresh availability.
- An idempotency key per attempt, so a retry after a network failure can never double-book.

**API** (`apps/api`)

| Method | Path | |
|---|---|---|
| `GET` | `/api/missions` | Manifest with remaining cabins per type |
| `POST` | `/api/reservations` | Create a hold. Requires `Idempotency-Key`. 201 created / 200 replay / 409 sold out or conflict / 422 validation |
| `GET` | `/api/reservations/:reference` | Look up a hold |
| `GET` | `/api/health` | DB ping |

How it protects the data:
- The price is computed on the server from the catalogue, so a price sent by the client is ignored. Money is stored as integers.
- The capacity check runs in a transaction with `SELECT … FOR UPDATE` on the mission row. A test fires five concurrent bookings at the only Solstice suite and expects exactly one 201.
- Database constraints: a partial unique index allows one active hold per email per mission, plus `CHECK`s on guests and amounts.
- Zod validation returns field-level errors. Other safeguards: Helmet with a strict CSP, a 16 KB body limit, a rate limit on bookings, and logs without headers or bodies (no PII).

## Stack

React 18 · TypeScript · Vite · Tailwind CSS v4 · Framer Motion · three.js / React Three Fiber · Radix UI · TanStack Query · React Hook Form + Zod · Lenis
Node.js · Express 5 · PostgreSQL · Drizzle ORM · Vitest · Supertest · Docker · GitHub Actions

## Run locally

```bash
npm install        # also builds packages/shared
npm run dev        # API :3001, web :5173
```

No database setup is needed. Without `DATABASE_URL` the API runs **PGlite**, which is real PostgreSQL compiled to WASM, stored in `apps/api/.pglite`. Migrations and the 2031 mission manifest are applied on boot. To use your own Postgres, see `.env.example`.

```bash
npm test           # shared + API (against in-memory Postgres) + web form tests
npm run typecheck
npm run build
```

## Deploy (Railway + Neon)

The app deploys as one service: Express serves the API and the built web app on the same origin, so no CORS is needed and the CSP stays strict.

1. Create a free Postgres database on [Neon](https://neon.tech) and copy its connection string.
2. On [Railway](https://railway.com), create a project from this GitHub repo. It picks up `railway.json` and the `Dockerfile`.
3. Set `DATABASE_URL` to the Neon string. Railway provides `PORT`.
4. Deploy. Migrations run on boot, and `/api/health` is the health check.

## Accessibility and performance
- Respects `prefers-reduced-motion` everywhere: Framer via `MotionConfig`, while the starfield, Lenis and the 3D auto-orbit check the preference themselves.
- Skip link, visible focus rings, labelled controls, `aria-live` for journey stages and form steps. Focus moves to each step's heading, and errors use `aria-invalid` and `aria-describedby`.
- three.js (~220 KB gzip) loads only when the 3D section is about to scroll into view. The reservation flow loads on first open. Fonts are self-hosted.
- Responsive from 375 to 1920 px.

## AI workflow

See [AI_NOTES.md](AI_NOTES.md) and [CLAUDE.md](CLAUDE.md).
