# AI notes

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
| QA | Ran tests, a production build, and the site in a browser (desktop + 375 px); read the console | Accepted or rejected each fix |

I set up a `CLAUDE.md` so every session followed the same rules (money, idempotency, reduced motion, lazy three.js, design tokens).

## Key prompts

1. **Kickoff** (translated from Russian): *"Here is the brief [Google Doc] and the job post [Djinni]. Build it. Ideally use the stack from the job post, but where the brief says exactly what to do and what to use, follow the brief."*
2. **Backend constraints:** *"This is fintech: correctness over speed. Money as integers, price computed on the server, never sell more cabins than exist even under concurrent requests, and a retried POST must never create a second booking. Prove it with tests against real Postgres."*
3. **Form architecture:** *"One form across four steps, validated per step with the same Zod schemas the API uses. Server errors must land on the right field in the right step. Sold-out during submit sends the guest back to cabin selection with fresh availability."*
4. **Visual QA loop:** *"Open the site in the browser, screenshot every section at 1280 and 375 px, and list what looks cheap or broken before changing anything."*
5. **3D tuning:** *"The Earth is overexposed and the atmosphere is a thick blue ring. Make it cinematic: dark night side with city lights, a thin rim, a subtle warm terminator. No textures."*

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

## What I wrote or changed by hand

> _Fill this in yourself before submitting: list the code you typed or edited, the design decisions you made, and any Claude output you rejected._

-
-
-
