#!/usr/bin/env node
/*
 * Refresh data/downloads.json: the latest direct APK URL for each listing.
 * Zero dependencies. Run locally with `node scripts/refresh-downloads.js`
 * (set GITHUB_TOKEN or GH_TOKEN for a higher GitHub API limit), or by the
 * scheduled .github/workflows/refresh-downloads.yml job.
 *
 * Sources, in order:
 *   1. GitHub latest release asset ending in .apk (debug/assets for other
 *      devices deprioritized; universal then arm64 preferred).
 *   2. F-Droid direct APK built from the package's suggestedVersionCode.
 * Apps with neither are left out and their pages fall back to the release page.
 *
 * Usage: node scripts/refresh-downloads.js [--dry-run] [--only id,id]
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const APPS_DIR = path.join(ROOT, 'data', 'apps');
const OUT = path.join(ROOT, 'data', 'downloads.json');
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const DRY = process.argv.includes('--dry-run');
const onlyArg = process.argv.find((a) => a.startsWith('--only=')) || (process.argv.includes('--only') ? '' : '');
const onlyIndex = process.argv.indexOf('--only');
const ONLY = new Set(
  (onlyArg ? onlyArg.slice('--only='.length) : onlyIndex >= 0 ? process.argv[onlyIndex + 1] || '' : '')
    .split(',').map((s) => s.trim()).filter(Boolean)
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function githubHeaders() {
  const h = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'foss-pantry-downloads-refresh',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}

function githubSlug(repoUrl) {
  const m = String(repoUrl).match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/);
  return m ? `${m[1]}/${m[2]}` : null;
}

/* Pick a phone APK from a release's assets. Returns null if none fits. */
function pickApk(assets) {
  const candidates = (assets || []).filter((a) => /\.apk$/i.test(a.name) && a.browser_download_url);
  if (!candidates.length) return null;
  const scored = candidates.map((a) => {
    const n = a.name.toLowerCase();
    let score = 0;
    if (/debug/.test(n)) score -= 100;
    if (/wear|tv\b|tvos|watch/.test(n)) score -= 20;
    if (/universal|noarch|all[-_.]?abi/.test(n)) score += 40;
    if (/arm64|aarch64|v8a/.test(n)) score += 30;
    else if (/armeabi|armv7|v7a/.test(n)) score += 8;
    else if (/x86_64|x64/.test(n)) score -= 5;
    else if (/x86/.test(n)) score -= 10;
    // No ABI marker at all: usually a single universal build.
    if (!/arm64|aarch64|v8a|armeabi|armv7|v7a|x86|universal/.test(n)) score += 20;
    return { asset: a, score, n };
  }).sort((a, b) => b.score - a.score || a.n.localeCompare(b.n));
  const best = scored[0];
  if (!best || best.score < -50) return null; // debug-only / non-phone releases
  return best.asset;
}

async function githubDownload(app) {
  const slug = githubSlug(app.repo);
  if (!slug) return null;
  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      res = await fetch(`https://api.github.com/repos/${slug}/releases/latest`, { headers: githubHeaders() });
    } catch (err) {
      console.warn(`! ${app.id}: GitHub request failed (${err.message})`);
      return null;
    }
    if (res.status === 404) return null; // no published release
    if ((res.status === 403 || res.status === 429) && attempt === 0) {
      const remaining = res.headers.get('x-ratelimit-remaining');
      const reset = Number(res.headers.get('x-ratelimit-reset') || 0);
      const waitMs = remaining === '0' && reset ? Math.max(0, reset * 1000 - Date.now()) + 1000 : 2000;
      if (waitMs > 65000) {
        console.warn(`! ${app.id}: GitHub rate limit; try again later`);
        return null;
      }
      await sleep(waitMs);
      continue;
    }
    if (!res.ok) {
      console.warn(`! ${app.id}: GitHub HTTP ${res.status}`);
      return null;
    }
    const release = await res.json();
    const asset = pickApk(release.assets);
    if (!asset) return null;
    return {
      url: asset.browser_download_url,
      source: 'github',
      release: release.tag_name || '',
      asset: asset.name,
      size: asset.size || 0,
    };
  }
  return null;
}

async function fdroidDownload(app) {
  if (!app.fdroid) return null;
  let res;
  try {
    res = await fetch(`https://f-droid.org/api/v1/packages/${encodeURIComponent(app.fdroid)}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'foss-pantry-downloads-refresh' },
    });
  } catch (err) {
    console.warn(`! ${app.id}: F-Droid request failed (${err.message})`);
    return null;
  }
  if (!res.ok) {
    console.warn(`! ${app.id}: F-Droid HTTP ${res.status}`);
    return null;
  }
  const data = await res.json();
  const versionCode = data.suggestedVersionCode;
  if (!Number.isInteger(versionCode) || versionCode <= 0) return null;
  const versionName = (data.packages || []).find((p) => p.versionCode === versionCode)?.versionName || '';
  return {
    url: `https://f-droid.org/repo/${app.fdroid}_${versionCode}.apk`,
    source: 'fdroid',
    package: app.fdroid,
    versionCode,
    versionName,
  };
}

(async () => {
  const apps = fs.readdirSync(APPS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(APPS_DIR, f), 'utf8')))
    .filter((a) => !ONLY.size || ONLY.has(a.id))
    .sort((a, b) => a.id.localeCompare(b.id));

  let previous = { apps: {} };
  try {
    previous = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  } catch { /* first run */ }
  const prevApps = previous.apps || {};

  const found = {};
  let fromGithub = 0;
  let fromFdroid = 0;
  for (const app of apps) {
    let entry = await githubDownload(app);
    if (entry) fromGithub++;
    else {
      entry = await fdroidDownload(app);
      if (entry) fromFdroid++;
    }
    if (!entry) continue;
    const old = prevApps[app.id];
    const same = old && old.url === entry.url && old.source === entry.source
      && old.release === entry.release && old.asset === entry.asset
      && old.versionCode === entry.versionCode;
    found[app.id] = { ...entry, resolvedAt: same ? old.resolvedAt : new Date().toISOString() };
  }

  // Merge with entries outside a --only run.
  const merged = { ...prevApps };
  for (const app of apps) {
    if (found[app.id]) merged[app.id] = found[app.id];
    else delete merged[app.id];
  }
  const appsSorted = Object.fromEntries(Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)));

  const changed = JSON.stringify(appsSorted) !== JSON.stringify(Object.fromEntries(
    Object.entries(prevApps).sort(([a], [b]) => a.localeCompare(b))
  ));

  console.log(`checked ${apps.length} app(s): ${fromGithub} GitHub APK, ${fromFdroid} F-Droid APK, ${apps.length - fromGithub - fromFdroid} without a direct link`);
  if (!changed) {
    console.log('downloads.json unchanged');
    return;
  }
  const next = { fetchedAt: new Date().toISOString(), apps: appsSorted };
  if (DRY) {
    console.log('dry run: would write data/downloads.json');
    return;
  }
  fs.writeFileSync(OUT, JSON.stringify(next, null, 2) + '\n');
  console.log(`wrote data/downloads.json (${Object.keys(appsSorted).length} direct links)`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
