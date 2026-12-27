# ADR 0002 — Logo mark: a shelf of app tiles

- Status: accepted
- Date: 2026-12-27
- Supersedes: the initial green-squircle + shelf-with-two-jars mark (commit `e124d21`)

## Context

The first mark (green squircle, line drawing of a shelf with two jars) was made
during the initial build without alternatives. The owner found it read as
kitchenware / a grocery or recipe app rather than a software directory. Two
AI-generated concept sheets were produced: the first (open jars, pantry
shelves) was rejected as too literal; the second was software-first and its
top-left concept was chosen.

## Decision

- **Mark:** dark rounded tile (`#14181e`) with a shelf line and five rounded
  app tiles — four off-white (`#f3f6f8`) tiles (one top-left, three on the
  shelf) and one lifted, slightly rotated mint tile (`#23d67f`) at top-right.
  Tiles = apps; baseline = curated shelf; lifted green tile = "open" / picked
  out. No jars, food, shelves-as-furniture or gradients.
- **Wordmark:** single-line "Foss Pantry" in Bricolage Grotesque 800, as in the
  header; do not use the stacked AI-rendered lockups.
- **Files:** `LOGO_MARK` in `build.js` (header), `public/favicon.svg`
  (standalone vector), `public/img/logo-512.png` (Organization logo) and
  `public/img/og-default.jpg` (share card), both rendered from the same mark.
- **Sizes:** checked at 16, 32, 40 and 64px on dark and light backgrounds.

## Consequences

- The palette stays dark surface + off-white + mint; no gray slabs from the
  concept sheets.
- Any future palette change updates `.mark-bg`, `.mark-tile`, `.mark-open`,
  `.mark-shelf` in `public/css/site.css` and the hex values in
  `public/favicon.svg` plus regenerated PNG/JPG assets.
