import fs from 'fs';
import https from 'https';

function headOk(url) {
  return new Promise((resolve) => {
    const req = https.request(url, { method: 'HEAD', timeout: 3500, headers: { 'User-Agent': 'WzyPlay-Enricher/1.2' } }, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

async function enrichEntry(app) {
  if (!app.githubRepo || (app.platform && app.platform !== 'Android')) return false;
  const needsIcon = !app.icon || app.icon.includes('avatars.githubusercontent.com');
  const needsShots = !app.screenshots || app.screenshots.length === 0;
  if (!needsIcon && !needsShots) return false;

  const base = `https://raw.githubusercontent.com/${app.githubRepo}/HEAD/fastlane/metadata/android/en-US/images`;
  let changed = false;

  if (needsIcon) {
    const iconCandidates = [
      `${base}/icon.png`,
      `https://raw.githubusercontent.com/${app.githubRepo}/HEAD/metadata/en-US/images/icon.png`,
    ];
    for (const c of iconCandidates) {
      if (await headOk(c)) {
        app.icon = c;
        changed = true;
        break;
      }
    }
  }

  if (needsShots) {
    const shots = [];
    for (const n of ['1.png', '2.png', '3.png', '1.jpg', '2.jpg']) {
      if (shots.length >= 3) break;
      const u = `${base}/phoneScreenshots/${n}`;
      if (await headOk(u)) shots.push(u);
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
  const targets = apps
    .filter((a) => (!a.platform || a.platform === 'Android') && a.githubRepo)
    .sort((a, b) => (b.stars || 0) - (a.stars || 0))
    .slice(0, 160);

  let enriched = 0;
  for (let i = 0; i < targets.length; i += 20) {
    const res = await Promise.all(targets.slice(i, i + 20).map(enrichEntry));
    enriched += res.filter(Boolean).length;
  }

  const out = JSON.stringify(apps, null, 2);
  fs.writeFileSync(catalogPath, out, 'utf8');
  fs.writeFileSync('C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data/site/data/apps.json', out, 'utf8');
  fs.writeFileSync('C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json', out, 'utf8');
  console.log(`ENRICHED=${enriched} TOTAL=${apps.length}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
