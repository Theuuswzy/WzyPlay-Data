import fs from 'fs';
import path from 'path';

const ROOT = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data';
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site/data/apps.json');
const SEED_PATH = 'C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json';

const GH_TOKEN = process.env.GH_TOKEN || '';
const GH_HEADERS = {
  'User-Agent': 'WzyPlay-PreIndex/1.7',
  'Accept': 'application/vnd.github+json',
  ...(GH_TOKEN ? { Authorization: `Bearer ${GH_TOKEN}` } : {}),
};

const VALID_EXT = /\.(?:apk|apks|xapk|apkm)$/i;
const BAD_EXT = /\.(?:sha256|sha512|md5|sig|asc|idsig|txt|json|yml)$/i;

function isInstaller(name) {
  return VALID_EXT.test(name) && !BAD_EXT.test(name);
}

function flavorScore(name) {
  const l = name.toLowerCase();
  if (/\bdebug\b/.test(l)) return 30;
  if (/fdroid|f-droid|foss|libre/.test(l)) return 20;
  const abi = /arm64|aarch64|v8a/.test(l) ? 0 : /universal|all/.test(l) ? 2 : /armeabi|armv7|v7a/.test(l) ? 4 : 6;
  const std = /full|release|standard|stable/.test(l) ? 0 : 1;
  return abi + std;
}

function parseSlug(app) {
  if (app.githubRepo && app.githubRepo.includes('/')) return app.githubRepo.trim();
  const m = (app.repoUrl || '').match(/github\.com\/([^/\s]+\/[^/\s#?]+)/i);
  return m ? m[1].replace(/\.git$/, '') : '';
}

async function preindexOne(app) {
  const slug = parseSlug(app);
  if (!slug) return false;
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}/releases/latest`, {
      headers: GH_HEADERS,
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return false;
    const rel = await res.json();
    const assets = (rel.assets || []).filter(a => isInstaller(a.name || ''));
    if (assets.length === 0) return false;

    assets.sort((a, b) => flavorScore(a.name) - flavorScore(b.name));
    const best = assets[0];
    const totalDownloads = (rel.assets || []).reduce((sum, a) => sum + (Number(a.download_count) || 0), 0);

    app.latestVersion = rel.tag_name || rel.name || app.latestVersion || '';
    if (app.latestVersion) app.version = app.latestVersion;
    if (best.browser_download_url) app.downloadUrl = best.browser_download_url;
    if (best.size > 0) app.sizeBytes = best.size;
    if (totalDownloads > 0) app.downloadCount = totalDownloads;
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(APPS_PATH, 'utf8'));
  const apps = Array.isArray(raw) ? raw : (raw.apps || []);

  // Pre-index top 350 GitHub apps (featured + highest stars + missing sizeBytes/downloadCount)
  const targets = apps
    .filter(a => parseSlug(a) && (!a.sizeBytes || !a.downloadCount || a.featured))
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.stars || 0) - (a.stars || 0))
    .slice(0, 350);

  let indexed = 0;
  const CONCURRENCY = 16;
  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const batch = targets.slice(i, i + CONCURRENCY);
    const res = await Promise.all(batch.map(preindexOne));
    indexed += res.filter(Boolean).length;
  }

  const out = Array.isArray(raw) ? apps : { ...raw, updatedAt: new Date().toISOString(), apps };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));

  // Refresh offline seed (400 top apps)
  const priority = apps.filter(a =>
    a.category === 'Ports & Jogos' ||
    /morphe|revanced|gmscore|microg|newpipe|pipepipe|libretube|tubular|metrolist|outertune|simpmusic|spotube|smarttube|mihon|cloudstream|shizuku|lspatch|canta|hail|seal|localsend|rethinkdns|adaway/i.test(a.name || '')
  );
  const pIds = new Set(priority.map(a => a.id || a.name));
  const rest = apps.filter(a => !pIds.has(a.id || a.name) && a.icon).slice(0, Math.max(0, 400 - priority.length));
  fs.writeFileSync(SEED_PATH, JSON.stringify([...priority, ...rest]));

  console.log(`PREINDEXED=${indexed}/${targets.length} WITH_SIZE=${apps.filter(a => a.sizeBytes > 0).length} WITH_DL_COUNT=${apps.filter(a => a.downloadCount > 0).length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
