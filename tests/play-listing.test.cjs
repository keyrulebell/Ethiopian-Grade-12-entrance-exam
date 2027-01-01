'use strict';

/**
 * Google Play listing regression test.
 *
 * The store listing is a set of facts about the app: the name, the short
 * description, the graphics and where they live. They drift quietly, so this
 * test keeps them honest - the name and the short description inside Play's
 * limits, the graphics at the sizes Play accepts, and the listing pointing at
 * the same privacy policy the app does.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const playDir = path.join(root, 'play');
const listingPath = path.join(root, 'docs', 'play-listing.md');
const privacyPath = path.join(root, 'privacy.html');
const iconPath = path.join(root, 'assets', 'icon-512.png');

function pngInfo(file) {
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a',
    path.basename(file) + ' must be a PNG');
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    // Colour type 6 (RGBA) or 4 (grey with alpha) carries a transparency channel.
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

test('the store listing stays inside Play\'s limits', () => {
  const name = fields['App name (30 characters max)'];
  assert.ok(name, 'the listing must declare the app name');
  assert.ok(name.length <= 30, 'the app name must be 30 characters or fewer: ' + name.length);

  const shortDescription = fields['Short description (80 characters max)'];
  assert.ok(shortDescription, 'the listing must declare the short description');
  assert.ok(shortDescription.length <= 80,
    'the short description must be 80 characters or fewer: ' + shortDescription.length);

  const full = /## Full description\n\n```\n([\s\S]*?)\n```/.exec(listing);
  assert.ok(full, 'the listing must carry the full description');
  assert.ok(full[1].length > 200, 'the full description must not be a placeholder');
  assert.ok(full[1].length <= 4000, 'the full description must be 4000 characters or fewer');
});

test('the listing declares the facts a reviewer checks', () => {
  assert.equal(fields['Category'], 'Education');
  assert.match(fields['Support email'], /^[^@\s]+@[^@\s]+$/);
  assert.equal(fields['Contains ads'], 'No');
  assert.match(fields['Target audience and content'], /13/);
  assert.equal(fields['Content rating (IARC)'], 'Everyone');
  assert.match(fields['App access'], /without sign[- ]?(in|up)/i);
  assert.match(fields['In-app purchases'], /No/);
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

test('the store graphics exist at the sizes Play accepts', () => {
  const feature = pngInfo(path.join(playDir, 'feature-graphic-1024x500.png'));
  assert.equal(feature.width, 1024, 'the feature graphic must be 1024 wide');
  assert.equal(feature.height, 500, 'the feature graphic must be 500 tall');
  assert.ok(!feature.hasAlpha, 'the feature graphic must not carry transparency');

  const icon = pngInfo(iconPath);
  assert.equal(icon.width, 512, 'the app icon must be 512 wide');
  assert.equal(icon.height, 512, 'the app icon must be 512 tall');

  const shots = fs.readdirSync(playDir).filter(file => /^phone-.*\.png$/.test(file));
  assert.ok(shots.length >= 2, 'Play needs at least two phone screenshots');
  for (const shot of shots) {
    const info = pngInfo(path.join(playDir, shot));
    assert.equal(info.width, 1920, shot + ' must be 1920 wide');
    assert.equal(info.height, 1080, shot + ' must be 1080 tall');
  }
});

test('the listing states the content the app actually ships', () => {
  const bank = fs.readFileSync(path.join(root, 'questions.js'), 'utf8');
  const practice = Number(/"practiceQuestions":\s*(\d+)/.exec(bank)[1]);
  const verifiedPast = Number(/"verifiedPastQuestions":\s*(\d+)/.exec(bank)[1]);
  assert.ok(practice > 0, 'the published bank must hold practice questions');

  // The number in the listing has to be the number in the app.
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
