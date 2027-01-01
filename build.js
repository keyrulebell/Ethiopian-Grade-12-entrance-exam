'use strict';

/**
 * Build for the Ethiopian Grade 12 Entrance Exam PWA.
 *
 * The public repository carries original practice questions only.
 *
 *  1. Checks the canonical bank holds original practice questions only and
 *     reads docs/source-permission.json for a consistent permission record.
 *  2. Publishes the canonical bank to questions.js at the site root, which is
 *     the file index.html loads.
 *  3. Writes sitemap.xml and robots.txt, mirrors the deployable web subset
 *     (not the maintainer docs) into dist/, and copies that subset into
 *     dist-android/ for the Capacitor Android build.
 *
 * The canonical question bank is bank/questions.js. It is the only place
 * questions are edited. It is published to questions.js at the site root so the
 * HTML page itself stays small and the bank can be cached on its own. The app's
 * stylesheet (styles.css) and logic (app.js) live in their own files too, and
 * are mirrored with the rest of the deployable subset.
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

const canonicalBankPath = path.join(root, 'bank', 'questions.js');
const publishedBankPath = path.join(root, 'questions.js');
const permissionPath = path.join(root, 'docs', 'source-permission.json');
const indexPath = path.join(root, 'index.html');
const swPath = path.join(root, 'service-worker.js');
const distDir = path.join(root, 'dist');
const androidDistDir = path.join(root, 'dist-android');
const papersDir = path.join(root, 'papers');

// IndexNow key, hosted with the site. Declared in the page head so crawlers can
// find it even though the site lives in a sub-path of the host.
function readIndexNowKey() {
  const file = path.join(root, 'indexnow.txt');
  if (!fs.existsSync(file)) return '';
  const key = fs.readFileSync(file, 'utf8').trim();
  return /^[a-zA-Z0-9-]{8,128}$/.test(key) ? key : '';
}

// ---------------------------------------------------------------- load bank
function loadBank() {
  const src = fs.readFileSync(canonicalBankPath, 'utf8');
  if (/\bVERIFIED_PAST\b/.test(src)) {
    throw new Error('bank/questions.js must not define VERIFIED_PAST. The public bank carries original practice questions only; keep third-party material in the private archive.');
  }
  const ctx = { console, module: {}, exports: {} };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;globalThis.__EXAM = EXAM; globalThis.__BG = BANK_GUIDE; globalThis.__QB = QUESTION_BANK;', ctx);
  if (!ctx.__EXAM || !ctx.__BG) {
    throw new Error('bank/questions.js did not define EXAM and BANK_GUIDE');
  }
  return { EXAM: ctx.__EXAM, BANK_GUIDE: ctx.__BG, QUESTION_BANK: ctx.__QB };
}

const { EXAM, BANK_GUIDE, QUESTION_BANK } = loadBank();

for (const [subject, section] of Object.entries(EXAM)) {
  if (!section || !Array.isArray(section.questions)) {
    throw new Error(`bank/questions.js: ${subject} has no questions array`);
  }
  for (const q of section.questions) {
    if (q.source !== 'practice') {
      throw new Error(`bank/questions.js: ${subject} contains a question labelled "${q.source}". The public bank must carry original practice questions only.`);
    }
    for (const field of ['examYear', 'examRef', 'questionNumber', 'sourceUrl']) {
      if (Object.prototype.hasOwnProperty.call(q, field)) {
        throw new Error(`bank/questions.js: ${subject} contains a question with "${field}". The public bank must carry original practice questions only.`);
      }
    }
  }
}

const practiceCount = Object.values(EXAM).reduce((n, section) => n + section.questions.length, 0);

// ------------------------------------------------------- source permission
// The public bank carries original practice questions only and never includes
// third-party sourced material, with or without a permission. The record lives
// in docs/source-permission.json; the build reads it on every run and fails
// loudly if it claims a permission it cannot point to.
function readSourcePermission() {
  if (!fs.existsSync(permissionPath)) {
    throw new Error('docs/source-permission.json is missing. The build cannot read the source-permission record.');
  }
  let record;
  try {
    record = JSON.parse(fs.readFileSync(permissionPath, 'utf8'));
  } catch (err) {
    throw new Error(`docs/source-permission.json is not valid JSON: ${err.message}`);
  }
  if (!record || typeof record !== 'object') {
    throw new Error('docs/source-permission.json must hold a JSON object.');
  }
  const status = record.status;
  if (status !== 'granted' && status !== 'not-granted') {
    throw new Error(`docs/source-permission.json has status "${status}". Use "granted" or "not-granted".`);
  }
  const evidence = Array.isArray(record.evidence) ? record.evidence.filter(Boolean) : [];
  if (status === 'granted' && !evidence.length) {
    throw new Error('docs/source-permission.json says the permission is granted but records no written evidence. Add the email, message or document that grants it, then rebuild.');
  }
  return Object.assign({}, record, { evidence, granted: status === 'granted' });
}

const sourcePermission = readSourcePermission();

// --------------------------------------------------------- published bank
// questions.js at the site root is generated from the canonical bank. The
// public canonical bank carries original practice questions only; sourced
// material lives outside this repository and never enters the public build.
// The source-permission record is validated on every run but is not copied
// into the published bank: maintainer docs stay off the site and out of apps.
function publishedBank() {
  const subjects = Object.keys(EXAM);
  const coverage = {};
  let total = 0;
  subjects.forEach(key => {
    const practice = EXAM[key].questions.length;
    total += practice;
    coverage[key] = {
      practice,
      verifiedPast: 0,
      sourcedPastYears: [],
      coverageStatus: 'practice-only',
      disclosure: 'This subject is covered by ' + practice + ' original practice questions written for this app.'
    };
  });
  return {
    EXAM,
    BANK_GUIDE: Object.assign({}, BANK_GUIDE, {
      coverageNote: 'Every subject is served from original practice questions only; no sourced past-paper material is included.'
    }),
    QUESTION_BANK: {
      version: QUESTION_BANK.version,
      subjects,
      totalQuestions: total,
      practiceQuestions: total,
      verifiedPastQuestions: 0,
      coverage
    }
  };
}

function serializeBank(bank) {
  const header = [
    '// ============================================================',
    '// PUBLISHED QUESTION BANK - generated by build.js, do not edit.',
    '//',
    '// Source of truth: bank/questions.js. Edit that file and run `node build.js`.',
    '// Status: original practice questions only. No third-party or sourced exam material is included in this public repository.',
    '// ============================================================',
    ''
  ].join('\n');
  return header +
    '\nconst EXAM = ' + JSON.stringify(bank.EXAM, null, 2) + ';\n' +
    '\nconst BANK_GUIDE = ' + JSON.stringify(bank.BANK_GUIDE, null, 2) + ';\n' +
    '\nconst QUESTION_BANK = ' + JSON.stringify(bank.QUESTION_BANK, null, 2) + ';\n';
}

function writePublishedBank() {
  const content = serializeBank(publishedBank());
  const existing = fs.existsSync(publishedBankPath) ? fs.readFileSync(publishedBankPath, 'utf8') : null;
  if (existing === content) {
    console.log('published bank questions.js is already up to date');
    return false;
  }
  fs.writeFileSync(publishedBankPath, content, 'utf8');
  console.log(`published bank questions.js written (${(content.length / 1024).toFixed(1)} KB)`);
  return true;
}

// ------------------------------------------------------------ sitemap/robots
function sitemapXml() {
  const entries = [
    { loc: `${SITE_BASE}/`, priority: '1.0' },
    { loc: `${SITE_BASE}/privacy.html`, priority: '0.5' }
  ];
  // Deliberately no <lastmod>. These pages are generated from the bank, so the
  // only date a build could stamp is the build date, which would change the
  // sitemap on a schedule regardless of whether any content changed. Search
  // engines treat lastmod as optional and ignore it when it is unreliable.
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(e => `  <url>
    <loc>${e.loc}</loc>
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
function writeFile(relPath, content) {
  const full = path.join(root, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  return full;
}

function generateStaticPages() {
  // The public site has no past-paper section. Remove a directory left by an
  // older build so stale generated pages cannot linger.
  if (fs.existsSync(papersDir)) fs.rmSync(papersDir, { recursive: true, force: true });
  writeFile('sitemap.xml', sitemapXml());
  writeFile('robots.txt', robotsTxt());
  console.log('wrote sitemap.xml + robots.txt (no paper pages in the public site)');
}

// ------------------------------------------------------------------- mirror
// Only deployable web assets are mirrored. Maintainer docs (docs/) deliberately
// stay out of dist/ and therefore out of GitHub Pages and the Android builds.
const MIRRORED_FILES = ['styles.css', 'app.js', 'questions.js', 'tutor.js', 'service-worker.js', 'manifest.json', 'icon.svg', 'indexnow.txt', '404.html', 'privacy.html'];
const MIRRORED_DIRS = ['assets'];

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
  const expected = new Set(['index.html', ...MIRRORED_FILES, ...MIRRORED_DIRS, 'sitemap.xml', 'robots.txt']);
  for (const entry of fs.readdirSync(distDir, { withFileTypes: true })) {
    if (expected.has(entry.name)) continue;
    const stale = path.join(distDir, entry.name);
    fs.rmSync(stale, { recursive: true, force: true });
    console.log(`Pruned ${path.relative(root, stale).replace(/\\/g, '/')}`);
  }
  mirror(indexPath, path.join(distDir, 'index.html'), 'dist/index.html');
  for (const f of MIRRORED_FILES) mirror(path.join(root, f), path.join(distDir, f), `dist/${f}`);
  for (const d of MIRRORED_DIRS) mirrorDirectory(path.join(root, d), path.join(distDir, d));
  for (const f of ['sitemap.xml', 'robots.txt']) mirror(path.join(root, f), path.join(distDir, f), `dist/${f}`);
}

// ------------------------------------------------------- Android app variant
// The Android build gets its own copy of the deployable web subset. Because the
// maintainer docs never enter dist/, they cannot reach the Android assets
// either; the app bundle carries only what it needs to run.
function copyTree(srcDir, destDir) {
  let files = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(d, { recursive: true });
      files += copyTree(s, d);
    } else {
      fs.mkdirSync(path.dirname(d), { recursive: true });
      fs.copyFileSync(s, d);
      files += 1;
    }
  }
  return files;
}

function syncAndroidDist() {
  fs.rmSync(androidDistDir, { recursive: true, force: true });
  fs.mkdirSync(androidDistDir, { recursive: true });
  const files = copyTree(distDir, androidDistDir);
  console.log('dist-android/: ' + files + ' files');
  return files;
}

// ------------------------------------------------- service worker versioning
// The service worker is cache-first, so each cache has to change whenever the
// content it holds changes. It keeps two caches with separate hashes:
//
//   * the shell cache holds the app shell, styles, app logic, tutor, manifest
//     and icons that can be cached while browsing;
//   * the bank cache holds only the question bank (questions.js).
//
// Keeping them apart means an app-only change never forces returning visitors
// to re-download the question bank, and the bank only rotates when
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
  return {
    shell: 'g12-entrance-shell-' + hashFiles(shell),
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

function main() {
  checkCanonical();
  checkSplit();
  writePublishedBank();
  generateStaticPages();
  const cacheNames = syncServiceWorkerCacheNames();
  syncDist();
  syncAndroidDist();

  console.log(`\nsource permission record: ${sourcePermission.status}`);
  console.log(`published bank: ${practiceCount} original practice questions (original practice only; no sourced material in this repository)`);
  console.log(`service worker caches: ${cacheNames.shell} (shell), ${cacheNames.bank} (bank)`);
  console.log(`index.html: ${(fs.statSync(indexPath).size / 1024).toFixed(1)} KB (the published bank is a separate ${(fs.statSync(publishedBankPath).size / 1024).toFixed(1)} KB file; the canonical bank is ${(fs.statSync(canonicalBankPath).size / 1024 / 1024).toFixed(2)} MB)`);
}

if (require.main === module) main();

module.exports = {
  SITE_BASE,
  SITE_ORIGIN,
  SITE_PATH,
  EXAM,
  BANK_GUIDE,
  QUESTION_BANK,
  practiceCount,
  sourcePermission,
  readSourcePermission,
  publishedBank,
  serializeBank,
  writePublishedBank,
  sitemapXml,
  robotsTxt,
  generateStaticPages,
  contentCacheNames,
  precacheInputs,
  hashFiles,
  canonicalBankPath,
  publishedBankPath,
  main
};
