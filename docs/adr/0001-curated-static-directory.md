# ADR 0001 — A curated static directory for Android and Linux, not a store

- Status: accepted
- Date: 2026-12-27

## Context

We want a small, zero-budget, hand-picked place to recommend good open-source
apps: mostly Android (the APK gap: people will not install a whole store for one
app) plus Linux picks like TailRemote. It has to be free to host, fast to
maintain, honest (no invented ratings or counts), and quick to build — so not
written from scratch, and not another store client.

## Decision

- Build a **static website** (Node generator, zero npm dependencies) forked
  from Open Source Play Store (MIT) and stripped down. No backend, accounts,
  cookies, analytics, ads, service worker or publish portal.
- **Host on GitHub Pages** at the root of `hammer1900.github.io` (free, no
  domain cost, root-absolute paths work).
- **Two platforms in one data model:** `platform` is `android` (default) or
  `linux`; everything else (category, licence, repo, checked date) is shared.
- **Links only:** "Get the app" opens the developer's release page, or a direct
  APK link on the developer's GitHub release / F-Droid repo when available (see
  ADR 0004). Never host, mirror or re-sign app files; never display checksums or
  version numbers that go stale — `checked` dates are shown instead.
- **Honest UI:** no star ratings, install counts, charts, reviews, Editor's
  Choice or sponsorship. Substitutes: licence, category, platform, checked date,
  "Made by us" shelf, "Recently updated" shelf, tag-based "More in category".
- **Attribution:** house apps (`house: true`) carry "Made by us" and share the
  same bar; all other listings carry "Added by us — not the developer, not
  affiliated". "Get the app" replaces "Install".
- **Dark-only Play-like storefront** with our own mark and mint-green accent;
  no Google Play name, logo, badge or colours. Footer includes the trademark
  and not-affiliated lines.
- **Assets self-hosted:** icons/screenshots from each project's own repo (or
  with permission), resized into `public/img/apps/<id>/`; fonts self-hosted;
  no third-party page requests.

## Consequences

- No live updating for release metadata: `live.json` is checked by hand and
  stamped with a date. The one scheduled job is `refresh-downloads.yml`, which
  keeps direct APK links current (ADR 0004).
- Scaling to hundreds of apps is a matter of adding checked manifests (the fork
  keeps 24-per-page static pagination and pre-rendered sort routes).
- Claimed listings, submission portal, roundups/guides and Linux growth are
  deliberately left for later; add them only if the pantry is actually used.
