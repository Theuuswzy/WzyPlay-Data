import fs from 'fs';
import path from 'path';
import https from 'https';

const TOKEN = process.env.GITHUB_TOKEN || '';
const EXCLUDED_IDS = new Set(['gh_1105931398']);

function isExcludedEntry(entry) {
  return EXCLUDED_IDS.has(entry?.id || '');
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const headers = {
      'User-Agent': 'WzyPlay-Catalog-Builder/2.0',
      'Accept': 'application/vnd.github+json',
    };
    if (TOKEN && url.includes('api.github.com')) {
      headers['Authorization'] = `Bearer ${TOKEN}`;
    }
    const req = https.get(url, { headers, timeout: 15000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(fetchJson(res.headers.location));
      }
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}`));
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function headOk(url) {
  return new Promise((resolve) => {
    const req = https.request(url, { method: 'HEAD', timeout: 5000, headers: { 'User-Agent': 'WzyPlay/2.0' } }, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

async function findFdroidAssets(pkg) {
  if (!pkg) return { icon: '', screenshots: [] };
  const bases = [
    `https://f-droid.org/repo/${pkg}/en-US`,
    `https://packages.codeberg.org/~izzy/fdroid/repo/${pkg}/en-US`,
  ];
  let icon = '';
  const screenshots = [];
  for (const base of bases) {
    if (!icon) {
      const candidate = `${base}/icon.png`;
      if (await headOk(candidate)) icon = candidate;
    }
    if (screenshots.length === 0) {
      for (const name of ['1.png', '2.png', '3.png', '1.jpg', '2.jpg']) {
        if (screenshots.length >= 3) break;
        const u = `${base}/phoneScreenshots/${name}`;
        if (await headOk(u)) screenshots.push(u);
      }
    }
  }
  return { icon, screenshots };
}

function pickApk(assets) {
  const apks = (assets || []).filter((a) => /\.(apk|apks|apkm|xapk)$/i.test(a.name || ''));
  return (
    apks.find((a) => /arm64|v8a|aarch64/i.test(a.name)) ||
    apks.find((a) => /universal|all/i.test(a.name)) ||
    apks[0] ||
    null
  );
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function classifyCategory(repo) {
  const hay = `${repo.name} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
  if (/shizuku/.test(hay)) return 'Shizuku';
  if (/magisk|kernelsu|lsposed|zygisk/.test(hay)) return 'Magisk';
  if (/music|spotify|audio|mp3|podcast|radio/.test(hay)) return 'Música';
  if (/video|youtube|stream|player|iptv|anime|movie|cinema|tv/.test(hay)) return 'Mídia';
  if (/emulator|emulador|ppsspp|duckstation|dolphin|melonds|melon.?ds|lemuroid|retroarch|mupen|pcsx|vita3k|citra|lime3ds|yuzu/.test(hay)) return 'Emuladores';
  if (/game|psp|ps1|ps2|nes|snes|gba|nds|retro|minecraft|chess/.test(hay)) return 'Jogos';
  if (/manga|comic|book|epub|pdf|reader|novel|rss/.test(hay)) return 'Leitura';
  if (/launcher|wallpaper|icon|theme|keyboard|widget/.test(hay)) return 'Personalização';
  if (/vpn|privacy|password|2fa|totp|encrypt|firewall|dns|adblock|tor|proxy/.test(hay)) return 'Privacidade';
  if (/browser|web|download|torrent|ftp|mail|chat|messenger|telegram|matrix/.test(hay)) return 'Internet';
  if (/terminal|ssh|git|code|adb|debug|json|api|dev/.test(hay)) return 'Dev';
  return 'Utilitários';
}

function prettyName(raw) {
  return (raw || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

async function buildCurated(src) {
  const repoUrl = `https://github.com/${src.githubRepo}`;
  let stars = 0;
  let author = src.githubRepo.split('/')[0];
  let avatarIcon = '';
  let version = 'Latest';
  let downloadUrl = '';
  let sizeBytes = 0;

  try {
    const repo = await fetchJson(`https://api.github.com/repos/${src.githubRepo}`);
    stars = repo.stargazers_count || 0;
    author = repo.owner?.login || author;
    avatarIcon = repo.owner?.avatar_url ? `${repo.owner.avatar_url}&s=200` : '';
  } catch {}

  try {
    const rel = await fetchJson(`https://api.github.com/repos/${src.githubRepo}/releases/latest`);
    version = rel.tag_name || rel.name || 'Latest';
    const apk = pickApk(rel.assets);
    if (apk) {
      downloadUrl = apk.browser_download_url || '';
      sizeBytes = apk.size || 0;
    }
  } catch {}

  const fd = await findFdroidAssets(src.packageName);

  return {
    id: src.id,
    name: src.name,
    description: src.description,
    icon: fd.icon || avatarIcon,
    version,
    latestVersion: version,
    downloadUrl,
    repoUrl,
    githubRepo: src.githubRepo,
    packageName: src.packageName || '',
    category: src.category,
    platform: src.platform || 'Android',
    size: formatSize(sizeBytes),
    sizeBytes,
    author,
    stars,
    featured: Boolean(src.featured),
    source: 'GitHub',
    screenshots: fd.screenshots,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DISCOVERY_QUERIES = [
  { q: 'topic:android-app stars:>100 archived:false fork:false', platform: 'Android', pages: 4 },
  { q: 'topic:fdroid stars:>80 archived:false fork:false', platform: 'Android', pages: 4 },
  { q: 'topic:jetpack-compose android stars:>100 archived:false fork:false', platform: 'Android', pages: 3 },
  { q: 'topic:android-application stars:>100 archived:false fork:false', platform: 'Android', pages: 3 },
  { q: 'topic:kotlin android app stars:>150 archived:false fork:false', platform: 'Android', pages: 3 },
  { q: 'topic:flutter android app stars:>150 archived:false fork:false', platform: 'Android', pages: 3 },
  { q: 'topic:android-game stars:>80 archived:false fork:false', platform: 'Android', pages: 2 },
  { q: 'android music player stars:>100 archived:false fork:false', platform: 'Android', pages: 2 },
  { q: 'android video player stars:>100 archived:false fork:false', platform: 'Android', pages: 2 },
  { q: 'android launcher stars:>100 archived:false fork:false', platform: 'Android', pages: 2 },
  { q: 'android notes markdown stars:>150 archived:false fork:false', platform: 'Android', pages: 2 },
  { q: 'android camera gallery stars:>150 archived:false fork:false', platform: 'Android', pages: 2 },
  { q: 'android weather calendar stars:>150 archived:false fork:false', platform: 'Android', pages: 2 },
  { q: 'android chat messenger stars:>150 archived:false fork:false', platform: 'Android', pages: 2 },
  { q: 'topic:android-tv stars:>50 archived:false fork:false', platform: 'TV', pages: 2 },
  { q: 'topic:electron-app stars:>1000 archived:false fork:false', platform: 'PC', pages: 2 },
  { q: 'topic:tauri-app stars:>500 archived:false fork:false', platform: 'PC', pages: 2 },
  { q: 'topic:desktop-app stars:>800 archived:false fork:false', platform: 'PC', pages: 2 },
];

async function discoverTopGithubApps(seenRepos) {
  const candidates = [];
  for (const cfg of DISCOVERY_QUERIES) {
    for (let page = 1; page <= cfg.pages; page++) {
      try {
        const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(cfg.q)}&sort=stars&order=desc&per_page=100&page=${page}`;
        const res = await fetchJson(url);
        for (const item of (res.items || [])) {
          const slug = (item.full_name || '').toLowerCase();
          if (!slug || seenRepos.has(slug)) continue;
          seenRepos.add(slug);
          candidates.push({ item, platform: cfg.platform });
        }
        if ((res.items || []).length < 100) break;
      } catch {}
      await sleep(2200);
    }
  }

  console.log(`DISCOVERY_CANDIDATES=${candidates.length}`);
  const verified = [];
  const batchSize = 20;

  for (let i = 0; i < candidates.length; i += batchSize) {
    const slice = candidates.slice(i, i + batchSize);
    const chunk = await Promise.all(
      slice.map(async ({ item, platform }) => {
        try {
          const rel = await fetchJson(`https://api.github.com/repos/${item.full_name}/releases/latest`);
          const assets = rel.assets || [];
          const picked = platform === 'PC'
            ? (assets.find((a) => /\.(exe|msi|dmg|AppImage|deb)$/i.test(a.name || '')) || null)
            : pickApk(assets);
          if (!picked || !picked.browser_download_url) return null;
          const ver = rel.tag_name || rel.name || 'Latest';
          return {
            id: `gh_${item.id}`,
            name: prettyName(item.name),
            description: (item.description || '').trim() || 'Aplicativo oficial publicado no GitHub.',
            icon: item.owner?.avatar_url ? `${item.owner.avatar_url}&s=200` : '',
            version: ver,
            latestVersion: ver,
            downloadUrl: picked.browser_download_url,
            repoUrl: item.html_url,
            githubRepo: item.full_name,
            packageName: '',
            category: classifyCategory(item),
            platform,
            size: formatSize(picked.size || 0),
            sizeBytes: picked.size || 0,
            author: item.owner?.login || '',
            stars: item.stargazers_count || 0,
            featured: false,
            source: 'GitHub',
            screenshots: [],
          };
        } catch {
          return null;
        }
      }),
    );
    verified.push(...chunk.filter(Boolean));
  }

  return verified.sort((a, b) => b.stars - a.stars);
}

async function main() {
  const root = process.cwd();
  const sources = JSON.parse(fs.readFileSync(path.join(root, 'sources.json'), 'utf8'));
  const existingPath = path.join(root, 'apps.json');
  const existing = fs.existsSync(existingPath)
    ? JSON.parse(fs.readFileSync(existingPath, 'utf8'))
    : [];
  const results = [];
  const seenRepos = new Set();

  for (let i = 0; i < sources.length; i += 8) {
    const built = await Promise.all(sources.slice(i, i + 8).map(buildCurated));
    for (const b of built) {
      results.push(b);
      if (b.githubRepo) seenRepos.add(b.githubRepo.toLowerCase());
    }
  }

  // Keep already-verified apps from previous run so catalog only grows
  for (const prev of existing) {
    const slug = (prev.githubRepo || '').toLowerCase();
    if (slug && !isExcludedEntry(prev) && !seenRepos.has(slug) && prev.downloadUrl) {
      seenRepos.add(slug);
      results.push(prev);
    }
  }

  const discovered = (await discoverTopGithubApps(seenRepos)).filter((a) => !isExcludedEntry(a));
  const all = [...results, ...discovered];

  fs.writeFileSync(existingPath, JSON.stringify(all, null, 2), 'utf8');
  const withApk = all.filter((a) => a.downloadUrl).length;
  const androidCount = all.filter((a) => a.platform === 'Android').length;
  const tvCount = all.filter((a) => a.platform === 'TV').length;
  const pcCount = all.filter((a) => a.platform === 'PC').length;
  console.log(`BUILT_TOTAL=${all.length} ANDROID=${androidCount} TV=${tvCount} PC=${pcCount} WITH_APK=${withApk}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
