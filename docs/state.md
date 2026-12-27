# State

- 2026-12-27: Project created at `~/apps/foss-pantry` (site name **Foss Pantry**).
  Forked/trimmed Open Source Play Store (MIT). Dark-only storefront restyle,
  Android + Linux platform field, house/unclaimed attribution, release-page
  links only, 64 listings (chatsweep, done-launcher, unhook; TailRemote on
  Linux; 60 upstream-curated Android apps). Local icons/screenshots under
  `public/img/apps/` (retry pass needed for any remaining missing assets).
- 2026-12-27: Discovery pass (English Phase 1): home/category copy tuned, per-category intros added, Help/About answer "F-Droid/Obtainium?" and "how is this different"; OG/Twitter cards with self-hosted `public/img/og-default.jpg` + `logo-512.png`; JSON-LD extended (Organization, WebSite, BreadcrumbList, SoftwareApplication, ItemList); sitemap `lastmod`; robots.txt lists AI crawlers; IndexNow key + post-deploy ping job; verification meta placeholders in `site.config.json`. No analytics added.
- 2026-12-27: Deployed discovery pass (`fe7a2b0`): workflow build + deploy + IndexNow ping all green. Google Search Console property `https://hammer1900.github.io/` verified via HTML tag (`verification.google` in `site.config.json`); `sitemap.xml` submitted (89 URLs) — GSC first showed "Couldn't fetch" immediately after submit; live sitemap returns 200 `application/xml` and Bing fetched all 89, so treat as transient and resubmit/wait. Bing Webmaster Tools imported from GSC: sitemap status Success, 89 URLs discovered. No analytics; GSC/Bing are the measurement layer.
- Built 116 pages / 72 listings after adding the owner's picks (FlClash, Bitwarden, Morphe, AnkiDroid, F-Droid, LocalSend, PixelBoard, Hail, OpenCode Mobile, Hermes Mobile, Tailscale) and turning the house shelf into **Recommended by us** (house + picks).
- Excluded after checking: ClevCalc (closed source), AnyAPK (no licence file).

## Next

- Monitor Google Search Console (Sitemaps: resubmit if "Couldn't fetch" persists past 48h; Indexing → Pages; Performance once impressions start) and Bing Webmaster (sitemap success, 89 URLs). Request indexing for `https://hammer1900.github.io/` via URL Inspection.
- Off-site listing: GitHub topics/README link (repo description is set), AlternativeTo, OpenAlternative, awesome-list PRs, Show HN / FOSS communities.
- Translation pilot (Spanish first) after English baseline is indexed and GSC has data.
- Verify missing local icons/screenshots for a handful of apps.
- Verify live URL, test search/filters/lightbox at 375/768/1024/1440.

## Logo

- Current mark (green squircle with a shelf and two jars, mint-green accent) and `public/favicon.svg` were created in the initial project build (commit `e124d21`); described in `DESIGN.md` and ADR 0001 as "our own mark". No separate designer/decision record. `public/img/logo-512.png` and the OG image were generated from that same mark during the discovery pass. Owner is discussing whether to keep or replace it.

## Later (only if used)

- More Linux picks via owner recommendations (manifest `platform: "linux"`).
- More Android apps as they pass the listing bar.
- Optional editorial roundups; claimed listings only if developers ask.
- Verify which Hermes app the owner meant (listed Hermes Mobile by Hy4ri); swap if different.
