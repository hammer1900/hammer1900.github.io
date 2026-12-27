# Glossary

- **Foss Pantry** — this website: a small, hand-picked directory of open-source
  apps for Android and the Linux desktop. Website only; there is no app or
  store client.
- **Listing** — one app's entry, stored as `data/apps/<id>.json` and rendered as
  one page at `/app/<id>/`.
- **House / Made by us** — a listing for an app built by the people who run the
  pantry (`"house": true`). It carries a "Made by us" badge and follows the same
  listing bar. House apps appear in the "Recommended by us" shelf alongside the
  owner's personal picks.
- **Recommended by us / Pick** — the home shelf listing house apps and apps the
  owner personally uses and recommends (`"pick": true`). It is an editorial
  opinion, not developer endorsement; a picked third-party listing still carries
  the "Added by us — not the developer, not affiliated" line on its page.
- **Unclaimed / Added by us** — any other listing. Picked and written up by the
  pantry; clearly marked "Added by us — not the developer, not affiliated" and
  never presented as an official or claimed page.
- **Platform** — `android` (default) or `linux`. Android pages say "Android app
  (APK)" where useful; Linux pages describe desktop packages/binaries. Both use
  the same page layout.
- **Shelf** — a horizontal row of app cards on the home page (e.g. "Recommended
  by us", "Linux & desktop", "Recently updated", category shelves).
- **Release page** — the developer's own release/releases page (or the
  project's download page when it has no releases). The "Get the app" button
  always points here; Foss Pantry never hosts, mirrors or re-signs app files.
- **Checking** — the date in `checked` (or `data/live.json`'s `fetchedAt`) that
  says when a listing's facts were last verified. Pages show "Checked <date>",
  never an implied live number.
- **Why it's here** — an optional one-line editorial note (`why`) explaining the
  pick. House apps and TailRemote have one at launch.
- **Category** — one of the thirteen fixed ids in `data/categories.json`
  (utility, media, productivity, music, customization, privacy, social,
  development, reading, games, health, education, browsers) — mirrors Orion
  Store's taxonomy. `games` is for emulators and gaming tools, not literal games.
- **Listing bar** — the criteria an app must pass before it is listed: public
  open-source repo with a real licence file; a real, installable release; an
  editor would install it; no illegal or third-party-ToS-breaking purpose.
- **Orion Store / Zapstore / F-Droid / Obtainium** — other places apps are
  listed or updated. Foss Pantry is independent of all of them and links out to
  them only as facts about an app.
