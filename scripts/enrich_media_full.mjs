import fs from 'fs';
import https from 'https';

function fetchUrl(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'WzyPlay-MediaEnricher/2.0' }, timeout: timeoutMs }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(fetchUrl(res.headers.location, timeoutMs));
      }
      if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}`));
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function headOk(url) {
  return new Promise((resolve) => {
    const req = https.request(url, { method: 'HEAD', timeout: 3000, headers: { 'User-Agent': 'WzyPlay/2.0' } }, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

function extractGithubSlug(url) {
  if (!url) return '';
  const m = url.match(/github\.com\/([^/\s#?]+\/[^/\s#?]+)/i);
  return m ? m[1].replace(/\.git$/i, '').toLowerCase() : '';
}

function pickLocalized(map) {
  if (!map || typeof map !== 'object') return null;
  return map['pt-BR'] || map['pt'] || map['en-US'] || map['en'] || Object.values(map)[0] || null;
}

async function loadIndexMap(indexUrl, repoBase) {
  const bySlug = new Map();
  try {
    console.log(`Fetching ${indexUrl}...`);
    const raw = await fetchUrl(indexUrl, 60000);
    const data = JSON.parse(raw);
    const packages = data.packages || {};
    for (const [pkg, entry] of Object.entries(packages)) {
      const meta = entry.metadata || {};
      const slug = extractGithubSlug(meta.sourceCode || meta.webSite || '');
      if (!slug) continue;
      const iconObj = pickLocalized(meta.icon);
      const iconName = typeof iconObj === 'string' ? iconObj : iconObj?.name;
      const iconUrl = iconName ? `${repoBase}${iconName.startsWith('/') ? '' : '/'}${iconName}` : '';

      const shotsObj = meta.screenshots?.phone;
      const shotsList = pickLocalized(shotsObj);
      const shots = Array.isArray(shotsList)
        ? shotsList
            .map((s) => (typeof s === 'string' ? s : s?.name))
            .filter(Boolean)
            .slice(0, 5)
            .map((name) => `${repoBase}${name.startsWith('/') ? '' : '/'}${name}`)
        : [];

      if (!bySlug.has(slug) || (shots.length > (bySlug.get(slug).screenshots?.length || 0))) {
        bySlug.set(slug, { packageName: pkg, icon: iconUrl, screenshots: shots });
      }
    }
    console.log(`Indexed ${bySlug.size} GitHub repos from ${repoBase}`);
  } catch (e) {
    console.log(`Skipped ${indexUrl}: ${e.message}`);
  }
  return bySlug;
}

async function probeGithubAssets(app) {
  const slug = (app.githubRepo || '').trim();
  if (!slug) return false;
  const needsIcon = !app.icon || app.icon.includes('avatars.githubusercontent.com');
  const needsShots = !app.screenshots || app.screenshots.length === 0;
  if (!needsIcon && !needsShots) return false;

  let changed = false;
  if (needsIcon) {
    const candidates = [
      `https://raw.githubusercontent.com/${slug}/HEAD/fastlane/metadata/android/en-US/images/icon.png`,
      `https://raw.githubusercontent.com/${slug}/HEAD/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`,
      `https://raw.githubusercontent.com/${slug}/HEAD/app/src/main/res/mipmap-xxhdpi/ic_launcher.png`,
      `https://raw.githubusercontent.com/${slug}/HEAD/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png`,
      `https://raw.githubusercontent.com/${slug}/HEAD/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`,
    ];
    for (const c of candidates) {
      if (await headOk(c)) {
        app.icon = c;
        changed = true;
        break;
      }
    }
  }

  if (needsShots) {
    // Try fastlane phoneScreenshots first, then README image extraction
    const fastBase = `https://raw.githubusercontent.com/${slug}/HEAD/fastlane/metadata/android/en-US/images/phoneScreenshots`;
    const shots = [];
    for (const f of ['1.png', '2.png', '3.png', '1.jpg', '2.jpg']) {
      if (shots.length >= 3) break;
      if (await headOk(`${fastBase}/${f}`)) shots.push(`${fastBase}/${f}`);
    }
    if (shots.length === 0) {
      try {
        const readme = await fetchUrl(`https://raw.githubusercontent.com/${slug}/HEAD/README.md`, 4000);
        const matches = [...readme.matchAll(/https?:\/\/[^\s"'<>)]+\.(?:png|jpg|jpeg|webp)/gi)]
          .map((m) => m[0])
          .filter((u) => !/shields\.io|badge|travis|github\.com\/.*\/workflows|codecov|coveralls|patreon|ko-fi|buymeacoffee|sponsor|avatar|logo|banner|icon\./i.test(u))
          .filter((u) => /user-images\.githubusercontent\.com|github\.com\/user-attachments\/assets|raw\.githubusercontent\.com|imgur\.com|f-droid\.org/i.test(u));
        const unique = [...new Set(matches)].slice(0, 4);
        shots.push(...unique);
      } catch {
        // ignore missing README
      }
    }
    if (shots.length > 0) {
      app.screenshots = shots;
      changed = true;
    }
  }
  return changed;
}

async function main() {
  const catalogPath = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data/apps.json';
  const apps = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

  // 1. Match against public F-Droid & IzzyOnDroid v2 indexes (instant, zero GitHub API calls!)
  const [izzyMap, fdroidMap] = await Promise.all([
    loadIndexMap('https://packages.codeberg.org/~izzy/fdroid/repo/index-v2.json', 'https://packages.codeberg.org/~izzy/fdroid/repo'),
    loadIndexMap('https://f-droid.org/repo/index-v2.json', 'https://f-droid.org/repo'),
  ]);

  let matchedIndex = 0;
  for (const app of apps) {
    const slug = (app.githubRepo || extractGithubSlug(app.repoUrl)).toLowerCase();
    if (!slug) continue;
    const hit = fdroidMap.get(slug) || izzyMap.get(slug);
    if (!hit) continue;
    let updated = false;
    if (!app.packageName && hit.packageName) {
      app.packageName = hit.packageName;
      updated = true;
    }
    if (hit.icon && (!app.icon || app.icon.includes('avatars.githubusercontent.com'))) {
      app.icon = hit.icon;
      updated = true;
    }
    if (hit.screenshots.length > 0 && (!app.screenshots || app.screenshots.length === 0)) {
      app.screenshots = hit.screenshots;
      updated = true;
    }
    if (updated) matchedIndex++;
  }

  // 2. Probe GitHub mipmap-xxxhdpi / fastlane / README screenshots for top 320 remaining Android apps
  const remaining = apps
    .filter((a) => (!a.platform || a.platform === 'Android') && a.githubRepo && (a.icon.includes('avatars.githubusercontent.com') || !a.screenshots || a.screenshots.length === 0))
    .sort((a, b) => (b.stars || 0) - (a.stars || 0))
    .slice(0, 320);

  let probedCount = 0;
  for (let i = 0; i < remaining.length; i += 25) {
    const res = await Promise.all(remaining.slice(i, i + 25).map(probeGithubAssets));
    probedCount += res.filter(Boolean).length;
  }

  const out = JSON.stringify(apps, null, 2);
  fs.writeFileSync(catalogPath, out, 'utf8');
  fs.writeFileSync('C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data/site/data/apps.json', out, 'utf8');
  fs.writeFileSync('C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json', out, 'utf8');

  let realIcon = 0, hasShots = 0, hasPkg = 0;
  for (const a of apps) {
    if (a.icon && !a.icon.includes('avatars.githubusercontent.com')) realIcon++;
    if (a.screenshots && a.screenshots.length > 0) hasShots++;
    if (a.packageName) hasPkg++;
  }
  console.log(`DONE matchedIndex=${matchedIndex} probedGithub=${probedCount} realIcon=${realIcon} hasShots=${hasShots} hasPkg=${hasPkg} total=${apps.length}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
