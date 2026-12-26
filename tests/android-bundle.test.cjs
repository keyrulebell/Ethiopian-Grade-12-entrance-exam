'use strict';

/**
 * Android App Bundle regression test.
 *
 * Google Play takes an .aab, not an .apk, so the bundle path needs its own
 * coverage: this runs tools/build-android-bundle-release.ps1 (web build ->
 * Capacitor sync -> Gradle bundleRelease -> signer check) and then validates
 * the bundle archive, its web assets and its signature files. It also guards
 * the rule that the upload key never ends up in the repository.
 *
 * Set ANDROID_TEST_SKIP_BUILD=1 to validate an existing bundle without
 * re-running Gradle.
 *
 * This suite and tests/android-packaging.test.cjs both run `cap sync android`,
 * which writes into the same Android directories. Run them one at a time:
 * `npm run test:android` then `npm run test:android:bundle`.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist-android');
const bundlePath = path.join(root, 'android', 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab');
const buildScript = path.join(root, 'tools', 'build-android-bundle-release.ps1');
const packageJsonPath = path.join(root, 'package.json');
const playSigningDoc = path.join(root, 'docs', 'play-app-signing.md');
const gitignorePath = path.join(root, '.gitignore');

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function walkFiles(dir, base) {
  const prefix = base || '';
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full, rel));
    else results.push(rel);
  }
  return results.sort();
}

// A bundle is a ZIP archive, so the central directory lists its contents.
function parseZip(buffer) {
  assert.ok(buffer.length > 22, 'bundle archive is too small');
  assert.equal(buffer.subarray(0, 4).toString('hex'), '504b0304', 'archive must start with a local file header');

  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  assert.ok(eocd >= 0, 'ZIP end-of-central-directory record not found');

  const entryCount = buffer.readUInt16LE(eocd + 10);
  const cdSize = buffer.readUInt32LE(eocd + 12);
  const cdOffset = buffer.readUInt32LE(eocd + 16);

  const entries = new Map();
  let cursor = cdOffset;
  for (let i = 0; i < entryCount; i += 1) {
    assert.equal(buffer.readUInt32LE(cursor), 0x02014b50,
      'central directory entry ' + i + ' must start with its signature');
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8');

    const localNameLen = buffer.readUInt16LE(localOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);

    let data;
    if (method === 0) {
      data = Buffer.from(compressed);
    } else {
      assert.equal(method, 8, 'unsupported compression method ' + method + ' for ' + name);
      data = zlib.inflateRawSync(compressed);
    }
    assert.equal(data.length, uncompressedSize, 'uncompressed size mismatch for ' + name);

    entries.set(name, { name, size: uncompressedSize, data });
    cursor += 46 + nameLen + extraLen + commentLen;
  }
  assert.equal(cursor, cdOffset + cdSize, 'central directory size must match its entries');
  return entries;
}

test('release bundle build, archive contents and signing', { timeout: 900000 }, () => {
  const skipBuild = process.env.ANDROID_TEST_SKIP_BUILD === '1';
  if (process.platform !== 'win32' && !fs.existsSync(bundlePath)) {
    return; // Nothing to verify on non-Windows hosts without prebuilt artifacts.
  }

  if (!skipBuild) {
    assert.ok(fs.existsSync(buildScript), 'tools/build-android-bundle-release.ps1 must exist');
    const result = spawnSync('powershell', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', buildScript
    ], {
      cwd: root,
      encoding: 'utf8',
      timeout: 870000,
      maxBuffer: 64 * 1024 * 1024,
      env: process.env
    });
    const stdout = result.stdout || '';
    const stderr = result.stderr || '';
    assert.equal(result.error, undefined, 'failed to spawn the bundle build script: ' + (result.error && result.error.message));
    assert.equal(result.status, 0,
      'tools/build-android-bundle-release.ps1 failed with exit code ' + result.status + '\n' +
      '--- stdout (tail) ---\n' + stdout.slice(-4000) + '\n--- stderr (tail) ---\n' + stderr.slice(-4000));
    assert.match(stdout, /Signed release bundle ready:/, 'the build script should report the finished bundle');
  }

  // ---------- The bundle exists and is a readable archive ----------
  assert.ok(fs.existsSync(bundlePath), 'bundle not found: ' + bundlePath);
  const bundleBuffer = fs.readFileSync(bundlePath);
  assert.ok(bundleBuffer.length > 1024 * 1024,
    'bundle looks too small (' + bundleBuffer.length + ' bytes)');
  const entries = parseZip(bundleBuffer);

  // ---------- Android payload ----------
  assert.ok(entries.has('base/manifest/AndroidManifest.xml'), 'bundle must contain the manifest');
  assert.ok(entries.has('base/resources.pb'), 'bundle must contain the resource table');
  const dexEntries = [...entries.keys()].filter(name => /^base\/dex\/classes\d*\.dex$/.test(name));
  assert.ok(dexEntries.length >= 1, 'bundle must contain at least one classes.dex');
  for (const dexName of dexEntries) {
    assert.match(entries.get(dexName).data.subarray(0, 8).toString('latin1'), /^dex\n\d{3}\0$/,
      dexName + ' must start with the DEX magic header');
  }
  assert.ok(entries.has('base/assets/capacitor.config.json'), 'bundle must bundle the Capacitor config');
  const bundleConfig = JSON.parse(entries.get('base/assets/capacitor.config.json').data.toString('utf8'));
  assert.equal(bundleConfig.appId, 'com.keyrulebell.grade12exam');
  assert.equal(bundleConfig.webDir, 'dist-android');

  // The bundle ships only original practice questions: while the written
  // permission is withheld, the published bank carries no sourced questions.
  const bankText = entries.get('base/assets/public/questions.js').data.toString('utf8');
  const shippedPractice = Number(/"practiceQuestions":\s*(\d+)/.exec(bankText)[1]);
  const shippedPast = Number(/"verifiedPastQuestions":\s*(\d+)/.exec(bankText)[1]);
  assert.ok(shippedPractice > 0, 'the bundle must carry the practice questions');
  const permission = JSON.parse(
    fs.readFileSync(path.join(root, 'docs', 'source-permission.json'), 'utf8'));
  if (permission.status !== 'granted') {
    assert.equal(shippedPast, 0,
      'the bundle must carry no sourced questions while the permission is withheld');
    assert.doesNotMatch(bankText, /temari/i,
      'the shipped bank must not name a third-party source while its material is withheld');
  }

  // ---------- The web assets travel with the bundle ----------
  assert.ok(fs.existsSync(distDir), 'dist/ must exist; run npm run build:web first');
  const distFiles = walkFiles(distDir);
  assert.ok(distFiles.length > 20, 'dist/ should contain the deployable app, found ' + distFiles.length + ' files');
  for (const rel of distFiles) {
    const entry = entries.get('base/assets/public/' + rel);
    assert.ok(entry, 'bundle is missing bundled web asset base/assets/public/' + rel);
    const distBytes = fs.readFileSync(path.join(distDir, rel));
    assert.equal(entry.size, distBytes.length, 'bundle asset size mismatch for ' + rel);
    assert.equal(sha256(entry.data), sha256(distBytes), 'bundle asset content mismatch for ' + rel);
  }
  // The Capacitor bridge stubs are added by the sync and must be in the bundle too.
  for (const stub of ['cordova.js', 'cordova_plugins.js']) {
    assert.ok(entries.has('base/assets/public/' + stub), 'bundle must carry the Capacitor stub ' + stub);
  }

  // No maintainer docs in the bundle: the source-permission record and the
  // other papers stay on the website.
  const docsInBundle = [...entries.keys()].filter(name => name.startsWith('base/assets/public/docs/'));
  assert.deepEqual(docsInBundle, [], 'the bundle must not carry the docs/ folder');

  // ---------- It is signed ----------
  const manifestEntry = entries.get('META-INF/MANIFEST.MF');
  assert.ok(manifestEntry, 'bundle must carry META-INF/MANIFEST.MF');
  assert.ok(manifestEntry.size > 0, 'the bundle manifest must not be empty');
  const signatureFiles = [...entries.keys()].filter(name => /^META-INF\/[^/]+\.(SF|RSA|DSA|EC)$/.test(name));
  assert.ok(signatureFiles.length >= 2,
    'bundle must carry the signature files Play checks, found ' + JSON.stringify(signatureFiles));
});

test('the release bundle path is wired up and documented', () => {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  assert.ok(pkg.scripts['android:aab:release'], 'package.json must expose an android:aab:release script');
  assert.match(pkg.scripts['android:aab:release'], /build-android-bundle-release\.ps1/,
    'android:aab:release must run the bundle build script');

  const script = fs.readFileSync(buildScript, 'utf8');
  assert.match(script, /bundleRelease/, 'the bundle script must run Gradle bundleRelease');
  assert.doesNotMatch(script, /assembleRelease/, 'the bundle script must not build an APK');
  assert.match(script, /keytool/, 'the bundle script must verify the signer certificate');
  assert.match(script, /debug certificate/, 'the bundle script must refuse a debug-signed bundle');

  assert.ok(fs.existsSync(playSigningDoc), 'docs/play-app-signing.md must exist');
  const doc = fs.readFileSync(playSigningDoc, 'utf8');
  assert.match(doc, /upload key/i, 'the Play doc must explain the upload key');
  assert.match(doc, /app-signing key/i, 'the Play doc must explain the app-signing key');
  assert.match(doc, /upload key reset/i, 'the Play doc must record the upload-key reset path');
  assert.match(doc, /android-release-keys/, 'the Play doc must record where the keystore backup lives');
});

test('the upload key is never tracked in the repository', () => {
  const gitignore = fs.readFileSync(gitignorePath, 'utf8');
  assert.match(gitignore, /android\/keystore\.properties/, 'keystore.properties must stay git-ignored');
  assert.match(gitignore, /keystore/, 'keystore files must stay git-ignored');

  const tracked = spawnSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' });
  if (tracked.status !== 0) return; // Not a git checkout: nothing to assert.
  const files = (tracked.stdout || '').split(/\r?\n/).filter(Boolean);
  for (const file of files) {
    const lower = file.toLowerCase();
    assert.ok(!/keystore\.properties$/.test(lower), 'keystore.properties must not be tracked: ' + file);
    assert.ok(!/\.(keystore|jks|p12|pfx)$/.test(lower), 'a key file must not be tracked: ' + file);
  }
});
