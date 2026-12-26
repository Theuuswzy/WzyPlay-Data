import fs from 'fs';
import path from 'path';

const ROOT = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data';
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site/data/apps.json');
const SEED_PATH = 'C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json';

const CURATED_V17 = [
  // 1. Morphe & ReVanced Official Open-Source Tools
  {
    id: 'morphe_manager',
    name: 'Morphe Manager',
    author: 'MorpheApp',
    packageName: 'app.morphe.manager',
    category: 'Utilitários',
    platform: 'Android',
    featured: true,
    description: 'Gerenciador e aplicador de patches oficial da Morphe para Android, open-source, moderno e rápido.',
    repoUrl: 'https://github.com/MorpheApp/morphe-manager',
    stars: 12037,
    icon: 'https://avatars.githubusercontent.com/u/197385159?v=4',
    screenshots: [],
  },
  {
    id: 'morphe_microg_re',
    name: 'MicroG-RE (Morphe)',
    author: 'MorpheApp',
    packageName: 'app.revanced.android.gms',
    category: 'Utilitários',
    platform: 'Android',
    description: 'Implementação open-source do GmsCore/MicroG mantida pela Morphe para login e notificações sem root.',
    repoUrl: 'https://github.com/MorpheApp/MicroG-RE',
    stars: 7504,
    icon: 'https://avatars.githubusercontent.com/u/197385159?v=4',
    screenshots: [],
  },
  {
    id: 'morphe_desktop',
    name: 'Morphe Desktop',
    author: 'MorpheApp',
    packageName: '',
    category: 'Utilitários',
    platform: 'PC',
    description: 'Ferramenta oficial da Morphe para PC (Windows, macOS e Linux) para aplicar patches em aplicativos Android.',
    repoUrl: 'https://github.com/MorpheApp/morphe-desktop',
    stars: 959,
    icon: 'https://avatars.githubusercontent.com/u/197385159?v=4',
    screenshots: [],
  },
  {
    id: 'revanced_manager_official',
    name: 'ReVanced Manager',
    author: 'ReVanced',
    packageName: 'app.revanced.manager.flutter',
    category: 'Utilitários',
    platform: 'Android',
    featured: true,
    description: 'Aplicativo oficial open-source do projeto ReVanced para selecionar e aplicar patches no Android.',
    repoUrl: 'https://github.com/ReVanced/revanced-manager',
    stars: 30558,
    icon: 'https://raw.githubusercontent.com/ReVanced/revanced-branding/main/assets/revanced-logo/revanced-logo.png',
    screenshots: [],
  },
  {
    id: 'revanced_gmscore',
    name: 'ReVanced GmsCore',
    author: 'ReVanced',
    packageName: 'app.revanced.android.gms',
    category: 'Utilitários',
    platform: 'Android',
    description: 'Serviços MicroG/GmsCore oficiais do ReVanced para rodar apps sem root com login e notificações.',
    repoUrl: 'https://github.com/ReVanced/GmsCore',
    stars: 4883,
    icon: 'https://raw.githubusercontent.com/ReVanced/revanced-branding/main/assets/revanced-logo/revanced-logo.png',
    screenshots: [],
  },
  {
    id: 'rvx_manager',
    name: 'RVX Manager',
    author: 'inotia00',
    packageName: 'app.rvx.manager.flutter',
    category: 'Utilitários',
    platform: 'Android',
    description: 'Fork estendido do ReVanced Manager com patches extras e opções avançadas de personalização.',
    repoUrl: 'https://github.com/inotia00/revanced-manager',
    stars: 3400,
    icon: 'https://raw.githubusercontent.com/inotia00/revanced-manager/main/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },

  // 2. Top Open-Source Individual Media, Video, Music & Social Clients (100% legal & ad-free)
  {
    id: 'client_newpipe',
    name: 'NewPipe',
    author: 'TeamNewPipe',
    packageName: 'org.schabi.newpipe',
    category: 'Mídia',
    platform: 'Android',
    featured: true,
    description: 'Cliente leve e open-source de YouTube sem anúncios, com reprodução em segundo plano, pop-up e download.',
    repoUrl: 'https://github.com/TeamNewPipe/NewPipe',
    stars: 34200,
    icon: 'https://raw.githubusercontent.com/TeamNewPipe/NewPipe/dev/fastlane/metadata/android/en-US/images/icon.png',
    screenshots: [],
  },
  {
    id: 'client_pipepipe',
    name: 'PipePipe',
    author: 'InfinityLoop1308',
    packageName: 'InfinityLoop1309.NewPipeEnhanced',
    category: 'Mídia',
    platform: 'Android',
    description: 'Cliente avançado baseado no NewPipe com SponsorBlock, Return YouTube Dislike, BiliBili e NicoNico.',
    repoUrl: 'https://github.com/InfinityLoop1308/PipePipe',
    stars: 3100,
    icon: 'https://raw.githubusercontent.com/InfinityLoop1308/PipePipe/dev/fastlane/metadata/android/en-US/images/icon.png',
    screenshots: [],
  },
  {
    id: 'client_libretube',
    name: 'LibreTube',
    author: 'libre-tube',
    packageName: 'com.github.libretube',
    category: 'Mídia',
    platform: 'Android',
    description: 'Cliente moderno em Material You para YouTube focado em privacidade, com SponsorBlock e playlists.',
    repoUrl: 'https://github.com/libre-tube/LibreTube',
    stars: 10200,
    icon: 'https://raw.githubusercontent.com/libre-tube/LibreTube/master/fastlane/metadata/android/en-US/images/icon.png',
    screenshots: [],
  },
  {
    id: 'client_tubular',
    name: 'Tubular',
    author: 'polymorphicshade',
    packageName: 'org.polymorphicshade.tubular',
    category: 'Mídia',
    platform: 'Android',
    description: 'Fork do NewPipe com SponsorBlock e Return YouTube Dislike integrados nativamente, leve e sem anúncios.',
    repoUrl: 'https://github.com/polymorphicshade/Tubular',
    stars: 2900,
    icon: 'https://raw.githubusercontent.com/polymorphicshade/Tubular/master/fastlane/metadata/android/en-US/images/icon.png',
    screenshots: [],
  },
  {
    id: 'client_grayjay',
    name: 'Grayjay',
    author: 'futo-org',
    packageName: 'com.futo.platformplayer',
    category: 'Mídia',
    platform: 'Android',
    description: 'Reprodutor universal da FUTO que reúne criadores do YouTube, Twitch, Kick, Rumble e Spotify em um só app.',
    repoUrl: 'https://github.com/futo-org/grayjay-android',
    stars: 4100,
    icon: 'https://raw.githubusercontent.com/futo-org/grayjay-android/master/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
  {
    id: 'client_metrolist',
    name: 'Metrolist',
    author: 'mostafaalagamy',
    packageName: 'com.metrolist.music',
    category: 'Mídia',
    platform: 'Android',
    featured: true,
    description: 'Cliente de YouTube Music em Material 3 sem anúncios, com letras sincronizadas, download offline e sincronização.',
    repoUrl: 'https://github.com/mostafaalagamy/Metrolist',
    stars: 4200,
    icon: 'https://raw.githubusercontent.com/mostafaalagamy/Metrolist/main/fastlane/metadata/android/en-US/images/icon.png',
    screenshots: [],
  },
  {
    id: 'client_outertune',
    name: 'OuterTune',
    author: 'OuterTune',
    packageName: 'com.dd3boh.outertune',
    category: 'Mídia',
    platform: 'Android',
    description: 'Player de música Material 3 que combina biblioteca local do celular com streaming do YouTube Music sem anúncios.',
    repoUrl: 'https://github.com/OuterTune/OuterTune',
    stars: 3900,
    icon: 'https://raw.githubusercontent.com/OuterTune/OuterTune/dev/fastlane/metadata/android/en-US/images/icon.png',
    screenshots: [],
  },
  {
    id: 'client_simpmusic',
    name: 'SimpMusic',
    author: 'maxrave-dev',
    packageName: 'com.maxrave.simpmusic',
    category: 'Mídia',
    platform: 'Android',
    description: 'App de música gratuito com interface inspirada no Spotify, usando YouTube Music, letras e SponsorBlock.',
    repoUrl: 'https://github.com/maxrave-dev/SimpMusic',
    stars: 4800,
    icon: 'https://raw.githubusercontent.com/maxrave-dev/SimpMusic/dev/fastlane/metadata/android/en-US/images/icon.png',
    screenshots: [],
  },
  {
    id: 'client_spotube',
    name: 'Spotube',
    author: 'KRTirtho',
    packageName: 'oss.krtirtho.spotube',
    category: 'Mídia',
    platform: 'Android',
    description: 'Cliente open-source de música que usa playlists do Spotify com streaming gratuito, sem anúncios e leve.',
    repoUrl: 'https://github.com/KRTirtho/spotube',
    stars: 39500,
    icon: 'https://raw.githubusercontent.com/KRTirtho/spotube/main/assets/spotube-logo.png',
    screenshots: [],
  },
  {
    id: 'client_harmony_music',
    name: 'Harmony Music',
    author: 'anandnet',
    packageName: 'com.anandnet.harmonymusic',
    category: 'Mídia',
    platform: 'Android',
    description: 'Reprodutor de música open-source multiplataforma rápido, com cache offline, playlists e zero anúncios.',
    repoUrl: 'https://github.com/anandnet/Harmony-Music',
    stars: 3600,
    icon: 'https://raw.githubusercontent.com/anandnet/Harmony-Music/main/assets/icons/icon.png',
    screenshots: [],
  },
  {
    id: 'client_smarttube',
    name: 'SmartTube',
    author: 'yuliskov',
    packageName: 'com.teamsmart.videomanager.tv',
    category: 'Mídia',
    platform: 'TV',
    description: 'O melhor cliente open-source de YouTube para Android TV e TV Box: sem anúncios, SponsorBlock e 4K HDR.',
    repoUrl: 'https://github.com/yuliskov/SmartTube',
    stars: 22400,
    icon: 'https://raw.githubusercontent.com/yuliskov/SmartTube/master/smarttubetv/src/main/res/mipmap-xxxhdpi/app_icon.png',
    screenshots: [],
  },
  {
    id: 'client_mihon',
    name: 'Mihon',
    author: 'mihonapp',
    packageName: 'app.mihon',
    category: 'Leitura',
    platform: 'Android',
    description: 'Leitor open-source completo para mangás, HQs e webtoons com suporte a extensões, leitura offline e rastreamento.',
    repoUrl: 'https://github.com/mihonapp/mihon',
    stars: 13500,
    icon: 'https://raw.githubusercontent.com/mihonapp/mihon/main/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
  {
    id: 'client_cloudstream',
    name: 'CloudStream',
    author: 'recloudstream',
    packageName: 'com.lagradost.cloudstream3',
    category: 'Mídia',
    platform: 'Android',
    description: 'Reprodutor open-source de vídeo e streaming para Android e Android TV com suporte a extensões e legendas.',
    repoUrl: 'https://github.com/recloudstream/cloudstream',
    stars: 7600,
    icon: 'https://raw.githubusercontent.com/recloudstream/cloudstream/master/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    screenshots: [],
  },
];

async function headOk(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(4500) });
    if (!res.ok) return false;
    return (res.headers.get('content-type') || '').toLowerCase().startsWith('image/');
  } catch {
    return false;
  }
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(APPS_PATH, 'utf8'));
  const apps = Array.isArray(raw) ? raw : (raw.apps || []);

  const byRepo = new Map();
  apps.forEach((a, idx) => {
    if (a.repoUrl) byRepo.set(a.repoUrl.toLowerCase().replace(/\/$/, ''), idx);
  });

  let added = 0;
  let updated = 0;

  for (const item of CURATED_V17) {
    const key = item.repoUrl.toLowerCase().replace(/\/$/, '');
    // Verify icon if possible
    if (item.icon && !(await headOk(item.icon))) {
      item.icon = `https://github.com/${item.author}.png?size=200`;
    }
    if (byRepo.has(key)) {
      const idx = byRepo.get(key);
      apps[idx] = {
        ...apps[idx],
        name: item.name,
        description: item.description,
        packageName: item.packageName || apps[idx].packageName || '',
        platform: item.platform || apps[idx].platform || 'Android',
        icon: item.icon || apps[idx].icon,
        stars: Math.max(Number(apps[idx].stars || 0), item.stars),
      };
      updated++;
    } else {
      apps.unshift(item);
      byRepo.set(key, 0);
      added++;
    }
  }

  const out = Array.isArray(raw) ? apps : { ...raw, updatedAt: new Date().toISOString(), apps };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));

  // Update offline seed with Ports + Morphe/ReVanced + Media clients at the top
  const priority = apps.filter(a =>
    a.category === 'Ports & Jogos' ||
    /morphe|revanced|gmscore|microg|newpipe|pipepipe|libretube|tubular|metrolist|outertune|simpmusic|spotube|smarttube|mihon|cloudstream/i.test(a.name || '')
  );
  const priorityIds = new Set(priority.map(a => a.id || a.name));
  const rest = apps.filter(a => !priorityIds.has(a.id || a.name)).slice(0, Math.max(0, 400 - priority.length));
  fs.writeFileSync(SEED_PATH, JSON.stringify([...priority, ...rest]));

  console.log(`ADDED=${added} UPDATED=${updated} TOTAL=${apps.length} SEED=${priority.length + rest.length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
