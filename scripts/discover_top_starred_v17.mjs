import fs from 'fs';
import path from 'path';

const ROOT = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data';
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site/data/apps.json');
const SEED_PATH = 'C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json';

const GH_TOKEN = process.env.GH_TOKEN || '';
const GH_HEADERS = {
  'User-Agent': 'WzyPlay-Catalog-Discovery/1.7',
  'Accept': 'application/vnd.github+json',
  ...(GH_TOKEN ? { Authorization: `Bearer ${GH_TOKEN}` } : {}),
};

const QUERIES = [
  'topic:android-app stars:>1500 archived:false',
  'topic:android-application stars:>1000 archived:false',
  'topic:jetpack-compose android stars:>800 archived:false',
  'topic:f-droid stars:>800 archived:false',
  'android apk player OR music OR video stars:>1000 archived:false',
  'android emulator OR game-port stars:>800 archived:false',
  'android browser OR privacy OR vpn OR firewall stars:>1000 archived:false',
  'android manga OR reader OR notes OR file-manager stars:>1000 archived:false',
  'android tv apk stars:>500 archived:false',
  'android downloader OR gallery OR launcher stars:>800 archived:false',
];

function guessCategory(repo) {
  const hay = `${repo.name} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
  if (/emulator|game|port|doom|rpg|chess|minecraft|retro|psp|dolphin|nds|ps2|n64/.test(hay)) return 'Ports & Jogos';
  if (/music|audio|video|player|youtube|spotify|stream|podcast|mp3|media|anime|tv|iptv/.test(hay)) return 'Mídia';
  if (/privacy|vpn|dns|firewall|adblock|password|vault|authenticator|2fa|encrypt|pgp|tor|security/.test(hay)) return 'Privacidade';
  if (/browser|web|rss|feed|news|social|mastodon|lemmy|reddit|chat|messenger|mail|email/.test(hay)) return 'Internet';
  if (/manga|comic|ebook|epub|pdf|book|reader|wiki|dictionary|anki|flashcard/.test(hay)) return 'Leitura';
  if (/terminal|ssh|git|code|ide|dev|adb|shizuku|root|magisk|kernel|logcat/.test(hay)) return 'Dev';
  return 'Utilitários';
}

function guessPlatform(repo) {
  const hay = `${repo.name} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
  if (/android-tv|androidtv|leanback|smarttv/.test(hay)) return 'TV';
  return 'Android';
}

async function translatePtBr(text) {
  const clean = (text || '').trim();
  if (!clean) return '';
  try {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt&dt=t&q=' + encodeURIComponent(clean.slice(0, 450));
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return clean;
    const data = await res.json();
    return (data[0] || []).map(c => c[0] || '').join('').trim() || clean;
  } catch {
    return clean;
  }
}

async function headImageOk(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(3500) });
    return res.ok && (res.headers.get('content-type') || '').toLowerCase().startsWith('image/');
  } catch {
    return false;
  }
}

async function findRealIcon(owner, repo, branch, fallbackAvatar) {
  const candidates = [
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/fastlane/metadata/android/en-US/images/icon.png`,
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/metadata/en-US/images/icon.png`,
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`,
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`,
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/assets/icon.png`,
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/icon.png`,
  ];
  for (const u of candidates) {
    if (await headImageOk(u)) return u;
  }
  return fallbackAvatar || '';
}

async function checkLatestApkRelease(fullName) {
  try {
    const res = await fetch(`https://api.github.com/repos/${fullName}/releases/latest`, {
      headers: GH_HEADERS,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const rel = await res.json();
    const apks = (rel.assets || []).filter(a => /\.(apk|apks|apkm|xapk)$/i.test(a.name || ''));
    if (apks.length === 0) return null;
    const preferred = apks.find(a => /arm64|universal/i.test(a.name)) || apks[0];
    return {
      version: rel.tag_name || rel.name || 'latest',
      downloadUrl: preferred.browser_download_url,
      sizeBytes: preferred.size || 0,
    };
  } catch {
    return null;
  }
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(APPS_PATH, 'utf8'));
  const apps = Array.isArray(raw) ? raw : (raw.apps || []);

  const existingRepos = new Set(apps.map(a => (a.repoUrl || '').toLowerCase().replace(/\/$/, '')));
  const existingNames = new Set(apps.map(a => (a.name || '').toLowerCase().trim()));

  const candidates = new Map();

  for (const q of QUERIES) {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=40`;
    try {
      const res = await fetch(url, { headers: GH_HEADERS, signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const data = await res.json();
      for (const r of (data.items || [])) {
        if (r.archived || r.fork) continue;
        const repoUrl = (r.html_url || '').toLowerCase().replace(/\/$/, '');
        if (/orion|rookieenough/i.test(`${r.full_name} ${r.description || ''}`)) continue;
        if (existingRepos.has(repoUrl) || existingNames.has((r.name || '').toLowerCase().trim())) continue;
        if (!candidates.has(repoUrl)) candidates.set(repoUrl, r);
      }
    } catch {}
  }

  const sorted = [...candidates.values()].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));
  console.log(`CANDIDATES_NEW=${sorted.length}`);

  const addedList = [];
  const CONCURRENCY = 12;
  for (let i = 0; i < sorted.length; i += CONCURRENCY) {
    const batch = sorted.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(async (r) => {
      const rel = await checkLatestApkRelease(r.full_name);
      if (!rel) return; // Only include real Android apps that publish an APK!
      const owner = r.owner?.login || r.full_name.split('/')[0];
      const branch = r.default_branch || 'main';
      const [icon, ptDesc] = await Promise.all([
        findRealIcon(owner, r.name, branch, r.owner?.avatar_url),
        translatePtBr(r.description || `${r.name} open-source Android app`),
      ]);
      const entry = {
        id: `gh_star_${r.id}`,
        name: r.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        author: owner,
        packageName: '',
        category: guessCategory(r),
        platform: guessPlatform(r),
        description: ptDesc || `${r.name} — aplicativo open-source para Android.`,
        repoUrl: r.html_url,
        githubRepo: r.full_name,
        downloadUrl: rel.downloadUrl,
        version: rel.version,
        sizeBytes: rel.sizeBytes,
        stars: r.stargazers_count || 0,
        icon,
        screenshots: [`https://opengraph.githubassets.com/1/${owner}/${r.name}`],
      };
      addedList.push(entry);
    }));
  }

  addedList.sort((a, b) => b.stars - a.stars);
  const merged = [...addedList, ...apps];

  const out = Array.isArray(raw) ? merged : { ...raw, updatedAt: new Date().toISOString(), apps: merged };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));

  // Refresh offline seed (400 top apps)
  const priority = merged.filter(a =>
    a.category === 'Ports & Jogos' ||
    /morphe|revanced|gmscore|microg|newpipe|pipepipe|libretube|tubular|metrolist|outertune|simpmusic|spotube|smarttube|mihon|cloudstream|shizuku|seal|localsend/i.test(a.name || '')
  );
  const pIds = new Set(priority.map(a => a.id || a.name));
  const rest = merged.filter(a => !pIds.has(a.id || a.name)).slice(0, Math.max(0, 400 - priority.length));
  fs.writeFileSync(SEED_PATH, JSON.stringify([...priority, ...rest]));

  console.log(`ADDED_TOP_STARRED=${addedList.length} NEW_TOTAL=${merged.length}`);
  console.log('TOP_15_ADDED:');
  addedList.slice(0, 15).forEach(a => console.log(` - ${a.name} (★${a.stars}) [${a.category}] -> ${a.description.slice(0, 80)}`));
}

main().catch(e => { console.error(e); process.exit(1); });
