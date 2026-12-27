# State

- 2026-12-27: Project created at `~/apps/foss-pantry` (site name **Foss Pantry**).
  Forked/trimmed Open Source Play Store (MIT). Dark-only storefront restyle,
  Android + Linux platform field, house/unclaimed attribution, release-page
  links only, 64 listings (chatsweep, done-launcher, unhook; TailRemote on
  Linux; 60 upstream-curated Android apps). Local icons/screenshots under
  `public/img/apps/` (retry pass needed for any remaining missing assets).
- 2026-12-27: Discovery pass (English Phase 1): home/category copy tuned, per-category intros added, Help/About answer "F-Droid/Obtainium?" and "how is this different"; OG/Twitter cards with self-hosted `public/img/og-default.jpg` + `logo-512.png`; JSON-LD extended (Organization, WebSite, BreadcrumbList, SoftwareApplication, ItemList); sitemap `lastmod`; robots.txt lists AI crawlers; IndexNow key + post-deploy ping job; verification meta placeholders in `site.config.json`. No analytics added.
- Built 116 pages / 72 listings after adding the owner's picks (FlClash, Bitwarden, Morphe, AnkiDroid, F-Droid, LocalSend, PixelBoard, Hail, OpenCode Mobile, Hermes Mobile, Tailscale) and turning the house shelf into **Recommended by us** (house + picks).
- Excluded after checking: ClevCalc (closed source), AnyAPK (no licence file).

## Next

- Owner: get Google Search Console and Bing Webmaster verification codes, paste into `site.config.json` (`verification.google` / `verification.bing`), rebuild and push; submit `sitemap.xml` in both. Then off-site listing (GitHub topics, AlternativeTo, awesome lists, Show HN etc.).
- Translation pilot (Spanish first) after English baseline is indexed and GSC has data.
- Verify missing local icons/screenshots for a handful of apps.
- Verify live URL, test search/filters/lightbox at 375/768/1024/1440.

## Later (only if used)

- More Linux picks via owner recommendations (manifest `platform: "linux"`).
- More Android apps as they pass the listing bar.
- Optional editorial roundups; claimed listings only if developers ask.
- Verify which Hermes app the owner meant (listed Hermes Mobile by Hy4ri); swap if different.
