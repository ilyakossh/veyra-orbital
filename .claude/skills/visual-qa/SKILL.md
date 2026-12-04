---
name: visual-qa
description: Visual review of the Veyra site in the browser at 375 px and 1440 px. Use after any UI, copy, layout or animation change, and before saying a UI task is done.
---

# Visual QA

Tests do not catch most of what reviewers notice. Run this pass after every UI change.

## Setup
- `npm run dev` (API :3001, web :5173), then open http://localhost:5173.
- Check at **1440×900** and **375×812**. Use 768 px too if the change touches a grid.

## Walk the page top to bottom
For each section: scroll into view, wait for reveals to finish (about 1.5 s), screenshot, then zoom into headings and dense areas.

| Section | Look for |
|---|---|
| Hero | Display lines not clipped (ascenders on "d", descenders on "y", "g"); planet limb and sunrise in frame; CTA above the fold at 375 |
| Journey | Header does not flicker while scrolling down; trajectory smooth; telemetry readable; stage text changes without layout jump |
| Station | Floor plans legible; tabs keyboard-operable; cards equal height |
| Explore (3D) | No aliasing or shimmer on zoom; "Ride with the station" frames the station; HUD does not cover the globe at 375 |
| Tiers | Italic heading descenders; featured card stands out but only once |
| Reserve flow | All four steps, then validation errors on every field, then sold-out path; sticky footer not truncated at 375 |

## Always check
- `document.documentElement.scrollWidth === innerWidth`: no horizontal scroll.
- Console: zero errors and zero React warnings.
- Reduced motion: emulate `prefers-reduced-motion: reduce` and reload. Nothing should move except opacity.
- Keyboard: Tab through the nav and the reservation flow; the focus ring is visible everywhere.

## Report
List problems first, with a screenshot region for each, before changing anything. Then fix, and re-run this skill on the affected sections.
