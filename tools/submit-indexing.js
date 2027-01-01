'use strict';
/**
 * Submit every URL in sitemap.xml to IndexNow.
 *
 * IndexNow tells Bing (and the engines that feed from it) that the pages
 * changed, so they re-crawl them within minutes instead of waiting for their
 * normal crawl cycle. It needs no account: the only requirement is that the
 * key in indexnow.txt is hosted with the site.
 *
 * The key file is published twice: at the root of the host (the profile site
 * keyrulebell.github.io, also as {key}.txt) and inside this repository.
 *
 * Two forms are used:
 *   option 1 - no keyLocation; IndexNow finds {key}.txt at the root of the host
 *   option 2 - keyLocation names the key file inside the site, which limits
 *              the submission to the URLs below that file's path
 *
 * The option 1 form is tried first, on the endpoints that accept it, then the
 * option 2 form on the global endpoint, which shares a submission with every
 * participating engine.
 *
 *   node tools/submit-indexing.js            # submit every sitemap URL
 *   node tools/submit-indexing.js --dry      # show what would be sent
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const BATCH = 10_000;
// endpoints that accept the option 1 (no keyLocation) form
const OPTION1_ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://indexnow.yep.com/indexnow',
  'https://search.seznam.cz/indexnow'
];
const GLOBAL_ENDPOINT = 'https://api.indexnow.org/indexnow';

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

async function servesKey(url, key) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'g12-indexnow' } });
    if (!res.ok) return false;
    return (await res.text()).trim() === key;
  } catch {
    return false;
  }
}

async function post(endpoint, payload) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return { status: res.status, statusText: res.statusText, body: await res.text() };
}

(async () => {
  const dry = process.argv.includes('--dry');
  const key = readKey();
  const urls = sitemapUrls();
  const host = new URL(urls[0]).host;
  const hostRoot = `${new URL(urls[0]).origin}/indexnow.txt`;
  const inSite = new URL('indexnow.txt', new URL(urls[0]).origin + sitePath(urls[0])).href;

  console.log('key   : ' + key.slice(0, 8) + '... (' + key.length + ' chars)');
  console.log('host  : ' + host);
  console.log('key at: ' + (await servesKey(hostRoot, key) ? hostRoot + ' (host root)' : inSite + ' (inside the site)'));
  console.log('urls  : ' + urls.length);
  if (dry) { console.log('\n--dry run, nothing sent--'); console.log(urls.slice(0, 5).join('\n')); return; }

  const list = urls.slice(0, BATCH);
  let result = null, mode = '';

  // option 1: no keyLocation, the key is found at the root of the host
  for (const endpoint of OPTION1_ENDPOINTS) {
    result = await post(endpoint, { host, key, urlList: list });
    console.log('\noption 1 -> ' + new URL(endpoint).host + ': ' + result.status + ' ' + result.statusText);
    if (result.status === 200 || result.status === 202) { mode = 'option 1 (no keyLocation)'; break; }
  }

  // option 2: name the key file inside the site - the global endpoint shares
  // the submission with every participating engine
  if (!mode) {
    result = await post(GLOBAL_ENDPOINT, { host, key, keyLocation: inSite, urlList: list });
    console.log('\noption 2 -> ' + new URL(GLOBAL_ENDPOINT).host + ': ' + result.status + ' ' + result.statusText);
    if (result.status === 200 || result.status === 202) mode = 'option 2 (keyLocation: ' + inSite + ')';
  }

  console.log('\nIndexNow response: ' + (result ? result.status + ' ' + result.statusText : 'none') + (mode ? ' - ' + mode : ''));
  if (result && result.body) console.log(result.body.slice(0, 300));
  // 200 = ok, 202 = received and queued, 400/422 = rejected (usually a key mismatch)
  if (!result || (result.status !== 200 && result.status !== 202)) {
    console.log('\nIf the key was rejected, confirm that ' + (await servesKey(hostRoot, key) ? hostRoot : inSite) + ' returns the key in indexnow.txt.');
    process.exitCode = 1;
  } else {
    console.log('\nQueued. Crawlers should pick the pages up within minutes.');
  }
})();
