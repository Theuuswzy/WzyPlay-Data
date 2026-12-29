import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasExternalDataAsset,
  isAndroidApkAsset,
  isAndroidApkUrl,
  isPcPackageAsset,
  isPcPackageUrl,
  pcAsset,
  repositorySlug,
  requiresExternalData,
} from './port_rules.mjs';

test('Android ports require a real APK asset', () => {
  assert.equal(isAndroidApkAsset({ name: 'game-arm64.apk' }), true);
  assert.equal(isAndroidApkAsset({ name: 'game.apk.sha256' }), false);
  assert.equal(isAndroidApkAsset({ name: 'game.apk.idsig' }), false);
  assert.equal(isAndroidApkAsset({ name: 'game.zip' }), false);
  assert.equal(isAndroidApkUrl('https://example.org/game.apk?download=1'), true);
  assert.equal(isAndroidApkUrl('https://example.org/game.apk.sha256'), false);
});

test('PC ports require complete installer or executable assets', () => {
  for (const name of ['game.exe', 'game.msi', 'game.dmg', 'game.AppImage', 'game.deb', 'game.rpm']) {
    assert.equal(isPcPackageAsset({ name }), true, name);
  }
  for (const name of ['source.zip', 'portable-build.zip', 'source.tar.gz', 'game.exe.sha256', 'debug.exe']) {
    assert.equal(isPcPackageAsset({ name }), false, name);
  }
  assert.equal(pcAsset([{ name: 'source.zip' }, { name: 'game.exe' }]).name, 'game.exe');
  assert.equal(isPcPackageUrl('https://example.org/game.exe?download=1'), true);
  assert.equal(isPcPackageUrl('https://example.org/source.zip'), false);
});

test('external game data and OBB requirements are detected', () => {
  assert.equal(requiresExternalData({ description: 'Requires OBB files to run.' }), true);
  assert.equal(requiresExternalData({}, 'Copy the original game assets into the data folder.'), true);
  assert.equal(requiresExternalData({}, 'You need the original game data files.'), true);
  assert.equal(requiresExternalData({ description: 'Standalone open-source port; no external assets required.' }), false);
  assert.equal(hasExternalDataAsset([{ name: 'main.123.com.example.obb' }]), true);
  assert.equal(hasExternalDataAsset([{ name: 'patch-2.zip' }]), true);
  assert.equal(hasExternalDataAsset([{ name: 'game-arm64.apk' }]), false);
});

test('GitHub repository slugs are normalized', () => {
  assert.equal(repositorySlug({ githubRepo: 'owner/project.git' }), 'owner/project');
  assert.equal(repositorySlug({ repoUrl: 'https://github.com/owner/project.git' }), 'owner/project');
  assert.equal(repositorySlug({ repoUrl: 'https://github.com/owner/project?tab=readme' }), 'owner/project');
  assert.equal(repositorySlug({ repoUrl: 'https://example.org/project' }), '');
});
