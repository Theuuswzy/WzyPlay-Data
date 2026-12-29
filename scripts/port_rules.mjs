const BAD_ASSET = /source|symbols?|debug|mapping|checksum|sha\\d*|\\.asc$|\\.sig$|\\.idsig$/i;

export const EXTERNAL_DATA = /\\bobb\\b|obb[-_ ]?file|data[-_ ]files|game[-_ ]data|original[-_ ](?:game[-_ ])?(?:files|assets)|copy[-_ ](?:the[-_ ])?(?:game[-_ ])?(?:assets|data|files)|requires?[-_ ](?:the[-_ ])?(?:original[-_ ](?:game[-_ ])?)?(?:data|assets|files)|proprietary[-_ ]assets|commercial[-_ ]game[-_ ]data|legally[-_ ]obtained[-_ ](?:copy|files)/i;

export function isAndroidApkAsset(asset) {
  const name = String(asset?.name || '');
  return /\\.apk$/i.test(name) && !BAD_ASSET.test(name);
}

export function isAndroidApkUrl(value) {
  return /\\.apk(?:$|[?#])/i.test(String(value || ''));
}

export function isPcPackageAsset(asset) {
  const name = String(asset?.name || '');
  return !BAD_ASSET.test(name) && /\\.(exe|msi|dmg|appimage|deb|rpm)$/i.test(name);
}

export function isPcPackageUrl(value) {
  return /\\.(exe|msi|dmg|appimage|deb|rpm)(?:$|[?#])/i.test(String(value || ''));
}

export function pcAsset(assets) {
  return (assets || []).find(isPcPackageAsset) || null;
}

export function repositorySlug(app) {
  const direct = String(app?.githubRepo || '').trim();
  if (direct) return direct.replace(/\\.git$/i, '').replace(/^https?:\\/\\/github\\.com\\//i, '').replace(/\\/$/, '');
  const url = String(app?.repoUrl || '').trim();
  const match = url.match(/github\\.com\\/([^/]+\\/[^/?#]+)/i);
  return match ? match[1].replace(/\\.git$/i, '').replace(/\\/$/, '') : '';
}

export function requiresExternalData(repo, readme = '', release = '') {
  const hay = [repo?.description, readme, release?.body || release]
    .filter(Boolean).join(' ');
  return EXTERNAL_DATA.test(hay);
}

export function hasExternalDataAsset(assets) {
  return (assets || []).some(asset =>
    /\\.obb$|(?:main|patch)[-_ ]?\\d+.*\\.zip$|(?:game|obb)[-_ ]?data/i.test(asset?.name || '')
  );
}
