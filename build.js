#!/usr/bin/env node
/*
 * Foss Pantry: static site generator.
 * Zero dependencies: reads data/, writes dist/. Run: node build.js
 *
 * Based on Open Source Play Store (MIT, github.com/ForPublicOrg/opensourceplaystore).
 * Every page is pre-rendered (works with JavaScript disabled). CSS is inlined
 * so first paint costs exactly one request.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { rawImageUrl } = require('./scripts/lib/image-url');
const { sprite, icon: ic } = require('./scripts/lib/icons');
const { forgeOf } = require('./scripts/lib/forges');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');

/* Script URLs carry a content hash (?v=abc123) so a browser's long-lived
   /js/* cache can never pair an old script with newer HTML. */
const assetHashes = new Map();
function versioned(urlPath) {
  if (!assetHashes.has(urlPath)) {
    const file = fs.readFileSync(path.join(ROOT, 'public', ...urlPath.split('/').filter(Boolean)));
    assetHashes.set(urlPath, crypto.createHash('sha256').update(file).digest('hex').slice(0, 8));
  }
  return `${urlPath}?v=${assetHashes.get(urlPath)}`;
}

/* ---------------- data ---------------- */

const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const categories = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'categories.json'), 'utf8'));
const FONT_URL = versioned('/fonts/bricolage-grotesque.woff2');
const CSS = fs.readFileSync(path.join(ROOT, 'public', 'css', 'site.css'), 'utf8').replaceAll('__FONT_URL__', FONT_URL);

const registryReady = !config.registryRepo.includes('YOUR_GITHUB_USERNAME');
const registryUrl = `https://github.com/${config.registryRepo}`;

let live = { fetchedAt: null, apps: {} };
try {
  live = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'live.json'), 'utf8'));
} catch {
  console.log('note: no data/live.json, building with manifest data only');
}

/* Direct APK links, refreshed hourly by scripts/refresh-downloads.js. */
let downloads = { apps: {} };
try {
  downloads = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'downloads.json'), 'utf8'));
} catch {
  console.log('note: no data/downloads.json, pages fall back to the release page');
}
const directOf = (app) => {
  const d = downloads.apps && downloads.apps[app.id];
  return d && /^https:\/\//.test(d.url || '') ? d : null;
};

const allApps = fs.readdirSync(path.join(ROOT, 'data', 'apps'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'apps', f), 'utf8')));

/* A listing whose repo disappeared is dropped from the build rather than
   shipped with broken links. The manifest stays so it can return. */
const missingRepo = allApps.filter((a) => live.apps[a.id] && live.apps[a.id].missing);
const apps = allApps.filter((a) => !(live.apps[a.id] && live.apps[a.id].missing));
if (missingRepo.length) {
  console.log(`note: skipped ${missingRepo.length} listing(s) whose repo no longer exists: ${missingRepo.map((a) => a.id).join(', ')}`);
}

const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
const liveOf = (app) => live.apps[app.id] || {};

const SAFE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SAFE_URL = /^https:\/\//;
const REPO_URL = /^https:\/\/(github\.com|gitlab\.com|codeberg\.org|bitbucket\.org)\/[^/\s]+\/[^/\s]+$/;
const seenIds = new Set();
for (const app of apps) {
  if (!SAFE_ID.test(app.id)) throw new Error(`data/apps: app id "${app.id}" is not a safe slug`);
  if (seenIds.has(app.id)) throw new Error(`data/apps: duplicate app id "${app.id}"`);
  seenIds.add(app.id);
  if (!catById[app.category]) throw new Error(`data/apps/${app.id}.json: unknown category "${app.category}"`);
  if (!REPO_URL.test(app.repo)) throw new Error(`data/apps/${app.id}.json: repo must be a public repo URL`);
  if (app.platform !== undefined && !['android', 'linux'].includes(app.platform)) {
    throw new Error(`data/apps/${app.id}.json: platform must be "android" or "linux"`);
  }
  for (const field of ['website', 'download', 'icon']) {
    if (app[field] !== undefined && !SAFE_URL.test(app[field])) throw new Error(`data/apps/${app.id}.json: ${field} must be an https:// URL`);
  }
  for (const s of app.screenshots || []) {
    if (!SAFE_URL.test(s)) throw new Error(`data/apps/${app.id}.json: screenshots entries must be https:// URLs`);
  }
}
for (const cat of categories) {
  if (!SAFE_ID.test(cat.id)) throw new Error(`data/categories.json: unsafe category id "${cat.id}"`);
}

/* ---------------- helpers ---------------- */

const esc = (s) => String(s)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const PLATFORM_LABEL = { android: 'Android', linux: 'Linux' };
const platformOf = (app) => (app.platform === 'linux' ? 'linux' : 'android');
const platformLabel = (app) => PLATFORM_LABEL[platformOf(app)];

function githubSlug(repoUrl) {
  const m = repoUrl.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/);
  return m ? `${m[1]}/${m[2]}` : null;
}

function ownerOf(app) {
  const l = liveOf(app);
  if (l.owner) return l.owner;
  const m = app.repo.match(/^https:\/\/[^/]+\/([^/]+)\//);
  return m ? m[1] : '';
}

function iconUrl(app, size) {
  const local = path.join(ROOT, 'public', 'img', 'apps', app.id, 'icon.webp');
  if (fs.existsSync(local)) return `/img/apps/${app.id}/icon.webp`;
  if (app.icon) return rawImageUrl(app.icon);
  const l = liveOf(app);
  if (l.icon) return rawImageUrl(l.icon);
  const gh = githubSlug(app.repo);
  if (gh) return `https://github.com/${gh.split('/')[0]}.png?size=${size}`;
  if (l.avatar) return l.avatar;
  return '/favicon.svg';
}

const shotCache = new Map();
function screenshotsOf(app) {
  if (shotCache.has(app.id)) return shotCache.get(app.id);
  let shots = [];
  const dir = path.join(ROOT, 'public', 'img', 'apps', app.id);
  if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir)
      .filter((f) => /^shot-\d+\.webp$/.test(f))
      .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));
    shots = files.map((f) => `/img/apps/${app.id}/${f}`);
  }
  if (!shots.length) {
    const raw = (app.screenshots && app.screenshots.length ? app.screenshots : liveOf(app).screenshots) || [];
    shots = raw.slice(0, 4).map(rawImageUrl);
  }
  shotCache.set(app.id, shots);
  return shots;
}

function absoluteUrl(u) {
  return /^https?:/.test(u) ? u : config.baseUrl + u;
}

/* Last editorial change to Help / About / Privacy (sitemap lastmod). */
const EDITORIAL_DATE = '2026-12-27';

const maxDate = (dates) => dates
  .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d || ''))
  .sort()
  .at(-1) || '';

function breadcrumbList(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: config.baseUrl + item.urlPath,
    })),
  };
}

/* Site-wide entities, declared once on the home page and referenced by @id. */
const ORG_ID = `${config.baseUrl}/#organization`;
const SITE_ID = `${config.baseUrl}/#website`;
const siteJsonLd = [
  {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: config.siteName,
    url: `${config.baseUrl}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${config.baseUrl}/img/logo-512.png`,
      width: 512,
      height: 512,
    },
    ...(registryReady ? { sameAs: [registryUrl] } : {}),
  },
  {
    '@type': 'WebSite',
    '@id': SITE_ID,
    name: config.siteName,
    url: `${config.baseUrl}/`,
    description: 'A hand-picked directory of open-source Android apps and Linux desktop tools. Download straight from the developer’s release or F-Droid — no store app or account needed.',
    inLanguage: 'en',
    publisher: { '@id': ORG_ID },
  },
];

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(String(iso).length === 10 ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

const checkedOf = (app) => app.checked || (live.fetchedAt || '').slice(0, 10) || app.added || '';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const lastActiveOf = (app) => {
  const l = liveOf(app);
  const dates = [l.releaseDate, l.pushedAt].filter(Boolean);
  return dates.length ? dates.sort().at(-1) : null;
};

/* Catalog sort orders. Every order is pre-rendered as static pages. */
const CMP = {
  az: (a, b) => a.name.localeCompare(b.name),
  new: (a, b) => String(b.added || '').localeCompare(String(a.added || '')) || a.name.localeCompare(b.name),
  updated: (a, b) => String(lastActiveOf(b) || '').localeCompare(String(lastActiveOf(a) || '')) || a.name.localeCompare(b.name),
};

const SORTS = [
  { id: 'az', label: 'A–Z', note: 'By name, A to Z' },
  { id: 'new', label: 'Recently added', note: 'Newest listings first' },
  { id: 'updated', label: 'Recently updated', note: 'Most recently updated first' },
];

const PER_PAGE = 24;

/* /apps/ · /apps/updated/2/ · /category/utility/az/3/ */
function catalogUrl(catId, sortId = 'az', pageNum = 1) {
  const base = !catId ? '/apps/' : `/category/${catId}/`;
  return base + (sortId !== 'az' ? `${sortId}/` : '') + (pageNum > 1 ? `${pageNum}/` : '');
}

const sortedApps = [...apps].sort(CMP.az);

function issueUrl(title, body) {
  if (!registryReady) return null;
  const params = new URLSearchParams({ title, body });
  return `${registryUrl}/issues/new?${params.toString()}`;
}

/* ---------------- page shell ---------------- */

const SPRITE = sprite();

/* Our mark: a shelf of app tiles, one lifted out in green. */
const LOGO_MARK = '<svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true"><rect class="mark-bg" width="64" height="64" rx="15"/><rect class="mark-tile" x="8" y="15.5" width="14.5" height="14.5" rx="3.8"/><rect class="mark-tile" x="8" y="34" width="14.5" height="14.5" rx="3.8"/><rect class="mark-tile" x="24.75" y="34" width="14.5" height="14.5" rx="3.8"/><rect class="mark-tile" x="41.5" y="34" width="14.5" height="14.5" rx="3.8"/><rect class="mark-open" x="41.5" y="11" width="14.5" height="14.5" rx="3.8" transform="rotate(12 48.75 18.25)"/><path class="mark-shelf" d="M9.5 52.5h45"/></svg>';

const NAV_ITEMS = [
  { href: '/apps/', label: 'All apps', key: 'apps' },
  { href: '/help/', label: 'Help', key: 'help' },
  { href: '/about/', label: 'About', key: 'about' },
];

const NAV_SEARCH = `<form class="nav-search" action="/apps/" role="search">
        ${ic('search')}
        <input type="search" name="q" placeholder="Search apps" aria-label="Search apps" autocomplete="off"
               role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="nav-search-results">
        <kbd aria-hidden="true">/</kbd>
        <div class="nav-results" id="nav-search-results" role="listbox" aria-label="Search results" hidden></div>
      </form>`;

function page({ title, description, urlPath, active, content, scripts = [], navSearch = true, head = '', mainClass = '', jsonLd = [] }) {
  const fullTitle = urlPath === '/' ? `${config.siteName} · ${config.tagline}` : `${title} · ${config.siteName}`;
  const canonical = config.baseUrl + urlPath;
  const ogImage = absoluteUrl('/img/og-default.jpg');
  const verify = config.verification || {};
  const verifyTags = [
    verify.google ? `<meta name="google-site-verification" content="${esc(verify.google)}">` : '',
    verify.bing ? `<meta name="msvalidate.01" content="${esc(verify.bing)}">` : '',
  ].filter(Boolean).join('\n');
  const ldTag = jsonLd.length
    ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLd }).replace(/</g, '\\u003c')}</script>`
    : '';
  const current = (item) => (active && item.key === active ? ' aria-current="page"' : '');
  const pageScripts = (navSearch && scripts.indexOf('/js/search.js') === -1
    ? ['/js/search.js'].concat(scripts)
    : scripts);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${FONT_URL}" as="font" type="font/woff2" crossorigin>
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b0d10">
${verifyTags ? verifyTags + '\n' : ''}<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(config.siteName)}">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`${config.siteName} — ${config.tagline}`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(ogImage)}">
${ldTag ? ldTag + '\n' : ''}${head ? head + '\n' : ''}<noscript><style>.search-box,.nav-search,.search-clear{display:none}</style></noscript>
<style>${CSS}</style>
</head>
<body>
${SPRITE}
<header class="site-header">
  <div class="wrap">
    <a class="logo" href="/">${LOGO_MARK}<span>${esc(config.siteName)}</span></a>
    <nav class="top-nav" aria-label="Main">
      ${navSearch ? NAV_SEARCH : ''}
      ${NAV_ITEMS.map((n) => `<a class="nav-link" href="${n.href}"${current(n)}>${n.label}</a>`).join('\n      ')}
      <a class="nav-link mobile-search" href="/apps/?focus=search" aria-label="Search apps">${ic('search')}</a>
    </nav>
  </div>
</header>
<main class="wrap${mainClass ? ' ' + mainClass : ''}" id="main">
${content}
</main>
<footer class="site-footer">
  <div class="wrap">
    <p class="footmark">© ${new Date().getFullYear()} ${esc(config.siteName)}${registryReady ? `&nbsp;·&nbsp;<a href="${esc(registryUrl)}" rel="noopener">Source on GitHub</a>` : ''}</p>
    <nav class="footer-links" aria-label="Footer">
      <a href="/apps/">All apps</a>
      <a href="/help/">Help</a>
      <a href="/about/">About</a>
      <a href="/privacy/">Privacy</a>
    </nav>
    <p class="footer-note">We never host app files — downloads come straight from the developer’s releases or F-Droid.</p>
    <p class="footer-legal">Independent, editorially curated directory. Not affiliated with Google or with listed developers unless marked “Made by us”. Android and Google Play are trademarks of Google LLC.</p>
  </div>
</footer>
${pageScripts.map((s) => `<script src="${versioned(s)}" defer></script>`).join('\n')}
</body>
</html>
`;
}

/* ---------------- components ---------------- */

const houseBadge = (app) => (app.house ? '<span class="badge badge-house">Made by us</span>' : '');

function appCard(app) {
  const cat = catById[app.category];
  const plat = platformOf(app);
  const platBadge = plat === 'linux' ? '<span class="badge badge-platform">Linux</span>' : '';
  const archived = liveOf(app).archived ? '<span class="badge badge-warn">Archived</span>' : '';
  return `<a class="card" style="--cat:${cat.hue}" href="/app/${app.id}/">
  <img class="card-icon" src="${esc(iconUrl(app, 128))}" alt="" width="56" height="56" loading="lazy" decoding="async">
  <span class="card-name">${esc(app.name)}</span>
  <span class="card-tagline">${esc(app.tagline)}</span>
  <span class="card-meta"><span class="cat-tag">${ic(cat.icon)}${esc(cat.name)}</span>${platBadge}${houseBadge(app)}${archived}</span>
</a>`;
}

function sectionHead(title, seeAllHref, seeAllLabel, sub) {
  const link = seeAllHref
    ? `<a class="see-all" href="${seeAllHref}">${esc(seeAllLabel || 'See all')}${ic('arrow-right')}</a>` : '';
  return `<div class="section-head">
  <div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
  ${link}
</div>`;
}

function cardStrip(title, appsList, seeAllHref, sub) {
  if (!appsList.length) return '';
  return `<section data-hide-on-search>
  ${sectionHead(title, seeAllHref, 'See all', sub)}
  <div class="card-strip">
${appsList.map((a) => appCard(a)).join('\n')}
  </div>
</section>`;
}

function sortTabs(catId, activeId) {
  return `<nav class="sort-tabs" aria-label="Sort order">
  ${SORTS.map((s) =>
    `<a class="sort-tab" href="${catalogUrl(catId, s.id)}"${s.id === activeId ? ' aria-current="true"' : ''}>${s.label}</a>`
  ).join('\n  ')}
</nav>`;
}

function paginationNav(catId, sortId, cur, total) {
  if (total <= 1) return '';
  const url = (p) => catalogUrl(catId, sortId, p);
  const wanted = new Set([1, 2, cur - 1, cur, cur + 1, total - 1, total]);
  const parts = [];
  let prev = 0;
  for (let n = 1; n <= total; n++) {
    if (!wanted.has(n)) continue;
    if (n - prev > 1) parts.push('<span class="page-gap" aria-hidden="true">…</span>');
    parts.push(`<a class="page-link" href="${url(n)}"${n === cur ? ' aria-current="page"' : ''} aria-label="Page ${n}">${n}</a>`);
    prev = n;
  }
  return `<nav class="pagination" aria-label="More pages">
  ${cur > 1 ? `<a class="page-link page-step" rel="prev" href="${url(cur - 1)}">${ic('chevron-left')}Previous</a>` : ''}
  ${parts.join('\n  ')}
  ${cur < total ? `<a class="page-link page-step" rel="next" href="${url(cur + 1)}">Next${ic('chevron-right')}</a>` : ''}
</nav>`;
}

function searchBox() {
  return `<div class="search-box" role="search" aria-label="Search apps">
    ${ic('search')}
    <input id="search-input" type="search" placeholder="Search apps" aria-label="Search for an app" autocomplete="off">
    <kbd aria-hidden="true">/</kbd>
    <button class="search-clear" type="button" aria-label="Clear search">${ic('x')}</button>
  </div>
  <p class="meta-line result-count" id="result-count" aria-live="polite"></p>`;
}

function searchResults() {
  return `<div class="grid" id="search-results" hidden></div>
<div class="empty-state" id="search-empty" hidden>
  <div class="empty-icon">${ic('search-off')}</div>
  <h2>No apps match</h2>
  <p>Try another word — or tell us about an app we’re missing.</p>
  <a class="btn btn-secondary" href="${esc(registryUrl)}/issues/new?title=${encodeURIComponent('Suggest an app')}" rel="noopener">Suggest an app</a>
</div>`;
}

function categoryChips(activeId, allActive = false) {
  const cur = (isActive) => (isActive ? ' active" aria-current="page' : '');
  const all = `<a class="chip${cur(allActive)}" href="/apps/">${ic('apps')}All apps</a>`;
  return `<div class="chips">
  ${all}
  ${categories.map((c) =>
    `<a class="chip chip-cat${cur(activeId === c.id)}" style="--cat:${c.hue}" href="/category/${c.id}/">${ic(c.icon)}${esc(c.name)}</a>`
  ).join('\n  ')}
</div>`;
}

function grid(appList) {
  return `<div class="grid">
${appList.map((a) => appCard(a)).join('\n')}
</div>`;
}

const checkedLine = live.fetchedAt ? `App info last checked ${fmtDate(live.fetchedAt)}.` : '';
function syncedLine() {
  if (!checkedLine) return '';
  const report = registryReady ? ` Found a mistake? <a href="${esc(registryUrl)}/issues" rel="noopener">Tell us on GitHub</a>.` : '';
  return `<p class="center meta-line">${checkedLine}${report}</p>`;
}

/* ---------------- home ---------------- */

function homePage() {
  const recommended = apps.filter((a) => a.house || a.pick).sort(CMP.az);
  const recommendedIds = new Set(recommended.map((a) => a.id));
  const linux = apps.filter((a) => platformOf(a) === 'linux').sort(CMP.az);
  const recentlyUpdated = [...apps].sort(CMP.updated).slice(0, 8);
  const addedDates = new Set(apps.map((a) => a.added).filter(Boolean));
  const recentlyAdded = addedDates.size > 1 ? [...apps].sort(CMP.new).slice(0, 8) : [];
  const mosaicApps = [...recommended, ...sortedApps.filter((a) => !recommendedIds.has(a.id))]
    .filter((a) => fs.existsSync(path.join(ROOT, 'public', 'img', 'apps', a.id, 'icon.webp')))
    .slice(0, 12);
  const shelves = categories
    .map((cat) => ({ cat, list: apps.filter((a) => a.category === cat.id).sort(CMP.az) }))
    .filter((x) => x.list.length >= 3);

  const content = `
<section class="hero">
  <div class="hero-grid">
    <div>
      <p class="eyebrow">${plural(apps.length, 'hand-picked app')} · Android &amp; Linux</p>
      <h1>Good open-source apps. No store needed.</h1>
      <p class="lede">A small, hand-picked shelf for Android and the Linux desktop. Every app links straight to the developer’s own release page or a direct APK from GitHub or F-Droid — no store app, no account, no tricks.</p>
      ${searchBox()}
      <ul class="hero-facts" data-hide-on-search>
        <li>${ic('check-circle')}No account, no tracking</li>
        <li>${ic('arrow-up-right')}Downloads from developers or F-Droid</li>
        <li>${ic('shield')}We never host app files</li>
      </ul>
    </div>
    <div class="mosaic" data-hide-on-search>
      ${mosaicApps.map((a) => `<a href="/app/${a.id}/" title="${esc(a.name)}" aria-label="${esc(a.name)}"><img src="${esc(iconUrl(a, 128))}" alt="" width="96" height="96" loading="lazy" decoding="async"></a>`).join('\n      ')}
    </div>
  </div>
</section>
${categoryChips(undefined, false)}
${cardStrip('Recommended by us', recommended, null, 'Apps we build, and apps we actually use every day')}
${cardStrip('Linux & desktop', linux, null, 'Picks that run on the desktop side of the pantry')}
${cardStrip('Recently updated', recentlyUpdated, catalogUrl(null, 'updated'), 'Latest releases and commits across the pantry')}
${recentlyAdded.length ? cardStrip('Recently added', recentlyAdded, catalogUrl(null, 'new'), 'Newest listings on the site') : ''}
${shelves.map(({ cat, list }) => cardStrip(cat.name, list.slice(0, 8), `/category/${cat.id}/`, cat.blurb)).join('\n')}
<p class="browse-all"><a class="btn btn-secondary" href="/apps/">Browse all ${plural(apps.length, 'app')}${ic('arrow-right')}</a></p>
${searchResults()}
${syncedLine()}`;

  return page({
    title: config.siteName,
    description: 'Hand-picked open-source apps for Android and the Linux desktop. No store app or account needed — download from the developer’s release or F-Droid.',
    urlPath: '/',
    active: 'home',
    content,
    scripts: ['/js/search.js', '/js/strips.js'],
    navSearch: false,
    jsonLd: siteJsonLd,
  });
}

/* ---------------- catalog pages ---------------- */

function catalogPage({ cat, sort, pageNum, pageApps, total, totalPages }) {
  const catId = cat ? cat.id : null;
  const isAll = !cat;
  const urlPath = catalogUrl(catId, sort.id, pageNum);
  const first = (pageNum - 1) * PER_PAGE + 1;
  const last = Math.min(total, pageNum * PER_PAGE);

  const heroTitle = isAll ? 'All apps' : esc(cat.name);
  const catMark = cat ? `<div class="cat-mark" style="--cat:${cat.hue}">${ic(cat.icon)}</div>` : '';
  const heroSub = isAll
    ? `${plural(total, 'open-source app')} for Android and Linux — a small shelf, picked by hand.`
    : `${esc(cat.blurb)} · ${plural(total, 'app')}`;

  const countText = (total <= PER_PAGE ? plural(total, 'app') : `Showing ${first}–${last}`) + ` · ${sort.note}`;

  const body = total === 0
    ? `<div class="empty-state">
  <div class="empty-icon">${ic(cat ? cat.icon : 'apps')}</div>
  <h2>No apps here yet</h2>
  <p>Know one that belongs on this shelf?</p>
  <a class="btn btn-secondary" href="${esc(registryUrl)}/issues/new?title=${encodeURIComponent('Suggest an app')}" rel="noopener">Suggest an app</a>
</div>`
    : `<div data-hide-on-search>
  <div class="toolbar">
    ${sortTabs(catId, sort.id)}
    <p class="catalog-count">${countText}</p>
  </div>
  ${grid(pageApps)}
  ${paginationNav(catId, sort.id, pageNum, totalPages)}
</div>`;

  const catIntro = cat && cat.intro && pageNum === 1 && sort.id === 'az'
    ? `<p class="cat-intro">${esc(cat.intro)}</p>` : '';

  const content = `
<section class="page-head">
  ${catMark}
  <h1>${heroTitle}</h1>
  <p>${heroSub}</p>
  ${catIntro}
  ${isAll ? searchBox() : ''}
</section>
${categoryChips(catId, isAll)}
${body}
${isAll ? searchResults() : ''}
${syncedLine()}`;

  const sortSuffix = { az: '', new: 'recently added', updated: 'recently updated' }[sort.id];
  const pageSuffix = pageNum > 1 ? ` · page ${pageNum}` : '';
  let head = '';
  if (pageNum > 1) head += `<link rel="prev" href="${catalogUrl(catId, sort.id, pageNum - 1)}">`;
  if (pageNum < totalPages) head += `<link rel="next" href="${catalogUrl(catId, sort.id, pageNum + 1)}">`;
  if (sort.id !== 'az') head += '<meta name="robots" content="noindex,follow">';

  const baseDesc = isAll
    ? `Browse ${plural(total, 'open-source Android and Linux app')}: icons, licences, source links and downloads from developers and F-Droid.`
    : `Open-source ${cat.name} apps for Android and Linux — icons, licences, source links and downloads from developers and F-Droid.`;

  const jsonLd = [];
  if (sort.id === 'az') {
    jsonLd.push(breadcrumbList(isAll
      ? [{ name: 'Home', urlPath: '/' }, { name: 'All apps', urlPath: '/apps/' }]
      : [{ name: 'Home', urlPath: '/' }, { name: 'All apps', urlPath: '/apps/' }, { name: cat.name, urlPath: `/category/${cat.id}/` }]));
    if (pageApps.length) {
      jsonLd.push({
        '@type': 'ItemList',
        name: `${isAll ? 'All apps' : `${cat.name} apps`}${pageNum > 1 ? ` — page ${pageNum}` : ''}`,
        url: config.baseUrl + urlPath,
        numberOfItems: total,
        itemListElement: pageApps.map((a, i) => ({
          '@type': 'ListItem',
          position: first + i,
          url: `${config.baseUrl}/app/${a.id}/`,
          name: a.name,
        })),
      });
    }
  }

  return page({
    title: (isAll ? 'All apps' : cat.name) + (sortSuffix ? ` · ${sortSuffix}` : '') + pageSuffix,
    description: baseDesc + (sortSuffix ? ` Sorted: ${sortSuffix}.` : '') + (pageNum > 1 ? ` Page ${pageNum} of ${totalPages}.` : ''),
    urlPath,
    active: isAll ? 'apps' : null,
    content,
    scripts: isAll ? ['/js/search.js', '/js/strips.js'] : ['/js/strips.js'],
    navSearch: !isAll,
    head,
    jsonLd,
  });
}

/* ---------------- app detail ---------------- */

const ANTI_LABELS = {
  ads: 'shows ads',
  tracking: 'may track how you use it',
  'nonfree-network': 'talks to services that aren’t open source',
  'nonfree-assets': 'contains art or files that aren’t open source',
};

function similarApps(app) {
  const tags = new Set(app.tags || []);
  return apps
    .filter((other) => other.id !== app.id)
    .map((other) => {
      let score = other.category === app.category ? 2 : 0;
      for (const t of other.tags || []) if (tags.has(t)) score += 1.5;
      return { other, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.other.name.localeCompare(b.other.name))
    .slice(0, 6)
    .map((x) => x.other);
}

/* Schema.org application types for the Orion-style category ids. */
const LD_CATEGORY = {
  utility: 'UtilitiesApplication',
  media: 'MultimediaApplication',
  productivity: 'BusinessApplication',
  music: 'MultimediaApplication',
  customization: 'LifestyleApplication',
  privacy: 'SecurityApplication',
  social: 'SocialNetworkingApplication',
  development: 'DeveloperApplication',
  reading: 'ReferenceApplication',
  games: 'GameApplication',
  health: 'HealthApplication',
  education: 'EducationalApplication',
  browsers: 'WebApplication',
};

function appPage(app) {
  const l = liveOf(app);
  const cat = catById[app.category];
  const forge = forgeOf(app.repo);
  const gh = githubSlug(app.repo);
  const plat = platformOf(app);
  const releasesUrl = forge.releases ? `${app.repo}${forge.releases}` : null;
  const releaseHref = releasesUrl || app.download || app.repo;
  const direct = directOf(app);
  const directHref = direct ? direct.url : null;

  const licenseTag = l.license || app.license;
  const archivedTag = l.archived
    ? `<span class="tag tag-warn">${ic('archive')}Archived — no longer updated</span>` : '';

  const antiHtml = (app.antiFeatures || []).length
    ? `<div class="callout warn">${ic('alert')}<div><strong>Heads up:</strong> the makers say this app ${app.antiFeatures.map((a) => esc(ANTI_LABELS[a] || a)).join(', and ')}.</div></div>`
    : '';

  const shots = screenshotsOf(app);
  const screenshotsHtml = shots.length
    ? `<h2>Screenshots</h2>
<div class="screenshots" data-lightbox="${esc(app.name)}">
${shots.map((s, i) => `  <a class="shot-link" href="${esc(s)}" aria-label="Screenshot ${i + 1} of ${shots.length}: see it bigger"><img src="${esc(s)}" alt="" loading="lazy" decoding="async"></a>`).join('\n')}
</div>` : '';

  const descHtml = app.description.split(/\n\s*\n/)
    .map((p) => `<p>${esc(p.trim()).replaceAll('\n', '<br>')}</p>`).join('\n');

  const issuesUrl = l.issuesUrl || (l.hasIssues === false || !forge.issues ? null : `${app.repo}${forge.issues}`);
  const discussionsUrl = l.hasDiscussions ? `${app.repo}/discussions` : issuesUrl;
  const licenseUrl = gh ? `${app.repo}?tab=License-1-ov-file` : l.licenseUrl || app.repo;

  const links = [
    ['chat', 'Questions & comments', 'Ask the people who make it', discussionsUrl],
    ['bug', 'Report a problem', 'Tell the makers something is broken', issuesUrl],
    ['history', 'All versions', 'Older downloads and what changed', releasesUrl],
    ['scale', 'Licence', 'The rules for using and sharing it', licenseUrl],
  ].filter((link) => link[3]);
  if (app.website) links.unshift(['globe', 'Website', 'The app’s own home page', app.website]);
  if (directHref) links.unshift(['code', 'Source code', 'Browse the public repository', app.repo]);

  const ownerName = ownerOf(app);
  const ownerLine = ownerName
    ? `By <a href="https://${esc(forge.host)}/${esc(ownerName)}" rel="noopener">${esc(ownerName)}</a>`
    : 'Unknown author';

  const attribution = app.house
    ? `<span class="badge badge-house">${ic('home')}Made by us</span>`
    : `<span class="badge badge-attrib">Added by us — not the developer, not affiliated</span>`;

  const factsStrip = `<div class="facts-strip">
  <div class="fact"><span class="fact-label">Licence</span><span class="fact-value">${esc(licenseTag)}</span></div>
  <div class="fact"><span class="fact-label">Category</span><a class="fact-value fact-cat" style="--cat:${cat.hue}" href="/category/${cat.id}/">${ic(cat.icon)}${esc(cat.name)}</a></div>
  <div class="fact"><span class="fact-label">Platform</span><span class="fact-value">${esc(platformLabel(app))}</span></div>
  <div class="fact"><span class="fact-label">Checked</span><span class="fact-value">${esc(fmtDate(checkedOf(app)))}</span></div>
</div>`;

  const whyHtml = app.why
    ? `<section class="why-box">
  <h2>Why it’s here</h2>
  <p>${esc(app.why)}</p>
</section>` : '';

  const adminLinks = registryReady ? `<p class="admin-links">
  <a href="https://github.com/${config.registryRepo}/edit/${config.registryBranch}/data/apps/${app.id}.json" rel="noopener">${ic('pencil')}Suggest an edit</a>
  <a href="${esc(issueUrl(`Report listing: ${app.name} (${app.id})`, 'What is wrong with this listing?\n\n') || `${registryUrl}/issues`)}" rel="noopener">${ic('flag')}Report this listing</a>
</p>` : '';

  const similar = similarApps(app);
  const similarHtml = similar.length
    ? `<section>
  ${sectionHead(`More in ${cat.name}`, `/category/${cat.id}/`, `All ${cat.name}`)}
  ${grid(similar)}
</section>` : '';

  const ld = {
    '@type': 'SoftwareApplication',
    name: app.name,
    description: app.tagline,
    url: `${config.baseUrl}/app/${app.id}/`,
    image: absoluteUrl(iconUrl(app, 192)),
    operatingSystem: platformLabel(app),
    applicationCategory: LD_CATEGORY[app.category] || 'MobileApplication',
    license: licenseTag,
    sameAs: app.repo,
    isAccessibleForFree: true,
  };
  const crumbs = breadcrumbList([
    { name: 'Home', urlPath: '/' },
    { name: cat.name, urlPath: `/category/${cat.id}/` },
    { name: app.name, urlPath: `/app/${app.id}/` },
  ]);

  const content = `
<a class="back-link" href="/apps/">${ic('arrow-left')}All apps</a>
<section class="app-hero">
  <img class="app-hero-icon" src="${esc(iconUrl(app, 192))}" alt="" width="96" height="96" decoding="async">
  <div>
    <h1>${esc(app.name)}</h1>
    <p class="tagline">${esc(app.tagline)}</p>
    <div class="badge-row">${attribution}${archivedTag}</div>
    <p class="maker-line">${ownerLine} · ${esc(platformLabel(app))} · free and open source</p>
  </div>
</section>
${factsStrip}
${antiHtml}
<div class="download-box">
  <div class="download-actions">
    ${directHref
      ? `<a class="btn btn-primary btn-lg" id="get-app" href="${esc(directHref)}" rel="noopener">${ic('download')}<span>Download APK</span></a>
    <a class="btn btn-secondary" href="${esc(releaseHref)}" rel="noopener">${ic('arrow-up-right')}Release page</a>`
      : `<a class="btn btn-primary btn-lg" id="get-app" href="${esc(releaseHref)}" rel="noopener">${ic('arrow-up-right')}<span>Get the app</span></a>
    <a class="btn btn-secondary" href="${esc(app.repo)}" rel="noopener">${ic('code')}Source code</a>`}
  </div>
  <p class="download-note">${directHref
    ? `Downloads the latest APK straight from ${direct.source === 'fdroid' ? 'F-Droid' : 'GitHub'}. Foss Pantry never hosts app files. <a href="/help/">Need help?</a>`
    : `Opens the developer’s release page on ${esc(forge.label)}. Foss Pantry never hosts app files. <a href="/help/">Need help?</a>`}</p>
</div>
${screenshotsHtml}
<h2>About this app</h2>
<div class="prose">
${descHtml}
</div>
${whyHtml}
<h2>Source &amp; licence</h2>
<ul class="links-list">
${links.map(([name, label, sub, href]) =>
    `  <li><a href="${esc(href)}" rel="noopener"><span class="link-icon">${ic(name)}</span><span>${esc(label)}<span class="link-sub">${esc(sub)}</span></span>${ic('arrow-up-right', { cls: 'ic-ext' })}</a></li>`
  ).join('\n')}
</ul>
${similarHtml}
<p class="center meta-line">Listing checked ${esc(fmtDate(checkedOf(app)))}${app.added ? ` · listed ${esc(fmtDate(app.added))}` : ''}.</p>
${adminLinks}`;

  return page({
    title: `${app.name} — ${app.tagline}`,
    description: `${app.name}: ${app.tagline}. Free, open-source ${plat === 'linux' ? 'Linux app' : 'Android app (APK)'} — source on ${forge.label}.`,
    urlPath: `/app/${app.id}/`,
    active: null,
    content,
    scripts: shots.length ? ['/js/strips.js', '/js/lightbox.js'] : ['/js/strips.js'],
    jsonLd: [ld, crumbs],
    mainClass: 'app-page',
  });
}

/* ---------------- help ---------------- */

const faq = (q, a) => `<details class="faq"><summary>${q}${ic('chevron-down')}</summary><p>${a}</p></details>`;

function helpPage() {
  const content = `
<section class="page-head">
  <h1>Help</h1>
  <p>How to get an app from the pantry — on Android or on Linux.</p>
</section>
<div class="prose">
<h2>Installing on Android</h2>
<ol class="steps">
  <li><h3>Tap “Download APK”</h3><p>That downloads the latest APK straight from GitHub or F-Droid. A few listings (mostly Linux tools, or apps without a resolved APK yet) show “Get the app” instead — that opens the developer’s release page, where you pick the release marked <em>Latest</em> and download the file ending in <code>.apk</code>.</p></li>
  <li><h3>Open the downloaded file</h3><p>Pull down your notification shade and tap the download, or find it in your <strong>Files</strong> app.</p></li>
  <li><h3>Answer your phone’s warning</h3><p>Android shows a caution for any app that doesn’t come from the Play Store. That’s normal for an APK. Tap <em>Settings</em>, turn on <em>“Allow from this source”</em>, then go back.</p></li>
  <li><h3>Tap Install</h3><p>If Play Protect says it doesn’t recognise the app, that’s because the developer never submitted it to Google — not a verdict on the app. Continue only if you trust the project and can see its source code.</p></li>
  <li><h3>If the release lists several APKs</h3><p>Most phones want <strong>arm64-v8a</strong> (or a <strong>universal</strong> build). If you already have the same app from F-Droid or the Play Store, the GitHub build is often signed with a different key — you may need to uninstall the old copy first, which can erase its data.</p></li>
</ol>
<div class="callout warn">${ic('alert')}<div><strong>Android developer verification:</strong> Google is rolling out checks for apps installed from outside the Play Store. They have been live in Brazil, Indonesia, Singapore and Thailand since 30 September 2026, with a wider rollout through 2027. Apps whose developers haven’t registered may need extra steps or a short wait before they install. If an app refuses to install, check the developer’s page for current instructions.</div></div>
<h2>Installing on Linux</h2>
<p>Desktop listings link to the developer’s own release or install page. That page may also carry Windows and macOS files, so pick the package that matches your system. Some tools ship as a binary, some as an AppImage or a package for your distro, and some ask you to build from source — follow the developer’s instructions there.</p>
<h2>Why the buttons say “Download APK” or “Get the app”</h2>
<p>Because this is a list, not a store. “Download APK” fetches the file straight from the developer’s GitHub release or F-Droid’s repository; “Get the app” opens the developer’s release page when there is no direct link. Either way the file comes from them, never from us. Foss Pantry never hosts APKs or other app files, and doesn’t install anything for you.</p>
<h2>Questions people ask</h2>
<div class="faq-list">
${faq('Do I need F-Droid or Obtainium to install these apps?', 'No. Most listings download the APK straight from the developer’s release or F-Droid; the rest open the developer’s release page. F-Droid, Obtainium or another installer can be handy if you want to track updates, but nothing on this site requires them.')}
${faq('What’s an APK?', 'It’s the install file for an Android app, a bit like <code>.exe</code> on Windows. When you download an APK and open it, Android installs the app.')}
${faq('Is this safe?', 'We don’t audit code and we don’t scan APKs. Every app here is open source with a public repository and licence, and every download comes straight from the developer’s release or F-Droid’s repository rather than from us. Only install what you trust — the source code is the real safety signal.')}
${faq('Why are there no star ratings, install counts or charts?', 'We don’t have real ratings or install numbers, and inventing them would be dishonest. Each listing shows facts we can stand behind: licence, category, platform, source and the date we last checked it.')}
${faq('What does “Made by us” mean?', 'The app is built by the people who run this pantry. It is held to the same listing bar as everything else. Any other listing is “Added by us” — picked because it seemed worth sharing, not made by us.')}
${faq('An app is missing, wrong, or shouldn’t be listed. What now?', `Open an issue on the <a href="${esc(registryUrl)}/issues" rel="noopener">site’s GitHub repository</a>. We fix or remove listings on request.`)}
${faq('Why does this site exist?', 'It’s a small shelf of things we actually recommend — open-source Android apps and Linux tools that do one job well, without an account or a store in the way.')}
</div>
<p><a href="/about/">Read how this site works</a>.</p>
</div>`;

  return page({
    title: 'Help',
    description: 'How to install an open-source Android APK or Linux app without the Play Store, what the warnings mean, and answers to common questions.',
    urlPath: '/help/',
    active: 'help',
    content,
    jsonLd: [breadcrumbList([{ name: 'Home', urlPath: '/' }, { name: 'Help', urlPath: '/help/' }])],
  });
}

/* ---------------- about ---------------- */

function aboutPage() {
  const content = `
<section class="page-head">
  <h1>How this shelf works</h1>
  <p>Foss Pantry is a small, hand-picked directory of open-source apps for Android and the Linux desktop. No accounts, no ads, no hosted files.</p>
</section>
<div class="prose">
<h2>The whole idea</h2>
<p>Every listing is a small JSON file in ${registryReady ? `<a href="${esc(registryUrl)}" rel="noopener">a public GitHub repository</a>` : 'a public GitHub repository'}. Each one gives an icon, a plain description, the licence, a category and the developer’s release page; an hourly job also records the latest direct APK link from GitHub or F-Droid. The site is generated from those files, so it is fast and static, and it works with JavaScript switched off.</p>
<p>Downloads are <strong>not</strong> hosted here. “Download APK” fetches the file straight from the developer’s GitHub release or F-Droid’s repository; “Get the app” and “Release page” open the developer’s own pages. The file comes from them, not from us. Icons and screenshots are copied from each project’s own repository, resized, and stored here so the pages don’t pull images from other servers.</p>
<p>The <strong>Recommended by us</strong> shelf is the owner’s own shortlist: the apps we build and the apps we actually use day to day. The badge on each listing still says who made it.</p>
<h2>What gets listed</h2>
<ul>
  <li>A public open-source repository with a real licence.</li>
  <li>A real, installable release (an APK for Android; a binary, package or clear build instructions for Linux).</li>
  <li>An editor would install it themselves. No dark patterns, no illegal or third-party-ToS-breaking purpose.</li>
  <li>Apps marked <strong>Made by us</strong> follow the same bar. Everything else is marked <strong>Added by us — not the developer, not affiliated</strong>. A personal pick sits on the <strong>Recommended by us</strong> shelf; that is our opinion, not a claim that the developer endorses this site.</li>
</ul>
<h2>What this place doesn’t do</h2>
<ul>
  <li>No star ratings, review counts, install counts, top charts or sponsored slots. We don’t have those numbers, so we don’t fake them.</li>
  <li>No code audits or APK scans. Open source and a public repository are the trust signal; download from the developer and check for yourself.</li>
  <li>No accounts, cookies, analytics or ads.</li>
  <li>No APK mirrors and no re-signing. The button always goes to the developer.</li>
</ul>
<h2>Corrections and removal</h2>
<p>If a listing is wrong, out of date, or you’d like it changed or removed, ${registryReady ? `<a href="${esc(registryUrl)}/issues" rel="noopener">open an issue on the repository</a>` : 'open an issue on the repository'}. Developers are welcome to ask for updates or for their listing to be taken down.</p>
<h2>How this is different from F-Droid or a store</h2>
<p><a href="https://f-droid.org/" rel="noopener">F-Droid</a> is an app repository and a store client: it builds and signs its own copies of apps, and you install it to browse and update them. Foss Pantry is only a list. It has no client app, no repository of app files and no install button of its own — it links to the developer’s release page or a direct APK from GitHub or F-Droid. Installer apps such as Obtainium work on your phone to track releases; this site is just a website you can read in any browser.</p>
<h2>Credit where it’s due</h2>
<p>The site generator is a trimmed and restyled fork of <a href="https://github.com/ForPublicOrg/opensourceplaystore" rel="noopener">Open Source Play Store</a> (MIT). The icons and descriptions are the developers’ own; the list is our taste. Android and Google Play are trademarks of Google LLC.</p>
</div>`;

  return page({
    title: 'About',
    description: 'How Foss Pantry works: a hand-picked, static directory of open-source Android and Linux apps that link to each developer’s release page or a direct GitHub/F-Droid APK.',
    urlPath: '/about/',
    active: 'about',
    content,
    jsonLd: [breadcrumbList([{ name: 'Home', urlPath: '/' }, { name: 'About', urlPath: '/about/' }])],
  });
}

/* ---------------- privacy ---------------- */

function privacyPage() {
  const content = `
<section class="page-head">
  <h1>Privacy</h1>
  <p>Short version: this site doesn’t track you.</p>
</section>
<div class="prose">
<p>There are no accounts and nothing to sign in to. We don’t ask for your name, email address or phone number and we don’t set cookies, run analytics or embed third-party ad or tracking scripts.</p>
<h2>What loads when you visit</h2>
<p>Pages, styles, the one display font, icons and screenshots are all served from this site’s own repository. Icons and screenshots are stored here rather than hotlinked, so reading a page doesn’t quietly call a dozen other servers. Nothing is saved in your browser’s local storage by this site.</p>
<h2>Hosting</h2>
<p>The site is served by GitHub Pages. Like any web host, GitHub may keep standard server logs (such as IP address, browser details and requested pages) to operate and secure its service, under GitHub’s own privacy policy. We don’t run any analytics of our own and don’t use those logs.</p>
<h2>When you leave this site</h2>
<p>“Download APK”, “Get the app”, “Source code” and the other links open files or pages on GitHub, F-Droid, a project website or another host. Those sites have their own privacy policies. The apps you install are made by their developers and are covered by their policies, not this one.</p>
<h2>Questions</h2>
<p>Open an issue on the <a href="${esc(registryUrl)}/issues" rel="noopener">site’s GitHub repository</a>. Issues are public, so don’t include anything private.</p>
<p class="meta-line">Last updated December 27, 2026</p>
</div>`;

  return page({
    title: 'Privacy',
    description: 'What Foss Pantry does and does not collect: no accounts, cookies, analytics or third-party embeds.',
    urlPath: '/privacy/',
    active: null,
    content,
    jsonLd: [breadcrumbList([{ name: 'Home', urlPath: '/' }, { name: 'Privacy', urlPath: '/privacy/' }])],
  });
}

/* ---------------- 404 ---------------- */

function notFoundPage() {
  const content = `
<div class="empty-state">
  <div class="empty-icon">${ic('search-off')}</div>
  <h1>We looked everywhere…</h1>
  <p>…but this page isn’t here. Maybe the app moved, or the link has a typo.</p>
  <p><a class="btn btn-primary" href="/">Back to the home page</a></p>
</div>`;
  return page({
    title: 'Page not found',
    description: 'This page does not exist.',
    urlPath: '/404.html',
    active: null,
    content,
  });
}

/* ---------------- sitemap, robots, index ---------------- */

const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'CCBot',
];

function sitemap(entries) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(({ url, lastmod }) => `  <url><loc>${config.baseUrl}${url}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
}

/* ---------------- write everything ---------------- */

function write(rel, content) {
  const file = path.join(DIST, ...rel.split('/'));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

let pageCount = 0;

write('index.html', homePage());
pageCount++;

const catalogEntries = [];
const catalogTargets = [
  { cat: null, list: apps },
  ...categories.map((cat) => ({ cat, list: apps.filter((a) => a.category === cat.id) })),
];
for (const { cat, list } of catalogTargets) {
  if (cat && !list.length) continue;
  for (const sort of SORTS) {
    const sorted = [...list].sort(CMP[sort.id]);
    const totalPages = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const urlPath = catalogUrl(cat && cat.id, sort.id, pageNum);
      if (sort.id === 'az') {
        catalogEntries.push({ url: urlPath, lastmod: maxDate(list.map(checkedOf)) });
      }
      write(`${urlPath.slice(1)}index.html`, catalogPage({
        cat, sort, pageNum,
        pageApps: sorted.slice((pageNum - 1) * PER_PAGE, pageNum * PER_PAGE),
        total: sorted.length,
        totalPages,
      }));
      pageCount++;
    }
  }
}

for (const app of apps) {
  write(`app/${app.id}/index.html`, appPage(app));
  pageCount++;
}
write('help/index.html', helpPage());
write('about/index.html', aboutPage());
write('privacy/index.html', privacyPage());
write('404.html', notFoundPage());
pageCount += 4;
write('sitemap.xml', sitemap([
  { url: '/', lastmod: maxDate(apps.map(checkedOf)) },
  { url: '/help/', lastmod: EDITORIAL_DATE },
  { url: '/about/', lastmod: EDITORIAL_DATE },
  { url: '/privacy/', lastmod: EDITORIAL_DATE },
  ...catalogEntries,
  ...apps.map((a) => ({ url: `/app/${a.id}/`, lastmod: checkedOf(a) })),
]));
write('robots.txt', `User-agent: *
Allow: /

# Search and AI answer crawlers: welcome.
${AI_CRAWLERS.map((u) => `User-agent: ${u}\nAllow: /\n`).join('\n')}
Sitemap: ${config.baseUrl}/sitemap.xml
`);
write('.nojekyll', '');
write('index.json', JSON.stringify(sortedApps.map((a) => ({ id: a.id, name: a.name, repo: a.repo, platform: platformOf(a) })), null, 1));

const searchIndex = {
  cats: Object.fromEntries(categories.map((c) => [c.id, { n: c.name, ic: c.icon, h: c.hue }])),
  apps: sortedApps.map((a) => ({
    id: a.id,
    n: a.name,
    t: a.tagline,
    c: a.category,
    i: iconUrl(a, 128),
    g: [...(a.tags || []), platformOf(a) === 'linux' ? 'linux desktop' : 'android', a.house ? 'made by us' : ''].join(' ').trim(),
    o: ownerOf(a),
    h: a.house ? 1 : 0,
    l: platformOf(a) === 'linux' ? 1 : 0,
  })),
};
write('search-index.json', JSON.stringify(searchIndex));

/* Copy public/ as-is (css is also inlined, but keep the file for reference). */
fs.cpSync(path.join(ROOT, 'public'), DIST, { recursive: true });

console.log(`Built ${pageCount} pages for ${apps.length} apps -> dist/`);
console.log(`search-index.json: ${(JSON.stringify(searchIndex).length / 1024).toFixed(1)} KB`);
