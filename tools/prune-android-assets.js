'use strict';

/**
 * Prune the synced Android assets down to exactly the Android variant.
 *
 * `cap sync` copies the web directory into android/app/src/main/assets/public
 * but never deletes files that left the source, so a file removed from the web
 * directory would linger in the app and ship inside the bundle. This script
 * removes anything in the assets directory that is not in dist-android/, and
 * fails when a file that should be there is missing.
 *
 * The Capacitor bridge stubs are added by the sync itself and are kept.
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'dist-android');
const assetsDir = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'public');

// Added by Capacitor during the sync, not by the web build.
const CAPACITOR_ADDED_FILES = ['cordova.js', 'cordova_plugins.js'];

function listFiles(dir, base) {
  const prefix = base || '';
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...listFiles(full, rel));
    else results.push(rel);
  }
  return results.sort();
}

function pruneEmptyDirs(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    pruneEmptyDirs(full);
    if (!fs.readdirSync(full).length) {
      fs.rmdirSync(full);
      console.log('Pruned empty directory ' + path.relative(root, full).split(path.sep).join('/'));
    }
  }
}

if (!fs.existsSync(sourceDir)) {
  console.error('dist-android/ is missing. Run npm run build:web first.');
  process.exit(1);
}
if (!fs.existsSync(assetsDir)) {
  console.error('The synced Android assets are missing. Run cap sync android first.');
  process.exit(1);
}

const expected = listFiles(sourceDir);
const expectedSet = new Set(expected);
const actual = listFiles(assetsDir);
const actualSet = new Set(actual);

const missing = expected.filter(file => !actualSet.has(file));
if (missing.length) {
  console.error('These files are in dist-android/ but not in the synced assets: ' + missing.join(', '));
  process.exit(1);
}

const stale = actual.filter(file => !expectedSet.has(file) && !CAPACITOR_ADDED_FILES.includes(file));
for (const file of stale) {
  fs.rmSync(path.join(assetsDir, file));
  console.log('Pruned android/app/src/main/assets/public/' + file);
}
if (stale.length) pruneEmptyDirs(assetsDir);

console.log('Android assets match dist-android/: ' + expected.length + ' files');
