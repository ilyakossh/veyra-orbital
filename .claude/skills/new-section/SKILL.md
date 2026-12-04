---
name: new-section
description: Add or rework a landing-page section in apps/web following the Veyra design system (tokens, reveals, reduced motion, lazy loading, 375–1920 px). Use when the task is a new section, a section redesign or a new UI component.
---

# New section

## Before writing code
1. Open `/styleguide` and reuse what is there: `Button`, `Reveal` / `RevealWords`, `TextField`, `.display`, `.eyebrow`, `.hairline`, `.glass`.
2. Read `apps/web/src/design/motion.ts`. Use `EASE` and `DURATION`; do not write cubic-bezier numbers inline.

## Rules
- **Tokens only.** Colours come from the `@theme` tokens in `styles.css` (`text-mist`, `bg-night`, `border-line-strong`…). No raw hex in components; SVG fills are the only exception.
- **Semantics.** A `<section id aria-labelledby>`, one `h2`, real lists for lists, and `role=tablist` / `tab` / `tabpanel` with ids for tabs.
- **Motion.** Framer only, so `MotionConfig reducedMotion="user"` covers it. Any `requestAnimationFrame` or canvas loop must check `prefers-reduced-motion` itself.
- **Weight.** Nothing heavy on the critical path. Anything over ~20 KB gzip goes behind `React.lazy` + `IntersectionObserver`, like `Centrepiece` does with three.js.
- **Images.** Prefer CSS, SVG or shaders. If an image is unavoidable, use AVIF/WebP with explicit size and `loading="lazy"`.
- **Clipping.** Word-reveal masks must pad descenders. Reuse `RevealWords` instead of writing a new `overflow-hidden` wrapper.
- **Copy.** Calm and specific: numbers over adjectives. Check facts against `packages/shared/src/catalog.ts` (guests, cabins, prices).

## Done means
- `npm run typecheck && npm test` pass.
- The `visual-qa` skill has been run on the section at 375 and 1440 px.
- `npm run build`: the main `index-*.js` chunk has not grown unexpectedly.
