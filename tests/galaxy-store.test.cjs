'use strict';

/**
 * Galaxy Store listing and launch regression test.
 *
 * The Galaxy Store listing is a set of facts about the app: the title, the
 * descriptions, the age rating, the graphics and where they live. They drift
 * quietly, so this test keeps them honest - the copy inside Galaxy Store's
 * own limits, the graphics at the sizes it accepts, and the listing pointing
 * at the same privacy policy the app does.
 *
 * It also keeps the two store routes apart: the Galaxy Store build installs
 * under its own package name, so a Galaxy Store install and a Google Play
 * install can sit on the same phone without one overwriting the other.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const playDir = path.join(root, 'play');
const listingPath = path.join(root, 'docs', 'galaxy-listing.md');
const signingPath = path.join(root, 'docs', 'galaxy-app-signing.md');
const launchPath = path.join(root, 'docs', 'galaxy-launch.md');
const privacyPath = path.join(root, 'privacy.html');
const iconPath = path.join(root, 'assets', 'icon-512.png');
const gradlePath = path.join(root, 'android', 'app', 'build.gradle');
const galaxyScriptPath = path.join(root, 'tools', 'build-android-galaxy.ps1');

const PLAY_PACKAGE = 'com.keyrulebell.grade12exam';
const GALAXY_PACKAGE = PLAY_PACKAGE + '.samsung';

function pngInfo(file) {
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a',
    path.basename(file) + ' must be a PNG');
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    hasAlpha: bytes[25] === 6 || bytes[25] === 4
  };
}

function listingFields(text) {
  const fields = {};
  for (const line of text.split('\n')) {
    const match = /^- \*\*(.+?):\*\*\s*(.+)$/.exec(line);
    if (match) fields[match[1].trim()] = match[2].trim();
  }
  return fields;
}

const listing = fs.readFileSync(listingPath, 'utf8');
const fields = listingFields(listing);
const signing = fs.readFileSync(signingPath, 'utf8');
const launch = fs.readFileSync(launchPath, 'utf8');

test('the listing stays inside Galaxy Store\'s limits', () => {
  const title = fields['App title (100 bytes max)'];
  assert.ok(title, 'the listing must declare the app title');
  assert.ok(Buffer.byteLength(title, 'utf8') <= 100,
    'the app title must be 100 bytes or fewer: ' + Buffer.byteLength(title, 'utf8'));

  const shortDescription = fields['Short description (40 bytes max)'];
  assert.ok(shortDescription, 'the listing must declare the short description');
  assert.ok(Buffer.byteLength(shortDescription, 'utf8') <= 40,
    'the short description must be 40 bytes or fewer: ' +
    Buffer.byteLength(shortDescription, 'utf8'));

  const full = /## Full description\n\n```\n([\s\S]*?)\n```/.exec(listing);
  assert.ok(full, 'the listing must carry the full description');
  assert.ok(full[1].length > 200, 'the full description must not be a placeholder');
  assert.ok(Buffer.byteLength(full[1], 'utf8') <= 4000,
    'the full description must be 4000 bytes or fewer');
});

test('the listing declares the facts a reviewer checks', () => {
  assert.equal(fields['Category'], 'Education');

  // Samsung rejects an app whose submitted name differs from the name on the
  // device, so the store title has to be the launcher label in strings.xml.
  const strings = fs.readFileSync(
    path.join(root, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml'), 'utf8');
  const appName = /<string name="app_name">([^<]+)<\/string>/.exec(strings);
  assert.ok(appName, 'the app must declare a launcher name');
  assert.equal(fields['App title (100 bytes max)'], appName[1].trim(),
    'the Galaxy Store title must be the name the app installs with');
  assert.match(fields['Support email'], /^[^@\s]+@[^@\s]+$/);
  assert.equal(fields['Paid'], 'No');
  assert.match(fields['In-app purchases'], /No/i);
  assert.equal(fields['Google Play services'], 'No');
  assert.equal(fields['GMS in the binary'], 'No',
    'the app ships no Google Play services, so the binary answers No');
  assert.match(fields['Age rating'], /12/);
  assert.match(fields['Price'], /Free/i);
});

test('the listing points at the same privacy policy the app does', () => {
  const policyUrl = fields['Privacy policy URL'];
  assert.match(policyUrl, /^https:\/\/keyrulebell\.github\.io\/Ethiopian-Grade-12-entrance-exam\/privacy\.html$/);

  const privacy = fs.readFileSync(privacyPath, 'utf8');
  assert.ok(privacy.includes(policyUrl),
    'privacy.html must link to the URL the listing publishes');
  assert.ok(privacy.includes(fields['Support email']),
    'the policy must carry the contact address the listing publishes');
});

test('the store graphics exist at the sizes Galaxy Store accepts', () => {
  const icon = pngInfo(iconPath);
  assert.equal(icon.width, 512, 'the app icon must be 512 wide');
  assert.equal(icon.height, 512, 'the app icon must be 512 tall');
  assert.ok(fs.statSync(iconPath).size <= 1024 * 1024,
    'the app icon must be under 1024 KB');

  const shots = fs.readdirSync(playDir).filter(file => /^phone-.*\.png$/.test(file));
  assert.ok(shots.length >= 4, 'Galaxy Store needs at least four screenshots');
  assert.ok(shots.length <= 8, 'Galaxy Store shows at most eight screenshots');
  for (const shot of shots) {
    const info = pngInfo(path.join(playDir, shot));
    assert.ok(info.width <= 3840 && info.height <= 3840,
      shot + ' must be within 3840 pixels on the longest edge');
    assert.ok(info.width / info.height <= 2,
      shot + ' must not exceed a 2:1 aspect ratio');
  }
});

test('the listing states the content the app actually ships', () => {
  const bank = fs.readFileSync(path.join(root, 'questions.js'), 'utf8');
  const practice = Number(/"practiceQuestions":\s*(\d+)/.exec(bank)[1]);
  const verifiedPast = Number(/"verifiedPastQuestions":\s*(\d+)/.exec(bank)[1]);
  assert.ok(practice > 0, 'the published bank must hold practice questions');

  assert.ok(listing.includes(practice + ' original practice questions'),
    'the listing must state how many questions the app ships: ' + practice);

  if (verifiedPast === 0) {
    // Nothing from a third party is in this release, so the listing must not
    // name a source or claim questions that are not in the app.
    assert.doesNotMatch(listing, /temari/i,
      'the listing must not name a third-party source while its content is withheld');
    assert.doesNotMatch(listing, /past[- ]papers?/i,
      'the listing must not claim past papers while its content is withheld');
    assert.match(listing, /No third-party content/i,
      'the listing must declare that it carries no third-party content');
    assert.match(listing, /original practice material/i,
      'the listing must declare its copyright position');
  }
});

test('the listing records what happens when a permission arrives', () => {
  assert.ok(listing.includes('source-permission.json'),
    'the listing must point at the permission record');
  assert.match(listing, /granted/i, 'the listing must record the permission status');
  assert.match(listing, /evidence/i, 'the listing must record the evidence');
  assert.match(listing, /versionCode/i, 'the listing must record the version bump');
  assert.match(listing, /attribution/i, 'the listing must record the attribution');
  assert.match(listing, /update/i, 'the listing must record that it ships as an update');
});

test('every graphic the listing names exists in the repository', () => {
  for (const match of listing.matchAll(/`([a-z0-9\-./]+\.png)`/g)) {
    const file = path.join(root, match[1]);
    assert.ok(fs.existsSync(file), 'the listing names a missing file: ' + match[1]);
  }
});

test('the Galaxy Store build installs under its own package name', () => {
  const gradle = fs.readFileSync(gradlePath, 'utf8');
  assert.match(gradle, /appIdSuffix/,
    'the Gradle file must accept the Galaxy Store package suffix');
  assert.ok(gradle.includes(PLAY_PACKAGE),
    'the Gradle file must keep the Google Play package name');

  assert.ok(fs.existsSync(galaxyScriptPath),
    'the Galaxy Store build script must exist');
  const script = fs.readFileSync(galaxyScriptPath, 'utf8');
  assert.match(script, /assembleRelease/,
    'the Galaxy Store build script must build a release APK');
  assert.match(script, /appIdSuffix/,
    'the Galaxy Store build script must pass the package suffix to Gradle');
  assert.match(script, /apksigner/,
    'the Galaxy Store build script must verify the APK signature');
  assert.match(script, /aapt2/,
    'the Galaxy Store build script must read the package name back out of the APK');
  assert.match(script, /debug certificate/i,
    'the Galaxy Store build script must refuse a debug-signed APK');

  assert.ok(fs.existsSync(path.join(root, 'tools', 'sign-apk.ps1')),
    'the signing tool must exist');
});

test('the signing notes hold the decisions a reviewer can check', () => {
  assert.match(signing, /no data collected, no data shared/i,
    'the signing notes must record the data answers');
  assert.match(signing, /google-services\.json/,
    'the signing notes must record why Firebase is not used');
  assert.match(signing, /16 KB/i,
    'the signing notes must record the 16 KB page size requirement');
  assert.match(signing, /64-bit/i,
    'the signing notes must record the 64-bit requirement');
  assert.match(signing, /API level 3[36]/,
    'the signing notes must record the target API level requirement');
  assert.match(signing, /\.samsung/,
    'the signing notes must record the Galaxy Store package suffix');
  assert.match(signing, /never leaves this machine/i,
    'the signing notes must record that the release key is not handed over');
});

test('the launch checklist records every account gate', () => {
  assert.match(launch, /Samsung account/i,
    'the checklist must record the Samsung account gate');
  assert.match(launch, /Seller Portal/i,
    'the checklist must record the Seller Portal registration');
  assert.match(launch, /commercial seller status/i,
    'the checklist must record the commercial seller status gate');
  assert.match(launch, /D-U-N-S/i,
    'the checklist must record the corporate application route');
  assert.match(launch, /review/i,
    'the checklist must record the review step');
});

test('the launch checklist points at the pieces the launch needs', () => {
  assert.ok(launch.includes('galaxy-listing.md'),
    'the checklist must point at the store listing');
  assert.ok(launch.includes('galaxy-app-signing.md'),
    'the checklist must point at the signing and data notes');
  assert.ok(launch.includes('privacy.html'),
    'the checklist must point at the privacy policy');
  assert.ok(launch.includes('android:apk:galaxy'),
    'the checklist must name the build that produces the upload');

  const privacy = fs.readFileSync(privacyPath, 'utf8');
  const policyUrl = /<link rel="canonical" href="([^"]+)">/.exec(privacy);
  assert.ok(policyUrl, 'the policy must carry a canonical URL');
  assert.ok(launch.includes(policyUrl[1]),
    'the checklist must publish the same privacy policy URL the app does');
});

test('the checklist records the account gate that blocks the upload', () => {
  // Seller Portal will not accept an Android binary from an account that is
  // not a corporate Commercial Distribution Seller, so the checklist has to
  // say so and has to distinguish the two kinds of commercial status.
  assert.match(launch, /Corporate Commercial Distribution Seller/i,
    'the checklist must name the status that Android apps need');
  assert.match(launch, /Watch apps only/i,
    'the checklist must record that the private route only allows Watch apps');
  assert.match(launch, /D-U-N-S/i,
    'the checklist must record the D-U-N-S authentication route');
  assert.match(launch, /business registration certificate/i,
    'the checklist must record the document route');
  assert.match(launch, /4 business days/i,
    'the checklist must record the review time');
  assert.match(launch, /Free Distribution Seller/,
    'the checklist must record the state of the account');
});

test('the checklist records the upload itself', () => {
  assert.match(launch, /android:apk:galaxy/,
    'the checklist must name the build that produces the upload');
  assert.match(launch, /app-release-samsung\.apk/,
    'the checklist must name the file to upload');
  assert.match(launch, /Google Mobile Services/,
    'the checklist must record the GMS question on the binary tab');
});

test('Ethiopia is reached through the Pan-Africa group', () => {
  // Galaxy Store has no Ethiopia country code. Ethiopia ships inside the
  // Pan-Africa (English) group, which carries free applications only - and
  // this app is free, so the group is open to it.
  assert.match(launch, /Pan-Africa \(English\)/,
    'the checklist must record the group that carries Ethiopia');
  assert.match(launch, /Ethiopia/i,
    'the checklist must record that Ethiopia is served through the group');
  assert.match(launch, /GPF/,
    'the checklist must record the group code');
});

test('the public Galaxy docs carry no private filing data or links to private docs', () => {
  const privateRefs = /galaxy-(?:business-registration|duns-application|commercial-application)|docs\/legal|keyrulebell-(?:unilateral-declaration|nominee-letter)/;
  for (const text of [listing, signing, launch]) {
    assert.doesNotMatch(text, privateRefs,
      'the public Galaxy docs must not reference private filing documents');
    assert.doesNotMatch(text, /\+251\s?9\d{2}[\s-]?\d{3}[\s-]?\d{3}/,
      'the public Galaxy docs must not publish a phone number');
    assert.doesNotMatch(text, /\b\d{16}\b/,
      'the public Galaxy docs must not publish a national ID number');
  }
});
