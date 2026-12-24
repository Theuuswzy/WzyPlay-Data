import fs from 'fs';
import path from 'path';

const ROOT = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data';
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site/data/apps.json');

const NEW_PORTS = [
  {
    id: 'port_scummvm',
    name: 'ScummVM',
    author: 'scummvm',
    packageName: 'org.scummvm.scummvm',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Motor clássico para rodar centenas de jogos de aventura point-and-click e RPGs retrô no Android com suporte a arquivos de dados.',
    repoUrl: 'https://github.com/scummvm/scummvm',
    stars: 7600,
    icon: 'https://raw.githubusercontent.com/scummvm/scummvm/master/icons/scummvm.svg',
    screenshots: [],
  },
  {
    id: 'port_ppsspp',
    name: 'PPSSPP',
    author: 'hrydgard',
    packageName: 'org.ppsspp.ppsspp',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'O emulador de PSP mais rápido e completo para Android, rodando jogos em alta resolução com suporte a controles e saves na nuvem.',
    repoUrl: 'https://github.com/hrydgard/ppsspp',
    stars: 12100,
    icon: 'https://raw.githubusercontent.com/hrydgard/ppsspp/master/android/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
  {
    id: 'port_dolphin',
    name: 'Dolphin Emulator',
    author: 'dolphin-emu',
    packageName: 'org.dolphinemu.dolphinemu',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Emulador open-source de GameCube e Wii para Android com suporte a Vulkan, texturas em HD e controles Bluetooth.',
    repoUrl: 'https://github.com/dolphin-emu/dolphin',
    stars: 13800,
    icon: 'https://raw.githubusercontent.com/dolphin-emu/dolphin/master/Source/Android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
  {
    id: 'port_flycast',
    name: 'Flycast',
    author: 'flyinghead',
    packageName: 'com.flycast.emulator',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Emulador open-source de Sega Dreamcast, Naomi e Atomiswave para Android com suporte a Vulkan e multiplayer online.',
    repoUrl: 'https://github.com/flyinghead/flycast',
    stars: 3400,
    icon: 'https://raw.githubusercontent.com/flyinghead/flycast/master/shell/android-studio/flycast/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
  {
    id: 'port_openttd',
    name: 'OpenTTD',
    author: 'OpenTTD',
    packageName: 'org.openttd.sdl',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Simulador clássico de império de transportes (trens, aviões, navios e caminhões) totalmente gratuito e open-source.',
    repoUrl: 'https://github.com/OpenTTD/OpenTTD',
    stars: 6800,
    icon: 'https://raw.githubusercontent.com/OpenTTD/OpenTTD/master/media/openttd.256.png',
    screenshots: [],
  },
  {
    id: 'port_vcmi',
    name: 'VCMI',
    author: 'vcmi',
    packageName: 'is.xyz.vcmi',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Engine open-source para jogar Heroes of Might and Magic III no Android com suporte a mods, HD e arquivos de dados.',
    repoUrl: 'https://github.com/vcmi/vcmi',
    stars: 4700,
    icon: 'https://raw.githubusercontent.com/vcmi/vcmi/develop/client/icons/vcmiclient.256x256.png',
    screenshots: [],
  },
  {
    id: 'port_julius',
    name: 'Julius (Caesar III)',
    author: 'bvschaik',
    packageName: 'com.github.bvschaik.julius',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Reimplementação open-source de Caesar III para Android com interface adaptada ao toque e suporte aos arquivos originais.',
    repoUrl: 'https://github.com/bvschaik/julius',
    stars: 3300,
    icon: 'https://raw.githubusercontent.com/bvschaik/julius/master/res/julius_256.png',
    screenshots: [],
  },
  {
    id: 'port_augustus',
    name: 'Augustus',
    author: 'Keriew',
    packageName: 'com.github.keriew.augustus',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Versão expandida de Caesar III com novos monumentos, mecânicas de construção e controles otimizados para celular.',
    repoUrl: 'https://github.com/Keriew/augustus',
    stars: 2100,
    icon: 'https://raw.githubusercontent.com/Keriew/augustus/master/res/augustus_256.png',
    screenshots: [],
  },
  {
    id: 'port_pinball',
    name: 'Space Cadet Pinball',
    author: 'fexed',
    packageName: 'com.fexed.spacecadetpinball',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Port nativo para Android do lendário 3D Pinball Space Cadet clássico do Windows, leve e com suporte a controles.',
    repoUrl: 'https://github.com/fexed/Pinball-on-Android',
    stars: 1650,
    icon: 'https://raw.githubusercontent.com/fexed/Pinball-on-Android/master/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
  {
    id: 'port_supertux',
    name: 'SuperTux',
    author: 'SuperTux',
    packageName: 'org.supertux.supertux2',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Jogo de plataforma 2D clássico de código aberto inspirado em Mario, 100% gratuito e pronto para jogar só com o APK.',
    repoUrl: 'https://github.com/SuperTux/supertux',
    stars: 2900,
    icon: 'https://raw.githubusercontent.com/SuperTux/supertux/master/data/images/engine/icons/supertux-256x256.png',
    screenshots: [],
  },
  {
    id: 'port_openxcom',
    name: 'OpenXcom',
    author: 'OpenXcom',
    packageName: 'org.openxcom.oxce',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Port open-source de estratégia tática clássico (UFO: Enemy Unknown) com suporte a mods completos e pacotes de dados.',
    repoUrl: 'https://github.com/OpenXcom/OpenXcom',
    stars: 2400,
    icon: 'https://raw.githubusercontent.com/OpenXcom/OpenXcom/master/res/linux/icons/openxcom_128x128.png',
    screenshots: [],
  },
  {
    id: 'port_corsixth',
    name: 'CorsixTH',
    author: 'CorsixTH',
    packageName: 'com.corsixth.corsixth',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Recriação open-source de Theme Hospital para Android com suporte a resoluções modernas e arquivos de dados originais.',
    repoUrl: 'https://github.com/CorsixTH/CorsixTH',
    stars: 3500,
    icon: 'https://raw.githubusercontent.com/CorsixTH/CorsixTH/master/CorsixTH/Original_Logo.svg',
    screenshots: [],
  },
  {
    id: 'port_retroarch',
    name: 'RetroArch',
    author: 'libretro',
    packageName: 'com.retroarch.aarch64',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Central completa de emulação multi-sistemas para Android com núcleos para dezenas de consoles clássicos e shaders.',
    repoUrl: 'https://github.com/libretro/RetroArch',
    stars: 11200,
    icon: 'https://raw.githubusercontent.com/libretro/RetroArch/master/pkg/android/phoenix/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
  {
    id: 'port_lemuroid',
    name: 'Lemuroid',
    author: 'Swordfish90',
    packageName: 'com.swordfish.lemuroid',
    category: 'Ports & Jogos',
    platform: 'Android',
    description: 'Emulador tudo-em-um super simples e moderno para Android (NES, SNES, GBA, DS, PS1, N64, PSP) sem configuração complicada.',
    repoUrl: 'https://github.com/Swordfish90/Lemuroid',
    stars: 4600,
    icon: 'https://raw.githubusercontent.com/Swordfish90/Lemuroid/master/retrograde-app-shared/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
];

async function headOk(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(4500) });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    return ct.startsWith('image/');
  } catch {
    return false;
  }
}

function isGenericAvatar(url) {
  if (!url) return true;
  return url.includes('avatars.githubusercontent.com') || !url.startsWith('http');
}

async function tryFindBetterIcon(app) {
  const pkg = (app.packageName || '').trim();
  const candidates = [];

  // 1. F-Droid & IzzyOnDroid official icon endpoints when packageName is known
  if (pkg && pkg.includes('.')) {
    candidates.push(`https://f-droid.org/repo/${pkg}/en-US/icon.png`);
    candidates.push(`https://f-droid.org/repo/icons-640/${pkg}.png`);
    candidates.push(`https://apt.izzysoft.de/fdroid/repo/icons-640/${pkg}.png`);
  }

  // 2. GitHub common icon paths if repoUrl is GitHub
  const m = (app.repoUrl || '').match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  if (m) {
    const owner = m[1];
    const repo = m[2].replace(/\.git$/, '');
    for (const branch of ['main', 'master']) {
      candidates.push(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/fastlane/metadata/android/en-US/images/icon.png`);
      candidates.push(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`);
      candidates.push(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png`);
      candidates.push(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/assets/icon.png`);
    }
  }

  for (const url of candidates) {
    if (await headOk(url)) return url;
  }
  return null;
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(APPS_PATH, 'utf8'));
  let apps = Array.isArray(raw) ? raw : (raw.apps || []);

  // 1. Add new Ports & Jogos (skip duplicates by id, repoUrl, or name)
  const existingKeys = new Set(apps.map(a => (a.repoUrl || a.name || '').toLowerCase()));
  let addedPorts = 0;
  for (const p of NEW_PORTS) {
    if (!existingKeys.has(p.repoUrl.toLowerCase()) && !existingKeys.has(p.name.toLowerCase())) {
      apps.unshift(p);
      existingKeys.add(p.repoUrl.toLowerCase());
      addedPorts++;
    }
  }

  // 2. Clean obviously broken/empty entries (no name or no repoUrl & no downloadUrl)
  const beforeClean = apps.length;
  apps = apps.filter(a => {
    const hasName = (a.name || '').trim().length > 0;
    const hasSource = ((a.repoUrl || '').startsWith('http') || (a.downloadUrl || '').startsWith('http'));
    const noForbidden = !/orion|rookieenough/i.test(`${a.name} ${a.repoUrl} ${a.author} ${a.id}`);
    return hasName && hasSource && noForbidden;
  });
  const removedDead = beforeClean - apps.length;

  // 3. Upgrade missing/avatar icons in parallel batches
  const needIcon = apps.filter(a => isGenericAvatar(a.icon));
  let upgradedIcons = 0;
  const CONCURRENCY = 20;
  for (let i = 0; i < needIcon.length; i += CONCURRENCY) {
    const batch = needIcon.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(async (app) => {
      const better = await tryFindBetterIcon(app);
      if (better) {
        app.icon = better;
        upgradedIcons++;
      }
    }));
  }

  const realIcons = apps.filter(a => !isGenericAvatar(a.icon)).length;
  const totalPorts = apps.filter(a => a.category === 'Ports & Jogos').length;
  const hasShots = apps.filter(a => Array.isArray(a.screenshots) && a.screenshots.length > 0).length;

  const out = Array.isArray(raw) ? apps : { ...raw, updatedAt: new Date().toISOString(), apps };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));

  console.log(`PORTS_ADDED=${addedPorts} TOTAL_PORTS=${totalPorts} REMOVED_DEAD=${removedDead} ICONS_UPGRADED=${upgradedIcons} REAL_ICONS=${realIcons} HAS_SHOTS=${hasShots} TOTAL=${apps.length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
