# Design — Foss Pantry

## Direction

A dark, crisp storefront: the rhythm of a Play-style app store (search-first
header, chips, shelves of real app icons, a detail page with one loud green
button) with none of Google's branding. Vibe references were
opensourceplaystore.com/publish/ (near-black surfaces, mint-green accent,
chunky headings, rounded cards) and getfoss.space (icon grid, category
shelves). Everything heavy from getfoss — sidebar, platform tabs, counters,
promos, admin — is left out.

Dark only for v1. No theme toggle, bottom nav, PWA install, emoji or gradients.

## Tokens

| Token | Value |
|---|---|
| `--bg` | `#0b0d10` |
| `--surface` | `#14181e` |
| `--surface-2` | `#1b2028` |
| `--text` | `#f3f6f8` |
| `--text-2` | `#a2acb8` |
| `--line` | `rgba(255,255,255,.08)` |
| `--line-2` | `rgba(255,255,255,.16)` |
| `--accent` / hover | `#23d67f` / `#3fe690` |
| `--on-accent` | `#04150c` |
| category hues | reading 8 · utility 28 · education 48 · games 75 · productivity 95 · privacy 150 · browsers 185 · social 210 · development 240 · customization 270 · music 300 · media 325 · health 350 |

- Display: Bricolage Grotesque (OFL, self-hosted `public/fonts/`).
- Body: system-ui stack.
- Shape: cards 20px, buttons/chips pill, inputs/search pill, app icons squircle
  (~22–24%), screenshots 12–16px. 8pt spacing; 1160px wrap; 20/32px gutters.
- Motion: 150ms ease, card hover lift 2px, no scroll animations; reduced-motion
  respected globally.

## Components

- **Header** (sticky, blurred): own mark (dark rounded tile with a shelf of app
  tiles, one lifted in mint green; see ADR 0002)
  + "Foss Pantry" wordmark; header search pill (hidden under 900px); links All
  apps / Help / About; mobile search icon links to `/apps/?focus=search`.
- **App card**: 56px icon, name, 2-line tagline, meta row: category chip, Linux
  badge when applicable, "Made by us" badge for house apps, Archived badge when
  archived. Whole card links; hover lifts 2px and brightens the border.
- **Home**: eyebrow, H1 "Good open-source apps. No store needed.", lede, search
  pill, three honest facts, 12-icon mosaic → category chips → "Recommended by
  us" (house apps + personal picks) → "Linux & desktop" → "Recently updated" →
  (Recently added when dates differ) →
  one shelf per category (categories need ≥3 apps) → "Browse all" → search
  results/empty state → checked line.
- **Catalog / category**: heading (category mark when category), search on All
  apps, category chips, sort tabs (A–Z · Recently added · Recently updated) with
  count text, card grid (2 columns under 520px), numbered pagination. Sorted and
  paginated routes are pre-rendered; non-A–Z sorts are `noindex,follow`.
- **App detail**: back link → hero (96px icon, h1, tagline, attribution badge —
  "Made by us" or "Added by us — not the developer, not affiliated" — archived
  tag, "By owner · Android/Linux · free and open source") → 4-cell facts strip
  (Licence · Category · Platform · Checked) → optional anti-feature callout →
  download box ("Download APK" primary linking to the direct GitHub/F-Droid
  APK from `data/downloads.json` + "Release page" secondary; or "Get the app"
  release-page primary + "Source code" secondary when no direct link exists;
  note says we never host app files) → screenshots strip
  (scroll-snap, lightbox, hidden when absent) → About → optional "Why it's
  here" → "Source & licence" link list → "More in <category>" (shared tags,
  then A–Z) → checked line → "Suggest an edit" / "Report this listing" issue
  links.
- **Help/About/Privacy**: prose pages; Help splits Android APK install steps
  (including Play Protect and developer-verification note) from Linux install
  notes; About states the listing bar and independence; Privacy states no
  accounts/cookies/analytics/third-party embeds and discloses GitHub Pages logs.

## Content rules that show in the UI

- "Download APK" / "Get the app", never "Install". Downloads come straight from
  GitHub or F-Droid when resolved; otherwise the button opens the developer's
  release page. Never hosted by us.
- No ratings, star counts, download counts, charts, reviews, "Editor's
  Choice", price or sponsored slots. "Made by us" and "Added by us" are first
  class metadata.
- Screenshots hidden when absent; no placeholder graphics or invented numbers.
- Footer: not-affiliated line and "Android and Google Play are trademarks of
  Google LLC".
