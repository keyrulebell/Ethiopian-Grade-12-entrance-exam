'use strict';

/**
 * Android packaging regression test.
 *
 * Kept separate from the fast unit and browser suites (`npm run test:android`):
 * it runs tools/build-android.ps1 (web build -> Capacitor sync -> Gradle
 * assembleDebug) and then validates both the synced web assets and the APK
 * archive itself. Set ANDROID_TEST_SKIP_BUILD=1 to validate existing artifacts
 * without re-running Gradle.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const androidDistDir = path.join(root, 'dist-android');
const publicDir = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'public');
const apkPath = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const capacitorConfigPath = path.join(root, 'capacitor.config.json');
const androidCapConfigPath = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'capacitor.config.json');
const gradlePath = path.join(root, 'android', 'app', 'build.gradle');
const buildScript = path.join(root, 'tools', 'build-android.ps1');

// Capacitor appends these bridge stubs when syncing web assets into Android.
const CAPACITOR_ADDED_FILES = ['cordova.js', 'cordova_plugins.js'];

function walkFiles(dir, base) {
  const prefix = base || '';
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full, rel));
    else results.push(rel);
  }
  return results.sort();
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function parseZip(buffer) {
  assert.ok(buffer.length > 22, 'ZIP archive is too small');
  assert.equal(buffer.subarray(0, 4).toString('hex'), '504b0304', 'archive must start with a local file header');

  // End of central directory record (the comment is empty for build outputs,
  // so scan backwards for the signature and validate the record).
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  assert.ok(eocd >= 0, 'ZIP end-of-central-directory record not found');

  const diskNumber = buffer.readUInt16LE(eocd + 4);
  const cdDisk = buffer.readUInt16LE(eocd + 6);
  assert.equal(diskNumber, 0, 'multi-disk ZIPs are not expected');
  assert.equal(cdDisk, 0, 'multi-disk ZIPs are not expected');
  const entryCount = buffer.readUInt16LE(eocd + 10);
  const cdSize = buffer.readUInt32LE(eocd + 12);
  const cdOffset = buffer.readUInt32LE(eocd + 16);
  assert.ok(entryCount > 0, 'ZIP should contain entries');
  assert.ok(cdOffset + cdSize <= eocd, 'central directory must fit before EOCD');

  const entries = new Map();
  let cursor = cdOffset;
  for (let i = 0; i < entryCount; i += 1) {
    assert.equal(buffer.readUInt32LE(cursor), 0x02014b50,
      `central directory entry ${i} must start with its signature`);
    const flags = buffer.readUInt16LE(cursor + 8);
    const method = buffer.readUInt16LE(cursor + 10);
    const crc = buffer.readUInt32LE(cursor + 16);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8');
    assert.ok(!entries.has(name), `duplicate ZIP entry: ${name}`);
    assert.equal(flags & 0x1, 0, `entry ${name} should not be encrypted`);
    assert.ok(method === 0 || method === 8, `unsupported compression method ${method} for ${name}`);

    assert.equal(buffer.readUInt32LE(localOffset), 0x04034b50,
      `local header missing for ${name}`);
    const localNameLen = buffer.readUInt16LE(localOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localOffset + 28);
    const localName = buffer.subarray(localOffset + 30, localOffset + 30 + localNameLen).toString('utf8');
    assert.equal(localName, name, `local/central filename mismatch for ${name}`);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
    let data;
    if (method === 0) {
      data = compressed;
    } else {
      try {
        data = zlib.inflateRawSync(compressed);
      } catch (error) {
        assert.fail(`failed to inflate ${name}: ${error.message}`);
      }
    }
    assert.equal(data.length, uncompressedSize, `uncompressed size mismatch for ${name}`);
    assert.equal(zlib.crc32(data) >>> 0, crc >>> 0, `CRC mismatch for ${name}`);

    entries.set(name, { name, method, size: uncompressedSize, data });
    cursor += 46 + nameLen + extraLen + commentLen;
  }
  assert.equal(cursor, cdOffset + cdSize, 'central directory size must match its entries');
  return { entries, entryCount, cdOffset, eocd };
}

function readSigningBlockSize(buffer, cdOffset) {
  // APK Signature Scheme v2/v3 block sits immediately before the central directory
  // and ends with the 16-byte magic "APK Sig Block 42" plus two uint64 sizes.
  if (cdOffset < 32) return null;
  const magic = buffer.subarray(cdOffset - 16, cdOffset).toString('latin1');
  if (magic !== 'APK Sig Block 42') return null;
  const sizeFooter = Number(buffer.readBigUInt64LE(cdOffset - 24));
  const sizeHeader = Number(buffer.readBigUInt64LE(cdOffset - sizeFooter - 8));
  return { sizeFooter, sizeHeader, total: sizeFooter + 8 };
}

test('Android debug APK packaging build, archive integrity, and synced web assets', {
  timeout: 600000
}, () => {
  const skipBuild = process.env.ANDROID_TEST_SKIP_BUILD === '1';
  if (process.platform !== 'win32' && !fs.existsSync(apkPath)) {
    return; // Nothing to verify on non-Windows hosts without prebuilt artifacts.
  }

  let buildStdout = '';
  let buildStderr = '';
  if (!skipBuild) {
    assert.ok(fs.existsSync(buildScript), 'tools/build-android.ps1 must exist');
    const result = spawnSync('powershell', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', buildScript
    ], {
      cwd: root,
      encoding: 'utf8',
      timeout: 570000,
      maxBuffer: 64 * 1024 * 1024,
      env: process.env
    });
    buildStdout = result.stdout || '';
    buildStderr = result.stderr || '';
    assert.equal(result.error, undefined, `failed to spawn build-android.ps1: ${result.error && result.error.message}`);
    assert.equal(result.status, 0,
      `tools/build-android.ps1 failed with exit code ${result.status}\n` +
      `--- stdout (tail) ---\n${buildStdout.slice(-4000)}\n--- stderr (tail) ---\n${buildStderr.slice(-4000)}`);
    assert.match(buildStdout, /APK ready:/, 'build script should report the finished APK');
  }

  // ---------- Capacitor configuration parity ----------
  assert.ok(fs.existsSync(capacitorConfigPath), 'capacitor.config.json must exist');
  const capConfig = JSON.parse(fs.readFileSync(capacitorConfigPath, 'utf8'));
  const gradleSource = fs.readFileSync(gradlePath, 'utf8');
  const gradleAppId = /applicationId\s+["']([^"']+)["']/.exec(gradleSource);
  assert.ok(gradleAppId, 'android/app/build.gradle must declare applicationId');
  assert.equal(capConfig.webDir, 'dist-android', 'Capacitor webDir must point at the Android variant dist-android/');
  assert.equal(capConfig.appId, gradleAppId[1], 'Capacitor appId must match Gradle applicationId');
  assert.equal(capConfig.appId, 'com.keyrulebell.grade12exam');
  assert.ok(fs.existsSync(androidCapConfigPath), 'synced capacitor.config.json must exist in Android assets');
  const syncedCapConfig = JSON.parse(fs.readFileSync(androidCapConfigPath, 'utf8'));
  assert.equal(syncedCapConfig.appId, capConfig.appId);
  assert.equal(syncedCapConfig.appName, capConfig.appName);
  assert.equal(syncedCapConfig.webDir, capConfig.webDir);

  // ---------- Synced assets mirror dist-android/ exactly ----------
  assert.ok(fs.existsSync(distDir), 'dist/ must exist; run npm run build:web first');
  assert.ok(fs.existsSync(androidDistDir), 'dist-android/ must exist; run npm run build:web first');
  assert.ok(fs.existsSync(publicDir), 'Android public assets directory must exist');
  const distFiles = walkFiles(androidDistDir);
  const publicFiles = walkFiles(publicDir);
  // The app carries the deployable set without the maintainer docs. The
  // past-paper pages are not published while no written permission is on file.
  assert.ok(distFiles.length > 20, `dist/ should contain the deployable app, found ${distFiles.length} files`);
  assert.ok(distFiles.includes('index.html'), 'dist/ must include index.html');
  assert.ok(distFiles.includes('questions.js'), 'dist/ must include questions.js');
  assert.ok(distFiles.includes('service-worker.js'), 'dist/ must include service-worker.js');
  assert.ok(distFiles.includes('app.js') && distFiles.includes('tutor.js') && distFiles.includes('styles.css'));

  const extras = publicFiles.filter(file => !distFiles.includes(file));
  for (const extra of extras) {
    assert.ok(CAPACITOR_ADDED_FILES.includes(extra),
      `unexpected file in Android public assets: ${extra}`);
  }
  for (const requiredExtra of CAPACITOR_ADDED_FILES) {
    assert.ok(publicFiles.includes(requiredExtra),
      `Capacitor bridge file missing from Android public assets: ${requiredExtra}`);
  }

  // The app carries no maintainer docs. The source-permission record and the
  // other papers explain the provenance of the published questions, and they
  // belong on the website, not inside a shipped app.
  const docsInApp = publicFiles.filter(file => file.startsWith('docs/'));
  assert.deepEqual(docsInApp, [], 'the Android assets must not carry the docs/ folder');
  assert.ok(fs.existsSync(path.join(distDir, 'docs', 'source-permission.json')),
    'the website mirror must still carry docs/source-permission.json');

  for (const rel of distFiles) {
    // The app is packaged from dist-android/, the website mirror without the
    // docs folder and with the third-party provenance prose dropped, so the
    // synced assets have to match that variant rather than the website copy.
    const distFile = path.join(androidDistDir, rel);
    const publicFile = path.join(publicDir, rel);
    assert.ok(fs.existsSync(publicFile), `Android public assets missing ${rel}; run npm run android:sync`);
    const sourceBytes = fs.readFileSync(distFile);
    const syncedBytes = fs.readFileSync(publicFile);
    assert.equal(syncedBytes.length, sourceBytes.length,
      `Android public asset size differs from dist/${rel}`);
    assert.equal(sha256(syncedBytes), sha256(sourceBytes),
      `Android public asset differs from dist/${rel}; run npm run android:sync`);
  }

  // ---------- APK archive ----------
  assert.ok(fs.existsSync(apkPath), `APK not found: ${apkPath}`);
  const apkBuffer = fs.readFileSync(apkPath);
  assert.ok(apkBuffer.length > 5 * 1024 * 1024,
    `debug APK looks too small (${apkBuffer.length} bytes)`);
  const zip = parseZip(apkBuffer);

  // Native Android payload.
  const manifestEntry = zip.entries.get('AndroidManifest.xml');
  assert.ok(manifestEntry, 'APK must contain AndroidManifest.xml');
  assert.ok(manifestEntry.size > 100, 'binary AndroidManifest.xml should not be empty');
  assert.equal(manifestEntry.data.readUInt16LE(0), 0x0003,
    'AndroidManifest.xml should be compiled Android binary XML');
  const resourcesEntry = zip.entries.get('resources.arsc');
  assert.ok(resourcesEntry && resourcesEntry.size > 100, 'APK must contain resources.arsc');

  // Launcher / home-screen icons: adaptive XML plus legacy and foreground
  // mipmaps must be packaged at the expected densities and sizes.
  for (const entry of [
    'res/mipmap-anydpi-v26/ic_launcher.xml',
    'res/mipmap-anydpi-v26/ic_launcher_round.xml',
    'res/mipmap-xxxhdpi-v4/ic_launcher.png',
    'res/mipmap-xxxhdpi-v4/ic_launcher_round.png',
    'res/mipmap-xxxhdpi-v4/ic_launcher_foreground.png',
    'res/mipmap-xxxhdpi-v4/ic_launcher_background.png'
  ]) {
    assert.ok(zip.entries.has(entry), `APK must bundle launcher resource ${entry}`);
  }
  for (const [entry, expectedSize] of [
    ['res/mipmap-xxxhdpi-v4/ic_launcher.png', 192],
    ['res/mipmap-xxxhdpi-v4/ic_launcher_round.png', 192],
    ['res/mipmap-xxxhdpi-v4/ic_launcher_foreground.png', 432],
    ['res/mipmap-xxxhdpi-v4/ic_launcher_background.png', 432]
  ]) {
    const png = zip.entries.get(entry).data;
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${entry} must be a PNG`);
    assert.equal(png.readUInt32BE(16), expectedSize, `${entry} width`);
    assert.equal(png.readUInt32BE(20), expectedSize, `${entry} height`);
  }
  const dexEntries = [...zip.entries.keys()].filter(name => /^classes\d*\.dex$/.test(name));
  assert.ok(dexEntries.length >= 1, 'APK must contain at least one classes.dex');
  for (const dexName of dexEntries) {
    const dex = zip.entries.get(dexName);
    assert.match(dex.data.subarray(0, 8).toString('latin1'), /^dex\n\d{3}\0$/,
      `${dexName} must start with the DEX magic header`);
  }
  const apkConfig = zip.entries.get('assets/capacitor.config.json');
  assert.ok(apkConfig, 'APK must bundle assets/capacitor.config.json');
  const apkConfigJson = JSON.parse(apkConfig.data.toString('utf8'));
  assert.equal(apkConfigJson.appId, capConfig.appId);
  assert.equal(apkConfigJson.webDir, 'dist-android');

  // Every synced public asset (all dist files plus the Capacitor stubs) must be
  // packed into the APK byte-for-byte, with no stale web files left behind.
  const apkPublicEntries = new Map();
  for (const [name, entry] of zip.entries) {
    if (!name.startsWith('assets/public/')) continue;
    apkPublicEntries.set(name.slice('assets/public/'.length), entry);
  }
  const apkPublicNames = [...apkPublicEntries.keys()].sort();
  assert.deepEqual(apkPublicNames, publicFiles,
    'APK assets/public must match the synced Android public directory exactly');
  const docsInApk = apkPublicNames.filter(name => name.startsWith('docs/'));
  assert.deepEqual(docsInApk, [], 'the APK must not carry the docs/ folder');

  for (const rel of distFiles) {
    const entry = apkPublicEntries.get(rel);
    assert.ok(entry, `APK is missing bundled web asset assets/public/${rel}`);
    const distBytes = fs.readFileSync(path.join(androidDistDir, rel));
    assert.equal(entry.size, distBytes.length, `APK asset size mismatch for ${rel}`);
    assert.equal(sha256(entry.data), sha256(distBytes), `APK asset content mismatch for ${rel}`);
  }

  // The packaged service worker must use the same scoped cache names as dist/.
  const packagedSw = apkPublicEntries.get('service-worker.js').data.toString('utf8');
  const distSw = fs.readFileSync(path.join(androidDistDir, 'service-worker.js'), 'utf8');
  assert.equal(packagedSw, distSw);
  const shellName = /const SHELL_CACHE_NAME = '([^']+)';/.exec(packagedSw);
  const bankName = /const BANK_CACHE_NAME = '([^']+)';/.exec(packagedSw);
  assert.ok(shellName && shellName[1].startsWith('g12-entrance-shell-'),
    'packaged service worker must declare a scoped shell cache name');
  assert.ok(bankName && bankName[1].startsWith('g12-entrance-bank-'),
    'packaged service worker must declare a scoped bank cache name');
  assert.match(bankName[1], /-[0-9a-f]{12}$/, 'bank cache name should carry a short content hash');
  assert.match(shellName[1], /-[0-9a-f]{12}$/, 'shell cache name should carry a short content hash');
  assert.notEqual(shellName[1], bankName[1], 'shell and bank caches must remain separate');

  // Debug APK must be signed (APK Signature Scheme v2 block) and well-formed.
  const signing = readSigningBlockSize(apkBuffer, zip.cdOffset);
  assert.ok(signing, 'APK must contain an APK Signature Scheme v2 signing block');
  assert.ok(signing.sizeFooter > 24, 'APK signing block size must be positive');
  assert.equal(signing.sizeFooter, signing.sizeHeader,
    'APK signing block header/footer sizes must match');
  assert.equal(zip.eocd, apkBuffer.length - 22,
    'EOCD should sit at the end of the APK with no trailing garbage');
});
