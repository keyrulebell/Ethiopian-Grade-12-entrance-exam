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
 * keyrulebell.github.io) and inside this repository. IndexNow looks for the
 * key at the root of the host first, so the submission only has to name a
 * keyLocation when the host root does not serve it.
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

async function servesKey(url, key) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'g12-indexnow' } });
    if (!res.ok) return false;
    return (await res.text()).trim() === key;
  } catch {
    return false;
  }
}

(async () => {
  const dry = process.argv.includes('--dry');
  const key = readKey();
  const urls = sitemapUrls();
  const host = new URL(urls[0]).host;
  const hostRoot = `${new URL(urls[0]).origin}/indexnow.txt`;
  const inSite = new URL('indexnow.txt', new URL(urls[0]).origin + sitePath(urls[0])).href;

  // Option 1: the key sits at the root of the host, so IndexNow finds it on
  // its own and any URL on the host may be submitted with it.  Option 2: the
  // key is named in the request, which limits the submission to the URLs
  // below the key file's own path.
  let keyLocation = null;
  if (await servesKey(hostRoot, key)) {
    console.log('key   : ' + key.slice(0, 8) + '... (' + key.length + ' chars)');
    console.log('host  : ' + host);
    console.log('key at: ' + hostRoot + ' (host root - IndexNow finds it on its own)');
  } else {
    keyLocation = inSite;
    console.log('key   : ' + key.slice(0, 8) + '... (' + key.length + ' chars)');
    console.log('host  : ' + host);
    console.log('key at: ' + inSite + ' (named in the request - only URLs below that path may be sent)');
  }
  console.log('urls  : ' + urls.length);
  if (dry) { console.log('\n--dry run, nothing sent--'); console.log(urls.slice(0, 5).join('\n')); return; }

  async function submit(payload) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return { status: res.status, statusText: res.statusText, body: await res.text() };
  }

  // Option 1 first: the key at the root of the host, which IndexNow finds on
  // its own and which allows any URL on that host.  If the engine still
  // rejects it - it can hold on to a key file it saw fail earlier - fall back
  // to option 2, naming the key file inside the site.
  let payload = { host, key, urlList: urls.slice(0, BATCH) };
  let mode = 'host root';
  let result = await submit(payload);
  if (result.status !== 200 && result.status !== 202 && inSite !== hostRoot) {
    payload = { host, key, keyLocation: inSite, urlList: urls.slice(0, BATCH) };
    mode = 'key file inside the site';
    result = await submit(payload);
  }

  console.log(`\nIndexNow response: ${result.status} ${result.statusText} (${mode})`);
  if (result.body) console.log(result.body);
  // 200 = ok, 202 = received and queued, 400/422 = rejected (usually a key mismatch)
  if (result.status !== 200 && result.status !== 202) {
    console.log('\nIf the key was rejected, confirm that ' + (keyLocation || hostRoot) + ' returns the key in indexnow.txt.');
    process.exitCode = 1;
  } else {
    console.log('\nQueued. Crawlers should pick the pages up within minutes.');
  }
})();
