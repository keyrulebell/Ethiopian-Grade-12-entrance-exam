'use strict';
/**
 * Add a Google Search Console HTML-file verification file to the site.
 *
 * Search Console verification for a URL-prefix property works by putting a
 * file named google<token>.html at the root of the site. Because GitHub Pages
 * serves this repository at the site root, committing that file is enough.
 *
 *   node tools/gsc-verify.js <token>
 *   node tools/gsc-verify.js --file /path/to/googleXXXX.html
 *
 * Then run `node build.js` and commit the result.
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

function main() {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error('usage: node tools/gsc-verify.js <token>');
    console.error('       node tools/gsc-verify.js --file /path/to/googleXXXX.html');
    process.exit(1);
  }

  let name, content;

  if (args[0] === '--file') {
    const src = args[1];
    if (!src || !fs.existsSync(src)) {
      console.error('--file needs the path to the file Google gave you');
      process.exit(1);
    }
    name = path.basename(src);
    content = fs.readFileSync(src, 'utf8');
    if (!name.startsWith('google')) {
      console.error(`expected a file named googleXXXX.html, got ${name}`);
      process.exit(1);
    }
  } else {
    const token = args[0].trim();
    if (!/^[a-zA-Z0-9_-]{10,100}$/.test(token)) {
      console.error('that does not look like a Search Console token');
      process.exit(1);
    }
    name = `google${token}.html`;
    content = `<html><head><title>Google Site Verification</title></head><body>google-site-verification: ${name}</body></html>`;
  }

  const targets = [path.join(root, name), path.join(root, 'dist', name)];
  for (const t of targets) {
    fs.mkdirSync(path.dirname(t), { recursive: true });
    fs.writeFileSync(t, content, 'utf8');
    console.log('wrote ' + path.relative(root, t).replace(/\\/g, '/'));
  }
  console.log('\nNow run: node build.js');
  console.log('Then commit and push - the file will be served at the site root.');
}

main();
