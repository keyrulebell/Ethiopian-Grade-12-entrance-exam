'use strict';

const fs = require('fs');
const path = require('path');

const root = __dirname;
const bankPath = path.join(root, 'questions.js');
const bank = fs.readFileSync(bankPath, 'utf8').trimEnd();
const beginMarker = '// BEGIN GENERATED QUESTION BANK';
const endMarker = '// END GENERATED QUESTION BANK';

for (const relativePath of ['index.html', path.join('dist', 'index.html')]) {
  const filePath = path.join(root, relativePath);
  const html = fs.readFileSync(filePath, 'utf8');
  const newline = html.includes('\r\n') ? '\r\n' : '\n';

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
  const generatedBank = bank.replace(/\r?\n/g, newline);
  const output = `${prefix}${generatedBank}${newline}${endMarkerLine}${newline}${suffix}`;

  if (output !== html) {
    fs.writeFileSync(filePath, output, 'utf8');
    console.log(`Updated ${relativePath}`);
  } else {
    console.log(`${relativePath} is already up to date`);
  }
}
