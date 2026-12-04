'use strict';
/**
 * Submit every URL in sitemap.xml to IndexNow.
 *
 * IndexNow tells Bing (and the engines that feed from it) that the pages
 * changed, so they re-crawl them within minutes instead of waiting for their
 * normal crawl cycle. It needs no account: the only requirement is that the
 * key in indexnow.txt is hosted with the site, which this repository does.
 *
 *   node tools/submit-indexing.js            # submit every sitemap URL
 *   node tools/submit-indexing.js --dry      # show what would be sent
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const BATCH = 10_000;

function readKey() {
  const file = path.join(root, 'indexnow.txt');
  if (!fs.existsSync(file)) throw new Error('indexnow.txt is missing from the repository root');
  const key = fs.readFileSync(file, 'utf8').trim();
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error('indexnow.txt does not contain a valid key');
  return key;
}

function sitemapUrls() {
  const file = path.join(root, 'sitemap.xml');
  if (!fs.existsSync(file)) throw new Error('sitemap.xml is missing - run `node build.js` first');
  return [...fs.readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
}

function sitePath(url) {
  // the directory the site is published under, with a trailing slash
  const p = new URL(url).pathname;
  return p.endsWith('/') ? p : p.replace(/[^/]*$/, '');
}

(async () => {
  const dry = process.argv.includes('--dry');
  const key = readKey();
  const urls = sitemapUrls();
  const host = new URL(urls[0]).host;
  // The site is published as a GitHub Pages project under a path, so the key
  // file cannot sit at the root of the host. IndexNow accepts a key file
  // anywhere inside the host as long as the request says where it is, and
  // then only URLs below that path may be submitted with it - which is every
  // URL in the sitemap.
  const keyLocation = new URL('indexnow.txt', new URL(urls[0]).origin + sitePath(urls[0])).href;
  console.log(`key   : ${key.slice(0, 8)}... (${key.length} chars)`);
  console.log(`host  : ${host}`);
  console.log(`key at: ${keyLocation}`);
  console.log(`urls  : ${urls.length}`);
  if (dry) { console.log('\n--dry run, nothing sent--'); console.log(urls.slice(0, 5).join('\n')); return; }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation, urlList: urls.slice(0, BATCH) })
  });
  const body = await res.text();
  console.log(`\nIndexNow response: ${res.status} ${res.statusText}`);
  if (body) console.log(body);
  // 200 = ok, 202 = received and queued, 400/422 = rejected (usually a key mismatch)
  if (res.status !== 200 && res.status !== 202) {
    console.log('\nIf the key was rejected, confirm that ' + keyLocation + ' returns the key in indexnow.txt.');
    process.exitCode = 1;
  } else {
    console.log('\nQueued. Crawlers should pick the pages up within minutes.');
  }
})();
