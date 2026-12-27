# Foss Pantry — agent instructions

## Identity

- A static website: a small, hand-picked directory of open-source apps for
  Android and the Linux desktop. For anyone looking for good FOSS apps without
  installing a store app or making an account.
- Site: https://hammer1900.github.io/ · Repo: hammer1900/hammer1900.github.io · Licence: MIT (generator forked from Open Source Play Store, see `LICENSE`).
- No package id, no APK, no store client. Not an Android app.

## Status

- Launch build: 64 hand-checked listings (3 house apps, TailRemote as the first
  Linux pick, 60 Android apps) over the dark Play-like storefront.
- Detail in [`docs/state.md`](docs/state.md); decisions in
  [`docs/adr/0001-curated-static-directory.md`](docs/adr/0001-curated-static-directory.md).

## Build and verify

- Needs Node 18+ (CI uses Node 22). Zero npm dependencies: no `npm install`.
- `node scripts/validate.js` — every manifest must pass, offline (add
  `--check-remote` to check repos/releases/images on GitHub).
- `node build.js` — writes `dist/` (about 108 pages at launch).
- `node scripts/serve.js` — preview at http://localhost:8080.
- **Green gate:** `node scripts/validate.js && node build.js` passes; the site
  loads at 375, 768, 1024 and 1440 widths without overflow; icons/screenshots
  load; "Download APK" links to the direct APK URL in `data/downloads.json`
  (or "Get the app" falls back to the developer's release page); no forbidden
  features (ratings, counts, ads, tracking, publish/claim flow) appear.
- Deployment: push to `main` runs `.github/workflows/deploy.yml` (Pages
  Actions deploy). Never push or change Pages settings without an explicit ask.

## Content rules

- Every listing follows the **listing bar** in `GLOSSARY.md`: public repo, real
  licence, installable release, no illegal/ToS-breaking purpose.
- `house: true` only for apps we build; `pick: true` for the owner's personal
  recommendations. The home shelf "Recommended by us" lists `house || pick`
  apps; house entries keep their "Made by us" label, everything else keeps the
  "Added by us — not the developer, not affiliated" line.
- Downloads point to an official source: a direct APK link on the developer's
  GitHub release or F-Droid repo (stored in `data/downloads.json`, refreshed
  hourly by `.github/workflows/refresh-downloads.yml`), or the developer's
  release page (`forge.releases`) when no direct link exists. Never host, mirror
  or re-sign binaries. Never add download/star counts, ratings, rankings,
  "Editor's Choice" or sponsored slots.
- Icons/screenshots: only from the app's own repo or with permission, stored in
  `public/img/apps/<id>/` as `icon.webp` and `shot-N.webp` (max 4). Hide the
  strip when absent; no invented screenshots.
- Dates: `checked` is the last verified date; do not show stale data as live.

## Code map

- `build.js` — the whole generator: page shell, cards, home, catalog pages,
  app pages, Help/About/Privacy, sitemap, search index.
- `site.config.json` — site name, tagline, base URL, registry repo/branch.
- `data/apps/*.json` — listings; `data/categories.json` — fixed categories;
  `data/live.json` — committed GitHub snapshot (no build-time fetching);
  `data/downloads.json` — latest direct APK URL per app, refreshed hourly by
  the `Refresh direct downloads` workflow (committed snapshot, not fetched at
  build time).
- `public/css/site.css` — dark-only token theme; overrides at the end.
- `public/js/search.js` — catalogue search + header typeahead; `lightbox.js`,
  `strips.js` — screenshot viewer and strip fades.
- `public/img/apps/<id>/` — self-hosted icons/screenshots.
- `scripts/validate.js` — offline manifest validator; `schema/app.schema.json`.
- `scripts/refresh-downloads.js` — resolves latest APK URLs from GitHub
  Releases / F-Droid into `data/downloads.json`; run by
  `.github/workflows/refresh-downloads.yml` (hourly + manual) and locally
  (`GITHUB_TOKEN` or `GH_TOKEN` raises the API limit; `--only` / `--dry-run`).
- `.github/workflows/deploy.yml` — build + deploy + IndexNow ping;
  `refresh-downloads.yml` — commit `downloads.json` when it changes, then
  dispatch the deploy workflow (pushes made with `GITHUB_TOKEN` do not trigger
  other workflows).

## Known traps

- `build.js` assumes root-absolute paths (`/apps/`, `/app/...`) and the site
  lives at the root of the user site repo (`hammer1900.github.io`). Moving it to
  a project subpath needs a base-path pass.
- Icons/screenshots are local files; if a new listing has no local icon,
  `iconUrl` falls back to the repo owner's avatar. Prefer adding real assets.
- `data/live.json` is a snapshot — release dates/pushes do not update by
  themselves. Edit the manifest's `checked` date when you verify.
- `data/downloads.json` is refreshed hourly by Actions, not by hand or at build
  time. Direct URLs are version-specific; if a listing has no resolvable APK
  asset and no `fdroid` id (or is a Linux tool), its page keeps the release-page
  fallback.
- No theme toggle, no bottom nav, no service worker/PWA, no ads, no analytics.
  Do not reintroduce them.
- The upstream `publish`, `sync` and `downloads` scripts were deleted; do not
  restore them.

## Do not

- Add ratings, review counts, install counts, charts, sponsored placements or
  fake social proof.
- Host, mirror or re-sign app files, or promise "safe"/"verified"/"scanned".
- Use Google Play / Google branding, Play badges or the old "Open Source Play
  Store" name.
- Add accounts, cookies, analytics, ad scripts or third-party requests; keep
  fonts/icons/screenshots self-hosted.
- Touch the wallet/Nostr publisher keys — this project uses none of them.
- Apply for or edit any store listing for this project without an explicit ask.

Cross-app rules (push consent, secrets, public-repo privacy, store process) are
in `../AGENTS.md` and are not repeated here.
