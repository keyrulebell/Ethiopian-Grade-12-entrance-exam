'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const build = require('../build.js');
const root = path.resolve(__dirname, '..');

const {
  SITE_BASE, EXAM, VERIFIED_PAST, groups, analyzeQuestionNumbering,
  cleanExplanation, renderQuestion, paperPage, papersIndexPage,
  sourcePermission,
  contentCacheNames, precacheInputs
} = build;

// While no written permission is on file, the published paper pages carry a
// notice instead of the sourced question text.
const granted = sourcePermission.granted;

function syntheticNumbers(...numbers) {
  return numbers.map(n => ({ questionNumber: n }));
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

test('analyzeQuestionNumbering classifies contiguous, verified and partial sets honestly', () => {
  const contiguous = analyzeQuestionNumbering(syntheticNumbers(1, 2, 3));
  assert.equal(contiguous.status, 'contiguous-unverified');
  assert.equal(contiguous.contiguousStored, true);
  assert.equal(contiguous.verifiedComplete, false);
  assert.deepEqual(contiguous.missing, []);
  assert.equal(contiguous.min, 1);
  assert.equal(contiguous.max, 3);

  const verified = analyzeQuestionNumbering(syntheticNumbers(1, 2, 3), 3);
  assert.equal(verified.status, 'verified-complete');
  assert.equal(verified.verifiedComplete, true);
  assert.deepEqual(verified.missing, []);
  assert.equal(verified.hasInvalid, false);
  assert.equal(verified.hasDuplicates, false);

  // A contiguous stored run does not become "complete" when a verified total is larger.
  const shortAgainstTotal = analyzeQuestionNumbering(syntheticNumbers(1, 2), 3);
  assert.equal(shortAgainstTotal.status, 'partial');
  assert.equal(shortAgainstTotal.verifiedComplete, false);
  assert.deepEqual(shortAgainstTotal.missing, [3]);

  // A verified total smaller than the stored max cannot claim completeness either.
  const mismatchedTotal = analyzeQuestionNumbering(syntheticNumbers(1, 2, 3), 2);
  assert.equal(mismatchedTotal.status, 'partial');
  assert.equal(mismatchedTotal.verifiedComplete, false);

  const gap = analyzeQuestionNumbering(syntheticNumbers(1, 3, 5));
  assert.equal(gap.status, 'partial');
  assert.equal(gap.contiguousStored, false);
  assert.deepEqual(gap.missing, [2, 4]);
  assert.equal(gap.min, 1);
  assert.equal(gap.max, 5);

  const duplicate = analyzeQuestionNumbering(syntheticNumbers(1, 2, 2));
  assert.equal(duplicate.status, 'partial');
  assert.equal(duplicate.hasDuplicates, true);
  assert.equal(duplicate.contiguousStored, false);

  const invalid = analyzeQuestionNumbering([{ questionNumber: 1 }, { questionNumber: 0 }, {}]);
  assert.equal(invalid.status, 'partial');
  assert.equal(invalid.hasInvalid, true);
  assert.equal(invalid.contiguousStored, false);

  const empty = analyzeQuestionNumbering([]);
  assert.equal(empty.status, 'partial');
  assert.equal(empty.min, null);
  assert.equal(empty.max, 0);
  assert.deepEqual(empty.missing, []);
});

test('paper groups: 69 sourced sets with honest completeness labels and no verified totals', () => {
  const pastQuestions = Object.values(VERIFIED_PAST).flat();
  assert.equal(pastQuestions.length, 4380);
  assert.equal(groups.length, 69);

  const subjects = new Set(groups.map(g => g.subject));
  assert.equal(subjects.size, 9);
  assert.ok(!subjects.has('civics'), 'civics has no sourced past-paper sets');

  const verified = groups.filter(g => g.isVerifiedComplete);
  const contiguous = groups.filter(g => g.isContiguousUnverified);
  const partial = groups.filter(g => g.isPartial);
  assert.equal(verified.length, 0, 'there are no verified official totals yet');
  assert.equal(contiguous.length, 28);
  assert.equal(partial.length, 41);
  assert.equal(partial.length + contiguous.length, groups.length);

  const absentPositions = groups.reduce((n, g) => n + g.numbering.missing.length, 0);
  assert.equal(absentPositions, 307);

  const slugs = new Set();
  const groupKeys = new Set();
  const groupedQuestions = [];
  for (const g of groups) {
    assert.ok(g.slug === `${g.subject}-${g.year}`);
    assert.ok(!slugs.has(g.slug), `duplicate slug ${g.slug}`);
    slugs.add(g.slug);
    const key = `${g.subject}|${g.year}`;
    assert.ok(!groupKeys.has(key), `duplicate group ${key}`);
    groupKeys.add(key);

    assert.ok(g.questions.length > 0);
    assert.equal(g.verifiedTotal, null);
    assert.equal(g.isVerifiedComplete, false);
    assert.equal(g.numbering.verifiedComplete, false);
    assert.equal(g.isContiguousUnverified, g.numbering.status === 'contiguous-unverified');
    assert.equal(g.isPartial, g.numbering.status === 'partial');

    // Questions are sorted by source number, with strictly unique numbers.
    for (let i = 0; i < g.questions.length; i += 1) {
      const q = g.questions[i];
      assert.equal(q.examYear, g.year);
      assert.equal(q.source, 'verified-past');
      if (i > 0) assert.ok(q.questionNumber > g.questions[i - 1].questionNumber);
      assert.equal(q.sourceUrl, g.sourceUrl);
      groupedQuestions.push(q);
    }
    assert.match(g.sourceUrl, /^https:\/\/temari\.et\/exam-prep\/papers\//);
    assert.equal(g.sourceUrl, g.questions[0].sourceUrl);

    if (g.isContiguousUnverified) {
      assert.match(g.pageTitle, /Completeness Unverified/);
      assert.doesNotMatch(g.pageTitle, /Verified Complete/i);
      assert.match(g.description, /does not claim to be a complete paper/i);
      assert.doesNotMatch(g.description, /verified complete/i);
    } else {
      assert.match(g.pageTitle, /\(Partial Set\)/);
      assert.doesNotMatch(g.pageTitle, /Verified Complete/i);
      assert.match(g.description, /partial paper, not a complete paper/i);
      assert.equal(g.numbering.missing.length > 0, true);
    }
  }
  assert.equal(groupedQuestions.length, pastQuestions.length);
  assert.equal(new Set(groupedQuestions.map(q => q.id)).size, pastQuestions.length,
    'every past question appears in exactly one group');
});

test('generated paper pages match the current bank and never overstate completeness', () => {
  const papersDir = path.join(root, 'papers');
  const allPast = Object.values(VERIFIED_PAST).flat();
  assert.equal(new Set(allPast.map(q => q.id)).size, allPast.length);

  if (!granted) {
    // No written permission on file: the site publishes no past-paper section
    // at all, so there is no page that could carry question text or answers.
    assert.equal(fs.existsSync(papersDir), false,
      'the papers directory must not be published while no written permission is on file');
    return;
  }

  assert.ok(fs.existsSync(papersDir));

  for (const g of groups) {
    const file = path.join(papersDir, g.slug, 'index.html');
    assert.ok(fs.existsSync(file), `missing generated page for ${g.slug}`);
    const html = fs.readFileSync(file, 'utf8');
    assert.equal(html, paperPage(g), `papers/${g.slug}/index.html is stale; run node build.js`);

    const canonical = `${SITE_BASE}/papers/${g.slug}/`;
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`));
    const mainHtml = /<main class="wrap">([\s\S]*?)<\/main>/.exec(html);
    assert.ok(mainHtml, `${g.slug} has no main content`);
    assert.ok(mainHtml[1].includes('rel="nofollow noopener"'));
    assert.ok(mainHtml[1].includes(`href="${g.sourceUrl}"`));
    assert.ok(!mainHtml[1].includes('status-complete'), `${g.slug} must not render a complete status`);
    assert.doesNotMatch(mainHtml[1], /<b>Verified complete paper<\/b>/);
    assert.doesNotMatch(mainHtml[1], /This is the <strong>[^<]+<\/strong> questions[^<]*verified complete/i);

    assert.ok(mainHtml[1].includes(`status-${g.isContiguousUnverified ? 'unverified' : 'partial'}`));

    if (g.isContiguousUnverified) {
      assert.match(mainHtml[1], /Numbered set \(completeness not verified\)/);
      assert.match(mainHtml[1], /official total question count for this paper has not been verified/i);
      assert.match(mainHtml[1], /does not claim to be the complete paper/i);
      assert.match(mainHtml[1], /not a verified complete paper/i);
    } else {
      assert.match(mainHtml[1], /Selected set \(partial paper\)/);
      assert.match(mainHtml[1], /This is a partial set, not the full paper/i);
      assert.match(mainHtml[1], /not presented as the complete paper/i);
      for (const n of g.numbering.missing) {
        assert.ok(mainHtml[1].includes(`Q${n}`), `${g.slug} should name absent position Q${n}`);
      }
    }

    const scriptMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
    assert.ok(scriptMatch, `${g.slug} has no JSON-LD`);
    const jsonLd = JSON.parse(scriptMatch[1]);
    assert.equal(jsonLd['@context'], 'https://schema.org');
    assert.equal(jsonLd['@type'], 'LearningResource');
    assert.equal(jsonLd.url, canonical);
    assert.equal(jsonLd.citation, g.sourceUrl);
    assert.doesNotMatch(JSON.stringify(jsonLd), /verified complete/i);

    const renderedCount = (html.match(/<article class="q" /g) || []).length;
    assert.equal(renderedCount, g.questions.length, `${g.slug} question count mismatch`);
    const sourceNumbers = [...html.matchAll(/data-source-question-number="(\d+)"/g)].map(m => Number(m[1]));
    assert.deepEqual(sourceNumbers, g.questions.map(q => q.questionNumber));

    for (const q of g.questions) {
      assert.ok(html.includes(`Question ${q.questionNumber}`));
    }
  }
});

test('papers index, sitemap and robots reflect the generated sets and partial labels', () => {
  const indexPath = path.join(root, 'papers', 'index.html');
  if (!granted) {
    // No written permission on file: there is no past-paper section to publish.
    assert.equal(fs.existsSync(indexPath), false,
      'no papers index is published while no written permission is on file');
    assert.equal(fs.existsSync(path.join(root, 'papers')), false,
      'the papers directory must not be published while no written permission is on file');
  } else {
      const indexHtml = fs.readFileSync(indexPath, 'utf8');
      const indexMain = /<main class="wrap">([\s\S]*?)<\/main>/.exec(indexHtml);
      assert.ok(indexMain, 'papers index has no main content');
      const indexMainHtml = indexMain[1];
    assert.match(indexMainHtml, /4380 sourced questions across 69 sets and 9 subjects/);
    assert.match(indexMainHtml, /41 selected\/partial sets with absent positions and 28 contiguous numbered sets whose completeness is not verified/);
    assert.match(indexMainHtml, /no set is labelled complete because no verified official total question count is recorded/);
    assert.match(indexMainHtml, /There are 307 absent numbered positions/);
    assert.match(indexMainHtml, /170 original practice questions/);
    assert.match(indexMainHtml, /Coverage note:/);
    assert.match(indexMainHtml, /Sourced past-paper coverage spans 9 of 10 subjects; Civics &amp; Government has no sourced past-paper questions yet and is covered by original practice questions only\./);
    assert.match(indexMainHtml, /<b>Numbered set \(completeness not verified\)<\/b>/);
    assert.match(indexMainHtml, /<b>Selected set \(partial paper\)<\/b>/);
    // The explanatory paragraph names the rule; the actual paper cards must not carry a complete label.
    assert.match(indexMainHtml, /A set is labelled <b>Verified complete paper<\/b> only when/);
    const cardRows = [...indexMainHtml.matchAll(/<ul class="grid">([\s\S]*?)<\/ul>/g)].map(m => m[1]).join('\n');
    assert.ok(cardRows.length > 0);
    assert.doesNotMatch(cardRows, /Verified complete paper/i);
    for (const g of groups) {
      assert.ok(indexMainHtml.includes(`href="${g.slug}/"`), `papers index misses ${g.slug}`);
      assert.ok(indexMainHtml.includes(`${g.questions.length} questions`));
    }

    const scriptMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(indexHtml);
    assert.ok(scriptMatch);
    const jsonLd = JSON.parse(scriptMatch[1]);
    assert.equal(jsonLd['@type'], 'CollectionPage');
    assert.equal(jsonLd.hasPart.length, groups.length);
    assert.doesNotMatch(JSON.stringify(jsonLd.hasPart), /verified complete past paper/i);
    assert.ok(jsonLd.hasPart.some(part => /completeness not verified/i.test(part.name)));
    assert.ok(jsonLd.hasPart.some(part => /partial set/i.test(part.name)));
    assert.match(jsonLd.description, /Sourced past-paper coverage spans 9 of 10 subjects/);
    assert.match(jsonLd.description, /Civics & Government has no sourced past-paper questions yet/);
    assert.match(jsonLd.description, /covered by original practice questions only/);
  }

  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  if (granted) {
    assert.equal(locs.length, groups.length + 3);
    assert.ok(locs.includes(`${SITE_BASE}/`));
    assert.ok(locs.includes(`${SITE_BASE}/papers/`));
    assert.ok(locs.includes(`${SITE_BASE}/privacy.html`));
    for (const g of groups) assert.ok(locs.includes(`${SITE_BASE}/papers/${g.slug}/`));
  } else {
    // The site root and the privacy policy are listed; the withheld paper
    // pages still leave the sitemap.
    assert.equal(locs.length, 2, 'the withheld paper pages must leave the sitemap');
    assert.ok(locs.includes(`${SITE_BASE}/`));
    assert.ok(locs.includes(`${SITE_BASE}/privacy.html`));
    assert.ok(!locs.some(loc => loc.includes('/papers/')));
  }
  assert.doesNotMatch(sitemap, /<lastmod>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);

  const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \//);
  assert.ok(robots.includes(`Sitemap: ${SITE_BASE}/sitemap.xml`));
  if (granted) {
    assert.doesNotMatch(robots, /Disallow: \/papers\//);
  } else {
    assert.match(robots, /Disallow: \/papers\//);
  }
});

test('renderQuestion labels source numbers, falls back honestly, and trims scraper tails', () => {
  const withNumber = renderQuestion({
    q: 'Stem text', options: ['A opt', 'B opt', 'C opt', 'D opt'], answer: 2,
    explanation: 'Clear explanation. END OF THE MARKING KEY\nmore key tail', questionNumber: 12
  }, 0);
  assert.match(withNumber, /id="q0"/);
  assert.match(withNumber, /data-source-question-number="12"/);
  assert.match(withNumber, /Question 12/);
  assert.match(withNumber, /<b>&larr; correct answer<\/b>/);
  assert.match(withNumber, /Clear explanation\.<\/p>/);
  assert.doesNotMatch(withNumber, /END OF THE MARKING KEY/);

  const withoutNumber = renderQuestion({
    q: 'Practice stem', options: ['A opt', 'B opt', 'C opt', 'D opt'], answer: 0,
    explanation: 'Practice explanation.'
  }, 7);
  assert.match(withoutNumber, /id="q7"/);
  assert.doesNotMatch(withoutNumber, /data-source-question-number/);
  assert.match(withoutNumber, /Source question number unavailable/);
  assert.doesNotMatch(withoutNumber, /Question 7/);

  assert.equal(cleanExplanation('  keep this  '), 'keep this');
  assert.equal(cleanExplanation('body END OF THE MARKING KEY and tail'), 'body');
  assert.equal(cleanExplanation('body end of the marking key'), 'body');
  assert.equal(cleanExplanation('body'), 'body');
});

test('cache names match current content and the deployable dist mirror is fresh', () => {
  const names = contentCacheNames();
  const sw = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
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

function pngInfo(buffer) {
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'file must start with a PNG signature');
  assert.equal(buffer.subarray(12, 16).toString('ascii'), 'IHDR', 'PNG must have an IHDR chunk');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    colorType: buffer[25]
  };
}

test('PWA manifest declares installable PNG icons, maskable opaque icons and Apple touch icon', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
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
  const svg = fs.readFileSync(path.join(root, 'icon.svg'), 'utf8');
  assert.match(svg, /<svg[\s>]/);
  assert.match(svg, /viewBox="0 0 \d+ \d+"/);

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /<link rel="icon" type="image\/png" sizes="32x32" href="assets\/favicon-32\.png">/);
  assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="icon\.svg">/);
  assert.match(html, /<link rel="apple-touch-icon" sizes="180x180" href="assets\/apple-touch-icon\.png">/);
  assert.match(html, /<link rel="manifest" href="manifest\.json">/);
});

test('dialogs, feedback live region, and narrow header markup keep accessible semantics', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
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

  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(css, /\.feedback:not\(\.show\)\s*\{[\s\S]*?position:\s*absolute;/,
    'empty feedback must stay in the accessibility tree without taking visual space');
  assert.match(css, /\.format-card\s*\{[\s\S]*?appearance:\s*none;/,
    'format cards should reset native button appearance consistently');
  assert.match(css, /@media \(max-width: 500px\)\s*\{[\s\S]*?\.header-btn-label\s*\{[\s\S]*?display:\s*none;/,
    'narrow screens should collapse header button labels');
});

test('the exam screen leads with the question and folds the navigator away', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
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
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const lineWith = (marker) => app.split(/\r?\n/).find(line => line.includes(marker)) || '';
  // A stem that carries a table must reach every surface through the table
  // renderer, never as escaped pipe text.
  assert.doesNotMatch(app, /escHtml\(q\.q\)/, 'a question stem must go through the table renderer');
  assert.doesNotMatch(app, /escHtml\(question\.q\.q\)/, 'a question stem must go through the table renderer');
  assert.match(lineWith('bm-item-q'), /renderStemHtml\(q\.q\)/, 'the bookmarks list must render tables');
  assert.match(lineWith('Question in focus'), /renderStemHtml\(question\.q\.q\)/, 'the tutor focus line must render tables');
});

test('the 404 page points back into the app and is never indexed', () => {
  const file = path.join(root, '404.html');
  assert.ok(fs.existsSync(file), 'the site needs a 404.html for unknown paths');
  const html = fs.readFileSync(file, 'utf8');
  assert.match(html, /<meta name="robots" content="noindex, follow">/,
    'the 404 page must never be indexed');
  assert.ok(html.includes(`href="${SITE_BASE}/"`),
    'the 404 page must link back to the app root');
  assert.doesNotMatch(html, /temari[.]et/i,
    'the 404 page must not name an outside source');
  assert.equal(fs.existsSync(path.join(root, 'dist', '404.html')), true,
    'dist/ must mirror the 404 page; run node build.js');
});

test('the published app points nowhere outside while no written permission is on file', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.doesNotMatch(html, /temari[.]et/i,
    'the app page must not name an outside source');
  assert.doesNotMatch(app, /temari[.]et/i,
    'the app script must not name an outside source');
  assert.doesNotMatch(html, /EUEE past papers/,
    'the header must not advertise papers this build does not carry');
  assert.match(html, /id="heroQuestionsLabel"/,
    'the hero must label the question bank it actually holds');
});
