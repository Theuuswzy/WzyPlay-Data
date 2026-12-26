import fs from 'fs';
import path from 'path';

const ROOT = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data';
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site/data/apps.json');
const SEED_PATH = 'C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json';

const PT_REGEX = /[áàâãéêíóôõúç]|\b(para|aplicativo|código|aberto|grátis|gratuito|leitor|reprodutor|gerenciador|navegador|ferramenta|privacidade|rápido|simples|seguro|permite|suporte|sem anúncios|oficial|versão|sistema|arquivos|música|vídeo|jogos|portátil)\b/i;

function isGenericIcon(url) {
  if (!url || !url.startsWith('http')) return true;
  return url.includes('avatars.githubusercontent.com') || url.includes('github.com/') && url.endsWith('.png?size=200');
}

function parseGithubSlug(url) {
  const m = (url || '').match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/, '') };
}

async function headImageOk(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(4000) });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    return ct.startsWith('image/');
  } catch {
    return false;
  }
}

async function translateToPtBr(text) {
  const clean = (text || '').trim();
  if (!clean) return '';
  if (PT_REGEX.test(clean) && clean.length > 20) return clean;
  try {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt&dt=t&q=' + encodeURIComponent(clean.slice(0, 500));
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return clean;
    const data = await res.json();
    const translated = (data[0] || []).map(c => c[0] || '').join('').trim();
    return translated || clean;
  } catch {
    return clean;
  }
}

async function tryFindIconAndShots(app) {
  const pkg = (app.packageName || '').trim();
  const slug = parseGithubSlug(app.repoUrl);
  let foundIcon = null;
  const foundShots = Array.isArray(app.screenshots) ? [...app.screenshots] : [];

  // 1. Try F-Droid & IzzyOnDroid icons + screenshots if packageName exists
  if (pkg && pkg.includes('.')) {
    if (isGenericIcon(app.icon)) {
      const iconCandidates = [
        `https://f-droid.org/repo/${pkg}/en-US/icon.png`,
        `https://f-droid.org/repo/icons-640/${pkg}.png`,
        `https://apt.izzysoft.de/fdroid/repo/icons-640/${pkg}.png`,
        `https://apt.izzysoft.de/fdroid/repo/${pkg}/en-US/icon.png`,
      ];
      for (const u of iconCandidates) {
        if (await headImageOk(u)) {
          foundIcon = u;
          break;
        }
      }
    }
    if (foundShots.length === 0) {
      for (const n of ['1.png', '2.png', '3.png', '1.jpg', '2.jpg']) {
        const u = `https://f-droid.org/repo/${pkg}/en-US/phoneScreenshots/${n}`;
        if (await headImageOk(u)) foundShots.push(u);
        if (foundShots.length >= 3) break;
      }
    }
  }

  // 2. Try extra GitHub icon paths (fastlane, metadata, assets, res, root)
  if (slug && isGenericIcon(foundIcon || app.icon)) {
    const { owner, repo } = slug;
    const extraIcons = [
      `https://raw.githubusercontent.com/${owner}/${repo}/main/metadata/en-US/images/icon.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/master/metadata/en-US/images/icon.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/main/icon.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/master/icon.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/main/logo.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/master/logo.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/main/assets/logo.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/master/assets/logo.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/main/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/master/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/main/app/src/main/res/mipmap-xxhdpi/ic_launcher.png`,
      `https://raw.githubusercontent.com/${owner}/${repo}/master/app/src/main/res/mipmap-xxhdpi/ic_launcher.png`,
    ];
    for (const u of extraIcons) {
      if (await headImageOk(u)) {
        foundIcon = u;
        break;
      }
    }
  }

  // 3. If still 0 screenshots and GitHub repo exists, use official GitHub OpenGraph preview card
  if (slug && foundShots.length === 0) {
    foundShots.push(`https://opengraph.githubassets.com/1/${slug.owner}/${slug.repo}`);
  }

  return { foundIcon, foundShots };
}

function buildFallbackPtDescription(app) {
  const cat = (app.category || 'aplicativo').toLowerCase();
  const plat = app.platform || 'Android';
  const author = app.author ? ` desenvolvido por ${app.author}` : '';
  return `${app.name} é um aplicativo open-source da categoria ${cat} para ${plat}${author}, disponível com código aberto e atualizações diretas do repositório oficial.`;
}

const POWER_USER_APPS = [
  { id: 'pu_shizuku', name: 'Shizuku', author: 'RikkaApps', packageName: 'moe.shizuku.privileged.api', category: 'Utilitários', platform: 'Android', featured: true, description: 'Libera APIs avançadas do sistema Android sem precisar de root via Depuração Wi-Fi ou ADB.', repoUrl: 'https://github.com/RikkaApps/Shizuku', stars: 15800, icon: 'https://raw.githubusercontent.com/RikkaApps/Shizuku/master/manager/src/main/res/mipmap-xxxhdpi/ic_launcher.png', screenshots: [] },
  { id: 'pu_lspatch', name: 'LSPatch', author: 'JingMatrix', packageName: 'org.lsposed.lspatch', category: 'Utilitários', platform: 'Android', description: 'Framework open-source que permite aplicar módulos Xposed em APKs sem precisar de root.', repoUrl: 'https://github.com/JingMatrix/LSPatch', stars: 4900, icon: 'https://raw.githubusercontent.com/JingMatrix/LSPatch/master/manager/src/main/res/mipmap-xxxhdpi/ic_launcher.png', screenshots: [] },
  { id: 'pu_canta', name: 'Canta', author: 'samolego', packageName: 'org.samo_lego.canta', category: 'Utilitários', platform: 'Android', description: 'Desinstala bloatware e apps de fábrica do celular sem root usando Shizuku, com lista segura.', repoUrl: 'https://github.com/samolego/Canta', stars: 4200, icon: 'https://raw.githubusercontent.com/samolego/Canta/main/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_hail', name: 'Hail', author: 'aistra0528', packageName: 'com.aistra.hail', category: 'Utilitários', platform: 'Android', description: 'Congela aplicativos que drenam bateria em segundo plano usando Shizuku, Dhizuku ou Root.', repoUrl: 'https://github.com/aistra0528/Hail', stars: 4600, icon: 'https://raw.githubusercontent.com/aistra0528/Hail/master/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_appmanager', name: 'AppManager', author: 'MuntashirAkon', packageName: 'io.github.muntashirakon.AppManager', category: 'Privacidade', platform: 'Android', description: 'Gerenciador completo de pacotes, permissões, bloqueio de rastreadores e backup de APKs.', repoUrl: 'https://github.com/MuntashirAkon/AppManager', stars: 6500, icon: 'https://raw.githubusercontent.com/MuntashirAkon/AppManager/master/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_installerx', name: 'InstallerX Revived', author: 'wxxsfxyzm', packageName: 'com.rosan.installer.x.revived', category: 'Utilitários', platform: 'Android', description: 'Instalador moderno e ultrarrápido de APKs e pacotes split (.apks/.xapk) com suporte a Shizuku.', repoUrl: 'https://github.com/wxxsfxyzm/InstallerX-Revived', stars: 2600, icon: 'https://raw.githubusercontent.com/wxxsfxyzm/InstallerX-Revived/main/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', screenshots: [] },
  { id: 'pu_sdmaidse', name: 'SD Maid SE', author: 'd4rken-org', packageName: 'eu.darken.sdmse', category: 'Utilitários', platform: 'Android', description: 'Ferramenta open-source de limpeza profunda de sobras de apps, caches e arquivos duplicados no Android.', repoUrl: 'https://github.com/d4rken-org/sdmaid-se', stars: 4700, icon: 'https://raw.githubusercontent.com/d4rken-org/sdmaid-se/main/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_rethinkdns', name: 'RethinkDNS', author: 'celzero', packageName: 'com.celzero.bravedns', category: 'Privacidade', platform: 'Android', featured: true, description: 'Firewall + bloqueador de anúncios + DNS criptografado e WireGuard para Android sem root.', repoUrl: 'https://github.com/celzero/rethink-app', stars: 4100, icon: 'https://raw.githubusercontent.com/celzero/rethink-app/main/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_adaway', name: 'AdAway', author: 'AdAway', packageName: 'org.adaway', category: 'Privacidade', platform: 'Android', description: 'Bloqueador de anúncios open-source clássico usando arquivo hosts (Root) ou VPN local (sem Root).', repoUrl: 'https://github.com/AdAway/AdAway', stars: 6800, icon: 'https://raw.githubusercontent.com/AdAway/AdAway/master/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_netguard', name: 'NetGuard', author: 'M66B', packageName: 'eu.faircode.netguard', category: 'Privacidade', platform: 'Android', description: 'Firewall simples e confiável sem root para bloquear acesso à internet por aplicativo no Wi-Fi ou 4G/5G.', repoUrl: 'https://github.com/M66B/NetGuard', stars: 7100, icon: 'https://raw.githubusercontent.com/M66B/NetGuard/master/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_seal', name: 'Seal', author: 'JunkFood02', packageName: 'com.junkfood.seal', category: 'Mídia', platform: 'Android', featured: true, description: 'Baixe vídeos e áudios em alta qualidade de mais de 1.000 sites com yt-dlp e visual Material You.', repoUrl: 'https://github.com/JunkFood02/Seal', stars: 20500, icon: 'https://raw.githubusercontent.com/JunkFood02/Seal/main/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_ytdlnis', name: 'YTDLnis', author: 'deniscerri', packageName: 'com.deniscerri.ytdl', category: 'Mídia', platform: 'Android', description: 'Downloader completo de vídeos, playlists e músicas com fila, corte de trechos e legendas.', repoUrl: 'https://github.com/deniscerri/ytdlnis', stars: 6200, icon: 'https://raw.githubusercontent.com/deniscerri/ytdlnis/main/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_localsend', name: 'LocalSend', author: 'localsend', packageName: 'org.localsend.localsend_app', category: 'Utilitários', platform: 'Android', featured: true, description: 'Envie arquivos, fotos e textos pela rede local tipo AirDrop entre Android, Windows, Mac, Linux e iOS.', repoUrl: 'https://github.com/localsend/localsend', stars: 61000, icon: 'https://raw.githubusercontent.com/localsend/localsend/main/app/assets/img/logo-512.png', screenshots: [] },
  { id: 'pu_termux', name: 'Termux', author: 'termux', packageName: 'com.termux', category: 'Dev', platform: 'Android', description: 'Terminal Linux completo no Android com pacotes apt, Python, Node.js, Git e SSH sem precisar de root.', repoUrl: 'https://github.com/termux/termux-app', stars: 41000, icon: 'https://raw.githubusercontent.com/termux/termux-app/master/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
  { id: 'pu_aurorastore', name: 'Aurora Store', author: 'whyorean', packageName: 'com.aurora.store', category: 'Utilitários', platform: 'Android', description: 'Cliente open-source alternativo para baixar e atualizar apps da Play Store sem conta Google.', repoUrl: 'https://github.com/whyorean/AuroraStore', stars: 4500, icon: 'https://f-droid.org/repo/com.aurora.store/en-US/icon.png', screenshots: [] },
  { id: 'pu_breezyweather', name: 'Breezy Weather', author: 'breezy-weather', packageName: 'org.breezyweather', category: 'Utilitários', platform: 'Android', description: 'Aplicativo de previsão do tempo open-source em Material You com gráficos, alertas e widgets lindos.', repoUrl: 'https://github.com/breezy-weather/breezy-weather', stars: 6900, icon: 'https://raw.githubusercontent.com/breezy-weather/breezy-weather/main/fastlane/metadata/android/en-US/images/icon.png', screenshots: [] },
];

async function main() {
  const raw = JSON.parse(fs.readFileSync(APPS_PATH, 'utf8'));
  const apps = Array.isArray(raw) ? raw : (raw.apps || []);

  // Upsert all 16 Power User apps
  const byRepo = new Map();
  apps.forEach((a, idx) => { if (a.repoUrl) byRepo.set(a.repoUrl.toLowerCase().replace(/\/$/, ''), idx); });
  let powerAdded = 0;
  for (const pu of POWER_USER_APPS) {
    const key = pu.repoUrl.toLowerCase().replace(/\/$/, '');
    if (byRepo.has(key)) {
      const idx = byRepo.get(key);
      apps[idx] = { ...apps[idx], name: pu.name, description: pu.description, packageName: pu.packageName || apps[idx].packageName, stars: Math.max(Number(apps[idx].stars || 0), pu.stars) };
    } else {
      apps.unshift(pu);
      byRepo.set(key, 0);
      powerAdded++;
    }
  }

  let iconsUpgraded = 0;
  let shotsAdded = 0;
  let descsFixed = 0;

  const CONCURRENCY = 22;
  for (let i = 0; i < apps.length; i += CONCURRENCY) {
    const batch = apps.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(async (app) => {
      // A. Ensure every app has a PT-BR description
      const curDesc = (app.description || '').trim();
      if (!curDesc || curDesc.length < 10) {
        app.description = buildFallbackPtDescription(app);
        descsFixed++;
      } else if (!PT_REGEX.test(curDesc)) {
        const tr = await translateToPtBr(curDesc);
        if (tr && tr !== curDesc) {
          app.description = tr;
          descsFixed++;
        }
      }

      // B. Upgrade missing icons & screenshots
      const needsIcon = isGenericIcon(app.icon);
      const needsShots = !Array.isArray(app.screenshots) || app.screenshots.length === 0;
      if (needsIcon || needsShots) {
        const { foundIcon, foundShots } = await tryFindIconAndShots(app);
        if (foundIcon) {
          app.icon = foundIcon;
          iconsUpgraded++;
        }
        if (needsShots && foundShots.length > 0) {
          app.screenshots = foundShots;
          shotsAdded++;
        }
      }
    }));
  }

  const totalRealIcons = apps.filter(a => !isGenericIcon(a.icon)).length;
  const totalWithShots = apps.filter(a => Array.isArray(a.screenshots) && a.screenshots.length > 0).length;
  const emptyDescs = apps.filter(a => !(a.description || '').trim()).length;

  const out = Array.isArray(raw) ? apps : { ...raw, updatedAt: new Date().toISOString(), apps };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));

  // Refresh offline seed (400 top apps)
  const priority = apps.filter(a =>
    a.category === 'Ports & Jogos' ||
    /morphe|revanced|gmscore|microg|newpipe|pipepipe|libretube|tubular|metrolist|outertune|simpmusic|spotube|smarttube|mihon|cloudstream/i.test(a.name || '')
  );
  const pIds = new Set(priority.map(a => a.id || a.name));
  const rest = apps.filter(a => !pIds.has(a.id || a.name)).slice(0, Math.max(0, 400 - priority.length));
  fs.writeFileSync(SEED_PATH, JSON.stringify([...priority, ...rest]));

  console.log(`ICONS_UPGRADED=${iconsUpgraded} TOTAL_REAL_ICONS=${totalRealIcons} SHOTS_ADDED=${shotsAdded} TOTAL_WITH_SHOTS=${totalWithShots} DESCS_FIXED=${descsFixed} EMPTY_DESCS=${emptyDescs} TOTAL=${apps.length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
