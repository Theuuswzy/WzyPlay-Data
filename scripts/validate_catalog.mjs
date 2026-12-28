import fs from 'node:fs';

const file = process.argv[2] || 'apps.json';
const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
const apps = Array.isArray(parsed) ? parsed : parsed?.apps;

if (!Array.isArray(apps)) throw new Error('Catalog must be a JSON array or an object containing an apps array.');
if (apps.length < 100) throw new Error(`Catalog unexpectedly small: ${apps.length} entries (minimum 100).`);

const ids = new Set();
const packagePlatforms = new Set();
const errors = [];
for (const [index, app] of apps.entries()) {
  const label = `apps[${index}]`;
  if (!app || typeof app !== 'object' || Array.isArray(app)) {
    errors.push(`${label}: entry must be an object`);
    continue;
  }
  if (typeof app.id !== 'string' || !app.id.trim()) errors.push(`${label}: missing id`);
  else if (ids.has(app.id)) errors.push(`${label}: duplicate id ${app.id}`);
  else ids.add(app.id);
  if (typeof app.name !== 'string' || !app.name.trim()) errors.push(`${label}: missing name`);
  const packageName = String(app.packageName || '').trim().toLowerCase();
  const platform = String(app.platform || 'Android').trim().toLowerCase();
  if (packageName) {
    const packagePlatform = `${packageName}::${platform}`;
    if (packagePlatforms.has(packagePlatform)) errors.push(`${label}: duplicate package/platform ${packagePlatform}`);
    packagePlatforms.add(packagePlatform);
  }
  for (const field of ['icon', 'downloadUrl', 'repoUrl']) {
    const value = app[field];
    if (value && (typeof value !== 'string' || !/^https?:\/\//i.test(value))) {
      errors.push(`${label}: ${field} must be an HTTP(S) URL when provided`);
    }
  }
  const category = String(app.category || '');
  if (category === 'Ports & Jogos' || category === 'Ports') {
    errors.push(`${label}: legacy ports category is not allowed`);
  }
  if (category === 'Ports Android') {
    if (platform !== 'android') errors.push(`${label}: Android port must use Android platform`);
    if (!/\\.apk(?:$|[?#])/i.test(String(app.downloadUrl || ''))) {
      errors.push(`${label}: Android port requires a public APK download URL`);
    }
  }
  if (category === 'Ports PC') {
    if (platform !== 'pc') errors.push(`${label}: PC port must use PC platform`);
    if (!/\\.(exe|msi|dmg|appimage|deb|rpm)(?:$|[?#])/i.test(String(app.downloadUrl || ''))) {
      errors.push(`${label}: PC port requires a complete executable or installer asset`);
    }
  }
  if (app.screenshots != null && (!Array.isArray(app.screenshots) ||
      app.screenshots.some(url => typeof url !== 'string' || !/^https?:\/\//i.test(url)))) {
    errors.push(`${label}: screenshots must be an array of HTTP(S) URLs`);
  }
}
if (errors.length) {
  console.error(errors.slice(0, 100).join('\n'));
  throw new Error(`Catalog validation failed with ${errors.length} error(s).`);
}
console.log(`Catalog validation passed: ${apps.length} entries, ${ids.size} unique IDs.`);
