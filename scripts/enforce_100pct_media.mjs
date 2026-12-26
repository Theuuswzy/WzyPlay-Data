import fs from 'fs';
import path from 'path';

const ROOT = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data';
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site/data/apps.json');
const SEED_PATH = 'C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json';

const ESSENTIAL_MEDIA_FIXES = {
  'grayjay': {
    icon: 'https://raw.githubusercontent.com/futo-org/grayjay-android/master/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: ['https://grayjay.app/images/screens/home.png'],
  },
  'cloudstream': {
    icon: 'https://raw.githubusercontent.com/recloudstream/cloudstream/master/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: ['https://raw.githubusercontent.com/recloudstream/cloudstream/master/docs/home.png'],
  },
  'mihon': {
    icon: 'https://raw.githubusercontent.com/mihonapp/mihon/main/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: ['https://mihon.app/img/screenshots/library.png'],
  },
  'morphe manager': {
    icon: 'https://raw.githubusercontent.com/MorpheApp/morphe-branding/main/assets/morphe-logo.png',
  },
  'microg-re (morphe)': {
    icon: 'https://raw.githubusercontent.com/MorpheApp/morphe-branding/main/assets/morphe-logo.png',
  },
  'revanced manager': {
    icon: 'https://raw.githubusercontent.com/ReVanced/revanced-branding/main/assets/revanced-logo/revanced-logo.png',
  },
  'revanced gmscore': {
    icon: 'https://raw.githubusercontent.com/ReVanced/revanced-branding/main/assets/revanced-logo/revanced-logo.png',
  },
};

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
  const apps = Array.isArray(raw) ? raw : (raw.apps || []);

  // Verify and apply fixes for essential apps
  for (const a of apps) {
    const key = (a.name || '').toLowerCase().trim();
    const fix = ESSENTIAL_MEDIA_FIXES[key];
    if (fix) {
      if (fix.icon && (!a.icon || !(await headImgOk(a.icon)))) {
        if (await headImgOk(fix.icon)) a.icon = fix.icon;
      }
      if (fix.screenshots && (!a.screenshots || a.screenshots.length === 0)) {
        const valid = [];
        for (const s of fix.screenshots) {
          if (await headImgOk(s)) valid.push(s);
        }
        if (valid.length) a.screenshots = valid;
      }
    }
  }

  // STRICT QUALITY GATE: Keep ONLY apps that have BOTH a real icon AND real screenshots!
  // (plus Morphe/ReVanced essentials if they have a real icon)
  const clean = apps.filter(a => {
    const hasIcon = typeof a.icon === 'string' && a.icon.startsWith('http') && !a.icon.includes('avatars.githubusercontent.com');
    const hasShots = Array.isArray(a.screenshots) && a.screenshots.length > 0 && a.screenshots.every(s => !s.includes('opengraph.githubassets.com'));
    const isEssentialTool = /revanced|morphe|shizuku|lspatch/i.test(a.name || '');
    return (hasIcon && hasShots) || (isEssentialTool && hasIcon);
  });

  // Sort so apps with both icon + multiple screenshots + high stars are ALWAYS at the top
  clean.sort((a, b) => {
    const aFull = (a.icon && (a.screenshots?.length || 0) >= 2) ? 1 : 0;
    const bFull = (b.icon && (b.screenshots?.length || 0) >= 2) ? 1 : 0;
    if (bFull !== aFull) return bFull - aFull;
    return (b.stars || 0) - (a.stars || 0);
  });

  const out = Array.isArray(raw) ? clean : { ...raw, updatedAt: new Date().toISOString(), apps: clean };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));
  fs.writeFileSync(SEED_PATH, JSON.stringify(clean.slice(0, 400)));

  const withBoth = clean.filter(a => a.icon && a.screenshots && a.screenshots.length > 0).length;
  console.log(`STRICT_CLEAN! BEFORE=${apps.length} AFTER=${clean.length} WITH_ICON_AND_SHOTS=${withBoth} DROPPED_INCOMPLETE=${apps.length - clean.length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
