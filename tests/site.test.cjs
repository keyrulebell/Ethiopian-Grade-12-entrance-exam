'use strict';

/**
 * Static site, PWA and public-claim regression test.
 *
 * The app is a static PWA with no server. This file keeps the deployable
 * surface honest: cache names match the content they hold, the published
 * build is original-practice-only, no private or third-party material is
 * mirrored into dist/, and the public copy makes only claims the project can
 * back up.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const build = require('../build.js');
const root = path.resolve(__dirname, '..');

const { SITE_BASE, contentCacheNames, precacheInputs } = build;

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function pngInfo(buffer) {
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'file must start with a PNG signature');
  assert.equal(buffer.subarray(12, 16).toString('ascii'), 'IHDR', 'PNG must have an IHDR chunk');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    colorType: buffer[25]
  };
}

test('cache names match current content and the deployable dist mirror is fresh', () => {
  const names = contentCacheNames();
  const sw = read('service-worker.js');
  const shellName = /const SHELL_CACHE_NAME = '([^']+)'/.exec(sw);
  const bankName = /const BANK_CACHE_NAME = '([^']+)'/.exec(sw);
  assert.ok(shellName && bankName);
  assert.equal(shellName[1], names.shell, 'service-worker shell cache name is stale; run node build.js');
  assert.equal(bankName[1], names.bank, 'service-worker bank cache name is stale; run node build.js');
  assert.match(names.shell, /^g12-entrance-shell-[0-9a-f]{12}$/);
  assert.match(names.bank, /^g12-entrance-bank-[0-9a-f]{12}$/);

  const inputs = precacheInputs();
  assert.ok(inputs.shell.every(file => fs.existsSync(file)));
  assert.deepEqual(inputs.bank.map(file => path.relative(root, file).replace(/\\/g, '/')), ['questions.js']);
  assert.ok(inputs.shell.some(file => file.endsWith(path.join('index.html'))));
  assert.ok(inputs.shell.some(file => file.endsWith(path.join('app.js'))));

  const dist = path.join(root, 'dist');
  assert.ok(fs.existsSync(dist));
  for (const file of ['index.html', 'styles.css', 'app.js', 'questions.js', 'tutor.js',
    'service-worker.js', 'manifest.json', 'icon.svg', 'indexnow.txt', 'sitemap.xml', 'robots.txt']) {
    const src = path.join(root, file);
    if (!fs.existsSync(src)) continue;
    const dst = path.join(dist, file);
    assert.ok(fs.existsSync(dst), `dist/${file} is missing; run node build.js`);
    assert.ok(fs.readFileSync(src).equals(fs.readFileSync(dst)), `dist/${file} is stale; run node build.js`);
  }

  for (const dir of ['assets', 'docs', 'papers']) {
    const srcDir = path.join(root, dir);
    const dstDir = path.join(dist, dir);
    if (dir === 'docs' || dir === 'papers') {
      assert.equal(fs.existsSync(dstDir), false, `dist/${dir} must not be published; maintainer docs stay off the site`);
      continue;
    }
    if (!fs.existsSync(srcDir)) continue;
    assert.ok(fs.existsSync(dstDir), `dist/${dir} is missing`);
    const srcFiles = walk(srcDir).map(f => path.relative(srcDir, f)).sort();
    const dstFiles = walk(dstDir).map(f => path.relative(dstDir, f)).sort();
    assert.deepEqual(dstFiles, srcFiles, `dist/${dir} file list is stale`);
    for (const rel of srcFiles) {
      assert.ok(fs.readFileSync(path.join(srcDir, rel)).equals(fs.readFileSync(path.join(dstDir, rel))),
        `dist/${dir}/${rel} is stale; run node build.js`);
    }
  }
});

test('the public site has no past-paper section and its sitemap lists only live pages', () => {
  assert.equal(fs.existsSync(path.join(root, 'papers')), false, 'no papers/ directory may be published');
  assert.equal(fs.existsSync(path.join(root, 'dist', 'papers')), false, 'dist/ must not mirror papers/');

  const sitemap = read('sitemap.xml');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort();
  assert.deepEqual(locs, [`${SITE_BASE}/`, `${SITE_BASE}/privacy.html`].sort());
  assert.doesNotMatch(sitemap, /<lastmod>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);

  const robots = read('robots.txt');
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \//);
  assert.ok(robots.includes(`Sitemap: ${SITE_BASE}/sitemap.xml`));
  assert.doesNotMatch(robots, /Disallow: \/papers\//, 'robots.txt must not advertise a papers section that does not exist');
});

test('the published bank is original-practice-only and carries no third-party markers', () => {
  const bank = read('questions.js');
  assert.match(bank, /"practiceQuestions":\s*170\b/);
  assert.match(bank, /"verifiedPastQuestions":\s*0\b/);
  assert.doesNotMatch(bank, /VERIFIED_PAST|verified-past|sourceUrl|examRef|questionNumber|pastPapers/);
  assert.doesNotMatch(bank, /END OF THE MARKING KEY/i);
  assert.doesNotMatch(bank, /withheldQuestions|withheldSets|"withheld"\s*:/);

  // The same measured quantity holds for every published copy.
  for (const rel of ['dist/questions.js', 'dist-android/questions.js', 'android/app/src/main/assets/public/questions.js']) {
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) continue;
    const copy = fs.readFileSync(file, 'utf8');
    assert.match(copy, /"practiceQuestions":\s*170\b/, `${rel} must carry the 170 practice questions`);
    assert.match(copy, /"verifiedPastQuestions":\s*0\b/, `${rel} must carry no sourced questions`);
    assert.doesNotMatch(copy, /VERIFIED_PAST|verified-past|sourceUrl|examRef|questionNumber|pastPapers/, `${rel} must be original-only`);
    assert.doesNotMatch(copy, /temari/i, `${rel} must not name a third-party source`);
  }

  // Every question in the canonical bank is labelled practice and has no
  // past-paper fields or outbound source URL.
  const canonical = read('bank/questions.js');
  assert.doesNotMatch(canonical, /VERIFIED_PAST/);
  assert.doesNotMatch(canonical, /source\s*:\s*["']verified-past["']/);
  assert.doesNotMatch(canonical, /temari/i);
  const sourceCount = (canonical.match(/^\s*source:\s*"practice"\s*$/gm) || []).length;
  assert.equal(sourceCount, 170, 'the canonical bank must contain exactly the 170 original practice questions');
});

test('no private or third-party material is mirrored into the website or Android build', () => {
  const forbiddenFiles = [
    'docs/galaxy-business-registration.md',
    'docs/galaxy-duns-application.md',
    'docs/galaxy-commercial-application.md',
    'docs/legal/keyrulebell-unilateral-declaration.md',
    'docs/legal/keyrulebell-nominee-letter.md',
    'docs/teacher-check.md',
    'docs/teacher-check.csv',
    'docs/question-bank-verification.md',
    'bank/answer-verification.csv',
    'tools/teacher-check.js'
  ];
  for (const rel of forbiddenFiles) {
    assert.equal(fs.existsSync(path.join(root, rel)), false, `${rel} must stay outside the public repository`);
  }
  assert.equal(fs.existsSync(path.join(root, 'docs', 'legal')), false, 'docs/legal must not be in the public tree');

  // Public docs are an explicit allowlist. Anything else dropped into docs/
  // would otherwise be one commit away from publication.
  const publicDocs = walk(path.join(root, 'docs')).map(f => path.relative(path.join(root, 'docs'), f).replace(/\\/g, '/')).sort();
  assert.deepEqual(publicDocs, [
    'galaxy-app-signing.md',
    'galaxy-launch.md',
    'galaxy-listing.md',
    'permission-request.md',
    'play-app-signing.md',
    'play-launch.md',
    'play-listing.md',
    'source-permission.json',
    'source-permission.md'
  ]);

  // The deployable website surface must not leak sourced or private markers.
  const deployed = [
    'index.html', 'app.js', 'tutor.js', 'styles.css', 'service-worker.js', '404.html',
    'privacy.html', 'manifest.json', 'questions.js', 'robots.txt', 'sitemap.xml',
    ...walk(path.join(root, 'dist')).map(f => path.relative(root, f).replace(/\\/g, '/')),
    ...walk(path.join(root, 'dist-android')).map(f => path.relative(root, f).replace(/\\/g, '/'))
  ].filter(rel => /\.(?:html|js|css|json|txt|xml|md|svg)$/i.test(rel));
  const banned = [
    ['verified-past', /verified-past/i],
    ['VERIFIED_PAST', /VERIFIED_PAST/],
    ['sourceUrl', /sourceUrl/],
    ['examRef', /examRef/],
    ['questionNumber', /questionNumber/],
    ['withheld counts', /withheldQuestions|withheldSets/],
    ['scraper tail', /END OF THE MARKING KEY/i],
    ['third-party source host', /temari/i],
    ['sourced count 4,380', /4,?380/],
    ['sourced count 4,550', /4,?550/],
    ['private filing doc', /galaxy-(?:business-registration|duns-application|commercial-application)|keyrulebell-(?:unilateral-declaration|nominee-letter)/]
  ];
  for (const rel of new Set(deployed)) {
    const text = read(rel);
    for (const [label, pattern] of banned) {
      assert.doesNotMatch(text, pattern, `${rel} must not carry ${label}`);
    }
  }

  // No personal identifiers from the private filing documents in public text.
  const publicText = walk(root)
    .filter(f => !/[\\/](?:\.git|node_modules|android|release|play|\.idea|\.agents)[\\/]/.test(f))
    .filter(f => /\.(?:md|json|js|cjs|html|css|txt|xml|ps1|py|svg|gradle|properties|example|yml|yaml)$/i.test(f))
    .filter(f => !f.endsWith(path.join('tests', 'site.test.cjs')));
  for (const file of publicText) {
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(root, file).replace(/\\/g, '/');
    assert.doesNotMatch(text, /\+251\s?9\d{2}[\s-]?\d{3}[\s-]?\d{3}/, `${rel} must not publish a private phone number`);
    assert.doesNotMatch(text, /\b\d{16}\b/, `${rel} must not publish a national ID number`);
    assert.doesNotMatch(text, /galaxy-(?:business-registration|duns-application|commercial-application)(?:\.md)?/, `${rel} must not reference private filing docs`);
    assert.doesNotMatch(text, /docs\/legal|keyrulebell-(?:unilateral-declaration|nominee-letter)/, `${rel} must not reference private legal drafts`);
  }
});

test('public claims and licence wording stay truthful', () => {
  const readme = read('README.md');
  assert.match(readme, /KeyRuleBell/);
  assert.match(readme, /170 original practice questions/);
  assert.match(readme, /not yet (?:live|available|listed).*Google Play/i);
  assert.match(readme, /not yet (?:live|available|listed).*Galaxy Store/i);
  assert.match(readme, /\[MIT License\]\(LICENSE\)|MIT License/i);
  assert.ok(readme.includes('CONTENT-LICENSE.md'), 'the README must point at the content licence carve-out');
  assert.doesNotMatch(readme, /\bOpen source\b/);
  assert.doesNotMatch(readme, /4,?380|4,?550/);
  assert.doesNotMatch(readme, /temari\.et\/exam-prep\/papers/);
  assert.doesNotMatch(readme, /question-bank-verification|answer-verification\.csv|teacher-check\.md/);

  const license = read('LICENSE');
  assert.match(license, /^MIT License/);
  const contentLicense = read('CONTENT-LICENSE.md');
  assert.match(contentLicense, /MIT License/);
  assert.match(contentLicense, /original practice questions/i);
  assert.match(contentLicense, /all rights reserved/i);
  assert.match(contentLicense, /No third-party exam questions/i);
  assert.doesNotMatch(contentLicense, /�/, 'CONTENT-LICENSE.md must be valid UTF-8 text');

  // The privacy policy must not claim a store listing that does not exist yet.
  const privacy = read('privacy.html');
  assert.match(privacy, /not yet live on Google Play or Samsung Galaxy Store/i);
  assert.doesNotMatch(privacy, /com\.keyrulebell\.grade12exam\) on Google Play/i);
  assert.match(privacy, /not a registered company/i);
  assert.match(privacy, /KeyRuleBell/);

  // Every relative Markdown link in public docs resolves to a real file.
  const markdown = ['README.md', 'AGENTS.md', 'CONTENT-LICENSE.md', ...walk(path.join(root, 'docs')).map(f => path.relative(root, f).replace(/\\/g, '/'))]
    .filter(rel => rel.endsWith('.md'));
  for (const rel of markdown) {
    const text = read(rel);
    for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1];
      if (/^(?:https?:|mailto:|#)/i.test(target)) continue;
      const clean = decodeURIComponent(target.split('#')[0]);
      if (!clean) continue;
      const resolved = path.resolve(root, path.dirname(rel), clean);
      assert.ok(fs.existsSync(resolved), `${rel} links to missing file ${target}`);
    }
  }
});

test('PWA manifest declares installable PNG icons, maskable opaque icons and Apple touch icon', () => {
  const manifest = JSON.parse(read('manifest.json'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './index.html');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.theme_color, '#1b4965');
  assert.equal(manifest.background_color, '#0f2a43');

  const expected = [
    { src: './assets/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: './assets/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: './assets/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
    { src: './assets/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    { src: './icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
  ];
  for (const item of expected) {
    assert.ok(manifest.icons.some(icon =>
      icon.src === item.src && icon.sizes === item.sizes &&
      icon.type === item.type && icon.purpose === item.purpose),
    `manifest must declare ${item.sizes} ${item.purpose} icon at ${item.src}`);
  }

  for (const icon of manifest.icons) {
    const rel = icon.src.replace(/^\.\//, '');
    const file = path.join(root, rel);
    assert.ok(fs.existsSync(file), `manifest icon ${icon.src} must exist`);
    assert.ok(fs.existsSync(path.join(root, 'dist', rel)), `dist must mirror manifest icon ${icon.src}`);
    if (icon.type !== 'image/png') continue;
    const info = pngInfo(fs.readFileSync(file));
    const [w, h] = icon.sizes.split('x').map(Number);
    assert.equal(info.width, w, `${icon.src} width should match its declared size`);
    assert.equal(info.height, h, `${icon.src} height should match its declared size`);
    if (icon.purpose === 'maskable') {
      assert.equal(info.colorType, 2, `${icon.src} must be opaque RGB for maskable masking`);
    }
  }

  const maskable = manifest.icons.filter(icon => icon.purpose === 'maskable').map(icon => icon.sizes).sort();
  assert.deepEqual(maskable, ['192x192', '512x512']);

  const apple = pngInfo(fs.readFileSync(path.join(root, 'assets', 'apple-touch-icon.png')));
  assert.deepEqual({ width: apple.width, height: apple.height, colorType: apple.colorType },
    { width: 180, height: 180, colorType: 2 }, 'Apple touch icon must be 180x180 opaque RGB');
  const favicon = pngInfo(fs.readFileSync(path.join(root, 'assets', 'favicon-32.png')));
  assert.equal(favicon.width, 32);
  assert.equal(favicon.height, 32);
  const svg = read('icon.svg');
  assert.match(svg, /<svg[\s>]/);
  assert.match(svg, /viewBox="0 0 \d+ \d+"/);

  const html = read('index.html');
  assert.match(html, /<link rel="icon" type="image\/png" sizes="32x32" href="assets\/favicon-32\.png">/);
  assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="icon\.svg">/);
  assert.match(html, /<link rel="apple-touch-icon" sizes="180x180" href="assets\/apple-touch-icon\.png">/);
  assert.match(html, /<link rel="manifest" href="manifest\.json">/);
});

test('dialogs, feedback live region, and narrow header markup keep accessible semantics', () => {
  const html = read('index.html');
  const dialogTags = [...html.matchAll(/<div[^>]*role="dialog"[^>]*>/g)].map(match => match[0]);
  assert.equal(dialogTags.length, 8, 'all eight modal overlays need a role="dialog" panel');
  const modalIds = ['submitModal', 'resetModal', 'tutorModal', 'aiSettingsModal',
    'badgesModal', 'bookmarksModal', 'themesModal', 'leaveExamModal'];
  for (const id of modalIds) {
    assert.ok(html.includes(`id="${id}"`), `missing modal #${id}`);
  }
  for (const tag of dialogTags) {
    assert.match(tag, /aria-modal="true"/);
    assert.match(tag, /tabindex="-1"/);
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(tag);
    assert.ok(labelledBy, `dialog needs aria-labelledby: ${tag}`);
    assert.ok(html.includes(`id="${labelledBy[1]}"`), `aria-labelledby target missing: ${labelledBy[1]}`);
    const describedBy = /aria-describedby="([^"]+)"/.exec(tag);
    if (describedBy) {
      for (const ref of describedBy[1].split(/\s+/)) {
        assert.ok(html.includes(`id="${ref}"`), `aria-describedby target missing: ${ref}`);
      }
    }
  }

  const feedbackTag = /<div[^>]*id="feedback"[^>]*>/.exec(html);
  assert.ok(feedbackTag, '#feedback live region must exist');
  assert.match(feedbackTag[0], /role="status"/);
  assert.match(feedbackTag[0], /aria-live="polite"/);
  assert.match(feedbackTag[0], /aria-atomic="true"/);
  assert.match(feedbackTag[0], /aria-relevant="text"/);

  for (const id of ['bookmarksBtn', 'badgesBtn', 'themesBtn', 'aiSettingsBtn', 'themeToggleBtn']) {
    const tag = new RegExp(`<button[^>]*id="${id}"[^>]*>`).exec(html);
    assert.ok(tag, `missing header button #${id}`);
    assert.match(tag[0], /aria-label="[^"]+"/, `header button #${id} needs an accessible name`);
  }
  for (const id of ['bookmarksBtn', 'badgesBtn', 'themesBtn', 'aiSettingsBtn']) {
    const button = new RegExp(`<button[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/button>`).exec(html);
    assert.ok(button, `missing header button #${id}`);
    assert.match(button[1], /class="header-btn-label"/,
      `header button #${id} should wrap its visible label so it can collapse on phones`);
  }

  const css = read('styles.css');
  assert.match(css, /\.feedback:not\(\.show\)\s*\{[\s\S]*?position:\s*absolute;/, 
    'empty feedback must stay in the accessibility tree without taking visual space');
  assert.match(css, /\.format-card\s*\{[\s\S]*?appearance:\s*none;/, 
    'format cards should reset native button appearance consistently');
  assert.match(css, /@media \(max-width: 500px\)\s*\{[\s\S]*?\.header-btn-label\s*\{[\s\S]*?display:\s*none;/, 
    'narrow screens should collapse header button labels');
});

test('the exam screen leads with the question and folds the navigator away', () => {
  const html = read('index.html');
  const exam = html.slice(html.indexOf('id="examScreen"'), html.indexOf('id="resultScreen"'));
  const questionAt = exam.indexOf('class="q-card"');
  const navigatorAt = exam.indexOf('id="navGridPanel"');
  assert.ok(questionAt > 0, 'the exam screen must carry the question card');
  assert.ok(navigatorAt > 0, 'the exam screen must carry the navigator');
  assert.ok(questionAt < navigatorAt, 'the question must come before the navigator');
  assert.ok(!exam.includes('id="examXpCount"'), 'the XP badge is held back until the results screen');
  assert.ok(!exam.includes('id="levelInfo"'), 'the level badge is held back until the results screen');
  assert.match(exam, /id="navGridPanel" hidden/, 'the navigator starts folded away');
  assert.match(exam, /id="navGridToggle"[^>]*aria-expanded="false"/);

  const results = html.slice(html.indexOf('id="resultScreen"'));
  assert.ok(results.includes('id="resultXpCount"'), 'the results screen carries the XP badge');
  assert.ok(results.includes('id="resultLevelInfo"'), 'the results screen carries the level badge');
});

test('every surface that shows a question stem renders its tables', () => {
  const app = read('app.js');
  const lineWith = (marker) => app.split(/\r?\n/).find(line => line.includes(marker)) || '';
  // A stem that carries a table must reach every surface through the table
  // renderer, never as escaped pipe text.
  assert.doesNotMatch(app, /escHtml\(q\.q\)/, 'a question stem must go through the table renderer');
  assert.doesNotMatch(app, /escHtml\(question\.q\.q\)/, 'a question stem must go through the table renderer');
  assert.match(lineWith('bm-item-q'), /renderStemHtml\(q\.q\)/, 'the bookmarks list must render tables');
  assert.match(lineWith('Question in focus'), /renderStemHtml\(question\.q\.q\)/, 'the tutor focus line must render tables');
});

test('the 404 page points back into the app and is never indexed', () => {
  const html = read('404.html');
  assert.match(html, /<meta name="robots" content="noindex, follow">/,
    'the 404 page must never be indexed');
  assert.ok(html.includes(`href="${SITE_BASE}/"`), 'the 404 page must link back to the app root');
  assert.doesNotMatch(html, /temari[.]et/i, 'the 404 page must not name an outside source');
  assert.equal(fs.existsSync(path.join(root, 'dist', '404.html')), true,
    'dist/ must mirror the 404 page; run node build.js');
});

test('the published app points nowhere outside and labels what it holds', () => {
  const html = read('index.html');
  const app = read('app.js');
  assert.doesNotMatch(html, /temari[.]et/i, 'the app page must not name an outside source');
  assert.doesNotMatch(app, /temari[.]et/i, 'the app script must not name an outside source');
  assert.doesNotMatch(html, /EUEE past papers/, 'the header must not advertise papers this build does not carry');
  assert.match(html, /id="heroQuestionsLabel"/, 'the hero must label the question bank it actually holds');
  assert.match(app, /'Original practice only'/);
  assert.match(app, /These are original practice sets\./);
});
