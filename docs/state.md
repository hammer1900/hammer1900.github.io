# State

- 2026-12-27: Project created at `~/apps/foss-pantry` (site name **Foss Pantry**).
  Forked/trimmed Open Source Play Store (MIT). Dark-only storefront restyle,
  Android + Linux platform field, house/unclaimed attribution, release-page
  links only, 64 listings (chatsweep, done-launcher, unhook; TailRemote on
  Linux; 60 upstream-curated Android apps). Local icons/screenshots under
  `public/img/apps/` (retry pass needed for any remaining missing assets).
- 2026-12-27: Discovery pass (English Phase 1): home/category copy tuned, per-category intros added, Help/About answer "F-Droid/Obtainium?" and "how is this different"; OG/Twitter cards with self-hosted `public/img/og-default.jpg` + `logo-512.png`; JSON-LD extended (Organization, WebSite, BreadcrumbList, SoftwareApplication, ItemList); sitemap `lastmod`; robots.txt lists AI crawlers; IndexNow key + post-deploy ping job; verification meta placeholders in `site.config.json`. No analytics added.
- 2026-12-27: Deployed discovery pass (`fe7a2b0`): workflow build + deploy + IndexNow ping all green. Google Search Console property `https://hammer1900.github.io/` verified via HTML tag (`verification.google` in `site.config.json`); `sitemap.xml` submitted (89 URLs) — GSC first showed "Couldn't fetch" immediately after submit; live sitemap returns 200 `application/xml` and Bing fetched all 89, so treat as transient and resubmit/wait. Bing Webmaster Tools imported from GSC: sitemap status Success, 89 URLs discovered. No analytics; GSC/Bing are the measurement layer.
- 2026-12-27: Removed `opencode-mobile` (OpenCode Mobile) and `hermes-mobile` (Hermes Mobile): their repos are not actually available on GitHub / they are closed source, so they fail the listing bar. Manifests, local assets and `data/live.json` entries removed; site is now 70 listings / 114 pages.
- 2026-12-27: Adopted Orion Store's category taxonomy (ADR 0003): utility, media, productivity, music, customization, privacy, social, development, reading, games, health, education, browsers; `games` is emulators and gaming tools only. Removed the four literal game listings (Battle for Wesnoth, Luanti, Shattered Pixel Dungeon, Unciv); RetroArch stays as the Games entry. 66 listings total — cap set at 80 for now; future picks can come from Orion's catalogue but must still pass the listing bar.
- 2026-12-27: Added `shizuku-next` (Shizuku-Next, Apache-2.0, Utility) and `coffee` (Coffee / Kaffee, Apache-2.0, Utility, fdroid `com.github.muellerma.coffee`) with local icons/screenshots; 68 listings / 121 pages. Added `fdroid: com.termux` so Termux resolves a direct APK.
- 2026-12-27: Direct APK downloads (ADR 0004): `scripts/refresh-downloads.js` + hourly `.github/workflows/refresh-downloads.yml` write `data/downloads.json` (67 direct links: 59 GitHub, 8 F-Droid; only Linux-only TailRemote falls back). App pages show "Download APK" (direct) + "Release page" when resolved, else "Get the app" + "Source code". Help/About/Privacy/footer/README/AGENTS updated. All direct URLs point to GitHub release assets or F-Droid repo files — nothing hosted here.
- Built 116 pages / 72 listings after adding the owner's picks (FlClash, Bitwarden, Morphe, AnkiDroid, F-Droid, LocalSend, PixelBoard, Hail, OpenCode Mobile, Hermes Mobile, Tailscale) and turning the house shelf into **Recommended by us** (house + picks).
- Excluded after checking: ClevCalc (closed source), AnyAPK (no licence file).

## Next

- Monitor Google Search Console (Sitemaps: resubmit if "Couldn't fetch" persists past 48h; Indexing → Pages; Performance once impressions start) and Bing Webmaster (sitemap success, 89 URLs). Request indexing for `https://hammer1900.github.io/` via URL Inspection.
- Catalogue: 68 listings, cap 80 for now (+12 slots). Fill thin categories to 3+ (music 1, games 1, health 2, browsers 2, development 2) and add a few emulators/gaming tools for Games. Candidates sourced from Orion Store still need the listing bar (public repo, real licence, installable release).
- Downloads: direct links refresh hourly via the `Refresh direct downloads` workflow; after it runs once, verify the workflow committed and dispatched deploy. If an app has multiple odd APK assets, check the picked URL on its page.
- Off-site listing: GitHub topics/README link (repo description is set), AlternativeTo, OpenAlternative, awesome-list PRs, Show HN / FOSS communities.
- Translation pilot (Spanish first) after English baseline is indexed and GSC has data.
- Verify missing local icons/screenshots for a handful of apps.
- Verify live URL, test search/filters/lightbox at 375/768/1024/1440.

## Logo

- Locked 2026-12-27 (ADR 0002): dark rounded tile with a shelf of five app tiles, one lifted and rotated in mint green. Chosen from AI concept Sheet 1, top-left, redrawn as flat SVG in exact tokens; single-line "Foss Pantry" in Bricolage. Replaces the initial shelf-with-two-jars mark from `e124d21`. Files: `LOGO_MARK` in `build.js`, `public/favicon.svg`, `public/img/logo-512.png`, `public/img/og-default.jpg`.

## Later (only if used)

- More Linux picks via owner recommendations (manifest `platform: "linux"`).
- More Android apps as they pass the listing bar.
- Optional editorial roundups; claimed listings only if developers ask.
