# Foss Pantry

A small, hand-picked shelf of open-source apps for Android and the Linux desktop.
Static site, generated from JSON files, hosted free on GitHub Pages:
<https://hammer1900.github.io/>

- **Every download comes from the developer or F-Droid.** “Download APK”
  fetches the latest APK straight from the developer's GitHub release or
  F-Droid's repository (links refreshed hourly by a workflow); “Get the app”
  opens the developer's release page when no direct link is available. We never
  host APKs or other app files.
- **Honest listings.** No star ratings, install counts, charts, reviews or
  sponsored slots. Each listing shows licence, category, platform, source links
  and the date it was last checked.
- **Clear attribution.** Apps we build ourselves are marked **Made by us**.
  Third-party entries are marked **Added by us — not the developer, not
  affiliated**.
- **Android + Linux.** Android apps use the standard listing fields; desktop
  picks set `"platform": "linux"`.
- **No backend.** A zero-dependency Node script renders every page; search runs
  client-side over a small generated index and the site works with JavaScript
  off.

## Run it

Needs Node 18+ (Node 22 used in CI). No npm install.

```sh
node scripts/validate.js   # check every manifest
node build.js              # write dist/
node scripts/serve.js      # preview at http://localhost:8080
```

`node scripts/validate.js` and `node build.js` together are the green gate.
Pushing to `main` runs the same build and deploys `dist/` with GitHub Actions
(`.github/workflows/deploy.yml`).

## Search and AI discovery

The build writes `sitemap.xml` (with `lastmod` taken from listing dates),
`robots.txt` (allows search and AI crawlers, points at the sitemap), canonical
URLs, Open Graph / Twitter cards with a self-hosted share image
(`public/img/og-default.jpg`), and JSON-LD (`Organization`, `WebSite`,
`BreadcrumbList`, `SoftwareApplication`, `ItemList`). After each successful
deploy a workflow job pings IndexNow with the sitemap URLs.

To verify the site without adding any runtime script:

1. Add the URL-prefix property `https://hammer1900.github.io/` in Google Search
   Console and copy its HTML-tag content value into
   `site.config.json` → `verification.google`.
2. Add the same site in Bing Webmaster Tools (or import from Search Console)
   and copy its `msvalidate.01` value into `verification.bing`.
3. Run `node build.js`, push, then submit `https://hammer1900.github.io/sitemap.xml`
   in both dashboards.

No analytics scripts are added; Search Console and Bing Webmaster are the
measurement layer. IndexNow key file: `public/1e2bc0edb356bf10d9c95938e5e63f58.txt`.

## Add or edit an app

Create `data/apps/<id>.json` (one file per app; the filename must match `id`):

```json
{
  "id": "example-app",
  "name": "Example App",
  "tagline": "One plain line, at most 80 characters",
  "description": "Two or three short paragraphs, blank line between them.",
  "repo": "https://github.com/owner/repo",
  "category": "utility",
  "license": "MIT",
  "platform": "android",
  "tags": ["short", "search", "words"],
  "added": "2026-12-27",
  "checked": "2026-12-27"
}
```

- `category` must be one of the ids in `data/categories.json`.
- `platform` is optional: `android` (default) or `linux`.
- `house: true` marks an app we build ourselves (it shows "Made by us").
- `why` is an optional one-line editorial note shown as "Why it's here".
- `website`, `download`, `fdroid`, `packageId`, `icon`, `screenshots` and
  `antiFeatures` are optional; the full contract is in `schema/app.schema.json`.
- Icons and screenshots live in `public/img/apps/<id>/` as `icon.webp` and
  `shot-1.webp`, … (four at most, self-hosted, resized). Take them from the
  app's own repository or with permission. If a screenshot is missing the
  section is simply hidden.
- `data/live.json` is a committed snapshot of GitHub metadata (owner, release
  date, last push, licence, archived flag). It is not fetched at build time;
  refresh it by hand when a listing is checked. Direct download links live in
  `data/downloads.json`, refreshed hourly by
  `.github/workflows/refresh-downloads.yml` (or manually with
  `GITHUB_TOKEN=... node scripts/refresh-downloads.js`). The workflow commits
  the file when it changes and dispatches the deploy workflow.

## Layout

| Path | What it is |
|---|---|
| `build.js` | The whole generator: pages, cards, detail pages, search index |
| `data/apps/*.json` | One manifest per listed app |
| `data/categories.json` | Fixed category taxonomy, icons and hue per category |
| `data/live.json` | Committed snapshot of repo metadata for the listings |
| `data/downloads.json` | Latest direct APK URL per app (refreshed hourly) |
| `scripts/refresh-downloads.js` | Resolves direct APK links from GitHub / F-Droid |
| `public/css/site.css` | The dark theme, tokens and components |
| `public/js/search.js` | Client-side catalogue search (also drives the header box) |
| `public/js/lightbox.js`, `strips.js` | Screenshot viewer; edge fades on horizontal strips |
| `public/img/apps/` | Self-hosted icons and screenshots |
| `public/fonts/` | Self-hosted Bricolage Grotesque (OFL) |
| `scripts/validate.js` | Offline manifest validator (`--check-remote` for repos/releases) |
| `docs/` | State, ADR 0001, design notes and agent docs |

## Credits and licence

The site generator is a trimmed and restyled fork of
[Open Source Play Store](https://github.com/ForPublicOrg/opensourceplaystore)
(MIT, see `LICENSE`). App names, icons, screenshots, descriptions and source
code belong to their respective projects. The curated list, theme and edits are
ours, under MIT unless noted. Android and Google Play are trademarks of Google
LLC; this site is independent and not affiliated with Google or with listed
developers unless marked "Made by us".
