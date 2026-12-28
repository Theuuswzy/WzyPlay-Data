import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES_PATH = path.join(ROOT, 'sources.json');
const CATALOG_PATHS = [path.join(ROOT, 'apps.json'), path.join(ROOT, 'site/data/apps.json')];
const TOKEN = process.env.GITHUB_TOKEN || '';
const HEADERS = {
  'User-Agent': 'WzyPlay-Curated-Releases/1.0',
  Accept: 'application/vnd.github+json',
  ...(TOKEN ? { Authorization: 'Bearer ' + TOKEN } : {}),
};

async function getJson(url) {
  const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
  return response.json();
}

function pickApk(assets, sourceId) {
  const candidates = (assets || []).filter(asset => {
    const name = String(asset.name || '');
    return /\.apk$/i.test(name) &&
      !/\.asc$|\.sig$|\.idsig$|mapping|symbols?|debug|source/i.test(name) &&
      !/systemwebview/i.test(name);
  });
  if (sourceId === 'cromite') {
    return candidates.find(a => /arm64_ChromePublic\.apk$/i.test(a.name)) ||
      candidates.find(a => /ChromePublic\.apk$/i.test(a.name));
  }
  return candidates.find(a => /arm64|aarch64|v8a/i.test(a.name)) ||
    candidates.find(a => /universal|all/i.test(a.name)) ||
    candidates[0] || null;
}

async function mapLimit(items, limit, fn) {
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await fn(items[index], index);
    }
  }));
}

async function main() {
  const sources = JSON.parse(fs.readFileSync(SOURCES_PATH, 'utf8'));
  const selected = sources.filter(source =>
    source.category === 'Apps modificados' ||
    ['cromite', 'frost-facebook', 'slimsocial-facebook'].includes(source.id),
  );
  const raw = JSON.parse(fs.readFileSync(CATALOG_PATHS[0], 'utf8'));
  const apps = Array.isArray(raw) ? raw : (raw.apps || []);
  const oldByRepo = new Map(apps.map(app => [
    String(app.githubRepo || '').toLowerCase(),
    app,
  ]).filter(([repo]) => repo));
  const refreshed = [];

  await mapLimit(selected, 6, async source => {
    const repo = await getJson('https://api.github.com/repos/' + source.githubRepo);
    let release = null;
    try {
      release = await getJson('https://api.github.com/repos/' + source.githubRepo + '/releases/latest');
    } catch (error) {
      console.warn('No stable release for', source.githubRepo, error.message);
    }
    const asset = pickApk(release?.assets, source.id);
    const previous = oldByRepo.get(source.githubRepo.toLowerCase()) || {};
    const version = release?.tag_name || release?.name || previous.version || 'Latest';
    refreshed.push({
      ...previous,
      id: source.id,
      name: source.name,
      description: source.description,
      icon: repo.owner?.avatar_url || previous.icon || '',
      screenshots: [],
      version,
      latestVersion: version,
      downloadUrl: asset?.browser_download_url || previous.downloadUrl || '',
      repoUrl: repo.html_url,
      githubRepo: repo.full_name,
      packageName: source.packageName || '',
      category: source.category,
      platform: source.platform || 'Android',
      sizeBytes: asset?.size || previous.sizeBytes || 0,
      size: asset?.size ? (asset.size / 1048576).toFixed(1) + ' MB' : previous.size || '',
      author: repo.owner?.login || source.githubRepo.split('/')[0],
      stars: repo.stargazers_count || 0,
      featured: Boolean(source.featured),
      source: 'GitHub • projeto oficial',
    });
  });

  const selectedRepos = new Set(selected.map(source => source.githubRepo.toLowerCase()));
  const retained = apps.filter(app => !selectedRepos.has(String(app.githubRepo || '').toLowerCase()));
  const merged = [...refreshed, ...retained];
  const seenIds = new Set();
  const seenPackages = new Set();
  const deduped = merged.filter(app => {
    const id = String(app.id || '').toLowerCase();
    const pkg = String(app.packageName || '').toLowerCase();
    if (id && seenIds.has(id)) return false;
    if (pkg && seenPackages.has(pkg)) return false;
    if (id) seenIds.add(id);
    if (pkg) seenPackages.add(pkg);
    return true;
  });

  for (const file of CATALOG_PATHS) {
    fs.writeFileSync(file, JSON.stringify(deduped, null, 2) + '\n');
  }
  console.log('CURATED_RELEASES_SYNCED=' + refreshed.length);
  for (const app of refreshed) {
    console.log(app.name + ' | ' + app.version + ' | ' + (app.downloadUrl ? 'APK' : 'sem APK estável'));
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
