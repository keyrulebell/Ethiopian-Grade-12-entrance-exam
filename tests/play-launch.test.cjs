'use strict';

/**
 * Google Play launch gates regression test.
 *
 * A personal developer account created after 13 November 2023 has to clear a
 * fixed set of gates before an app can go live: identity verification,
 * device verification, a closed test with 12 testers opted in continuously
 * for 14 days, the production-access application, and package-name
 * registration for Android developer verification.
 *
 * The gates are recorded here so the checklist, the tooling and the listing
 * cannot quietly drift apart.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const launchPath = path.join(root, 'docs', 'play-launch.md');
const signToolPath = path.join(root, 'tools', 'sign-apk.ps1');

const launch = fs.readFileSync(launchPath, 'utf8');

test('the launch checklist records every account gate', () => {
  assert.match(launch, /13 November 2023/,
    'the checklist must state which accounts the testing requirement covers');

  // Identity and device verification.
  assert.match(launch, /identity verification/i, 'identity verification must be in the checklist');
  assert.match(launch, /device verification/i, 'device verification must be in the checklist');
  assert.match(launch, /Play Console mobile app/,
    'device verification happens in the Play Console mobile app');
  assert.match(launch, /Android 10/,
    'the checklist must record the device requirement');

  // The closed test.
  assert.match(launch, /12 testers/, 'the checklist must record the 12 tester requirement');
  assert.match(launch, /14 days|14 continuous days/, 'the checklist must record the 14 day requirement');
  assert.match(launch, /closed test/i, 'only the closed track counts');
  assert.match(launch, /opt(?:ed)?[- ]in/i, 'the opt-in rule must be recorded');
  assert.match(launch, /Apply for production/i, 'the production application must be in the checklist');

  // Android developer verification.
  assert.match(launch, /Android developer verification/,
    'package registration must be in the checklist');
  assert.match(launch, /package name/i, 'the package name registration must be recorded');

  // The official sources.
  for (const url of [
    'support.google.com/googleplay/android-developer/answer/14151465',
    'support.google.com/googleplay/android-developer/answer/14316361',
    'support.google.com/googleplay/android-developer/answer/16984799'
  ]) {
    assert.ok(launch.includes(url), 'the checklist must link the official page: ' + url);
  }
});

test('the checklist points at the pieces the launch needs', () => {
  assert.ok(launch.includes('docs/play-listing.md') || launch.includes('play-listing.md'),
    'the checklist must point at the store listing');
  assert.ok(launch.includes('play-app-signing.md'),
    'the checklist must point at the signing and data safety notes');
  assert.ok(launch.includes('privacy.html'),
    'the checklist must point at the privacy policy');

  assert.ok(fs.existsSync(signToolPath), 'the re-signing tool must exist');
  const tool = fs.readFileSync(signToolPath, 'utf8');
  assert.match(tool, /apksigner/, 'the re-signing tool must sign the APK');
  assert.match(tool, /zipalign/, 'the re-signing tool must align the APK first');
  assert.match(tool, /env:GRADE12_STORE_PASSWORD/,
    'the tool must pass the passwords through the environment, not the command line');
});

test('the launch checklist and the listing agree on what is uploaded', () => {
  const listing = fs.readFileSync(path.join(root, 'docs', 'play-listing.md'), 'utf8');
  assert.ok(listing.includes('app-release.aab'), 'the listing must name the bundle to upload');
  assert.ok(launch.includes('app-release.aab'), 'the checklist must name the bundle to upload');

  const privacy = fs.readFileSync(path.join(root, 'privacy.html'), 'utf8');
  const policyUrl = /<link rel="canonical" href="([^"]+)">/.exec(privacy);
  assert.ok(policyUrl, 'the policy must carry a canonical URL');
  assert.ok(launch.includes(policyUrl[1]),
    'the checklist must publish the same privacy policy URL the app does');
});
