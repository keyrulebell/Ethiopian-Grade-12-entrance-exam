'use strict';

/**
 * Android version regression test.
 *
 * Google Play rejects an upload whose versionCode is not higher than the one
 * already on the listing, and the first upload carries versionCode 1. This
 * test keeps three things in step: the version in the Gradle file, the version
 * inside the committed release APK, and the version the checksum file records.
 * When versionCode is raised for the next upload, all three have to move.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const gradlePath = path.join(root, 'android', 'app', 'build.gradle');
const apkPath = path.join(root, 'release', 'grade12-entrance-exam-1.0-release.apk');
const checksumsPath = path.join(root, 'release', 'CHECKSUMS.txt');

const gradle = fs.readFileSync(gradlePath, 'utf8');
const versionCode = Number(/versionCode\s+(\d+)/.exec(gradle)[1]);
const versionName = /versionName\s+"([^"]+)"/.exec(gradle)[1];
const applicationId = /applicationId\s+"([^"]+)"/.exec(gradle)[1];

function aapt2Path() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT
    || path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
  const buildTools = path.join(sdk, 'build-tools');
  if (!fs.existsSync(buildTools)) return null;
  const versions = fs.readdirSync(buildTools, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .filter(name => /^\d/.test(name))
    .sort((a, b) => Number(b.split('.')[0]) - Number(a.split('.')[0]) || Number(b.split('.')[1]) - Number(a.split('.')[1]));
  for (const version of versions) {
    const candidate = path.join(buildTools, version, 'aapt2.exe');
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

test('the Gradle file carries the version and the package name', () => {
  assert.ok(Number.isInteger(versionCode) && versionCode > 0, 'versionCode must be a positive integer');
  assert.ok(versionName, 'versionName must be set');
  assert.equal(applicationId, 'com.keyrulebell.grade12exam');
});

test('the committed release APK carries that version', (t) => {
  if (!fs.existsSync(apkPath)) {
    t.skip('no committed release APK');
    return;
  }
  const aapt2 = aapt2Path();
  if (!aapt2) {
    t.skip('aapt2 is not available');
    return;
  }
  const result = spawnSync(aapt2, ['dump', 'badging', apkPath], { encoding: 'utf8' });
  assert.equal(result.status, 0, 'aapt2 must read the release APK');
  const line = /^package:.*$/m.exec(result.stdout);
  assert.ok(line, 'aapt2 must report the package line');
  assert.match(line[0], new RegExp("versionCode='" + versionCode + "'"),
    'the release APK must carry versionCode ' + versionCode);
  assert.match(line[0], new RegExp("versionName='" + versionName + "'"),
    'the release APK must carry versionName ' + versionName);
});

test('the checksum file records the version that was released', () => {
  if (!fs.existsSync(checksumsPath)) {
    assert.fail('release/CHECKSUMS.txt must exist');
  }
  const checksums = fs.readFileSync(checksumsPath, 'utf8');
  assert.ok(checksums.includes('versionCode ' + versionCode),
    'the checksum file must record versionCode ' + versionCode);
  assert.ok(checksums.includes('versionName ' + versionName),
    'the checksum file must record versionName ' + versionName);
});

test('the release builds print the version they carry', () => {
  for (const script of ['tools/build-android-release.ps1', 'tools/build-android-bundle-release.ps1']) {
    const source = fs.readFileSync(path.join(root, script), 'utf8');
    assert.match(source, /versionCode/, script + ' must read the version it is about to ship');
  }
});
