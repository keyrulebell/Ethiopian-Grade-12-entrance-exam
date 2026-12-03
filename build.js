'use strict';

const fs = require('fs');
const path = require('path');

const root = __dirname;
const bankPath = path.join(root, 'questions.js');
const bank = fs.readFileSync(bankPath, 'utf8').trimEnd();
const beginMarker = '// BEGIN GENERATED QUESTION BANK';
const endMarker = '// END GENERATED QUESTION BANK';

// Runtime assets that are copied verbatim into dist/. They are mirrored from
// the repository root on every build, so dist/ can never drift from the source
// (a stale dist/tutor.js once shipped an older AI tutor to the live site).
const MIRRORED_ASSETS = ['tutor.js', 'service-worker.js', 'manifest.json', 'icon.svg'];

function syncBank(html, relativePath) {
  if (html.split(beginMarker).length !== 2 || html.split(endMarker).length !== 2) {
    throw new Error(`${relativePath} must contain exactly one pair of generated-bank markers.`);
  }

  const begin = html.indexOf(beginMarker);
  const end = html.indexOf(endMarker);
  const beginLineEnd = html.indexOf('\n', begin);
  const endLineEnd = html.indexOf('\n', end);
  if (begin >= end || beginLineEnd < 0 || endLineEnd < 0) {
    throw new Error(`${relativePath} has invalid generated-bank markers.`);
  }

  const prefix = html.slice(0, beginLineEnd + 1);
  const suffix = html.slice(endLineEnd + 1);
  const endMarkerLine = html.slice(end, endLineEnd).replace(/\r$/, '');
  const newline = html.includes('\r\n') ? '\r\n' : '\n';
  const generatedBank = bank.replace(/\r?\n/g, newline);
  const output = `${prefix}${generatedBank}${newline}${endMarkerLine}${newline}${suffix}`;

  if (output !== html) {
    fs.writeFileSync(relativePath, output, 'utf8');
    console.log(`Updated ${relativePath}`);
  } else {
    console.log(`${relativePath} is already up to date`);
  }
}

function mirror(sourcePath, targetPath, label) {
  const sourceBytes = fs.readFileSync(sourcePath);
  const same = fs.existsSync(targetPath) && fs.readFileSync(targetPath).equals(sourceBytes);
  if (same) {
    console.log(`${label} is already up to date`);
    return;
  }
  fs.writeFileSync(targetPath, sourceBytes);
  console.log(`Updated ${label}`);
}

// 1. The question bank lives in questions.js and is embedded into index.html
//    between the generated markers. index.html is the single source of truth
//    for the page.
const indexPath = path.join(root, 'index.html');
syncBank(fs.readFileSync(indexPath, 'utf8'), 'index.html');

// 2. dist/ is a mirror of the deployable subset of the repository root.
//    Nothing in dist/ is edited by hand, so a stale copy cannot survive a build.
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });
mirror(indexPath, path.join(distDir, 'index.html'), 'dist/index.html');
for (const name of MIRRORED_ASSETS) {
  mirror(path.join(root, name), path.join(distDir, name), `dist/${name}`);
}
