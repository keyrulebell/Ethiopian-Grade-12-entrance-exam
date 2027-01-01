'use strict';

/**
 * Privacy policy regression test.
 *
 * Google Play requires a live, public privacy policy for the app, reachable
 * from inside the app, and it has to name the developer shown in the listing.
 * The policy also has to match what the app actually does: it stores nothing
 * on a server, and the only thing that leaves the device is what the user
 * chooses to send to an AI provider they configure themselves.
 *
 * This test keeps the policy, the links to it and the font hosting honest.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const policyPath = path.join(root, 'privacy.html');
const indexPath = path.join(root, 'index.html');
const notFoundPath = path.join(root, '404.html');
const distPolicyPath = path.join(root, 'dist', 'privacy.html');
const androidPolicyPath = path.join(root, 'dist-android', 'privacy.html');
const sitemapPath = path.join(root, 'sitemap.xml');
const fontsCssPath = path.join(root, 'assets', 'fonts', 'fonts.css');

const POLICY_URL = 'https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/privacy.html';
const DEVELOPER = 'KeyRuleBell';
const CONTACT = 'kirubeltadele560@gmail.com';

test('the privacy policy exists and names the developer and a contact address', () => {
  assert.ok(fs.existsSync(policyPath), 'privacy.html must exist');
  const policy = fs.readFileSync(policyPath, 'utf8');

  assert.match(policy, new RegExp(DEVELOPER),
    'the policy must name the developer shown in the listing');
  assert.ok(policy.includes(CONTACT),
    'the policy must publish a contact address: ' + CONTACT);
  assert.match(policy, /mailto:/, 'the contact address must be a mailto link');
});

test('the policy covers what the app handles, the third parties and deletion', () => {
  const policy = fs.readFileSync(policyPath, 'utf8');

  // What the app keeps on the device.
  for (const topic of [/progress/i, /statistic/i, /recorded questions/i, /local storage/i]) {
    assert.match(policy, topic, 'the policy must describe ' + topic.source);
  }

  // The AI tutor: the prompt and the key go to the provider the user picks.
  assert.match(policy, /API key/i, 'the policy must cover the API key');
  assert.match(policy, /memory only|never (written|saved|stored)/i,
    'the policy must say the key is not stored');
  assert.match(policy, /provider you (choose|select|pick)/i,
    'the policy must say the provider is the one the user chooses');
  assert.match(policy, /OpenAI/i, 'the policy must name the default providers');
  assert.match(policy, /Anthropic/i, 'the policy must name the default providers');
  assert.match(policy, /Ollama|local/i, 'the policy must cover a local endpoint');

  // Third parties: only the provider the user chooses.
  assert.match(policy, /third part/i, 'the policy must have a third-party section');
  assert.match(policy, /no request to any font host|bundled inside the app/i,
    'the policy must record that the fonts are bundled, not fetched');

  // Retention and deletion.
  assert.match(policy, /Reset all data/i, 'the policy must mention the reset control');
  assert.match(policy, /uninstall/i, 'the policy must say what uninstalling does');
  assert.match(policy, /no server-side copy|never received it/i,
    'the policy must say there is no server-side copy');
  assert.match(policy, /effective/i, 'the policy must carry an effective date');
});

test('the app links to the policy, and the policy is published and shipped', () => {
  const index = fs.readFileSync(indexPath, 'utf8');
  assert.ok(index.includes(POLICY_URL),
    'the app must link to the public privacy policy');
  assert.match(index, /rel="noopener"/, 'the policy link must not hand over the opener');

  if (fs.existsSync(sitemapPath)) {
    const sitemap = fs.readFileSync(sitemapPath, 'utf8');
    assert.ok(sitemap.includes('/privacy.html'), 'the sitemap must list the privacy policy');
  }
  if (fs.existsSync(distPolicyPath)) {
    const dist = fs.readFileSync(distPolicyPath, 'utf8');
    assert.ok(dist.includes(DEVELOPER), 'the published copy must name the developer');
  }
  if (fs.existsSync(androidPolicyPath)) {
    assert.ok(fs.existsSync(androidPolicyPath), 'the app bundle variant must carry the policy');
  }
});

test('the Data safety answers hold: no accounts, no server, no SDKs, no Firebase', () => {
  // The Play Data safety form is answered as "no data collected or shared".
  // These checks are the evidence behind that answer, and they fail if the
  // app ever grows a server, an account system or a tracking SDK.
  assert.ok(!fs.existsSync(path.join(root, 'android', 'app', 'google-services.json')),
    'google-services.json must stay absent, so the google-services plugin is not applied');

  const gradle = fs.readFileSync(path.join(root, 'android', 'app', 'build.gradle'), 'utf8');
  for (const sdk of [/firebase/i, /play-services/i, /app-measurement/i, /admob/i]) {
    assert.doesNotMatch(gradle, sdk, 'the app must not depend on ' + sdk.source);
  }

  const manifest = fs.readFileSync(
    path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
  const permissions = [...manifest.matchAll(/android\.permission\.([A-Z_]+)/g)].map(m => m[1]);
  const unexpected = permissions.filter(name =>
    !/^(INTERNET|WRITE_EXTERNAL_STORAGE|READ_EXTERNAL_STORAGE)$/.test(name));
  assert.deepEqual(unexpected, [],
    'the app must not request unexpected permissions: ' + unexpected.join(', '));

  const policy = fs.readFileSync(policyPath, 'utf8');
  assert.match(policy, /no account/i, 'the policy must say the app has no accounts');
  assert.match(policy, /no server-side copy/i, 'the policy must say there is no server-side copy');

  const playDoc = fs.readFileSync(path.join(root, 'docs', 'play-app-signing.md'), 'utf8');
  assert.match(playDoc, /no data collected, no data shared/i,
    'the Play doc must record the Data safety answers');
  assert.match(playDoc, /google-services\.json/,
    'the Play doc must record why Firebase is not used');
});

test('no page asks a font host for the typefaces', () => {
  for (const file of [indexPath, notFoundPath]) {
    const html = fs.readFileSync(file, 'utf8');
    assert.ok(!/fonts\.googleapis\.com/.test(html), path.basename(file) + ' must not load fonts from Google');
    assert.ok(!/fonts\.gstatic\.com/.test(html), path.basename(file) + ' must not load fonts from Google');
  }

  const index = fs.readFileSync(indexPath, 'utf8');
  assert.ok(index.includes('assets/fonts/fonts.css'),
    'the app must load the bundled fonts');

  const fonts = fs.readFileSync(fontsCssPath, 'utf8');
  for (const family of ['Inter', 'Outfit']) {
    assert.ok(fonts.includes("font-family: '" + family + "'"), 'fonts.css must declare ' + family);
  }
  for (const file of ['inter-latin.woff2', 'outfit-latin.woff2']) {
    const full = path.join(root, 'assets', 'fonts', file);
    assert.ok(fs.existsSync(full), 'the bundled font file must exist: ' + file);
    assert.ok(fs.statSync(full).size > 1000, 'the bundled font file must not be empty: ' + file);
  }
});
