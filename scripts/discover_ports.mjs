import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CATALOG_PATHS = [
  path.join(ROOT, 'apps.json'),
  path.join(ROOT, 'site/data/apps.json'),
];
const TOKEN = process.env.GITHUB_TOKEN || '';
const UA = {
  'User-Agent': 'WzyPlay-Port-Curator/1.0',
  Accept: 'application/vnd.github+json',
};
const EXTERNAL_DATA = /\\bobb\\b|obb[-_ ]?file|data[-_ ]files|game[-_ ]data|original[-_ ](?:game[-_ ])?(?:files|assets)|copy[-_ ](?:the[-_ ])?(?:game[-_ ])?(?:assets|data|files)|requires?[-_ ](?:the[-_ ])?(?:original[-_ ](?:game[-_ ])?)?(?:data|assets|files)|proprietary[-_ ]assets|commercial[-_ ]game[-_ ]data|legally[-_ ]obtained[-_ ](?:copy|files)/i;
const EMULATOR = /\bemulator\b|emulador|ppsspp|duckstation|dolphin(?: emulator)?|melon.?ds|lemuroid|retroarch|mupen|pcsx|vita3k|citra|lime3ds|yuzu|gamecube|playstation 1|nintendo ds/i;
const PORT = /\bport(?:ed|ing)?\b|source port|game engine port|reimplementation|game port/i;
const BAD_ASSET = /source|symbols?|debug|mapping|checksum|sha\d*|\.asc$|\.sig$|\.idsig$/i;

async function getJson(url) {
  const headers = { ...UA };
  if (TOKEN && url.includes('api.github.com')) headers.Authorization = 'Bearer ' + TOKEN;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
  return response.json();
}
async function getText(url) {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'WzyPlay-Port-Curator/1.0' },
      signal: AbortSignal.timeout(12000),
    });
    return response.ok ? (await response.text()).slice(0, 180000) : '';
  } catch { return ''; }
}
function formatSize(bytes) {
  if (!bytes || bytes <= 0) return '';
  return bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.round(bytes / 1024) + ' KB';
}
function androidAsset(assets) {
  const candidates = (assets || []).filter(a => /\.apk$/i.test(a.name || '') && !BAD_ASSET.test(a.name || ''));
  return candidates.find(a => /arm64|aarch64|v8a/i.test(a.name)) ||
    candidates.find(a => /universal|all/i.test(a.name)) || candidates[0] || null;
}
function pcAsset(assets) {
  const candidates = (assets || []).filter(a => {
    const name = a.name || '';
    if (!/\.(exe|msi|dmg|appimage|deb|rpm)$/i.test(name)) return false;
    if (!/\.(exe|msi|dmg|appimage|deb|rpm|zip|tar\.gz)$/i.test(name)) return false;
  });
  return candidates.find(a => /\.(exe|msi|dmg|appimage|deb|rpm)$/i.test(a.name || '')) || candidates[0] || null;
}
function looksLikePort(repo, readme, release) {
  const hay = [repo.name, repo.description, ...(repo.topics || []), readme.slice(0, 90000), release.body]
    .filter(Boolean).join(' ');
  return PORT.test(hay) && !EMULATOR.test([repo.name, repo.description, ...(repo.topics || [])].join(' '));
}
function requiresExternalData(repo, readme, release) {
  const hay = [repo.description, readme.slice(0, 90000), release.body]
    .filter(Boolean).join(' ');
  return EXTERNAL_DATA.test(hay);
}
function cleanDescription(value, fallback) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > 240 ? text.slice(0, 237) + '...' : text || fallback;
}
function makeEntry(repo, release, asset, platform) {
  const android = platform === 'Android';
  const version = release.tag_name || release.name || 'Última versão';
  return {
    id: 'port_' + platform.toLowerCase() + '_' + repo.id,
    name: (repo.name || repo.full_name.split('/').pop()).replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    description: cleanDescription(repo.description, 'Projeto de port open-source com pacote público de distribuição.'),
    icon: repo.owner?.avatar_url || '',
    version,
    latestVersion: version,
    downloadUrl: asset.browser_download_url,
    repoUrl: repo.html_url,
    githubRepo: repo.full_name,
    packageName: '',
    category: android ? 'Ports Android' : 'Ports PC',
    platform,
    size: formatSize(asset.size || 0),
    sizeBytes: asset.size || 0,
    author: repo.owner?.login || '',
    stars: repo.stargazers_count || 0,
    featured: false,
    source: 'GitHub • Port verificado',
    screenshots: [],
  };
}
async function searchRepos(query) {
  const data = await getJson('https://api.github.com/search/repositories?q=' + encodeURIComponent(query) + '&sort=stars&order=desc&per_page=50');
  return data.items || [];
}
async function mapLimit(items, limit, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      await fn(items[index]);
    }
  }));
}
async function discoverPorts(existing) {
  const queries = [
    { platform: 'Android', query: 'android game port in:description,readme stars:>10 archived:false fork:false' },
    { platform: 'Android', query: 'topic:android-port stars:>5 archived:false fork:false' },
    { platform: 'PC', query: 'game source port in:description,readme stars:>10 archived:false fork:false' },
    { platform: 'PC', query: 'game port desktop in:description,readme stars:>10 archived:false fork:false' },
  ];
  const candidates = new Map();
  for (const cfg of queries) {
    try {
      for (const repo of await searchRepos(cfg.query)) {
        if (!repo.full_name || repo.archived || repo.fork) continue;
        const key = repo.full_name.toLowerCase();
        const prior = candidates.get(key);
        if (!prior || cfg.platform === 'Android') candidates.set(key, { repo, platform: cfg.platform });
      }
    } catch (error) {
      console.warn('Port discovery query skipped:', cfg.query, error.message);
    }
  }

  const found = [];
  const known = new Set(existing.filter(app => ['Ports Android', 'Ports PC'].includes(app.category)).map(app => (app.githubRepo || '').toLowerCase()).filter(Boolean));
  await mapLimit([...candidates.values()].slice(0, 100), 8, async ({ repo, platform }) => {
    const slug = repo.full_name.toLowerCase();
    if (known.has(slug)) return;
    try {
      const release = await getJson('https://api.github.com/repos/' + repo.full_name + '/releases/latest');
      if (release.draft || release.prerelease) return;
      const readme = await getText('https://raw.githubusercontent.com/' + repo.full_name + '/' + (repo.default_branch || 'main') + '/README.md');
      if (!looksLikePort(repo, readme, release) || requiresExternalData(repo, readme, release)) return;
      if (platform === 'Android' && (release.assets || []).some(asset => /\.obb$|(?:main|patch)[-_ ]?\d+.*\.zip$|(?:game|obb)[-_ ]?data/i.test(asset.name || ''))) return;
      const asset = platform === 'Android' ? androidAsset(release.assets) : pcAsset(release.assets);
      if (!asset) return;
      found.push(makeEntry(repo, release, asset, platform));
      known.add(slug);
    } catch { /* no public stable release: do not list */ }
  });
  return found.sort((a, b) => b.stars - a.stars);
}
function repositorySlug(app) {
  if (app.githubRepo) return String(app.githubRepo).replace(/\\.git$/i, '');
  const url = String(app.repoUrl || '');
  const match = url.match(/github\\.com\\/([^/]+\\/[^/?#]+)/i);
  return match ? match[1].replace(/\\.git$/i, '') : '';
}

async function legacyPortNeedsExternalData(app) {
  const hay = [app.name, app.githubRepo, app.description].join(' ');
  if (/devilutionx|openmw|openxcom|xash3d|openrct2|fheroes2|sonic3air/i.test(hay)) return true;

  const slug = repositorySlug(app);
  if (!slug) return EXTERNAL_DATA.test(app.description || '');

  let readme = await getText('https://raw.githubusercontent.com/' + slug + '/main/README.md');
  if (!readme) readme = await getText('https://raw.githubusercontent.com/' + slug + '/master/README.md');
  if (requiresExternalData({ description: app.description || '' }, readme, '')) return true;

  try {
    const release = await getJson('https://api.github.com/repos/' + slug + '/releases/latest');
    return (release.assets || []).some(asset =>
      /\\.obb$|(?:main|patch)[-_ ]?\\d+.*\\.zip$|(?:game|obb)[-_ ]?data/i.test(asset.name || '')
    );
  } catch {
    return false;
  }
}

async function normalizeLegacy(apps) {
  const kept = [];
  const seen = new Set();
  for (const app of apps) {
    if (String(app.platform || '').toUpperCase() === 'TV') continue;
    const key = app.packageName
      ? 'pkg:' + app.packageName.toLowerCase()
      : 'id:' + (app.id || app.name || '').toLowerCase();
    if (key && seen.has(key)) continue;

    const oldPort = /^(Ports & Jogos|Ports)$/i.test(app.category || '');
    const hay = [app.name, app.githubRepo, app.description].join(' ');
    if (oldPort) {
      if (EMULATOR.test(hay)) {
        app.category = 'Emuladores';
      } else if (String(app.platform || 'Android').toUpperCase() === 'PC') {
        const url = app.downloadUrl || '';
        if (PORT.test(hay) && /\\.(exe|msi|dmg|appimage|deb|rpm)(?:$|[?#])/i.test(url)) {
          app.category = 'Ports PC';
        } else {
          continue;
        }
      } else if (PORT.test(hay)) {
        const url = app.downloadUrl || '';
        if (!/\\.apk(?:$|[?#])/i.test(url) || await legacyPortNeedsExternalData(app)) continue;
        app.category = 'Ports Android';
      } else {
        const downloadable = Boolean(app.downloadUrl || app.packageName || app.githubRepo || app.repoUrl);
        if (!downloadable) continue;
        const utility = /fps meter|overlay|tracker|scoreboard|contador|monitor|remote control/i.test(hay);
        app.category = utility ? 'Utilitários' : 'Jogos';
      }
    }

    if (key) seen.add(key);
    kept.push(app);
  }
  return kept;
}
async function main() {
  const original = JSON.parse(fs.readFileSync(CATALOG_PATHS[0], 'utf8'));
  const apps = await normalizeLegacy(Array.isArray(original) ? original : original.apps || []);
  const ports = await discoverPorts(apps);
  const portsByRepo = new Map(ports.map(port => [String(port.githubRepo || '').toLowerCase(), port]));
  const existingRepos = new Set(apps.map(app => String(app.githubRepo || '').toLowerCase()).filter(Boolean));
  const merged = apps.map(app => {
    const fresh = portsByRepo.get(String(app.githubRepo || '').toLowerCase());
    return fresh ? { ...app, ...fresh, id: app.id, packageName: app.packageName || fresh.packageName } : app;
  });
  merged.push(...ports.filter(port => !existingRepos.has(String(port.githubRepo || '').toLowerCase())));
  for (const file of CATALOG_PATHS) fs.writeFileSync(file, JSON.stringify(merged, null, 2) + '\n', 'utf8');
  const summary = {
    total: merged.length,
    emulators: merged.filter(a => a.category === 'Emuladores').length,
    androidPorts: merged.filter(a => a.category === 'Ports Android').length,
    pcPorts: merged.filter(a => a.category === 'Ports PC').length,
    discoveredPorts: ports.length,
    excludedLegacyPortLabel: merged.filter(a => a.category === 'Ports & Jogos').length,
  };
  fs.writeFileSync(path.join(ROOT, 'ports-curation-report.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
  console.log('PORTS_CURATION=' + JSON.stringify(summary));
}
main().catch(error => { console.error(error); process.exit(1); });
