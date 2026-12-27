# ADR 0004 — Direct APK downloads, refreshed hourly by GitHub Actions

- Status: accepted
- Date: 2026-12-27
- Amends: ADR 0001 (links only / no hosted files)

## Context

Until now every listing sent visitors to the developer's release page. The
owner wants one-click downloads straight from GitHub Releases or F-Droid,
while keeping the site static with no server and never hosting or mirroring
binaries. Obtainium and Orion Store keep links fresh by resolving releases at
runtime or in a pipeline; our equivalent pipeline is GitHub Actions plus a
committed snapshot.

## Decision

- Add `scripts/refresh-downloads.js` (zero dependencies). For each listing it
  asks GitHub's latest-release API for a phone APK asset (universal then
  arm64 preferred, debug/wear/tv deprioritised), or F-Droid's package API for
  the suggested version code and builds `https://f-droid.org/repo/<pkg>_<vc>.apk`.
  Output: `data/downloads.json`.
- `.github/workflows/refresh-downloads.yml` runs hourly at `:17` and on manual
  dispatch. It commits `data/downloads.json` when it changes and dispatches the
  deploy workflow (GITHUB_TOKEN pushes do not trigger other workflows).
- `build.js` renders **Download APK** (primary, direct file from GitHub/F-Droid)
  plus **Release page** when a direct link exists; otherwise **Get the app**
  (release page) plus **Source code**, as before. It never hosts or mirrors
  files. F-Droid files are F-Droid's own signed builds; GitHub files come from
  the developer's release.
- Add `fdroid: "com.termux"` so Termux resolves through F-Droid; Linux-only
  TailRemote has no APK and keeps the release-page fallback.

## Consequences

- Freshness is cron-delayed (typically well under an hour; GitHub can delay
  scheduled runs), not seconds. URLs are version-specific and updated by the
  workflow; if a repo has no usable APK and no F-Droid id, the page falls back.
- 67 of 68 listings have a direct link at launch (59 GitHub, 8 F-Droid).
- Button labels and copy (home, Help, About, Privacy, footer, README, AGENTS)
  now say downloads come from the developer's release or F-Droid, not only the
  release page.
- The upstream `downloads` script is still deleted; this is a new, purpose-built
  refresh script, not a restoration.
