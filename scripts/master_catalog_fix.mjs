import fs from 'fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site', 'data', 'apps.json');
// Optional cross-repository seed output. Configure this only in environments
// where the Android repository is checked out and writable.
const SEED_PATH = process.env.WZYPLAY_SEED_PATH || '';

const PT_REGEX = /[áàâãéêíóôõúç]|\b(para|aplicativo|código|aberto|grátis|gratuito|leitor|reprodutor|gerenciador|navegador|ferramenta|privacidade|rápido|simples|seguro|permite|suporte|sem anúncios|oficial|versão|sistema|arquivos|música|vídeo|jogos|portátil)\b/i;

const CURATED_MUST_HAVE = [
  // Morphe & ReVanced & MicroG
  { id: 'morphe_manager', name: 'Morphe Manager', author: 'MorpheApp', packageName: 'app.morphe.manager', category: 'Apps modificados', platform: 'Android', featured: true, description: 'Gerenciador e aplicador de patches oficial da Morphe para Android, open-source, moderno e rápido.', repoUrl: 'https://github.com/MorpheApp/morphe-manager', githubRepo: 'MorpheApp/morphe-manager', stars: 12037, icon: 'https://avatars.githubusercontent.com/u/197385159?v=4', screenshots: [] },
  { id: 'morphe_microg', name: 'Morphe MicroG', author: 'MorpheApp', packageName: '', category: 'Apps modificados', platform: 'Android', description: 'Fork oficial do GmsCore para executar aplicativos modificados pelo ecossistema Morphe.', repoUrl: 'https://github.com/MorpheApp/morphe-microg', githubRepo: 'MorpheApp/morphe-microg', stars: 0, icon: 'https://avatars.githubusercontent.com/u/246280111?v=4', screenshots: [] },
  { id: 'morphe_desktop', name: 'Morphe Desktop', author: 'MorpheApp', packageName: '', category: 'Utilitários', platform: 'PC', description: 'Ferramenta oficial da Morphe para PC (Windows, macOS e Linux) para aplicar patches em apps Android.', repoUrl: 'https://github.com/MorpheApp/morphe-desktop', githubRepo: 'MorpheApp/morphe-desktop', stars: 959, icon: 'https://avatars.githubusercontent.com/u/197385159?v=4', screenshots: [] },
  { id: 'revanced_manager_official', name: 'ReVanced Manager', author: 'ReVanced', packageName: 'app.revanced.manager.flutter', category: 'Apps modificados', platform: 'Android', featured: true, description: 'Aplicativo oficial open-source do projeto ReVanced para selecionar e aplicar patches no Android.', repoUrl: 'https://github.com/ReVanced/revanced-manager', githubRepo: 'ReVanced/revanced-manager', stars: 30558, icon: 'https://raw.githubusercontent.com/ReVanced/revanced-branding/main/assets/revanced-logo/revanced-logo.png', screenshots: [] },
  { id: 'revanced_gmscore', name: 'ReVanced GmsCore', author: 'ReVanced', packageName: 'app.revanced.android.gms', category: 'Apps modificados', platform: 'Android', description: 'Serviços MicroG/GmsCore oficiais do ReVanced para rodar apps sem root com login e notificações.', repoUrl: 'https://github.com/ReVanced/GmsCore', githubRepo: 'ReVanced/GmsCore', stars: 4883, icon: 'https://raw.githubusercontent.com/ReVanced/revanced-branding/main/assets/revanced-logo/revanced-logo.png', screenshots: [] },
  { id: 'rvx_manager', name: 'RVX Manager', author: 'inotia00', packageName: 'app.rvx.manager.flutter', category: 'Apps modificados', platform: 'Android', description: 'Fork estendido do ReVanced Manager com patches extras e opções avançadas de personalização.', repoUrl: 'https://github.com/inotia00/revanced-manager', githubRepo: 'inotia00/revanced-manager', stars: 3400, icon: 'https://raw.githubusercontent.com/inotia00/revanced-manager/main/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', screenshots: [] },
  { id: 'frost_facebook', name: 'Frost para Facebook', author: 'AllanWang', packageName: 'com.pitchedapps.frost', category: 'Redes sociais', platform: 'Android', description: 'Cliente open-source alternativo para Facebook, com interface móvel própria e recursos de privacidade; não é um APK oficial do Facebook modificado.', repoUrl: 'https://github.com/AllanWang/Frost-for-Facebook', githubRepo: 'AllanWang/Frost-for-Facebook', stars: 0, icon: 'https://avatars.githubusercontent.com/u/1919702?v=4', screenshots: [] },
  { id: 'slimsocial_facebook', name: 'SlimSocial para Facebook', author: 'rignaneseleo', packageName: 'it.rignanese.leo.slimfacebook', category: 'Redes sociais', platform: 'Android', description: 'Cliente leve e open-source que acessa o Facebook pela interface móvel, com foco em simplicidade e menor consumo.', repoUrl: 'https://github.com/rignaneseleo/SlimSocial-for-Facebook', githubRepo: 'rignaneseleo/SlimSocial-for-Facebook', stars: 0, icon: '', screenshots: [] },

  // Power Users
  { id: 'pu_shizuku', name: 'Shizuku', author: 'RikkaApps', packageName: 'moe.shizuku.privileged.api', category: 'Utilitários', platform: 'Android', featured: true, description: 'Libera APIs avançadas do sistema Android sem precisar de root via Depuração Wi-Fi ou ADB.', repoUrl: 'https://github.com/RikkaApps/Shizuku', githubRepo: 'RikkaApps/Shizuku', stars: 15800 },
  { id: 'pu_lspatch', name: 'LSPatch', author: 'JingMatrix', packageName: 'org.lsposed.lspatch', category: 'Utilitários', platform: 'Android', description: 'Framework open-source que permite aplicar módulos Xposed em APKs sem precisar de root.', repoUrl: 'https://github.com/JingMatrix/LSPatch', githubRepo: 'JingMatrix/LSPatch', stars: 4900 },
  { id: 'pu_canta', name: 'Canta', author: 'samolego', packageName: 'org.samo_lego.canta', category: 'Utilitários', platform: 'Android', description: 'Desinstala bloatware e apps de fábrica do celular sem root usando Shizuku, com lista segura.', repoUrl: 'https://github.com/samolego/Canta', githubRepo: 'samolego/Canta', stars: 4200 },
  { id: 'pu_hail', name: 'Hail', author: 'aistra0528', packageName: 'com.aistra.hail', category: 'Utilitários', platform: 'Android', description: 'Congela aplicativos que drenam bateria em segundo plano usando Shizuku, Dhizuku ou Root.', repoUrl: 'https://github.com/aistra0528/Hail', githubRepo: 'aistra0528/Hail', stars: 4600 },
  { id: 'pu_appmanager', name: 'AppManager', author: 'MuntashirAkon', packageName: 'io.github.muntashirakon.AppManager', category: 'Privacidade', platform: 'Android', description: 'Gerenciador completo de pacotes, permissões, bloqueio de rastreadores e backup de APKs.', repoUrl: 'https://github.com/MuntashirAkon/AppManager', githubRepo: 'MuntashirAkon/AppManager', stars: 6500 },
  { id: 'pu_installerx', name: 'InstallerX Revived', author: 'wxxsfxyzm', packageName: 'com.rosan.installer.x.revived', category: 'Utilitários', platform: 'Android', description: 'Instalador moderno e ultrarrápido de APKs e pacotes split (.apks/.xapk) com suporte a Shizuku.', repoUrl: 'https://github.com/wxxsfxyzm/InstallerX-Revived', githubRepo: 'wxxsfxyzm/InstallerX-Revived', stars: 2600 },
  { id: 'pu_sdmaidse', name: 'SD Maid SE', author: 'd4rken-org', packageName: 'eu.darken.sdmse', category: 'Utilitários', platform: 'Android', description: 'Limpeza profunda open-source de sobras de apps, caches e arquivos duplicados no Android.', repoUrl: 'https://github.com/d4rken-org/sdmaid-se', githubRepo: 'd4rken-org/sdmaid-se', stars: 4700 },
  { id: 'pu_rethinkdns', name: 'RethinkDNS', author: 'celzero', packageName: 'com.celzero.bravedns', category: 'Privacidade', platform: 'Android', featured: true, description: 'Firewall + bloqueador de anúncios + DNS criptografado e WireGuard para Android sem root.', repoUrl: 'https://github.com/celzero/rethink-app', githubRepo: 'celzero/rethink-app', stars: 4100 },
  { id: 'pu_adaway', name: 'AdAway', author: 'AdAway', packageName: 'org.adaway', category: 'Privacidade', platform: 'Android', description: 'Bloqueador de anúncios open-source clássico usando hosts (Root) ou VPN local (sem Root).', repoUrl: 'https://github.com/AdAway/AdAway', githubRepo: 'AdAway/AdAway', stars: 6800 },
  { id: 'pu_netguard', name: 'NetGuard', author: 'M66B', packageName: 'eu.faircode.netguard', category: 'Privacidade', platform: 'Android', description: 'Firewall simples sem root para bloquear acesso à internet por aplicativo no Wi-Fi ou 4G/5G.', repoUrl: 'https://github.com/M66B/NetGuard', githubRepo: 'M66B/NetGuard', stars: 7100 },
  { id: 'pu_seal', name: 'Seal', author: 'JunkFood02', packageName: 'com.junkfood.seal', category: 'Mídia', platform: 'Android', featured: true, description: 'Baixe vídeos e áudios em alta qualidade de mais de 1.000 sites com yt-dlp e Material You.', repoUrl: 'https://github.com/JunkFood02/Seal', githubRepo: 'JunkFood02/Seal', stars: 20500 },
  { id: 'pu_ytdlnis', name: 'YTDLnis', author: 'deniscerri', packageName: 'com.deniscerri.ytdl', category: 'Mídia', platform: 'Android', description: 'Downloader completo de vídeos, playlists e músicas com fila, corte de trechos e legendas.', repoUrl: 'https://github.com/deniscerri/ytdlnis', githubRepo: 'deniscerri/ytdlnis', stars: 6200 },
  { id: 'pu_localsend', name: 'LocalSend', author: 'localsend', packageName: 'org.localsend.localsend_app', category: 'Utilitários', platform: 'Android', featured: true, description: 'Envie arquivos, fotos e textos pela rede local tipo AirDrop entre Android, Windows, Mac e iOS.', repoUrl: 'https://github.com/localsend/localsend', githubRepo: 'localsend/localsend', stars: 61000 },
  { id: 'pu_termux', name: 'Termux', author: 'termux', packageName: 'com.termux', category: 'Dev', platform: 'Android', description: 'Terminal Linux completo no Android com pacotes apt, Python, Node.js, Git e SSH sem root.', repoUrl: 'https://github.com/termux/termux-app', githubRepo: 'termux/termux-app', stars: 41000 },
  { id: 'pu_aurorastore', name: 'Aurora Store', author: 'whyorean', packageName: 'com.aurora.store', category: 'Utilitários', platform: 'Android', description: 'Cliente open-source alternativo para baixar e atualizar apps da Play Store sem conta Google.', repoUrl: 'https://github.com/whyorean/AuroraStore', githubRepo: 'whyorean/AuroraStore', stars: 4500 },
  { id: 'pu_breezyweather', name: 'Breezy Weather', author: 'breezy-weather', packageName: 'org.breezyweather', category: 'Utilitários', platform: 'Android', description: 'App de previsão do tempo open-source em Material You com gráficos, alertas e widgets.', repoUrl: 'https://github.com/breezy-weather/breezy-weather', githubRepo: 'breezy-weather/breezy-weather', stars: 6900 },

  // Top Free Media/Streaming Clients
  { id: 'client_newpipe', name: 'NewPipe', author: 'TeamNewPipe', packageName: 'org.schabi.newpipe', category: 'Mídia', platform: 'Android', featured: true, description: 'Cliente leve e open-source de YouTube sem anúncios, com reprodução em segundo plano e download.', repoUrl: 'https://github.com/TeamNewPipe/NewPipe', githubRepo: 'TeamNewPipe/NewPipe', stars: 34200 },
  { id: 'client_pipepipe', name: 'PipePipe', author: 'InfinityLoop1308', packageName: 'InfinityLoop1309.NewPipeEnhanced', category: 'Mídia', platform: 'Android', description: 'Cliente avançado baseado no NewPipe com SponsorBlock, Return YouTube Dislike e BiliBili.', repoUrl: 'https://github.com/InfinityLoop1308/PipePipe', githubRepo: 'InfinityLoop1308/PipePipe', stars: 3100 },
  { id: 'client_libretube', name: 'LibreTube', author: 'libre-tube', packageName: 'com.github.libretube', category: 'Mídia', platform: 'Android', description: 'Cliente moderno em Material You para YouTube focado em privacidade, com SponsorBlock.', repoUrl: 'https://github.com/libre-tube/LibreTube', githubRepo: 'libre-tube/LibreTube', stars: 10200 },
  { id: 'client_tubular', name: 'Tubular', author: 'polymorphicshade', packageName: 'org.polymorphicshade.tubular', category: 'Mídia', platform: 'Android', description: 'Fork do NewPipe com SponsorBlock e Return YouTube Dislike integrados, leve e sem anúncios.', repoUrl: 'https://github.com/polymorphicshade/Tubular', githubRepo: 'polymorphicshade/Tubular', stars: 2900 },
  { id: 'client_grayjay', name: 'Grayjay', author: 'futo-org', packageName: 'com.futo.platformplayer', category: 'Mídia', platform: 'Android', description: 'Reprodutor universal da FUTO que reúne criadores do YouTube, Twitch, Kick e Spotify em um só app.', repoUrl: 'https://github.com/futo-org/grayjay-android', githubRepo: 'futo-org/grayjay-android', stars: 4100 },
  { id: 'client_metrolist', name: 'Metrolist', author: 'mostafaalagamy', packageName: 'com.metrolist.music', category: 'Mídia', platform: 'Android', featured: true, description: 'Cliente de YouTube Music em Material 3 sem anúncios, com letras sincronizadas e download offline.', repoUrl: 'https://github.com/mostafaalagamy/Metrolist', githubRepo: 'mostafaalagamy/Metrolist', stars: 4200 },
  { id: 'client_outertune', name: 'OuterTune', author: 'OuterTune', packageName: 'com.dd3boh.outertune', category: 'Mídia', platform: 'Android', description: 'Player de música Material 3 que combina biblioteca local com YouTube Music sem anúncios.', repoUrl: 'https://github.com/OuterTune/OuterTune', githubRepo: 'OuterTune/OuterTune', stars: 3900 },
  { id: 'client_simpmusic', name: 'SimpMusic', author: 'maxrave-dev', packageName: 'com.maxrave.simpmusic', category: 'Mídia', platform: 'Android', description: 'App de música gratuito com visual estilo Spotify, usando YouTube Music, letras e SponsorBlock.', repoUrl: 'https://github.com/maxrave-dev/SimpMusic', githubRepo: 'maxrave-dev/SimpMusic', stars: 4800 },
  { id: 'client_spotube', name: 'Spotube', author: 'KRTirtho', packageName: 'oss.krtirtho.spotube', category: 'Mídia', platform: 'Android', description: 'Cliente open-source de música usando playlists do Spotify com streaming gratuito e sem anúncios.', repoUrl: 'https://github.com/KRTirtho/spotube', githubRepo: 'KRTirtho/spotube', stars: 39500 },
  { id: 'client_smarttube', name: 'SmartTube', author: 'yuliskov', packageName: 'com.teamsmart.videomanager.tv', category: 'Mídia', platform: 'TV', description: 'Cliente open-source de YouTube para Android TV e TV Box: sem anúncios, SponsorBlock e 4K HDR.', repoUrl: 'https://github.com/yuliskov/SmartTube', githubRepo: 'yuliskov/SmartTube', stars: 22400 },
  { id: 'client_mihon', name: 'Mihon', author: 'mihonapp', packageName: 'app.mihon', category: 'Leitura', platform: 'Android', description: 'Leitor open-source completo para mangás, HQs e webtoons com extensões e leitura offline.', repoUrl: 'https://github.com/mihonapp/mihon', githubRepo: 'mihonapp/mihon', stars: 13500 },
  { id: 'client_cloudstream', name: 'CloudStream', author: 'recloudstream', packageName: 'com.lagradost.cloudstream3', category: 'Mídia', platform: 'Android', description: 'Reprodutor open-source de vídeo e streaming para Android e TV com extensões e legendas.', repoUrl: 'https://github.com/recloudstream/cloudstream', githubRepo: 'recloudstream/cloudstream', stars: 7600 },
];

function pickLocalized(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj['pt-BR'] || obj['pt'] || obj['en-US'] || obj['en'] || Object.values(obj)[0] || '';
}

function mapFdroidCategory(cats) {
  const c = (cats || []).join(' ').toLowerCase();
  if (/game/.test(c)) return 'Ports & Jogos';
  if (/multimedia|audio|video|music/.test(c)) return 'Mídia';
  if (/security|privacy/.test(c)) return 'Privacidade';
  if (/internet|connectivity|navigation|phone/.test(c)) return 'Internet';
  if (/reading|writing|science|education/.test(c)) return 'Leitura';
  if (/development/.test(c)) return 'Dev';
  return 'Utilitários';
}

function normRepo(url) {
  return (url || '').toLowerCase().replace(/\.git$/, '').replace(/\/$/, '').replace(/^http:/, 'https:');
}

function normName(s) {
  return (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

async function fetchIndexV2(baseUrl) {
  console.log('Fetching index:', baseUrl);
  const res = await fetch(`${baseUrl}/index-v2.json`, {
    headers: { 'User-Agent': 'WzyPlay-Catalog/1.7' },
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${baseUrl}`);
  const data = await res.json();
  const pkgs = data.packages || {};
  const entries = [];
  for (const [pkgName, pkgObj] of Object.entries(pkgs)) {
    const meta = pkgObj.metadata || {};
    const versions = Object.values(pkgObj.versions || {});
    if (versions.length === 0) continue;
    versions.sort((a, b) => (b.manifest?.versionCode || 0) - (a.manifest?.versionCode || 0));
    const latest = versions[0];
    const filePath = latest.file?.name || '';
    if (!filePath) continue;

    const name = pickLocalized(meta.name) || pkgName;
    const summary = pickLocalized(meta.summary) || pickLocalized(meta.description) || '';
    const iconObj = pickLocalized(meta.icon);
    const iconPath = typeof iconObj === 'string' ? iconObj : iconObj?.name;
    const iconUrl = iconPath ? `${baseUrl}${iconPath.startsWith('/') ? '' : '/'}${iconPath}` : '';

    const shotList = [];
    const phoneShots = meta.screenshots?.phone;
    if (phoneShots) {
      const arr = phoneShots['pt-BR'] || phoneShots['en-US'] || Object.values(phoneShots)[0] || [];
      for (const s of arr.slice(0, 6)) {
        const sp = typeof s === 'string' ? s : s?.name;
        if (sp) shotList.push(`${baseUrl}${sp.startsWith('/') ? '' : '/'}${sp}`);
      }
    }

    const repoUrl = meta.sourceCode || meta.webSite || '';
    if (/orion|rookieenough/i.test(`${name} ${pkgName} ${repoUrl}`)) continue;

    entries.push({
      packageName: pkgName,
      name,
      author: meta.authorName || pkgName.split('.')[1] || 'Open Source',
      category: mapFdroidCategory(meta.categories),
      platform: 'Android',
      description: summary.replace(/\s+/g, ' ').trim().slice(0, 320),
      repoUrl,
      downloadUrl: `${baseUrl}${filePath.startsWith('/') ? '' : '/'}${filePath}`,
      version: latest.manifest?.versionName || 'latest',
      sizeBytes: latest.file?.size || 0,
      lastUpdated: meta.lastUpdated || 0,
      icon: iconUrl,
      screenshots: shotList,
    });
  }
  return entries;
}

async function translateBatchPtBr(items) {
  let done = 0;
  const CONCURRENCY = 16;
  for (let i = 0; i < items.length; i += CONCURRENCY) {
    const batch = items.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(async (app) => {
      const txt = (app.description || '').trim();
      if (!txt || PT_REGEX.test(txt)) return;
      try {
        const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt&dt=t&q=' + encodeURIComponent(txt.slice(0, 400));
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(5000) });
        if (!res.ok) return;
        const d = await res.json();
        const tr = (d[0] || []).map(c => c[0] || '').join('').trim();
        if (tr) { app.description = tr; done++; }
      } catch {}
    }));
  }
  return done;
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(APPS_PATH, 'utf8'));
  let apps = Array.isArray(raw) ? raw : (raw.apps || []);

  // 1. Fetch IzzyOnDroid + F-Droid official index-v2.json
  const [izzyEntries, fdroidEntries] = await Promise.all([
    fetchIndexV2('https://apt.izzysoft.de/fdroid/repo').catch(e => { console.error('Izzy err:', e.message); return []; }),
    fetchIndexV2('https://f-droid.org/repo').catch(e => { console.error('FDroid err:', e.message); return []; }),
  ]);
  console.log(`INDEXES_LOADED izzy=${izzyEntries.length} fdroid=${fdroidEntries.length}`);

  const allIdx = [...izzyEntries, ...fdroidEntries];
  const byPkg = new Map();
  const byRepo = new Map();
  const byName = new Map();
  for (const e of allIdx) {
    if (e.packageName && !byPkg.has(e.packageName)) byPkg.set(e.packageName, e);
    const nr = normRepo(e.repoUrl);
    if (nr && nr.includes('github.com') && !byRepo.has(nr)) byRepo.set(nr, e);
    const nn = normName(e.name);
    if (nn.length >= 4 && !byName.has(nn)) byName.set(nn, e);
  }

  // 2. Clean ALL fake OpenGraph screenshots & fix mismatched icons on existing apps
  let ogRemoved = 0;
  let iconsFixed = 0;
  let shotsFixed = 0;

  for (const app of apps) {
    // Strip fake OpenGraph repo cards from screenshots
    if (Array.isArray(app.screenshots)) {
      const before = app.screenshots.length;
      app.screenshots = app.screenshots.filter(u => u && !u.includes('opengraph.githubassets.com'));
      if (app.screenshots.length < before) ogRemoved++;
    } else {
      app.screenshots = [];
    }

    // Check if icon points to a completely different GitHub repo (e.g. spotube icon on ReVanced Manager!)
    const appSlug = (app.repoUrl || '').match(/github\.com\/([^/]+\/[^/#?]+)/i)?.[1]?.toLowerCase();
    const iconSlug = (app.icon || '').match(/raw\.githubusercontent\.com\/([^/]+\/[^/#?]+)/i)?.[1]?.toLowerCase();
    const iconIsWrongRepo = appSlug && iconSlug && appSlug !== iconSlug && !iconSlug.includes('branding');
    const iconIsGeneric = !app.icon || app.icon.includes('avatars.githubusercontent.com') || app.icon.includes('.png?size=') || iconIsWrongRepo;

    const match = (app.packageName && byPkg.get(app.packageName)) ||
      (app.repoUrl && byRepo.get(normRepo(app.repoUrl))) ||
      byName.get(normName(app.name));

    if (match) {
      if (iconIsGeneric && match.icon) {
        app.icon = match.icon;
        iconsFixed++;
      }
      if (app.screenshots.length === 0 && match.screenshots.length > 0) {
        app.screenshots = match.screenshots;
        shotsFixed++;
      }
      if (!app.packageName && match.packageName) app.packageName = match.packageName;
      if (!app.downloadUrl && match.downloadUrl) app.downloadUrl = match.downloadUrl;
    } else if (iconIsWrongRepo) {
      app.icon = '';
      iconsFixed++;
    }
  }

  // 3. Upsert ALL curated must-have apps (Morphe, ReVanced, Power Users, Media Clients)
  const existingRepoMap = new Map();
  apps.forEach((a, idx) => {
    const k = normRepo(a.repoUrl);
    if (k) existingRepoMap.set(k, idx);
  });

  let curatedAdded = 0;
  for (const item of CURATED_MUST_HAVE) {
    const match = (item.packageName && byPkg.get(item.packageName)) || byRepo.get(normRepo(item.repoUrl));
    const enriched = {
      ...item,
      icon: item.icon || match?.icon || '',
      screenshots: (match?.screenshots?.length ? match.screenshots : item.screenshots) || [],
      downloadUrl: match?.downloadUrl || item.downloadUrl || '',
      version: match?.version || item.version || '',
      sizeBytes: match?.sizeBytes || item.sizeBytes || 0,
    };
    const key = normRepo(item.repoUrl);
    if (existingRepoMap.has(key)) {
      const idx = existingRepoMap.get(key);
      apps[idx] = {
        ...apps[idx],
        name: enriched.name,
        description: enriched.description,
        packageName: enriched.packageName || apps[idx].packageName || '',
        icon: enriched.icon || apps[idx].icon,
        screenshots: enriched.screenshots.length ? enriched.screenshots : (apps[idx].screenshots || []),
        downloadUrl: enriched.downloadUrl || apps[idx].downloadUrl || '',
        stars: Math.max(Number(apps[idx].stars || 0), enriched.stars || 0),
      };
    } else {
      apps.unshift(enriched);
      existingRepoMap.set(key, 0);
      curatedAdded++;
    }
  }

  // 4. Add 600+ TOP REAL Android apps from IzzyOnDroid & F-Droid that HAVE REAL ICON + REAL SCREENSHOTS + REAL APK!
  const seenPkgs = new Set(apps.map(a => (a.packageName || '').toLowerCase()).filter(Boolean));
  const seenRepos = new Set(apps.map(a => normRepo(a.repoUrl)).filter(Boolean));
  const seenNames = new Set(apps.map(a => normName(a.name)).filter(Boolean));

  const freshPool = allIdx
    .filter(e => e.icon && e.screenshots.length >= 2 && e.description.length >= 15)
    .sort((a, b) => (b.lastUpdated || 0) - (a.lastUpdated || 0));

  const newFromRepos = [];
  for (const e of freshPool) {
    if (newFromRepos.length >= 650) break;
    const pk = e.packageName.toLowerCase();
    const rp = normRepo(e.repoUrl);
    const nm = normName(e.name);
    if (seenPkgs.has(pk) || (rp && seenRepos.has(rp)) || seenNames.has(nm)) continue;
    seenPkgs.add(pk);
    if (rp) seenRepos.add(rp);
    seenNames.add(nm);
    newFromRepos.push({
      id: `fd_${pk.replace(/[^a-z0-9]/g, '_')}`,
      name: e.name,
      author: e.author,
      packageName: e.packageName,
      category: e.category,
      platform: 'Android',
      description: e.description,
      repoUrl: e.repoUrl || `https://f-droid.org/packages/${e.packageName}/`,
      downloadUrl: e.downloadUrl,
      version: e.version,
      sizeBytes: e.sizeBytes,
      stars: 0,
      icon: e.icon,
      screenshots: e.screenshots,
    });
  }

  // Translate the newly added apps' descriptions to PT-BR
  const translatedNew = await translateBatchPtBr(newFromRepos);
  apps = [...apps, ...newFromRepos];

  // Final audit: exclude legacy branding and remove duplicate app records.
  apps = apps.filter(a => !/orion|rookieenough/i.test(`${a.name} ${a.repoUrl} ${a.author} ${a.id}`));
  const seenIds = new Set();
  const seenPackages = new Set();
  apps = apps.filter(app => {
    const id = String(app.id || '').trim().toLowerCase();
    const platform = String(app.platform || 'Android').toLowerCase();
    const pkg = String(app.packageName || '').trim().toLowerCase();
    const packagePlatform = pkg ? `${pkg}::${platform}` : '';
    if (id && seenIds.has(id)) return false;
    if (packagePlatform && seenPackages.has(packagePlatform)) return false;
    if (id) seenIds.add(id);
    if (packagePlatform) seenPackages.add(packagePlatform);
    return true;
  });

  const realIcons = apps.filter(a => a.icon && !a.icon.includes('avatars.githubusercontent.com')).length;
  const realShots = apps.filter(a => Array.isArray(a.screenshots) && a.screenshots.length > 0).length;

  const out = Array.isArray(raw) ? apps : { ...raw, updatedAt: new Date().toISOString(), apps };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));

  // Refresh offline seed (400 top apps)
  const priority = apps.filter(a =>
    a.category === 'Ports & Jogos' ||
    /morphe|revanced|gmscore|microg|newpipe|pipepipe|libretube|tubular|metrolist|outertune|simpmusic|spotube|smarttube|mihon|cloudstream|shizuku|lspatch|canta|hail|seal|localsend|rethinkdns|adaway/i.test(a.name || '')
  );
  const pIds = new Set(priority.map(a => a.id || a.name));
  const rest = apps.filter(a => !pIds.has(a.id || a.name) && a.icon && a.screenshots.length > 0).slice(0, Math.max(0, 400 - priority.length));
  if (SEED_PATH) {
    const seedPath = path.resolve(SEED_PATH);
    fs.mkdirSync(path.dirname(seedPath), { recursive: true });
    fs.writeFileSync(seedPath, JSON.stringify([...priority, ...rest]));
  }

  console.log(`DONE! TOTAL=${apps.length} NEW_FROM_FDROID_IZZY=${newFromRepos.length} CURATED_ADDED=${curatedAdded} OG_REMOVED=${ogRemoved} ICONS_FIXED=${iconsFixed} SHOTS_FIXED=${shotsFixed} TRANSLATED_NEW=${translatedNew} REAL_ICONS=${realIcons} REAL_SHOTS=${realShots}`);
}

main().catch(e => { console.error(e); process.exit(1); });
