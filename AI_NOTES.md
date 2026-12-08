# AI notes

> **In short:** Claude Code wrote most of the code; I set the direction, the rules and the quality bar, and reviewed the running site myself.
> The loop that made it work: rules in `CLAUDE.md` → Claude builds and checks in a real browser → I review it by hand → every class of bug I find becomes a rule, a test or a skill, so it doesn't come back.
>
> **By the numbers:** 4 driving prompts · 2 full manual review passes · 12 issues found by me that tests didn't catch · 44 automated tests (10 schema, 14 API against real Postgres, 4 component, 16 Playwright E2E on desktop and mobile) · 3 project skills + a typecheck hook.
>
> **Check it yourself:** [live site](https://veyra-orbital-production-304eda30.up.railway.app) · [video walkthrough](https://www.youtube.com/watch?v=DICvmjkqkZM) · [design system](https://veyra-orbital-production-304eda30.up.railway.app/styleguide) · [CLAUDE.md](CLAUDE.md) · [skills](.claude/skills)

## How Claude was used

I used Claude Code (desktop app, Claude Opus) as the main tool, from reading the brief to the final checks.

| Part | Claude's role | Mine |
|---|---|---|
| Brief → plan | Read the brief and the job post, then proposed a stack matching NexaPay's (React 18, Vite, Tailwind, Framer Motion, three.js, Express, Drizzle, Postgres, TanStack Query, RHF + Zod) | Chose to follow the job post's stack wherever the brief left room |
| Monorepo and shared schemas | Drafted `packages/shared` (catalogue + Zod) | Rule: one source of truth for prices and validation |
| API | Wrote the routes, Drizzle schema, transaction and idempotency logic, and tests | Set the requirements: integer money, server-side pricing, no overbooking under concurrency, no double booking on retry |
| UI sections and motion | Wrote the components, CSS planet, SVG journey and shaders | Art direction (calm, cinematic, editorial serif + mono telemetry), plus visual review of every section at desktop and 375 px |
| 3D centrepiece | Wrote the procedural Earth shader, station model, drag controls, chase camera and telemetry | Tuned the look over several rounds from screenshots |
| Reservation flow | Wrote the per-step resolver, error routing and idempotent submit, plus component tests | Defined the UX states (loading, error, sold-out race, success) |
| QA | Ran tests, a production build, and the site in a browser (desktop + 375 px); read the console. Later: Playwright E2E, the styleguide, project skills | Reviewed the site myself in two full passes and filed every issue (see below); accepted or rejected each fix |

I set up a `CLAUDE.md` so every session followed the same rules (money, idempotency, reduced motion, lazy three.js, design tokens). Later I added three project skills and a hook in `.claude/`:

| | What it does |
|---|---|
| `skills/visual-qa` | Browser pass at 375 and 1440 px with a per-section checklist (clipped glyphs, overflow, console, reduced motion, keyboard). It encodes what my manual reviews kept catching. |
| `skills/new-section` | How a section is built here: tokens only, `EASE`/`DURATION` from `design/motion.ts`, a11y semantics, lazy loading of anything heavy, reusing `RevealWords`. |
| `skills/booking-api` | The invariants (integer money, `FOR UPDATE`, idempotency, partial unique index, no PII in logs) and the order of work for schema changes. |
| `settings.json` → `Stop` hook | Runs `npm run typecheck`; the session can't end on a type error. |

### The workflow

```text
  CLAUDE.md rules ──▶ Claude builds ──▶ Claude verifies          ──▶ I review by hand    ──▶ fix the root cause
  (money, motion,                       (tests, build, browser       (desktop + 375 px,       │
   tokens, lazy 3D)                      at 375/1440, console)        scroll, click, book)    │
        ▲                                                                                     │
        └──────────── each new class of bug becomes a rule, a test or a skill ◀───────────────┘
```

Three habits made the difference:
- **Rules before code.** `CLAUDE.md` was written before the first component, so money, idempotency, reduced motion and lazy loading were never up for debate in later sessions.
- **"Done" means seen in a browser.** Claude had to open the site at 375 and 1440 px and read the console before reporting a UI task finished. Tests alone missed every visual bug in the list below.
- **Fix the cause, then make it stick.** The header flicker became a hysteresis rule; clipped glyphs became a checklist item in `visual-qa`; the black screen became error boundaries around every lazy island.

## Key prompts

The four messages that drove the project. I wrote them in Russian and conversationally; these are the same messages edited into self-contained prompts, with the context and acceptance criteria made explicit.

**1 · Kickoff: brief to working product**
```text
Attached: the test brief (Google Doc) and the job post (Djinni, Full Stack Developer, TS/React/Node, AI-assisted).

Goal: build the VEYRA ORBITAL launch site and "Reserve a seat" flow exactly as the brief describes,
at the quality bar it names (linear.app / stripe.com).

Stack rule: where the brief prescribes something, follow the brief. Where it leaves room,
use the job post's stack: React 18 + Vite + Tailwind + Framer Motion + three.js on the front;
Node + Express + PostgreSQL + Drizzle on the back; TanStack Query, React Hook Form + Zod,
Vitest/Playwright, Docker + GitHub Actions.

Deliver:
- Landing: hero that lands in 3 s; scroll story in 4 stages (launch, orbit, station, return);
  station section (cabins, views, experiences); one interactive centrepiece; 3 mission tiers
  without checkout; FAQ; footer.
- Reserve a seat: 4 steps (date, cabin, guest details, confirmation) with validation and
  loading / error / success states, persisted through our own Node + PostgreSQL API.
- 375-1920 px, fast on mobile, prefers-reduced-motion respected, deployable as one service.
- Real commit history (no squashing), README, AI_NOTES.md, CLAUDE.md.

Treat the backend like fintech: integer money, server-side pricing, no overbooking under
concurrency, idempotent POST. Prove it with tests. Check everything in a real browser before
calling it done.
```

**2 · Review pass 1: what I found clicking through the site**
```text
I went through the whole site on desktop. Fix each of these, find the root cause rather than
patching the symptom, and verify each fix in the browser:

1. Journey section: while scrolling DOWN, the header disappears for a moment and comes back,
   roughly whenever the stage text changes. Scrolling up is fine.
2. The trajectory line looks crooked, and the landing is far too abrupt. It should read like a
   real flight: launch, orbit, then a gentle return.
3. 3D centrepiece: the Earth and the station look pixelated and unfinished, and in
   "Ride with the station" it's very obvious. I want detail that holds up close.
4. Mission tiers heading "Three ways to go up.": the bottom of the "g" is clipped.
5. "Reserve Zenith" sends me to a black screen. Nothing on a page should ever blank the whole site.

Afterwards log every one of these in AI_NOTES under "where Claude got it wrong".
```

**3 · Review pass 2: UX and data quality**
```text
Second pass, desktop and mobile. The 3D and the trajectory are good now. Remaining issues:

Visual
1. Hero "Seven days above everything.": the "y" and "g" glyphs are clipped. Check every
   display heading for the same problem.
2. Cabin cards: the icons (a square, a blue line, 1-3 dots) mean nothing to a reader. Replace
   them with something that explains the cabin at a glance.
3. Views / Experiences: the numbers 01-04 sit too high and look unaligned; the block as a whole
   feels odd. Redesign it.

Reservation flow
4. Step 2 says "Cabin" with no explanation. A guest won't know what that means. Explain each step.
5. Names: don't accept Cyrillic or other scripts. It's a flight manifest; use passport Latin.
6. Phone: add country selection with automatic detection and real per-country validation.
7. Nationality: a list of countries, not free text.

Keep the main bundle size in check, and update tests and AI_NOTES.
```

**4 · Polish: make the repo reviewer-ready**
```text
Make the project look and read like a senior engineer's repo to anyone who opens it:

- A real design system: centralised tokens (colour, type, motion) and a living /styleguide
  page that renders the production components.
- Claude Code set up in the repo: project skills for the recurring work (visual QA,
  new sections, API changes) and a hook that blocks finishing on a type error.
- Playwright E2E on the production build, desktop and mobile, wired into CI.
- README a reviewer can scan in a minute: screenshots, architecture diagram, key numbers.
- AI_NOTES: my prompts written as clean, structured prompts, plus a playbook to rebuild the
  project in 2-3 prompts.
Then push everything to a public GitHub repository.
```

### Prompt playbook: the project in three prompts

Looking back, this is how I would brief a fresh Claude Code session to rebuild the project with fewer review rounds. It front-loads the constraints that my reviews ended up adding.

**1 · Foundation and backend**
```text
Build the "Reserve a seat" backend for VEYRA ORBITAL (fictional orbital hotel, week-long stays, first flights 2031).

Monorepo (npm workspaces): packages/shared, apps/api, apps/web. TypeScript strict everywhere.

packages/shared is the single source of truth:
- Catalogue: 3 tiers (Horizon €450k, Zenith €720k, Apogee €1.15M per guest, 7 nights) and
  3 cabins (Meridian 9 m², 1 guest, 4 units; Aurora 14 m², 2 guests, +€85k, 3 units;
  Solstice 22 m², 4 guests, +€240k, 1 unit). Money is integer euros only.
- Zod schemas per form step (mission, cabin, guest, confirm) plus the merged request schema.
  Names: Latin script only (passport). Phone: libphonenumber-js, stored as E.164.
  Nationality: ISO 3166 alpha-2. Age >= 18 on launch day.

apps/api: Express 5 + Drizzle + PostgreSQL; PGlite when DATABASE_URL is unset.
- GET /api/missions (remaining cabins per type), POST /api/reservations,
  GET /api/reservations/:ref (no PII), GET /api/health.
- The server recomputes the price; never trust the client.
- Capacity check inside a transaction after SELECT ... FOR UPDATE on the mission row.
- Idempotency-Key required: same key + same body -> 200 replay, different body -> 409.
- Partial unique index: one held reservation per email per mission.
- Helmet with a strict CSP, rate limit on POST, 16 KB body limit, pino without headers/bodies.

Prove it with Vitest + supertest against real Postgres (PGlite in-memory), including
5 concurrent bookings for the single Solstice cabin -> exactly one 201.
Write CLAUDE.md with these rules before writing code.
```

**2 · Landing page and 3D**
```text
Build apps/web: React 18 + Vite + Tailwind v4 + Framer Motion + R3F. Quality bar: linear.app / stripe.com.
Tone: premium, calm, cinematic. Dark space palette, warm ivory type, one sunrise accent, one atmosphere blue.
Editorial serif (Instrument Serif) for display, Geist for text, Geist Mono for telemetry.

Design system first: tokens in @theme (no raw hex in components), motion tokens (one expo ease-out,
4 durations), and a /styleguide page that renders the real components.

Sections:
1. Hero: must land in 3 s with zero image downloads: CSS planet limb + sunrise, T-minus countdown.
2. Sticky scroll journey: launch / orbit / station / return. Compute the trajectory in polar
   coordinates around the planet's centre (gravity turn, constant-altitude orbit, shallow re-entry
   that eases in). Telemetry updates imperatively, without React re-renders.
3. Station: cabins as top-down floor plans at one shared scale (berths, window, WC, door, 1 m bar),
   plus views and experiences.
4. Centrepiece: procedural 3D Earth in GLSL, no textures. Domain-warped continents, octaves added by
   screen-pixel footprint (fwidth) so close-ups gain detail and nothing aliases, bump relief, clouds,
   city lights, atmosphere. A detailed station on a 51.6° orbit; drag, time of day, chase camera.
   three.js lazy-loaded via IntersectionObserver + React.lazy, wrapped in an error boundary.
5. Three tiers (no checkout), FAQ (Radix Accordion), footer.

Rules: prefers-reduced-motion respected everywhere (MotionConfig + manual checks in rAF loops);
375-1920 px; text reveal masks must pad descenders; the header hides on scroll with hysteresis
(Lenis eases deltas, so per-frame checks flicker).
```

**3 · Reservation flow and verification**
```text
Build the 4-step "Reserve a seat" sheet (Radix Dialog), lazy-loaded on first open.

- One React Hook Form instance; a per-step resolver runs the shared Zod schema for the current step.
- Each step has a one-line intro (e.g. what a "cabin" is).
- Guest step: phone with a country picker, pre-selected from the browser locale, switched
  automatically on "+...", formatted as you type; nationality as a select.
- TanStack Query mutation; idempotency key reused while the body is unchanged.
- Loading, error and success states. Map server errors to the right step and field; on SOLD_OUT,
  go back to the cabin step with fresh availability. Focus the step heading on every step change.
- Error boundary around the lazy chunk (a 404 after a redeploy must not blank the page).

Then verify like a reviewer:
- Component tests (Testing Library) for the happy path and server-error routing.
- Playwright on the production build, desktop and mobile: full booking against the real API,
  idempotent retry, no horizontal overflow, three.js not on the critical path, reduced motion.
- Open the site in a browser at 375 and 1440 px, screenshot every section, and list what looks
  cheap or broken before fixing it. Check the main bundle size after every dependency.
- GitHub Actions: typecheck, unit/API tests, build, then E2E. Dockerfile + railway.json.
```

## Where Claude got it wrong, and the fixes

1. **The install failed on Windows.** The first project folder was so deep that a nested esbuild binary path reached 267 characters, over Windows' 260-character limit, so `npm install` failed with `spawnSync … ENOENT`. Claude found the cause in the npm debug log, and we moved the repo to a short path.
2. **The journey visual disappeared on mobile.** The grid had `grid-rows-[auto_1fr_auto]` and used `order-*` to put the visual first. CSS grid places items in the rows by their visual order, so the visual (only absolutely positioned SVG inside) got the `auto` row and a height of 0. We fixed it with `grid-rows-[minmax(0,1fr)_auto_auto]`. This was caught from a 375 px screenshot, not by the tests.
3. **The Earth in the journey SVG was clipped into a rectangle.** The planet circle overflowed the `viewBox`, so a hard box edge showed. We fixed it with `overflow: visible` plus an edge-fade `mask-image`.
4. **The first 3D Earth looked like a toy.** It was overexposed and oversaturated, with a thick blue atmosphere ring and a wide brown band along the terminator. City lights came out as big blobs. We retuned the shader: lower diffuse gain, ACES tone mapping (`<tonemapping_fragment>`, which `ShaderMaterial` skips unless you include it), a thinner rim, a narrow terminator band, and two-scale noise so the lights read as towns. We also moved the "time of day" presets so the light comes from the side.
5. **The "ride with the station" camera ended up inside the model.** It was placed at `stationPos * 1.22`. Claude rewrote it as an over-the-shoulder chase built from the orbit tangent and the outward normal.
6. **The camera didn't fit portrait screens.** At 4:5 the globe was cut off at the sides. The camera distance now comes from the aspect ratio (fit horizontally on portrait, vertically on landscape).
7. **The reservation steps kept their scroll position.** Moving to the next step opened it halfway down, with the heading hidden. It now scrolls to the top and focuses the heading.
8. **The copy contradicted the data.** The hero said "Twelve guests", but the cabin catalogue sums to 14 (4×1 + 3×2 + 1×4). Fixed in every place.
9. **Found in my own review pass, after Claude had called it done:**
   - *The header flickered during the journey.* It hid whenever a single frame scrolled more than 4 px. Lenis eases each frame's delta down, so the header toggled on every deceleration. It now uses distance travelled in one direction: 96 px down hides it, 48 px up shows it.
   - *"Reserve Zenith" gave a black screen.* A crash in a lazy island (here a stale dev bundle; in production, a chunk that 404s after a redeploy) unmounted the whole React tree. The reservation flow and the 3D scene now have error boundaries with a retry or reload fallback.
   - *The trajectory looked hand-drawn.* The orbit wasn't concentric with the planet, and the return hooked back into the ground. The path is now computed in polar coordinates around the planet's centre: a gravity turn, an arc at constant altitude, then a shallow re-entry that eases in.
   - *The 3D Earth and station fell apart in the close-up.* Detail stopped at one noise frequency, and the city-light noise aliased. The shader now adds octaves based on screen pixel size (up to 7 more on zoom, faded below a pixel, so nothing shimmers). It also uses domain-warped continents and finite-difference bump relief. The station was rebuilt with a truss, four textured solar wings (cells drawn into a canvas, nothing downloaded), radiators, a windowed habitation ring and a cupola.
   - *The descender of the italic "g" was clipped.* The word-reveal mask only extended 0.08em below the baseline. It is now padded past descenders, with negative margins so the layout doesn't move.
10. **Second review pass, on UX:**
   - *The cabin "plans" meant nothing to a reader.* They were a square, a blue line and one to three dots. They are now real top-down floor plans at one shared scale (1 m bar): berths, window or cupola, WC, lounge, door.
   - *The guest form accepted anything.* Names had to be "letters in any script", so Cyrillic got through, while the flight manifest needs passport Latin. The phone was a loose regex. Now names are Latin-only, accents allowed. The phone has a country picker, pre-selected from the browser locale and switched automatically when you type `+…`; it is formatted as you type, validated with `libphonenumber-js` on both sides, and stored as E.164. Nationality is an ISO-coded select, not free text.
   - *"Cabin" was unexplained, and the copy said "suites" in one place and "cabins" in another.* Every step now has a one-line intro, and the copy uses "cabin" everywhere.
   - *Bundle check:* the phone metadata landed in the main chunk at first (+37 KB gzip). Marking `@veyra/shared` as `sideEffects: false` moved it, and zod, into the lazy reservation chunk. The main chunk went from 106 KB to 93 KB gzip.
11. **Smaller ones:** `crypto.randomUUID` narrowed `crypto` to `never` in a fallback branch (TypeScript error); we switched to `getRandomValues`. `pino-http` logged full request headers by default; it now logs method, URL and status only.
12. **Deploy:** Railway's Postgres is reached over the private network, which has no TLS, while our client turns TLS on for every non-local host. The fix was configuration, not code: the connection string carries `sslmode=disable`, which the client already respected. It's documented in the README.
13. **Final review, before submitting:**
    - *Claude broke its own rule.* `CLAUDE.md` says "tokens, not raw hex, in components", yet the journey SVG and the success animation had hard-coded `#ece6da`, `#e4b97f`, `#7fb2ff` and their `rgb(… / alpha)` variants. They now use the tokens (`stroke-atmo`, `fill-ivory/35`, `var(--color-sun-soft)`…). The computed colours are identical, which I checked in the browser. Illustration-only colours (planet gradients, three.js materials) stay literal on purpose.
    - *`ReserveDialog.tsx` had grown to 480 lines.* It mixed the booking logic with five presentational components. It is now 226 lines of flow (form, steps, mutation, error routing), with the chrome in `DialogParts.tsx` and the confirmation screen in `Success.tsx`. All 44 tests pass unchanged.

## What I wrote or changed by hand

Most of the code was generated, so my work was direction, review and decisions:

- **Stack decision:** the brief's requirements first, the job post's stack wherever the brief left room.
- **Two full manual review passes** of the running site, desktop and mobile. Every bug in the review-pass sections above came from me scrolling and clicking, not from the tests: the header flicker, the black screen on *Reserve Zenith*, the trajectory shape, the aliasing on the 3D close-up, the clipped glyphs, the unreadable cabin icons, the misaligned numbers.
- **Product decisions in the form:**
  - passport-Latin names only, because the manifest goes to a launch provider;
  - a phone field with country detection instead of free text;
  - nationality as a list;
  - an explanation of what a "cabin" is on the step itself.
- **Rejected output:** the first trajectory (hand-drawn Béziers), the first 3D Earth (overexposed, a thick atmosphere ring), the abstract cabin icons, and the first station model (a handful of primitives that fell apart in close-up).
- **Process:** turned my review checklist into the `visual-qa` skill, so the next session runs it before saying "done".
