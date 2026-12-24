'use strict';

/**
 * Build for the Ethiopian Grade 12 Entrance Exam PWA.
 *
 *  1. Generates the crawlable static pages (one per subject+year past paper),
 *     a papers index, sitemap.xml and robots.txt from the canonical bank.
 *  2. Mirrors the deployable subset of the repository into dist/.
 *
 * The canonical question bank is questions.js. It is loaded by index.html as a
 * separate file so the HTML page itself stays small and the bank can be cached
 * on its own. The app's stylesheet (styles.css) and logic (app.js) live in
 * their own files too, and are mirrored with the rest of the deployable subset.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const root = __dirname;

// Public origin of the deployed site. Used for canonical URLs, Open Graph
// tags and the sitemap. index.html carries the same value in its <head>;
// the build fails if the two drift apart.
const SITE_ORIGIN = 'https://keyrulebell.github.io';
const SITE_PATH = '/Ethiopian-Grade-12-entrance-exam';
const SITE_BASE = SITE_ORIGIN + SITE_PATH;

const bankPath = path.join(root, 'questions.js');
const indexPath = path.join(root, 'index.html');
const swPath = path.join(root, 'service-worker.js');
const distDir = path.join(root, 'dist');
const papersDir = path.join(root, 'papers');

const SUBJECT_LABELS = {
  mathematics: 'Mathematics',
  english: 'English Language',
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  economics: 'Economics',
  geography: 'Geography',
  civics: 'Civics & Government',
  aptitude: 'Scholastic Aptitude Test',
  history: 'History'
};

// IndexNow key, hosted with the site. Declared in the page head so crawlers can
// find it even though the site lives in a sub-path of the host.
function readIndexNowKey() {
  const file = path.join(root, 'indexnow.txt');
  if (!fs.existsSync(file)) return '';
  const key = fs.readFileSync(file, 'utf8').trim();
  return /^[a-zA-Z0-9-]{8,128}$/.test(key) ? key : '';
}
const INDEXNOW_KEY = readIndexNowKey();

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// The scraper left the tail of the published answer key inside some
// explanations. It is not part of the explanation and is not useful to a
// reader, so it is trimmed on the generated pages.
const SCRAPE_TAIL = /\s*END OF THE MARKING KEY[\s\S]*$/i;

function cleanExplanation(text) {
  return String(text || '').replace(SCRAPE_TAIL, '').trim();
}

// ---------------------------------------------------------------- load bank
function loadBank() {
  const src = fs.readFileSync(bankPath, 'utf8');
  const ctx = { console, module: {}, exports: {} };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;globalThis.__EXAM = EXAM; globalThis.__VP = VERIFIED_PAST; globalThis.__BG = BANK_GUIDE;', ctx);
  if (!ctx.__EXAM || !ctx.__VP || !ctx.__BG) throw new Error('questions.js did not define EXAM, VERIFIED_PAST and BANK_GUIDE');
  return { EXAM: ctx.__EXAM, VERIFIED_PAST: ctx.__VP, BANK_GUIDE: ctx.__BG };
}

const { EXAM, VERIFIED_PAST } = loadBank();

// ------------------------------------------------------------- group papers
function buildGroups() {
  const groups = new Map();
  for (const [subject, list] of Object.entries(VERIFIED_PAST)) {
    for (const q of list || []) {
      const year = q.examYear;
      if (!year) continue;
      const key = `${subject}|${year}`;
      if (!groups.has(key)) groups.set(key, { subject, year, questions: [], sourceUrl: q.sourceUrl, examRef: q.examRef });
      groups.get(key).questions.push(q);
    }
  }
  for (const g of groups.values()) {
    g.questions.sort((a, b) => (a.questionNumber || 0) - (b.questionNumber || 0));
    g.label = SUBJECT_LABELS[g.subject] || g.subject;
    g.slug = `${g.subject}-${g.year}`;
    g.pageTitle = `${g.label} ${g.year} E.C. — Ethiopian Grade 12 Entrance Exam Past Paper`;
    g.description = `All ${g.questions.length} ${g.label} entrance exam questions from the ${g.year} E.C. Ethiopian Grade 12 university entrance exam, with the published answer key, worked explanations and a link to the original paper. Free to use, no sign-up.`;
    // The paper name as temari.et lists it, taken from the question's own examRef.
    const m = /^([A-Za-z &]+), (\d{4}) E\.C\. — published paper/.exec(g.examRef || '');
    g.paperName = m ? m[1].trim() : g.label;
  }
  return [...groups.values()].sort((a, b) =>
    (SUBJECT_LABELS[a.subject] || a.subject).localeCompare(SUBJECT_LABELS[b.subject] || b.subject) || a.year - b.year);
}

const groups = buildGroups();
const practiceCount = Object.values(EXAM).reduce((n, s) => n + (s.questions ? s.questions.length : 0), 0);
const pastCount = groups.reduce((n, g) => n + g.questions.length, 0);
const subjectCount = new Set(groups.map(g => g.subject)).size;

// --------------------------------------------------------------- page shell
const SITE_CSS = `
:root { color-scheme: light dark; }
* { box-sizing: border-box; }
body { margin: 0; font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif; background: #f6f8fb; color: #1c2430; line-height: 1.6; }
a { color: #14507d; }
.wrap { max-width: 900px; margin: 0 auto; padding: 22px 18px 60px; }
header.site { background: linear-gradient(135deg, #1b4965, #0f2a43); color: #fff; padding: 26px 18px 22px; }
header.site .wrap { padding: 0; }
header.site h1 { margin: 0 0 6px; font-size: 1.5rem; line-height: 1.3; }
header.site p { margin: 0; opacity: .88; font-size: .95rem; }
nav.site { background: #fff; border-bottom: 1px solid #dde4ec; }
nav.site .wrap { display: flex; flex-wrap: wrap; gap: 14px; padding: 11px 18px; }
nav.site a { text-decoration: none; font-weight: 600; font-size: .92rem; }
h2 { margin: 30px 0 10px; font-size: 1.2rem; }
.lede { font-size: 1.02rem; }
.meta { color: #4a5b6e; font-size: .9rem; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(255px, 1fr)); gap: 12px; padding: 0; list-style: none; }
.grid li { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; }
.grid a { font-weight: 600; text-decoration: none; }
.grid .sub { color: #56687c; font-size: .86rem; }
.q { border-left: 3px solid #2a9d8f; padding: 2px 0 2px 14px; margin: 22px 0; }
.q .stem { font-weight: 600; margin: 0 0 8px; }
.q ol { margin: 0 0 8px; padding-left: 22px; }
.q li { margin: 3px 0; }
.q .answer { margin: 6px 0 0; font-weight: 600; color: #14685c; }
.q .expl { margin: 6px 0 0; color: #3c4b5a; font-size: .94rem; }
footer.site { border-top: 1px solid #dde4ec; margin-top: 34px; padding: 18px; text-align: center; color: #56687c; font-size: .88rem; }
@media (prefers-color-scheme: dark) {
  body { background: #0f1a26; color: #e6edf3; }
  .grid li { background: #16273a; border-color: #24384f; }
  nav.site { background: #142433; border-color: #24384f; }
  a { color: #7cc0f0; }
  .q .expl { color: #b6c4d2; }
  .q .answer { color: #6fd3c1; }
  .meta, .grid .sub { color: #9fb2c4; }
}
`;

function page({ title, description, canonical, ogImage, jsonLd, body, up }) {
  const rel = up ? `${up.replace(/\/+$/, '')}/` : './';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ethiopian Grade 12 Entrance Exam">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
${ogImage ? `<meta name="twitter:image" content="${esc(ogImage)}">` : ''}
${INDEXNOW_KEY ? `<meta name="indexnow" content="${esc(INDEXNOW_KEY)}">` : ''}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%8E%93%3C/text%3E%3C/svg%3E">
<style>${SITE_CSS}</style>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>
<body>
<header class="site"><div class="wrap">
<h1>${esc(body.h1)}</h1>
<p>${esc(body.sub)}</p>
</div></header>
<nav class="site"><div class="wrap">
<a href="${rel}">Practice app</a>
<a href="${rel}papers/">All past papers</a>
<a href="https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam">Source code (open source)</a>
</div></nav>
<main class="wrap">
${body.html}
</main>
<footer class="site">
Free, open-source Ethiopian Grade 12 entrance exam practice. Past questions are sourced from published papers and answer keys on temari.et; answers come from the published key.
</footer>
</body>
</html>
`;
}

function writeFile(relPath, content) {
  const full = path.join(root, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  return full;
}

// ------------------------------------------------------------- paper pages
function renderQuestion(q, index) {
  const opts = q.options.map((o, i) =>
    `<li${i === q.answer ? ' style="font-weight:700;color:#14685c"' : ''}>${esc(o)}${i === q.answer ? ' <b>&larr; correct answer</b>' : ''}</li>`).join('');
  const expl = cleanExplanation(q.explanation);
  return `    <article class="q" id="q${index}">
      <p class="stem">${esc(q.q)}</p>
      <ol type="A">${opts}</ol>
      <p class="answer">Answer: ${'ABCD'[q.answer]}</p>
      <p class="expl">${esc(expl)}</p>
    </article>`;
}

function paperPage(g) {
  const url = `${SITE_BASE}/papers/${g.slug}/`;
  const rel = '../../';
  const siblings = groups.filter(x => x.subject === g.subject && x.slug !== g.slug);
  const html = `
  <p class="lede">These are the <strong>${esc(g.label)}</strong> questions from the <strong>${g.year} E.C. Ethiopian Grade 12 university entrance exam</strong> (also called the EUEE or matric exam), with the answer key published alongside the paper and a worked explanation for every question.</p>
  <p class="meta">${g.questions.length} questions &middot; Natural Science and Social Science streams &middot; original question numbers preserved &middot; answers from the published key</p>
  <p><a href="${rel}">Practice this paper in the app &rarr;</a> &middot; <a href="${esc(g.sourceUrl)}" rel="nofollow noopener" target="_blank">Open the original paper on temari.et &rarr;</a></p>

  <h2>${esc(g.label)} ${g.year} E.C. entrance exam questions and answers</h2>
  <ol class="questions" style="list-style:none;padding:0">
${g.questions.map(renderQuestion).join('\n')}
  </ol>

  <h2>About this paper</h2>
  <p>This set is taken from the published ${esc(g.paperName)} paper for ${g.year} E.C. The questions and their original numbering are preserved exactly as printed, and each answer is the one given in the published answer key for that paper. Every question carries a short explanation of why the marked option is correct, so the page works as a revision sheet as well as a practice set.</p>
  <p>If you are preparing for the Ethiopian Grade 12 university entrance exam, the <a href="${rel}">free practice app</a> lets you sit this paper on a clock, work through the questions one at a time, review the ones you missed, and track your accuracy, streaks and topic map across every subject. It works offline once loaded, needs no account, and costs nothing.</p>

  ${siblings.length ? `<h2>Other ${esc(g.label)} papers</h2>
  <ul class="grid">
${siblings.map(s => `    <li><a href="../${s.slug}/">${esc(s.label)} ${s.year} E.C.</a><div class="sub">${s.questions.length} questions</div></li>`).join('\n')}
  </ul>` : ''}

  <h2>All Grade 12 entrance exam papers</h2>
  <ul class="grid">
${groups.filter(x => x.subject !== g.subject).map(s => `    <li><a href="../${s.slug}/">${esc(s.label)} ${s.year} E.C.</a><div class="sub">${s.questions.length} questions</div></li>`).join('\n')}
  </ul>`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: `${g.label} ${g.year} E.C. Ethiopian Grade 12 Entrance Exam Past Paper`,
    description: g.description,
    url,
    inLanguage: 'en',
    educationalLevel: 'Grade 12',
    learningResourceType: 'Practice exam paper with answer key',
    educationalUse: 'Exam preparation',
    teaches: `${g.label} for the Ethiopian Grade 12 university entrance exam`,
    isAccessibleForFree: true,
    typicalAgeRange: '16-18',
    publisher: { '@type': 'Organization', name: 'KeyRuleBell', url: 'https://github.com/keyrulebell' },
    license: 'https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'ETB' },
    about: { '@type': 'Thing', name: 'Ethiopian Grade 12 University Entrance Exam (EUEE / matric)' },
    citation: g.sourceUrl
  };

  return page({
    title: `${g.pageTitle} — Questions and Answers | Ethiopian Grade 12 Entrance Exam`,
    description: g.description,
    canonical: url,
    ogImage: `${SITE_BASE}/assets/grade-12-entrance-exam-banner.png`,
    jsonLd,
    up: rel,
    body: {
      h1: `${g.label} ${g.year} E.C. — Grade 12 Entrance Exam Past Paper`,
      sub: `Ethiopian Grade 12 university entrance exam (EUEE) ${g.year} E.C. paper, questions and answers`,
      html
    }
  });
}

function papersIndexPage() {
  const url = `${SITE_BASE}/papers/`;
  const rel = '../';
  const bySubject = new Map();
  for (const g of groups) {
    if (!bySubject.has(g.subject)) bySubject.set(g.subject, []);
    bySubject.get(g.subject).push(g);
  }
  const html = `
  <p class="lede">Every Ethiopian Grade 12 university entrance exam paper in this project, by subject and year &mdash; the questions as they were printed, the answer key as it was published, and a worked explanation for each one. ${pastCount} past-paper questions across ${groups.length} papers and ${subjectCount} subjects, plus ${practiceCount} original practice questions in the app.</p>
  <p>All of it is free, needs no account, and can be practised on a clock in the <a href="${rel}">practice app</a>, which also works offline.</p>
${[...bySubject.entries()].map(([subject, list]) => `  <h2>${esc(SUBJECT_LABELS[subject] || subject)} entrance exam papers</h2>
  <ul class="grid">
${list.map(g => `    <li><a href="${g.slug}/">${esc(SUBJECT_LABELS[subject] || subject)} ${g.year} E.C.</a><div class="sub">${g.questions.length} questions &middot; ${esc(g.paperName)}</div></li>`).join('\n')}
  </ul>`).join('\n')}
  <h2>About these papers</h2>
  <p>These are the Ethiopian Grade 12 national university entrance examination papers (EUEE, also known as the matric exam) for the Natural Science and Social Science streams. Each question is reproduced with its original number, the answer comes from the answer key published with that paper, and the explanation was written to show the working behind the answer.</p>
  <p>Every paper links back to its source on temari.et, where the question paper and the answer key with explanations are published as free PDFs. This project is open source, so the whole question bank can be read, checked and reused.</p>`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Ethiopian Grade 12 Entrance Exam Past Papers',
    description: `Past entrance exam papers and answer keys for the Ethiopian Grade 12 university entrance exam, ${pastCount} questions across ${groups.length} papers.`,
    url,
    inLanguage: 'en',
    isAccessibleForFree: true,
    hasPart: groups.map(g => ({
      '@type': 'LearningResource',
      name: `${g.label} ${g.year} E.C. entrance exam paper`,
      url: `${SITE_BASE}/papers/${g.slug}/`
    }))
  };

  return page({
    title: 'Ethiopian Grade 12 Entrance Exam Past Papers — Questions and Answers by Year',
    description: `All ${pastCount} Ethiopian Grade 12 university entrance exam past-paper questions across ${groups.length} papers and ${subjectCount} subjects, with published answers and worked explanations. Free, no sign-up.`,
    canonical: url,
    ogImage: `${SITE_BASE}/assets/grade-12-entrance-exam-banner.png`,
    jsonLd,
    up: rel,
    body: {
      h1: 'Ethiopian Grade 12 Entrance Exam Past Papers',
      sub: 'Questions and answers by subject and year, from the published entrance exam papers',
      html
    }
  });
}

// ------------------------------------------------------------ sitemap/robots
function sitemapXml() {
  const entries = [
    { loc: `${SITE_BASE}/`, priority: '1.0' },
    { loc: `${SITE_BASE}/papers/`, priority: '0.9' },
    ...groups.map(g => ({ loc: `${SITE_BASE}/papers/${g.slug}/`, priority: '0.8' }))
  ];
  // Deliberately no <lastmod>. These pages are generated from the bank, so the
  // only date a build could stamp is the build date, which would change the
  // sitemap on a schedule regardless of whether any content changed. Search
  // engines treat lastmod as optional and ignore it when it is unreliable.
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(e => `  <url>
    <loc>${esc(e.loc)}</loc>
    <changefreq>monthly</changefreq>
    <priority>${e.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
}

function robotsTxt() {
  return `User-agent: *
Allow: /

Sitemap: ${SITE_BASE}/sitemap.xml
`;
}

// --------------------------------------------------------------- generation
function generateStaticPages() {
  // Remove previously generated pages so a renamed paper cannot linger.
  if (fs.existsSync(papersDir)) fs.rmSync(papersDir, { recursive: true, force: true });
  for (const g of groups) writeFile(path.join('papers', g.slug, 'index.html'), paperPage(g));
  writeFile(path.join('papers', 'index.html'), papersIndexPage());
  writeFile('sitemap.xml', sitemapXml());
  writeFile('robots.txt', robotsTxt());
  console.log(`generated ${groups.length} paper pages + papers index + sitemap.xml + robots.txt`);
}

// ------------------------------------------------------------------- mirror
const MIRRORED_FILES = ['styles.css', 'app.js', 'questions.js', 'tutor.js', 'service-worker.js', 'manifest.json', 'icon.svg', 'indexnow.txt'];
const MIRRORED_DIRS = ['assets', 'docs'];

function mirror(source, target, label) {
  const s = fs.readFileSync(source);
  const same = fs.existsSync(target) && fs.readFileSync(target).equals(s);
  if (same) { console.log(`${label} is already up to date`); return false; }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, s);
  console.log(`Updated ${label}`);
  return true;
}

function mirrorTree(srcDir, destDir) {
  const source = fs.readdirSync(srcDir, { withFileTypes: true });
  const sourceNames = new Set(source.map(entry => entry.name));
  if (fs.existsSync(destDir)) {
    for (const entry of fs.readdirSync(destDir, { withFileTypes: true })) {
      if (sourceNames.has(entry.name)) continue;
      const stale = path.join(destDir, entry.name);
      fs.rmSync(stale, { recursive: true, force: true });
      console.log(`Pruned ${path.relative(root, stale).replace(/\\/g, '/')}`);
    }
  }
  for (const entry of source) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      // A stale file in the destination must not block a directory that now exists in the source.
      if (fs.existsSync(d) && !fs.statSync(d).isDirectory()) fs.rmSync(d, { force: true });
      fs.mkdirSync(d, { recursive: true });
      mirrorTree(s, d);
    } else {
      // A stale directory in the destination must not block a file that now exists in the source.
      if (fs.existsSync(d) && fs.statSync(d).isDirectory()) fs.rmSync(d, { recursive: true, force: true });
      mirror(s, d, path.relative(root, d).replace(/\\/g, '/'));
    }
  }
}

function mirrorDirectory(srcDir, destDir) {
  if (fs.existsSync(srcDir)) {
    mirrorTree(srcDir, destDir);
    return;
  }
  if (fs.existsSync(destDir)) {
    fs.rmSync(destDir, { recursive: true, force: true });
    console.log(`Pruned ${path.relative(root, destDir).replace(/\\/g, '/')}`);
  }
}

function syncDist() {
  fs.mkdirSync(distDir, { recursive: true });
  const expected = new Set(['index.html', ...MIRRORED_FILES, ...MIRRORED_DIRS, 'sitemap.xml', 'robots.txt', 'papers']);
  for (const entry of fs.readdirSync(distDir, { withFileTypes: true })) {
    if (expected.has(entry.name)) continue;
    const stale = path.join(distDir, entry.name);
    fs.rmSync(stale, { recursive: true, force: true });
    console.log(`Pruned ${path.relative(root, stale).replace(/\\/g, '/')}`);
  }
  mirror(indexPath, path.join(distDir, 'index.html'), 'dist/index.html');
  for (const f of MIRRORED_FILES) mirror(path.join(root, f), path.join(distDir, f), `dist/${f}`);
  for (const d of MIRRORED_DIRS) mirrorDirectory(path.join(root, d), path.join(distDir, d));
  // generated pages travel with the deployable copy too
  for (const f of ['sitemap.xml', 'robots.txt']) mirror(path.join(root, f), path.join(distDir, f), `dist/${f}`);
  mirrorDirectory(path.join(root, 'papers'), path.join(distDir, 'papers'));
}

// ------------------------------------------------- service worker versioning
// The service worker is cache-first, so each cache has to change whenever the
// content it holds changes. It keeps two caches with separate hashes:
//
//   * the shell cache holds the app shell, styles, app logic, tutor, manifest,
//     icons and the generated paper pages that can be cached while browsing;
//   * the bank cache holds only the question bank (questions.js).
//
// Keeping them apart means an app-only change never forces returning visitors
// to re-download the 4 MB question bank, and the bank only rotates when
// questions.js itself changes.
//
// sitemap.xml and robots.txt are deliberately excluded: they are crawler
// metadata, not offline assets, and regenerating them must not invalidate the
// app cache.
//
// The SHELL_ASSETS and BANK_ASSETS arrays in service-worker.js are the single
// source of truth for what each cache holds. Reading them here means any new
// shell or bank asset is hashed automatically, and a listed asset that is
// missing fails the build instead of shipping a worker that cannot install.
function readPrecacheList(source, constantName) {
  const pattern = new RegExp(`const ${constantName} = \\[([\\s\\S]*?)\\];`);
  const match = pattern.exec(source);
  if (!match) throw new Error(`service-worker.js has no ${constantName} array.`);
  let list;
  try {
    list = vm.runInNewContext(`[${match[1]}]`, {}, { timeout: 1000 });
  } catch (err) {
    throw new Error(`service-worker.js ${constantName} must contain only string literals: ${err.message}`);
  }
  if (!Array.isArray(list) || list.some(item => typeof item !== 'string' || !item.trim())) {
    throw new Error(`service-worker.js ${constantName} must be an array of non-empty relative URLs.`);
  }
  return list;
}

// Map a precache URL such as './', './styles.css' or './icon.svg?v=1' to the
// local file that is served for it.
function localPrecacheFile(asset) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/)/i.test(asset)) {
    throw new Error(`service-worker.js precache entry must be a local relative URL: ${asset}`);
  }
  const pathname = asset.split(/[?#]/, 1)[0].replace(/^\.\//, '');
  if (pathname === '' || pathname === '.') return 'index.html';
  if (pathname.endsWith('/')) return pathname + 'index.html';
  return pathname;
}

function precacheFiles(source, constantName) {
  const files = [];
  const seen = new Set();
  for (const asset of readPrecacheList(source, constantName)) {
    const rel = localPrecacheFile(asset).replace(/\\/g, '/');
    if (seen.has(rel)) continue;
    seen.add(rel);
    const full = path.resolve(root, rel);
    const relative = path.relative(root, full).replace(/\\/g, '/');
    if (!relative || relative === '..' || relative.startsWith('../') || path.isAbsolute(relative)) {
      throw new Error(`service-worker.js ${constantName} entry escapes the site root: ${asset}`);
    }
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
      throw new Error(`service-worker.js ${constantName} lists ${asset}, but ${relative} is missing.`);
    }
    files.push(full);
  }
  return files;
}

function precacheInputs() {
  const source = fs.readFileSync(swPath, 'utf8');
  const shell = precacheFiles(source, 'SHELL_ASSETS');
  const bank = precacheFiles(source, 'BANK_ASSETS');
  const rel = file => path.relative(root, file).replace(/\\/g, '/');
  const shellSet = new Set(shell.map(rel));
  const bankSet = new Set(bank.map(rel));
  for (const required of ['index.html', 'styles.css', 'app.js']) {
    if (!shellSet.has(required)) {
      throw new Error(`service-worker.js SHELL_ASSETS must include ./${required}.`);
    }
  }
  if (!bankSet.has('questions.js')) {
    throw new Error('service-worker.js BANK_ASSETS must include ./questions.js.');
  }
  const overlap = [...shellSet].filter(file => bankSet.has(file));
  if (overlap.length) {
    throw new Error(`service-worker.js SHELL_ASSETS and BANK_ASSETS must not overlap: ${overlap.join(', ')}`);
  }
  return { shell, bank };
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
}

function hashFiles(files) {
  const hash = crypto.createHash('sha256');
  for (const file of files.slice().sort()) {
    hash.update(path.relative(root, file).replace(/\\/g, '/'));
    hash.update('\0');
    // Normalize text line endings across checkouts, but preserve binary assets
    // (such as the startup logo) exactly as they will be deployed.
    const contents = fs.readFileSync(file);
    if (/\.(?:html|css|js|json|svg|txt|xml)$/i.test(file)) {
      hash.update(contents.toString('utf8').replace(/\r\n/g, '\n'));
    } else {
      hash.update(contents);
    }
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 12);
}

function contentCacheNames() {
  const { shell, bank } = precacheInputs();
  const shellFiles = shell.slice();
  const papersRoot = path.join(root, 'papers');
  if (fs.existsSync(papersRoot)) shellFiles.push(...walk(papersRoot));
  return {
    shell: 'g12-entrance-shell-' + hashFiles(shellFiles),
    bank: 'g12-entrance-bank-' + hashFiles(bank)
  };
}

function syncServiceWorkerCacheNames() {
  const names = contentCacheNames();
  let sw = fs.readFileSync(swPath, 'utf8');
  let changed = false;
  const desired = [
    ['SHELL_CACHE_NAME', names.shell],
    ['BANK_CACHE_NAME', names.bank]
  ];
  for (const [constant, name] of desired) {
    const re = new RegExp(`const ${constant} = '[^']*';`);
    const match = re.exec(sw);
    if (!match) throw new Error(`service-worker.js has no ${constant} constant`);
    const replacement = `const ${constant} = '${name}';`;
    if (match[0] === replacement) continue;
    const previous = /'([^']*)'/.exec(match[0])[1];
    sw = sw.replace(re, replacement);
    console.log(`service-worker.js ${constant} ${previous} -> ${name}`);
    changed = true;
  }
  if (changed) {
    fs.writeFileSync(swPath, sw, 'utf8');
  } else {
    console.log(`service-worker.js cache names unchanged: ${names.shell} (shell), ${names.bank} (bank)`);
  }
  return names;
}

// --------------------------------------------------------------------- main
function checkCanonical() {
  const html = fs.readFileSync(indexPath, 'utf8');
  const m = /<link rel="canonical" href="([^"]+)"/.exec(html);
  if (!m) throw new Error('index.html has no canonical link.');
  if (m[1].replace(/\/+$/, '') !== SITE_BASE.replace(/\/+$/, '')) {
    throw new Error(`index.html canonical (${m[1]}) does not match SITE_BASE (${SITE_BASE}). Update both together.`);
  }
}

function checkSplit() {
  const html = fs.readFileSync(indexPath, 'utf8');
  if (html.includes('// BEGIN GENERATED QUESTION BANK')) {
    throw new Error('index.html still embeds the question bank. The bank must be loaded from questions.js.');
  }
  if (!/<script(?: defer)? src="questions\.js"><\/script>/.test(html)) {
    throw new Error('index.html does not load questions.js.');
  }
  if (!/<link rel="stylesheet" href="styles\.css">/.test(html)) {
    throw new Error('index.html does not load styles.css.');
  }
  if (!/<script(?: defer)? src="app\.js"><\/script>/.test(html)) {
    throw new Error('index.html does not load app.js.');
  }
  for (const asset of ['styles.css', 'app.js']) {
    if (!fs.existsSync(path.join(root, asset))) {
      throw new Error(`index.html loads ${asset}, but the file is missing.`);
    }
  }
}

checkCanonical();
checkSplit();
generateStaticPages();
const cacheNames = syncServiceWorkerCacheNames();
syncDist();

console.log(`\nbank: ${practiceCount} original practice + ${pastCount} past-paper questions = ${practiceCount + pastCount}`);
console.log(`papers: ${groups.length} past-paper sets across ${subjectCount} subjects`);
console.log(`service worker caches: ${cacheNames.shell} (shell), ${cacheNames.bank} (bank)`);
console.log(`index.html: ${(fs.statSync(indexPath).size / 1024).toFixed(1)} KB (the bank is a separate ${(fs.statSync(bankPath).size / 1024 / 1024).toFixed(2)} MB file)`);
