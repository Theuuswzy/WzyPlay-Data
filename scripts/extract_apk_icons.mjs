import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data';
const APPS_PATH = path.join(ROOT, 'apps.json');
const SITE_APPS_PATH = path.join(ROOT, 'site/data/apps.json');
const ICONS_DIR = path.join(ROOT, 'site/icons');
const SEED_PATH = 'C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json';
const TMP_DIR = path.join(ROOT, '.tmp_apks');

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const GH_TOKEN = process.env.GH_TOKEN || '';
const GH_HEADERS = {
  'User-Agent': 'WzyPlay-IconExtractor/1.7',
  'Accept': 'application/vnd.github+json',
  ...(GH_TOKEN ? { Authorization: `Bearer ${GH_TOKEN}` } : {}),
};

// Curated high-demand open-source GitHub apps (Morphe, ReVanced, Power Users, Streaming, Ports & Jogos)
const CURATED_GH_APPS = [
  { id: 'morphe_manager', name: 'Morphe Manager', author: 'MorpheApp', packageName: 'app.morphe.manager', category: 'Utilitários', platform: 'Android', featured: true, description: 'Gerenciador e aplicador de patches oficial da Morphe para Android, open-source, moderno e rápido.', repoUrl: 'https://github.com/MorpheApp/morphe-manager', githubRepo: 'MorpheApp/morphe-manager', stars: 12037 },
  { id: 'morphe_microg_re', name: 'MicroG-RE (Morphe)', author: 'MorpheApp', packageName: 'app.revanced.android.gms', category: 'Utilitários', platform: 'Android', description: 'Serviços GmsCore/MicroG mantidos pela Morphe para login e notificações sem root.', repoUrl: 'https://github.com/MorpheApp/MicroG-RE', githubRepo: 'MorpheApp/MicroG-RE', stars: 7504 },
  { id: 'revanced_manager_official', name: 'ReVanced Manager', author: 'ReVanced', packageName: 'app.revanced.manager.flutter', category: 'Utilitários', platform: 'Android', featured: true, description: 'Aplicativo oficial open-source do projeto ReVanced para selecionar e aplicar patches no Android.', repoUrl: 'https://github.com/ReVanced/revanced-manager', githubRepo: 'ReVanced/revanced-manager', stars: 30558 },
  { id: 'revanced_gmscore', name: 'ReVanced GmsCore', author: 'ReVanced', packageName: 'app.revanced.android.gms', category: 'Utilitários', platform: 'Android', description: 'Serviços MicroG/GmsCore oficiais do ReVanced para rodar apps sem root com login e notificações.', repoUrl: 'https://github.com/ReVanced/GmsCore', githubRepo: 'ReVanced/GmsCore', stars: 4883 },
  { id: 'rvx_manager', name: 'RVX Manager', author: 'inotia00', packageName: 'app.rvx.manager.flutter', category: 'Utilitários', platform: 'Android', description: 'Fork estendido do ReVanced Manager com patches extras e opções avançadas de personalização.', repoUrl: 'https://github.com/inotia00/revanced-manager', githubRepo: 'inotia00/revanced-manager', stars: 3400 },
  { id: 'client_mihon', name: 'Mihon', author: 'mihonapp', packageName: 'app.mihon', category: 'Leitura', platform: 'Android', featured: true, description: 'Leitor open-source completo para mangás, HQs e webtoons com extensões e leitura offline.', repoUrl: 'https://github.com/mihonapp/mihon', githubRepo: 'mihonapp/mihon', stars: 13500 },
  { id: 'client_aniyomi', name: 'Aniyomi', author: 'aniyomiorg', packageName: 'xyz.jmir.tachiyomi.mi', category: 'Mídia', platform: 'Android', description: 'Aplicativo open-source para assistir animes e ler mangás com suporte a extensões e downloads.', repoUrl: 'https://github.com/aniyomiorg/aniyomi', githubRepo: 'aniyomiorg/aniyomi', stars: 5600 },
  { id: 'client_cloudstream', name: 'CloudStream', author: 'recloudstream', packageName: 'com.lagradost.cloudstream3', category: 'Mídia', platform: 'Android', featured: true, description: 'Reprodutor open-source de vídeo e streaming para Android e TV com extensões e legendas.', repoUrl: 'https://github.com/recloudstream/cloudstream', githubRepo: 'recloudstream/cloudstream', stars: 7600 },
  { id: 'pu_lspatch', name: 'LSPatch', author: 'JingMatrix', packageName: 'org.lsposed.lspatch', category: 'Utilitários', platform: 'Android', description: 'Framework open-source que permite aplicar módulos Xposed em APKs sem precisar de root.', repoUrl: 'https://github.com/JingMatrix/LSPatch', githubRepo: 'JingMatrix/LSPatch', stars: 4900 },
  { id: 'pu_installerx', name: 'InstallerX Revived', author: 'wxxsfxyzm', packageName: 'com.rosan.installer.x.revived', category: 'Utilitários', platform: 'Android', description: 'Instalador moderno e ultrarrápido de APKs e pacotes split (.apks/.xapk) com suporte a Shizuku.', repoUrl: 'https://github.com/wxxsfxyzm/InstallerX-Revived', githubRepo: 'wxxsfxyzm/InstallerX-Revived', stars: 2600 },
  { id: 'pu_v2rayng', name: 'v2rayNG', author: '2dust', packageName: 'com.v2ray.ang', category: 'Privacidade', platform: 'Android', description: 'Cliente VPN/proxy open-source compatível com Xray e v2fly para privacidade avançada no Android.', repoUrl: 'https://github.com/2dust/v2rayNG', githubRepo: '2dust/v2rayNG', stars: 68500 },
  { id: 'pu_cromite', name: 'Cromite', author: 'uazo', packageName: 'org.cromite.cromite', category: 'Internet', platform: 'Android', featured: true, description: 'Navegador baseado no Chromium com bloqueador de anúncios nativo e foco total em privacidade.', repoUrl: 'https://github.com/uazo/cromite', githubRepo: 'uazo/cromite', stars: 5200 },
  { id: 'pu_nextplayer', name: 'Next Player', author: 'anilbeesetti', packageName: 'dev.anilbeesetti.nextplayer', category: 'Mídia', platform: 'Android', description: 'Reprodutor de vídeo nativo em Jetpack Compose e Material You com gestos, legendas e PIP.', repoUrl: 'https://github.com/anilbeesetti/nextplayer', githubRepo: 'anilbeesetti/nextplayer', stars: 3400 },
  { id: 'port_ppsspp', name: 'PPSSPP', author: 'hrydgard', packageName: 'org.ppsspp.ppsspp', category: 'Ports & Jogos', platform: 'Android', featured: true, description: 'O emulador de PSP mais rápido e completo para Android, rodando jogos em HD com controles.', repoUrl: 'https://github.com/hrydgard/ppsspp', githubRepo: 'hrydgard/ppsspp', stars: 12100 },
  { id: 'port_dolphin', name: 'Dolphin Emulator', author: 'dolphin-emu', packageName: 'org.dolphinemu.dolphinemu', category: 'Ports & Jogos', platform: 'Android', description: 'Emulador open-source de GameCube e Wii para Android com Vulkan, texturas HD e controles.', repoUrl: 'https://github.com/dolphin-emu/dolphin', githubRepo: 'dolphin-emu/dolphin', stars: 13800 },
  { id: 'port_devilutionx', name: 'DevilutionX', author: 'diasurgical', packageName: 'org.diasurgical.devilutionx', category: 'Ports & Jogos', platform: 'Android', description: 'Port nativo open-source de Diablo 1 para Android com suporte a toque, controles e multiplayer.', repoUrl: 'https://github.com/diasurgical/devilutionX', githubRepo: 'diasurgical/devilutionX', stars: 8400 },
  { id: 'port_mindustry', name: 'Mindustry', author: 'Anuken', packageName: 'io.anuke.mindustry', category: 'Ports & Jogos', platform: 'Android', description: 'Jogo open-source de estratégia, automação de fábricas e tower defense completo para Android.', repoUrl: 'https://github.com/Anuken/Mindustry', githubRepo: 'Anuken/Mindustry', stars: 23500 },
  { id: 'port_shattered_pd', name: 'Shattered Pixel Dungeon', author: '00-Evan', packageName: 'com.shatteredpixel.shatteredpixeldungeon', category: 'Ports & Jogos', platform: 'Android', description: 'RPG roguelike clássico open-source com masmorras geradas aleatoriamente e zero anúncios.', repoUrl: 'https://github.com/00-Evan/shattered-pixel-dungeon', githubRepo: '00-Evan/shattered-pixel-dungeon', stars: 5600 },
  { id: 'port_unciv', name: 'Unciv', author: 'yairm210', packageName: 'com.unciv.app', category: 'Ports & Jogos', platform: 'Android', description: 'Recriação open-source de Civilization V para Android, super leve e com suporte a mods.', repoUrl: 'https://github.com/yairm210/Unciv', githubRepo: 'yairm210/Unciv', stars: 9200 },
  { id: 'port_lemuroid', name: 'Lemuroid', author: 'Swordfish90', packageName: 'com.swordfish.lemuroid', category: 'Ports & Jogos', platform: 'Android', description: 'Emulador tudo-em-um super simples para NES, SNES, GBA, DS, PS1, N64 e PSP sem complicação.', repoUrl: 'https://github.com/Swordfish90/Lemuroid', githubRepo: 'Swordfish90/Lemuroid', stars: 4600 },
];

async function getLatestReleaseInfo(slug) {
  const res = await fetch(`https://api.github.com/repos/${slug}/releases/latest`, {
    headers: GH_HEADERS,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const rel = await res.json();
  const apks = (rel.assets || []).filter(a => /\.apk$/i.test(a.name || '') && !/sha256|sig|idsig/i.test(a.name || ''));
  if (!apks.length) return null;
  apks.sort((a, b) => (a.size || 9e9) - (b.size || 9e9)); // pick smallest APK for fast icon extraction
  const preferred = apks.find(a => /arm64|universal/i.test(a.name)) || apks[0];
  const dlCount = (rel.assets || []).reduce((s, a) => s + (Number(a.download_count) || 0), 0);
  return {
    version: rel.tag_name || rel.name || 'latest',
    downloadUrl: preferred.browser_download_url,
    sizeBytes: preferred.size || 0,
    downloadCount: dlCount,
    extractUrl: apks[0].browser_download_url,
    extractSize: apks[0].size || 0,
  };
}

async function extractIconFromApk(appId, apkUrl, maxBytes = 45 * 1024 * 1024) {
  const outPng = path.join(ICONS_DIR, `${appId}.png`);
  if (fs.existsSync(outPng) && fs.statSync(outPng).size > 500) {
    return `https://wzyplay.pages.dev/icons/${appId}.png`;
  }
  const tmpApk = path.join(TMP_DIR, `${appId}.apk`);
  try {
    const res = await fetch(apkUrl, { redirect: 'follow', signal: AbortSignal.timeout(25000) });
    if (!res.ok) return null;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > maxBytes) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(tmpApk, buf);

    // Use PowerShell .NET ZipFile (clean single-line conditions) to extract highest-res icon inside the APK
    const safeApk = tmpApk.replace(/'/g, "''");
    const safePng = outPng.replace(/'/g, "''");
    const psCmd = `Add-Type -AssemblyName System.IO.Compression.FileSystem; $zip = [System.IO.Compression.ZipFile]::OpenRead('${safeApk}'); $cands = @($zip.Entries | Where-Object { ($_.FullName -match '(ic_launcher|app_icon|launcher_icon).*\\.(png|webp)$') -and ($_.FullName -notmatch 'background|monochrome|round_bg') -and ($_.Length -gt 800) } | Sort-Object -Property Length -Descending); if ($cands.Count -eq 0) { $cands = @($zip.Entries | Where-Object { ($_.FullName -match '^res/(mipmap|drawable).*\\.(png|webp)$') -and ($_.Length -gt 1200) } | Sort-Object -Property Length -Descending) }; if ($cands.Count -gt 0) { [System.IO.Compression.ZipFileExtensions]::ExtractToFile($cands[0], '${safePng}', $true) }; $zip.Dispose()`;
    execSync(`powershell -NoProfile -Command "${psCmd}"`, { timeout: 15000 });
    if (fs.existsSync(outPng) && fs.statSync(outPng).size > 500) {
      return `https://wzyplay.pages.dev/icons/${appId}.png`;
    }
    return null;
  } catch {
    return null;
  } finally {
    try { if (fs.existsSync(tmpApk)) fs.unlinkSync(tmpApk); } catch {}
  }
}

async function fetchReadmeScreenshots(slug) {
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}/readme`, {
      headers: { ...GH_HEADERS, Accept: 'application/vnd.github.raw+json' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const md = await res.text();
    const urls = new Set();
    const rx = /https?:\/\/[^\s)"'<>]+/g;
    let m;
    while ((m = rx.exec(md)) !== null) {
      const u = m[0].replace(/[.,;]+$/, '');
      if (/shields\.io|badge|ko-fi|buymeacoffee|paypal|opencollective|patreon|crowdin|weblate|travis|circleci|codecov|github\.com\/[^/]+\/[^/]+\/actions|icon\.png|logo\.png/i.test(u)) continue;
      if (/github\.com\/user-attachments\/assets\/[0-9a-f-]{16,}/i.test(u) || /\.(png|jpg|jpeg|webp)(\?.*)?$/i.test(u)) {
        urls.add(u);
      }
      if (urls.size >= 5) break;
    }
    return [...urls];
  } catch {
    return [];
  }
}

async function extractIconFromRepoTree(appId, slug) {
  const outPng = path.join(ICONS_DIR, `${appId}.png`);
  if (fs.existsSync(outPng) && fs.statSync(outPng).size > 500) {
    return `https://wzyplay.pages.dev/icons/${appId}.png`;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}/git/trees/HEAD?recursive=1`, {
      headers: GH_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const files = (data.tree || []).filter(t => t.type === 'blob' && /\.(png|webp)$/i.test(t.path || ''));
    const scored = files
      .filter(f => !/background|monochrome|screenshot|banner|splash|widget|notification/i.test(f.path))
      .map(f => {
        const p = f.path.toLowerCase();
        let score = 0;
        if (p.includes('fastlane') && p.endsWith('icon.png')) score += 120;
        if (p.includes('xxxhdpi') && (p.includes('ic_launcher') || p.includes('app_icon'))) score += 110;
        if (p.includes('xxhdpi') && (p.includes('ic_launcher') || p.includes('app_icon'))) score += 95;
        if (p.endsWith('/ic_launcher.png') || p.endsWith('/ic_launcher.webp')) score += 90;
        if (p.endsWith('/ic_launcher_round.png') || p.endsWith('/app_icon.png')) score += 85;
        if (p.endsWith('/icon.png') || p.endsWith('/logo.png')) score += 75;
        if (p.includes('icon') || p.includes('logo')) score += 20;
        if (f.size && f.size > 2000 && f.size < 600000) score += 15;
        return { path: f.path, score };
      })
      .filter(x => x.score >= 70)
      .sort((a, b) => b.score - a.score);

    for (const cand of scored.slice(0, 3)) {
      const rawUrl = `https://raw.githubusercontent.com/${slug}/HEAD/${cand.path.split('/').map(encodeURIComponent).join('/')}`;
      const r = await fetch(rawUrl, { signal: AbortSignal.timeout(6000) });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 500) {
          fs.writeFileSync(outPng, buf);
          return `https://wzyplay.pages.dev/icons/${appId}.png`;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(APPS_PATH, 'utf8'));
  const apps = Array.isArray(raw) ? raw : (raw.apps || []);

  const byRepo = new Map();
  apps.forEach((a, idx) => {
    if (a.repoUrl) byRepo.set(a.repoUrl.toLowerCase().replace(/\/$/, ''), idx);
  });

  let extractedIcons = 0;
  let upserted = 0;

  for (const item of CURATED_GH_APPS) {
    const key = item.repoUrl.toLowerCase().replace(/\/$/, '');
    const existingIdx = byRepo.has(key) ? byRepo.get(key) : -1;
    const existing = existingIdx >= 0 ? apps[existingIdx] : null;

    const rel = await getLatestReleaseInfo(item.githubRepo);
    let iconUrl = (existing?.icon && existing.icon.startsWith('http') && !existing.icon.includes('avatars.githubusercontent.com'))
      ? existing.icon : '';

    if (!iconUrl) {
      const fromTree = await extractIconFromRepoTree(item.id, item.githubRepo);
      if (fromTree) {
        iconUrl = fromTree;
        extractedIcons++;
        console.log(`ICON_TREE_OK ${item.name} -> ${iconUrl}`);
      } else if (rel?.extractUrl) {
        const extracted = await extractIconFromApk(item.id, rel.extractUrl);
        if (extracted) {
          iconUrl = extracted;
          extractedIcons++;
          console.log(`ICON_APK_OK ${item.name} -> ${iconUrl}`);
        }
      }
    }

    let shots = (existing?.screenshots?.length > 0) ? existing.screenshots : [];
    if (shots.length === 0) {
      shots = await fetchReadmeScreenshots(item.githubRepo);
    }

    if (!iconUrl) continue; // strict: never add an app without a real icon!

    const merged = {
      ...(existing || {}),
      ...item,
      icon: iconUrl,
      screenshots: shots,
      version: rel?.version || existing?.version || 'latest',
      latestVersion: rel?.version || existing?.latestVersion || '',
      downloadUrl: rel?.downloadUrl || existing?.downloadUrl || '',
      sizeBytes: rel?.sizeBytes || existing?.sizeBytes || 0,
      downloadCount: rel?.downloadCount || existing?.downloadCount || 0,
    };

    if (existingIdx >= 0) {
      apps[existingIdx] = merged;
    } else {
      apps.unshift(merged);
      byRepo.set(key, 0);
    }
    upserted++;
  }

  try { fs.rmSync(TMP_DIR, { recursive: true, force: true }); } catch {}

  const out = Array.isArray(raw) ? apps : { ...raw, updatedAt: new Date().toISOString(), apps };
  fs.writeFileSync(APPS_PATH, JSON.stringify(out, null, 2));
  fs.writeFileSync(SITE_APPS_PATH, JSON.stringify(out));
  fs.writeFileSync(SEED_PATH, JSON.stringify(apps.slice(0, 400)));

  console.log(`APK_EXTRACT_DONE! EXTRACTED_FROM_APK=${extractedIcons} CURATED_UPSERTED=${upserted} TOTAL_APPS=${apps.length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
