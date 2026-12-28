import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CATALOGS = [path.join(ROOT, 'apps.json'), path.join(ROOT, 'site/data/apps.json')];
const REPORT_PATH = path.join(ROOT, 'catalog-quality-report.json');
const INDEXES = [
  { url: 'https://f-droid.org/repo/index-v2.json', base: 'https://f-droid.org/repo' },
  { url: 'https://packages.codeberg.org/~izzy/fdroid/repo/index-v2.json', base: 'https://packages.codeberg.org/~izzy/fdroid/repo' },
];
const UA = { 'User-Agent': 'WzyPlay-Catalog-Enricher/2.0', Accept: 'application/json' };
const PT_WORDS = /\b(para|com|aplicativo|aplicação|reprodutor|gerenciador|leitor|navegador|ferramenta|jogos|música|vídeo|código aberto|gratuito|gratuita|privacidade|arquivos|tela|celular|dispositivo|permite|oferece|suporta|desenvolvido)\b/i;
const PT_ACCENTS = /[áàâãéêíóôõúç]/i;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function fetchJson(url, timeout = 20000) {
  const response = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return response.json();
}
async function imageExists(url) {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  try {
    const response = await fetch(url, { method: 'HEAD', headers: UA, redirect: 'follow', signal: AbortSignal.timeout(7000) });
    const type = response.headers.get('content-type') || '';
    return response.ok && type.toLowerCase().startsWith('image/');
  } catch { return false; }
}
function localized(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value['pt-BR'] || value.pt || value['en-US'] || value.en || Object.values(value)[0] || '';
}
function localizedPath(value) {
  const selected = localized(value);
  return typeof selected === 'string' ? selected : selected?.name || '';
}
function absoluteAsset(base, asset) {
  if (!asset) return '';
  if (/^https?:\/\//i.test(asset)) return asset;
  return base.replace(/\/$/, '') + '/' + asset.replace(/^\//, '');
}
function repoSlug(app) {
  const raw = app.githubRepo || app.repoUrl || '';
  const match = raw.match(/github\.com\/([^/]+\/[^/#?]+)/i);
  return match ? match[1].replace(/\.git$/, '').replace(/\/$/, '') : '';
}
function isGenericIcon(url) {
  return !url || /avatars\.githubusercontent\.com|opengraph\.githubassets\.com/i.test(url) || /\/owner\/|\/avatar\//i.test(url);
}
function looksPortuguese(value) {
  const text = String(value || '');
  return PT_WORDS.test(text) || PT_ACCENTS.test(text);
}
async function translatePtBr(value) {
  const text = String(value || '').trim();
  if (!text || looksPortuguese(text)) return text;
  try {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt&dt=t&q=' + encodeURIComponent(text.slice(0, 4500));
    const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) return text;
    const data = await response.json();
    return (data[0] || []).map(part => part[0] || '').join('').trim() || text;
  } catch { return text; }
}
async function mapIndex({ url, base }) {
  const map = new Map();
  const data = await fetchJson(url, 60000);
  for (const [packageName, item] of Object.entries(data.packages || {})) {
    const metadata = item.metadata || {};
    const versions = Object.values(item.versions || {}).sort((a, b) => (b.manifest?.versionCode || 0) - (a.manifest?.versionCode || 0));
    const latest = versions[0];
    const phone = metadata.screenshots?.phone || {};
    const shots = localized(phone);
    const screenshotUrls = (Array.isArray(shots) ? shots : [])
      .map(s => absoluteAsset(base, typeof s === 'string' ? s : s?.name))
      .filter(Boolean).slice(0, 8);
    const iconPath = localizedPath(metadata.icon);
    const description = localized(metadata.description) || localized(metadata.summary) || '';
    map.set(packageName.toLowerCase(), {
      packageName,
      name: localized(metadata.name),
      description: String(description).replace(/\s+/g, ' ').trim(),
      icon: absoluteAsset(base, iconPath),
      screenshots: screenshotUrls,
      version: latest?.manifest?.versionName || '',
      sizeBytes: latest?.file?.size || 0,
      downloadUrl: latest?.file?.name ? absoluteAsset(base, latest.file.name) : '',
      source: base.includes('codeberg') ? 'IzzyOnDroid' : 'F-Droid',
    });
  }
  return map;
}
async function mapLimit(items, limit, fn) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await fn(items[index], index);
    }
  });
  await Promise.all(workers);
}
async function githubMedia(app) {
  const slug = repoSlug(app);
  if (!slug) return {};
  const candidates = [
    `https://raw.githubusercontent.com/${slug}/HEAD/fastlane/metadata/android/en-US/images/icon.png`,
    `https://raw.githubusercontent.com/${slug}/HEAD/fastlane/metadata/android/en-US/images/icon.webp`,
    `https://raw.githubusercontent.com/${slug}/HEAD/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`,
    `https://raw.githubusercontent.com/${slug}/HEAD/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`,
    `https://raw.githubusercontent.com/${slug}/HEAD/assets/icon.png`,
    `https://raw.githubusercontent.com/${slug}/HEAD/icon.png`,
  ];
  let icon = '';
  if (isGenericIcon(app.icon)) {
    const checks = await Promise.all(candidates.map(async candidate => await imageExists(candidate) ? candidate : ''));
    icon = checks.find(Boolean) || '';
  }
  let screenshots = [];
  if (!Array.isArray(app.screenshots) || app.screenshots.length === 0) {
    const screenshotCandidates = [1, 2, 3].map(n =>
      `https://raw.githubusercontent.com/${slug}/HEAD/fastlane/metadata/android/en-US/images/phoneScreenshots/${n}.png`,
    ).concat([1, 2].map(n =>
      `https://raw.githubusercontent.com/${slug}/HEAD/fastlane/metadata/android/en-US/images/phoneScreenshots/${n}.webp`,
    ));
    const checks = await Promise.all(screenshotCandidates.map(async candidate => await imageExists(candidate) ? candidate : ''));
    screenshots = checks.filter(Boolean).slice(0, 5);
  }
  return { icon, screenshots };
}
function score(app) {
  let value = 0;
  if (app.icon && !isGenericIcon(app.icon)) value += 25;
  if (Array.isArray(app.screenshots) && app.screenshots.length) value += Math.min(25, app.screenshots.length * 5);
  if (String(app.description || '').trim().length >= 60) value += 20;
  if (looksPortuguese(app.description)) value += 10;
  if (app.packageName) value += 5;
  if (app.version || app.latestVersion) value += 5;
  if (app.downloadUrl) value += 10;
  return value;
}
async function main() {
  const indexMaps = await Promise.all(INDEXES.map(source => mapIndex(source).catch(error => {
    console.warn('Index skipped:', source.url, error.message);
    return new Map();
  })));
  const metadata = new Map();
  for (const map of indexMaps) for (const [pkg, entry] of map) if (!metadata.has(pkg)) metadata.set(pkg, entry);

  const original = JSON.parse(fs.readFileSync(CATALOGS[0], 'utf8'));
  const apps = Array.isArray(original) ? original : original.apps || [];
  const stats = { total: apps.length, matched: 0, iconsAdded: 0, screenshotsAdded: 0, descriptionsTranslated: 0, descriptionsLocalized: 0, failedImages: 0 };
  const failures = [];

  await mapLimit(apps, 10, async app => {
    const match = app.packageName ? metadata.get(String(app.packageName).toLowerCase()) : null;
    if (match) {
      stats.matched++;
      if (isGenericIcon(app.icon) && match.icon && await imageExists(match.icon)) {
        app.icon = match.icon; stats.iconsAdded++;
      }
      if ((!Array.isArray(app.screenshots) || app.screenshots.length === 0) && match.screenshots.length) {
        const valid = (await Promise.all(match.screenshots.slice(0, 5).map(async url =>
          await imageExists(url) ? url : '',
        ))).filter(Boolean);
        if (valid.length) { app.screenshots = valid; stats.screenshotsAdded++; }
      }
      if ((!app.description || !looksPortuguese(app.description)) && match.description && looksPortuguese(match.description)) {
        app.description = match.description; stats.descriptionsLocalized++;
      }
      if (!app.version && match.version) app.version = match.version;
      if (!app.latestVersion && match.version) app.latestVersion = match.version;
      if (!app.downloadUrl && match.downloadUrl) app.downloadUrl = match.downloadUrl;
      if (!app.sizeBytes && match.sizeBytes) app.sizeBytes = match.sizeBytes;
      if (!app.source || app.source === 'GitHub') app.metadataSource = match.source;
    }

    if (isGenericIcon(app.icon) || !Array.isArray(app.screenshots) || app.screenshots.length === 0) {
      const found = await githubMedia(app);
      if (found.icon) { app.icon = found.icon; stats.iconsAdded++; }
      if (found.screenshots?.length) { app.screenshots = found.screenshots; stats.screenshotsAdded++; }
    }
    if (app.description && !looksPortuguese(app.description)) {
      const translated = await translatePtBr(app.description);
      if (translated && translated !== app.description) { app.description = translated; stats.descriptionsTranslated++; }
    }
    if (app.icon && !(await imageExists(app.icon))) {
      failures.push({ id: app.id, name: app.name, field: 'icon', url: app.icon });
      stats.failedImages++;
    }
    const screenshotChecks = await Promise.all((Array.isArray(app.screenshots) ? app.screenshots : []).slice(0, 5).map(async url => ({
      url, valid: await imageExists(url),
    })));
    for (const check of screenshotChecks) {
      if (!check.valid) {
        failures.push({ id: app.id, name: app.name, field: 'screenshot', url: check.url });
        stats.failedImages++;
      }
    }
  });

  const quality = apps.map(app => ({ id: app.id, name: app.name, score: score(app), missing: [
    ...(!app.icon || isGenericIcon(app.icon) ? ['ícone oficial'] : []),
    ...(!Array.isArray(app.screenshots) || !app.screenshots.length ? ['capturas de tela'] : []),
    ...(!app.description ? ['descrição'] : []),
    ...(app.description && !looksPortuguese(app.description) ? ['português'] : []),
  ] }));
  const report = {
    generatedAt: new Date().toISOString(),
    summary: { ...stats, averageQuality: Math.round(quality.reduce((sum, item) => sum + item.score, 0) / Math.max(1, quality.length)) },
    appsNeedingAttention: quality.filter(item => item.missing.length).sort((a, b) => a.score - b.score).slice(0, 250),
    brokenMedia: failures.slice(0, 500),
  };
  const output = Array.isArray(original) ? apps : { ...original, updatedAt: report.generatedAt, apps };
  for (const file of CATALOGS) fs.writeFileSync(file, JSON.stringify(output, null, 2) + '\n');
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report.summary, null, 2));
}
main().catch(error => { console.error(error); process.exit(1); });
