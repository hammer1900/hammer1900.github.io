# ADR 0003 — Orion Store category taxonomy; Games means emulators and tools

- Status: accepted
- Date: 2026-12-27
- Related: ADR 0001 (curated static directory)

## Context

Our first taxonomy (games, media, social, tools, security, internet,
education, productivity, maps, reading) was invented for the fork. The owner
wants category names and grouping to match Orion Store's catalogue so visitors
find familiar shelves. Orion's Games section is mostly emulators, ROM tools,
launchers and gaming utilities; the owner wants ours to follow that spirit and
carry no literal games. The owner wants a total cap to avoid dumping too much
in the site's early days and delegated the number: **80 listings** for now.
Orion Store may be used as a source of candidates, but every listing still has
to pass the listing bar.

## Decision

- Use Orion Store's canonical category ids, with their display names:
  `utility`, `media`, `productivity`, `music`, `customization`, `privacy`,
  `social`, `development`, `reading`, `games`, `health`, `education`,
  `browsers`. `anime` is omitted for now (no listed apps fit it).
- `games` is for emulators and gaming tools only (RetroArch is the sole entry
  today), not literal games.
- Removed the four literal games: Battle for Wesnoth, Luanti, Shattered Pixel
  Dungeon and Unciv (manifests, local assets and `data/live.json` entries).
- Remapped all remaining 65 listings to the new categories (66 total).
- Updated `data/categories.json` (names, icons, hues, blurbs, intros),
  `schema/app.schema.json`, `scripts/lib/icons.js` (`music`, `sliders`), and
  `LD_CATEGORY` in `build.js`.

## Consequences

- 66 listings now; cap is 80 until the owner lifts it (+14 slots). Priority
  for the remaining slots: round out thin categories (music 1, games 1,
  health 2, browsers 2, development 2) to 3+ so their home shelves appear, and
  a few emulators/gaming tools for Games. Orion Store is a valid place to
  discover candidates, not an automatic inclusion.
- `games` will look sparse until more emulators/gaming tools are added; home
  shelves only appear for categories with 3+ apps, chips exist for all 13.
- Removed listing URLs now 404; search engines will drop them after re-crawl.
