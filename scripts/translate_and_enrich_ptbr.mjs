import fs from 'fs';
import https from 'https';

function fetchText(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'WzyPlay-Catalog/3.0' }, timeout: timeoutMs }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(fetchText(res.headers.location, timeoutMs));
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
    const req = https.request(url, { method: 'HEAD', timeout: 2500, headers: { 'User-Agent': 'WzyPlay/3.0' } }, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

function looksPortuguese(text) {
  if (!text) return true;
  return /\b(para|com|aplicativo|reprodutor|gerenciador|leitor|navegador|ferramenta|jogos|música|vídeo|código aberto|gratuito|português|celular|aparelho|segurança|privacidade|arquivos|tela)\b/i.test(text) ||
    /[ãõçêôáéíóú]/i.test(text);
}

async function translateBatchToPtBr(texts) {
  // Join with unique separator so 1 request translates ~12 descriptions at once!
  const SEP = '\n[[[WZY]]]\n';
  const joined = texts.join(SEP);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt&dt=t&q=${encodeURIComponent(joined)}`;
  const raw = await fetchText(url, 12000);
  const parsed = JSON.parse(raw);
  const full = (parsed[0] || []).map((seg) => seg[0] || '').join('');
  const parts = full.split(/\s*\[\[\[WZY\]\]\]\s*/);
  return parts.length === texts.length ? parts : null;
}

function resolveRelativeUrl(slug, rawUrl) {
  const clean = rawUrl.trim().replace(/^<|>$/g, '');
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  if (clean.startsWith('//')) return 'https:' + clean;
  const rel = clean.replace(/^\.?\//, '');
  return `https://raw.githubusercontent.com/${slug}/HEAD/${rel}`;
}

async function deepExtractMedia(app) {
  const slug = (app.githubRepo || '').trim();
  if (!slug) return false;
  const needsIcon = !app.icon || app.icon.includes('avatars.githubusercontent.com');
  const needsShots = !app.screenshots || app.screenshots.length === 0;
  if (!needsIcon && !needsShots) return false;

  let changed = false;
  if (needsIcon) {
    const iconPaths = [
      `https://raw.githubusercontent.com/${slug}/HEAD/app/src/main/ic_launcher-playstore.png`,
      `https://raw.githubusercontent.com/${slug}/HEAD/app/src/main/res/mipmap-xxxhdpi/ic_launcher.webp`,
      `https://raw.githubusercontent.com/${slug}/HEAD/assets/icon.png`,
      `https://raw.githubusercontent.com/${slug}/HEAD/assets/logo.png`,
      `https://raw.githubusercontent.com/${slug}/HEAD/docs/icon.png`,
      `https://raw.githubusercontent.com/${slug}/HEAD/images/icon.png`,
    ];
    for (const c of iconPaths) {
      if (await headOk(c)) {
        app.icon = c;
        changed = true;
        break;
      }
    }
  }

  if (needsShots || (needsIcon && app.icon.includes('avatars.githubusercontent.com'))) {
    try {
      const readme = await fetchText(`https://raw.githubusercontent.com/${slug}/HEAD/README.md`, 4000);
      const mdImgs = [...readme.matchAll(/!\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => m[1]);
      const htmlImgs = [...readme.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]);
      const allImgs = [...new Set([...mdImgs, ...htmlImgs])]
        .map((u) => resolveRelativeUrl(slug, u))
        .filter((u) => !/shields\.io|badgen\.net|badge|travis|workflows|codecov|coveralls|patreon|ko-fi|buymeacoffee|sponsor|liberapay|paypal|opencollective|crowdin|weblate|star-history|contrib\.rocks|repobeats|hits\.seeyoufarm|f-droid\.org\/badge|play\.google\.com|izzysoft\.de\/assets/i.test(u))
        .filter((u) => /\.(png|jpg|jpeg|webp)(\?|$)/i.test(u) || /github\.com\/user-attachments\/assets\/[0-9a-f-]+/i.test(u) || /user-images\.githubusercontent\.com/i.test(u));

      if (app.icon.includes('avatars.githubusercontent.com')) {
        const logoHit = allImgs.find((u) => /icon|logo|launcher/i.test(u));
        if (logoHit) {
          app.icon = logoHit;
          changed = true;
        }
      }
      if (needsShots) {
        const shots = allImgs.filter((u) => !/icon|logo|banner|header/i.test(u)).slice(0, 4);
        const finalShots = shots.length > 0 ? shots : allImgs.slice(0, 3);
        if (finalShots.length > 0) {
          app.screenshots = finalShots;
          changed = true;
        }
      }
    } catch {
      // ignore missing README
    }
  }
  return changed;
}

const MOBILE_PORTS = [
  { id: 'port_devilutionx', name: 'DevilutionX (Diablo Port)', githubRepo: 'diasurgical/devilutionX', category: 'Ports & Jogos', description: 'Port nativo de código aberto de Diablo 1 e Hellfire para Android. Instale o APK e adicione o arquivo diabdat.mpq do seu jogo original.' },
  { id: 'port_openmw', name: 'OpenMW Android (Morrowind)', githubRepo: 'Sisah2/openmw-android', category: 'Ports & Jogos', description: 'Motor open-source completo para rodar The Elder Scrolls III: Morrowind no Android com suporte a mods e controles.' },
  { id: 'port_openrct2', name: 'OpenRCT2 (RollerCoaster Tycoon 2)', githubRepo: 'OpenRCT2/OpenRCT2', category: 'Ports & Jogos', description: 'Recriação de código aberto de RollerCoaster Tycoon 2 com multiplayer, melhorias de interface e suporte a arquivos originais.' },
  { id: 'port_mindustry', name: 'Mindustry', githubRepo: 'Anuken/Mindustry', category: 'Ports & Jogos', description: 'Jogo completo de estratégia, automação de fábricas e defesa de torres no Android — basta instalar o APK e jogar!' },
  { id: 'port_shattered_pd', name: 'Shattered Pixel Dungeon', githubRepo: '00-Evan/shattered-pixel-dungeon', category: 'Ports & Jogos', description: 'RPG roguelike clássico em pixel art com masmorras geradas proceduralmente, zero anúncios e jogabilidade profunda.' },
  { id: 'port_unciv', name: 'Unciv (Civilization V Port)', githubRepo: 'yairm210/Unciv', category: 'Ports & Jogos', description: 'Versão open-source ultraleve de Civilization V para Android com suporte completo a mods e partidas offline.' },
  { id: 'port_luanti', name: 'Luanti (Minetest)', githubRepo: 'luanti-org/luanti', category: 'Ports & Jogos', description: 'Motor de mundo aberto estilo voxel/sandbox gratuito para Android com centenas de jogos e mods da comunidade.' },
  { id: 'port_supertuxkart', name: 'SuperTuxKart', githubRepo: 'supertuxkart/stk-code', category: 'Ports & Jogos', description: 'Jogo de corrida de kart 3D open-source completo para Android com modo história, pistas variadas e multiplayer.' },
  { id: 'port_azahar', name: 'Azahar (Emulador 3DS)', githubRepo: 'azahar-emu/azahar', category: 'Ports & Jogos', description: 'Emulador moderno de Nintendo 3DS de código aberto para Android com foco em desempenho e compatibilidade.' },
  { id: 'port_duckstation', name: 'DuckStation (PS1)', githubRepo: 'stenzek/duckstation', category: 'Ports & Jogos', description: 'Emulador de PlayStation 1 rápido e preciso com upscaling em alta resolução, widescreen e suporte a controles.' },
  { id: 'port_melonds', name: 'melonDS Android (NDS)', githubRepo: 'rafaelvcaetano/melonDS-android', category: 'Ports & Jogos', description: 'Port Android do emulador melonDS para Nintendo DS e DSi com suporte a RetroAchievements, saves rápidos e layout customizável.' },
  { id: 'port_vita3k', name: 'Vita3K Android (PS Vita)', githubRepo: 'Vita3K/Vita3K-Android', category: 'Ports & Jogos', description: 'Emulador experimental open-source de PlayStation Vita para Android com suporte a drivers Vulkan customizados.' },
  { id: 'port_cataclysm', name: 'Cataclysm: DDA', githubRepo: 'CleverRaven/Cataclysm-DDA', category: 'Ports & Jogos', description: 'Port oficial para Android do clássico RPG de sobrevivência pós-apocalíptico baseado em turnos, 100% gratuito.' },
];

async function fetchPortEntry(spec) {
  try {
    const relRaw = await fetchText(`https://api.github.com/repos/${spec.githubRepo}/releases/latest`, 6000);
    const rel = JSON.parse(relRaw);
    const apks = (rel.assets || []).filter((a) => /\.(apk|apks|apkm|xapk)$/i.test(a.name || ''));
    const picked = apks.find((a) => /arm64|v8a|aarch64/i.test(a.name)) || apks[0];
    if (!picked) return null;
    const repoRaw = await fetchText(`https://api.github.com/repos/${spec.githubRepo}`, 6000);
    const repo = JSON.parse(repoRaw);
    return {
      id: spec.id,
      name: spec.name,
      description: spec.description,
      icon: repo.owner?.avatar_url ? `${repo.owner.avatar_url}&s=200` : '',
      version: rel.tag_name || 'Latest',
      latestVersion: rel.tag_name || 'Latest',
      downloadUrl: picked.browser_download_url,
      repoUrl: repo.html_url || `https://github.com/${spec.githubRepo}`,
      githubRepo: spec.githubRepo,
      packageName: '',
      category: spec.category,
      platform: 'Android',
      size: picked.size ? `${(picked.size / 1048576).toFixed(1)} MB` : '',
      sizeBytes: picked.size || 0,
      author: repo.owner?.login || spec.githubRepo.split('/')[0],
      stars: repo.stargazers_count || 0,
      featured: true,
      source: 'WzyPlay Ports',
      screenshots: [],
    };
  } catch {
    return null;
  }
}

async function main() {
  const catalogPath = 'C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data/apps.json';
  const apps = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const existingSlugs = new Set(apps.map((a) => (a.githubRepo || '').toLowerCase()));

  // 1. Add missing Mobile Ports & Games
  let addedPorts = 0;
  for (const spec of MOBILE_PORTS) {
    if (!existingSlugs.has(spec.githubRepo.toLowerCase())) {
      const built = await fetchPortEntry(spec);
      if (built) {
        apps.unshift(built);
        existingSlugs.add(spec.githubRepo.toLowerCase());
        addedPorts++;
      }
    } else {
      // Tag existing port with Ports & Jogos & PT-BR description
      const found = apps.find((a) => (a.githubRepo || '').toLowerCase() === spec.githubRepo.toLowerCase());
      if (found) {
        found.category = 'Ports & Jogos';
        found.description = spec.description;
      }
    }
  }
  console.log(`PORTS_ADDED=${addedPorts}`);

  // 2. Deep extract icons & screenshots (including user-attachments/assets & relative README paths) for top 400 missing apps
  const needMedia = apps
    .filter((a) => (!a.platform || a.platform === 'Android') && a.githubRepo && (a.icon.includes('avatars.githubusercontent.com') || !a.screenshots || a.screenshots.length === 0))
    .sort((a, b) => (b.stars || 0) - (a.stars || 0))
    .slice(0, 400);

  let mediaUpgraded = 0;
  for (let i = 0; i < needMedia.length; i += 25) {
    const res = await Promise.all(needMedia.slice(i, i + 25).map(deepExtractMedia));
    mediaUpgraded += res.filter(Boolean).length;
  }
  console.log(`MEDIA_UPGRADED=${mediaUpgraded}`);

  // 3. Translate ALL non-Portuguese descriptions to PT-BR in fast batches of 12
  const toTranslate = apps.filter((a) => a.description && !looksPortuguese(a.description));
  let translated = 0;
  for (let i = 0; i < toTranslate.length; i += 12) {
    const batch = toTranslate.slice(i, i + 12);
    try {
      const ptList = await translateBatchToPtBr(batch.map((a) => a.description.slice(0, 260)));
      if (ptList) {
        batch.forEach((app, idx) => {
          const clean = (ptList[idx] || '').trim();
          if (clean.length > 4) {
            app.description = clean;
            translated++;
          }
        });
      }
    } catch {
      // brief backoff on rate limit
      await new Promise((r) => setTimeout(r, 800));
    }
    if (i % 120 === 0) await new Promise((r) => setTimeout(r, 250));
  }

  const out = JSON.stringify(apps, null, 2);
  fs.writeFileSync(catalogPath, out, 'utf8');
  fs.writeFileSync('C:/Users/Administrador/.gemini/antigravity/scratch/WzyPlay-Data/site/data/apps.json', out, 'utf8');
  fs.writeFileSync('C:/Users/Administrador/.gemini/antigravity/scratch/wzyplay-native/app/src/main/assets/wzyplay_catalog.json', out, 'utf8');

  let realIcon = 0, hasShots = 0;
  for (const a of apps) {
    if (a.icon && !a.icon.includes('avatars.githubusercontent.com')) realIcon++;
    if (a.screenshots && a.screenshots.length > 0) hasShots++;
  }
  console.log(`FINAL translated=${translated} realIcon=${realIcon} hasShots=${hasShots} total=${apps.length}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
