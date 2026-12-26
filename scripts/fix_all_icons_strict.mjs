import fs from 'fs';
import path from 'path';

const ROOT = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data';
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site/data/apps.json');
const SEED_PATH = 'C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json';

function normName(s) {
  return (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

async function headImgOk(url) {
  try {
    const r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(4000) });
    return r.ok && (r.headers.get('content-type') || '').toLowerCase().startsWith('image/');
  } catch {
    return false;
  }
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(APPS_PATH, 'utf8'));
  let apps = Array.isArray(raw) ? raw : (raw.apps || []);

  let avatarsCleared = 0;
  let badPatternCleared = 0;
  let fixedReVanced = 0;

  // 1. Check real Morphe & ReVanced icons
  const morpheIconCandidates = [
    'https://raw.githubusercontent.com/MorpheApp/morphe-manager/main/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    'https://raw.githubusercontent.com/MorpheApp/morphe-manager/dev/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    'https://raw.githubusercontent.com/MorpheApp/morphe-branding/main/morphe-logo.png',
    'https://raw.githubusercontent.com/MorpheApp/morphe-branding/main/assets/logo.png',
  ];
  let morpheRealIcon = '';
  for (const u of morpheIconCandidates) {
    if (await headImgOk(u)) { morpheRealIcon = u; break; }
  }

  const revancedIconCandidates = [
    'https://raw.githubusercontent.com/ReVanced/revanced-branding/main/assets/revanced-logo/revanced-logo.png',
    'https://raw.githubusercontent.com/ReVanced/revanced-manager/main/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
  ];
  let revancedRealIcon = '';
  for (const u of revancedIconCandidates) {
    if (await headImgOk(u)) { revancedRealIcon = u; break; }
  }

  // 2. Clean every app's icon & fix corrupted metadata
  for (const a of apps) {
    // Fix ReVanced Manager if it had spotube's repoUrl
    if (a.name === 'ReVanced Manager' && (a.repoUrl || '').toLowerCase().includes('spotube')) {
      a.repoUrl = 'https://github.com/ReVanced/revanced-manager';
      a.githubRepo = 'ReVanced/revanced-manager';
      a.icon = revancedRealIcon || a.icon;
      fixedReVanced++;
    }
    if ((a.name || '').includes('Morphe') && morpheRealIcon) {
      a.icon = morpheRealIcon;
    }

    const ico = (a.icon || '').trim();
    if (!ico) continue;

    // Remove GitHub developer profile avatars (faces/random avatars are NOT app icons!)
    if (ico.includes('avatars.githubusercontent.com') || ico.includes('.png?size=')) {
      a.icon = '';
      avatarsCleared++;
      continue;
    }

    // Remove screenshots, banners, feature graphics, badges accidentally placed in icon
    if (/screenshot|feature-graphic|ic_banner|header_en|shields\.io|badge|preview|mockup|\/demo\//i.test(ico) && !ico.includes('f-droid.org/repo/')) {
      a.icon = '';
      badPatternCleared++;
      continue;
    }

    // Remove broken / wrong-repo raw.githubusercontent icons
    const mApp = (a.repoUrl || '').match(/github\.com\/([^/]+\/[^/#?]+)/i);
    const mIco = ico.match(/raw\.githubusercontent\.com\/([^/]+\/[^/#?]+)/i);
    if (mApp && mIco && mApp[1].toLowerCase() !== mIco[1].toLowerCase() && !mIco[1].toLowerCase().includes('branding')) {
      a.icon = '';
      badPatternCleared++;
    }
  }

  // 3. Deduplicate apps by (normalized name + platform) and by packageName, keeping the best entry
  const deduped = [];
  const seenNamePlat = new Map();
  const seenPkg = new Map();

  const score = (a) =>
    (a.icon ? 10 : 0) +
    ((a.screenshots?.length || 0) > 0 ? 6 : 0) +
    (a.downloadUrl ? 4 : 0) +
    (a.packageName ? 3 : 0) +
    Math.min(5, Math.floor((a.stars || 0) / 1000));

  for (const a of apps) {
    const keyNP = `${normName(a.name)}|${(a.platform || 'Android').toLowerCase()}`;
    const keyPkg = (a.packageName || '').toLowerCase().trim();

    let existingIdx = -1;
    if (keyPkg && seenPkg.has(keyPkg)) existingIdx = seenPkg.get(keyPkg);
    else if (normName(a.name).length >= 3 && seenNamePlat.has(keyNP)) existingIdx = seenNamePlat.get(keyNP);

    if (existingIdx >= 0) {
      if (score(a) > score(deduped[existingIdx])) {
        deduped[existingIdx] = { ...deduped[existingIdx], ...a };
      }
    } else {
      const idx = deduped.length;
      deduped.push(a);
      if (normName(a.name).length >= 3) seenNamePlat.set(keyNP, idx);
      if (keyPkg) seenPkg.set(keyPkg, idx);
    }
  }

  const removedDupes = apps.length - deduped.length;
  const withRealIcon = deduped.filter(a => a.icon && a.icon.startsWith('http')).length;
  const withGradientFallback = deduped.length - withRealIcon;

  const out = Array.isArray(raw) ? deduped : { ...raw, updatedAt: new Date().toISOString(), apps: deduped };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));

  // Refresh offline seed (400 top apps with real icons)
  const priority = deduped.filter(a =>
    a.category === 'Ports & Jogos' ||
    /morphe|revanced|gmscore|microg|newpipe|pipepipe|libretube|tubular|metrolist|outertune|simpmusic|spotube|smarttube|mihon|cloudstream|shizuku|lspatch|canta|hail|seal|localsend|rethinkdns|adaway/i.test(a.name || '')
  );
  const pIds = new Set(priority.map(a => a.id || a.name));
  const rest = deduped.filter(a => !pIds.has(a.id || a.name) && a.icon).slice(0, Math.max(0, 400 - priority.length));
  fs.writeFileSync(SEED_PATH, JSON.stringify([...priority, ...rest]));

  console.log(`CLEAN_DONE! TOTAL=${deduped.length} REMOVED_DUPES=${removedDupes} AVATARS_CLEARED=${avatarsCleared} BAD_ICONS_CLEARED=${badPatternCleared} FIXED_REVANCED=${fixedReVanced} REAL_ICONS=${withRealIcon} CLEAN_MONOG_FALLBACK=${withGradientFallback} MORPHE_ICO=${morpheRealIcon || 'fallback'}`);
}

main().catch(e => { console.error(e); process.exit(1); });
