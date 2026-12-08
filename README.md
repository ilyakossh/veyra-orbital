# Veyra Orbital

[![CI](https://github.com/ilyakossh/veyra-orbital/actions/workflows/ci.yml/badge.svg)](https://github.com/ilyakossh/veyra-orbital/actions/workflows/ci.yml)

Launch website and reservation flow for **Veyra Orbital**, a fictional company selling week-long stays on a private station in low Earth orbit, with first flights in 2031. Built as the NexaPay Full-Stack test task.

**Live:** https://veyra-orbital-production-304eda30.up.railway.app · **Video walkthrough:** [YouTube](https://www.youtube.com/watch?v=DICvmjkqkZM) · **Design system:** [/styleguide](https://veyra-orbital-production-304eda30.up.railway.app/styleguide)

![Hero](docs/screenshots/hero.jpg)

<table>
  <tr>
    <td><img src="docs/screenshots/explore-ride.jpg" alt="3D centrepiece: riding with the station" /></td>
    <td><img src="docs/screenshots/station.jpg" alt="Station: to-scale cabin floor plans" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/journey.jpg" alt="Scroll journey: launch, orbit, station, return" /></td>
    <td><img src="docs/screenshots/reserve.jpg" alt="Reservation flow" /></td>
  </tr>
</table>

<p>
  <img src="docs/screenshots/mobile-hero.jpg" width="220" alt="Mobile hero, 375 px" />
  <img src="docs/screenshots/mobile-guest.jpg" width="220" alt="Mobile guest step with phone country picker" />
  <img src="docs/screenshots/styleguide.jpg" width="420" alt="Living design system" />
</p>

## At a glance

| | |
|---|---|
| **Stack** | React 18, TypeScript, Vite, Tailwind v4, Framer Motion, three.js (R3F), Radix, TanStack Query, React Hook Form + Zod · Node, Express 5, PostgreSQL, Drizzle |
| **Tests** | 10 shared + 14 API (real Postgres) + 4 component + **16 Playwright E2E** (desktop and mobile, on the production build) |
| **Critical path** | ~93 KB JS gzip. three.js (220 KB) loads only when the 3D section approaches; the reservation flow loads on first open |
| **Images** | None on first paint. Hero, journey and Earth are CSS, SVG and GLSL |
| **Accessibility** | Reduced motion everywhere, keyboard flow, focus management per step, `aria-live` updates |
| **AI workflow** | Claude Code with a project `CLAUDE.md`, three project skills and a typecheck hook: see [AI_NOTES.md](AI_NOTES.md) |

## What's in it

**Landing page**
- **Hero** with a CSS-only planet limb and sunrise. It paints in the first frame with no image or WebGL, plus a live T-minus countdown to the first launch.
- **Scroll journey in four stages** (launch → orbit → station → return). The trajectory is computed around the planet's centre: a gravity turn, an orbit at constant altitude, a shallow re-entry. Altitude and velocity readouts update without React re-renders.
- **Station:** cabins as top-down floor plans at one shared scale, plus views and experiences.
- **Interactive centrepiece:** a procedural 3D Earth with no textures:
  - domain-warped continents, resolution-adaptive detail (more octaves on zoom, faded below a pixel so nothing shimmers), bump-mapped relief;
  - clouds, anti-aliased city lights, ocean glint, atmosphere;
  - Veyra Station on a 51.6° orbit; drag the globe, change the time of day, or ride with the station.
- **Mission tiers, FAQ** (Radix Accordion) and footer.

**Reserve a seat**
- **Four steps:** mission → cabin → guest → confirm. One React Hook Form instance, with a per-step resolver that runs the same Zod schemas as the API.
- **Guest details:**
  - names in passport Latin;
  - phone with a country picker: pre-selected from the browser locale, switched automatically on `+…`, formatted as you type, validated with `libphonenumber-js` on client and server, stored as E.164;
  - nationality from an ISO country list.
- **Pricing and availability:** live pricing, availability per cabin, sold-out states, age check on launch day.
- **States:** loading, error and success. Server errors map back to their step and field. A sold-out race sends the guest back to the cabin step with fresh availability.
- **Idempotency:** one key per attempt, so a retry after a network failure can never double-book.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    L[Landing<br/>React + Framer] -->|lazy, on approach| T[3D scene<br/>three.js / GLSL]
    L -->|lazy, on first open| R[Reservation flow<br/>RHF + TanStack Query]
  end
  S[(packages/shared<br/>catalogue + Zod schemas)] -.same code.-> R
  S -.same code.-> A
  R -->|POST /api/reservations<br/>Idempotency-Key| A[Express 5 API]
  A -->|transaction + SELECT … FOR UPDATE| D[(PostgreSQL<br/>Railway / PGlite)]
```

- **`packages/shared`:** the single source of truth. The catalogue (tiers, cabins, prices) and Zod schemas are used by the form and by the API, so the client and server can never disagree on a rule.
- **`apps/api`:** Express 5 + Drizzle. If `DATABASE_URL` is unset it runs **PGlite** (real Postgres compiled to WASM), so dev, tests and E2E need no database setup.
- **`apps/web`:** Vite SPA. In production Express serves it on the same origin as the API, so there is no CORS and the CSP stays strict.

### API

| Method | Path | |
|---|---|---|
| `GET` | `/api/missions` | Manifest with remaining cabins per type |
| `POST` | `/api/reservations` | Create a hold. Requires `Idempotency-Key`. 201 created / 200 replay / 409 sold out or conflict / 422 validation |
| `GET` | `/api/reservations/:reference` | Look up a hold (no PII in the response) |
| `GET` | `/api/health` | DB ping |

**How the data stays correct**
- **Server-side pricing.** The price is computed on the server from the catalogue; a price from the client is ignored. Money is stored as integer euros.
- **No overbooking.** The capacity check runs in a transaction after `SELECT … FOR UPDATE` on the mission row. A test fires five concurrent bookings at the only Solstice cabin and expects exactly one 201.
- **Idempotent POST.** Idempotency key plus a request hash: same key and body → replay; same key, different body → 409.
- **Database constraints.** A partial unique index allows one active hold per email per mission; `CHECK`s guard guests and amounts.
- **Hardening:**
  - Helmet with a strict CSP;
  - a 16 KB body limit;
  - a rate limit on bookings;
  - logs without headers, bodies or PII.

## Design system

Tokens live in `apps/web/src/styles.css` (Tailwind v4 `@theme`) and `apps/web/src/design/motion.ts`. `/styleguide` renders the production components and tokens live: colour, type scale, motion, buttons, fields with error and hint states, surfaces and principles.

## Run locally

```bash
npm install        # also builds packages/shared
npm run dev        # API :3001, web :5173 — no database setup needed
```

```bash
npm test           # shared + API (in-memory Postgres) + component tests
npm run typecheck
npm run build
npm run e2e -w @veyra/web   # Playwright on the production build (run build first)
```

## Deploy (Railway)

Live on [Railway](https://railway.com): one app service built from the `Dockerfile` (config in `railway.json`), plus Railway Postgres in the same project.

1. New project → deploy this GitHub repo. Railway picks up `railway.json` and the `Dockerfile`.
2. Add a PostgreSQL service to the project.
3. On the app service, set `DATABASE_URL=${{Postgres.DATABASE_URL}}?sslmode=disable`. The service reaches the database over Railway's private network, which doesn't use TLS. Railway provides `PORT`.
4. Generate a public domain for port 8080. Migrations run on boot, and `/api/health` is the health check.

Any other Postgres works too (Neon, Supabase): set `DATABASE_URL` to its connection string, and TLS is used automatically for non-local hosts.

CI (GitHub Actions) runs typecheck, unit and API tests and the build, then the Playwright suite on desktop and mobile.

## AI workflow

The project was built with Claude Code. [CLAUDE.md](CLAUDE.md) holds the project rules. `.claude/skills/` holds three project skills: `visual-qa`, `new-section` and `booking-api`. A `Stop` hook blocks finishing on a type error. The prompts, the mistakes the model made and how they were caught are in [AI_NOTES.md](AI_NOTES.md).
