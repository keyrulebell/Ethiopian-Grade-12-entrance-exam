'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const swSource = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

const SCOPE = 'https://example.test/app/';
const ORIGIN = 'https://example.test';

function readConstantString(source, name) {
  const match = new RegExp(`const ${name} = '([^']*)';`).exec(source);
  assert.ok(match, `service-worker.js must declare ${name}`);
  return match[1];
}

const SHELL_CACHE = readConstantString(swSource, 'SHELL_CACHE_NAME');
const BANK_CACHE = readConstantString(swSource, 'BANK_CACHE_NAME');
const APP_PREFIX = 'g12-entrance-';

function makeResponse(label, options) {
  const opts = options || {};
  const response = {
    label,
    ok: opts.ok !== undefined ? opts.ok : true,
    status: opts.status !== undefined ? opts.status : 200,
    type: opts.type || 'basic',
    bodyUsed: false,
    headers: { get: () => opts.contentType || 'text/html' },
    clone() {
      return makeResponse(label, {
        ok: response.ok, status: response.status, type: response.type, contentType: opts.contentType
      });
    },
    text: async () => String(label)
  };
  return response;
}

function normalizeKey(request) {
  const raw = request && typeof request === 'object' ? request.url : request;
  return new URL(String(raw), SCOPE).href;
}

class FakeCache {
  constructor(name) {
    this.name = name;
    this.entries = new Map();
    this.matchCalls = [];
  }
  async match(request) {
    const key = normalizeKey(request);
    this.matchCalls.push(key);
    return this.entries.get(key);
  }
  async put(request, response) {
    this.entries.set(normalizeKey(request), response);
  }
  async addAll(requests) {
    for (const request of requests) this.entries.set(normalizeKey(request), makeResponse(normalizeKey(request)));
  }
  keys() { return [...this.entries.keys()]; }
}

function createServiceWorkerEnv(options) {
  const opts = options || {};
  const cacheMap = new Map();
  const fetchCalls = [];
  const lifecycle = { skipWaiting: 0, claim: 0, messages: [], navigations: [] };
  let clientState = 'idle';
  const clientList = [{
    url: SCOPE,
    postMessage: (message, ports) => {
      lifecycle.messages.push(message);
      const port = ports && ports[0];
      if (port && message.type === 'REQUEST_STATE') {
        port.postMessage({ state: clientState });
        port.close();
      }
    },
    navigate: async (url) => {
      lifecycle.navigations.push(url);
      return clientList[0];
    }
  }];
  const listeners = {};
  let fetchImpl = opts.fetch || (async () => makeResponse('network-default'));

  function openCache(name) {
    if (!cacheMap.has(name)) cacheMap.set(name, new FakeCache(name));
    return cacheMap.get(name);
  }

  const caches = {
    async open(name) { return openCache(name); },
    async keys() { return [...cacheMap.keys()]; },
    async delete(name) {
      const had = cacheMap.has(name);
      cacheMap.delete(name);
      return had;
    },
    async match(request, matchOpts) {
      if (matchOpts && matchOpts.cacheName) {
        const cache = cacheMap.get(matchOpts.cacheName);
        return cache ? cache.match(request) : undefined;
      }
      for (const cache of cacheMap.values()) {
        const found = cache.entries.get(normalizeKey(request));
        if (found) return found;
      }
      return undefined;
    }
  };

  const self = {
    location: new URL('service-worker.js', SCOPE),
    registration: { scope: SCOPE },
    caches,
    fetch: async (request, init) => {
      fetchCalls.push({ request, init });
      return fetchImpl(request, init);
    },
    skipWaiting: async () => { lifecycle.skipWaiting += 1; },
    clients: {
      claim: async () => { lifecycle.claim += 1; },
      matchAll: async () => clientList
    },
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    }
  };
  self.self = self;

  const ctx = {
    self,
    caches,
    URL,
    console,
    fetch: self.fetch,
    Promise,
    setTimeout,
    clearTimeout,
    MessageChannel,
    Set,
    Map,
    TextEncoder,
    TextDecoder,
    Response
  };
  vm.createContext(ctx);
  vm.runInContext(swSource, ctx, { filename: 'service-worker-under-test.js' });

  async function dispatchLifecycle(type) {
    const waits = [];
    for (const fn of listeners[type] || []) {
      fn({ waitUntil(promise) { waits.push(promise); } });
    }
    await Promise.all(waits);
  }

  async function dispatchFetch(request) {
    let responded = false;
    let responsePromise = null;
    const event = {
      request,
      respondWith(promise) {
        responded = true;
        responsePromise = Promise.resolve(promise);
      },
      waitUntil() {}
    };
    for (const fn of listeners.fetch || []) fn(event);
    return {
      responded,
      response: responded ? await responsePromise : undefined
    };
  }

  return {
    self,
    cacheMap,
    fetchCalls,
    lifecycle,
    listeners,
    caches,
    openCache,
    dispatchLifecycle,
    dispatchFetch,
    setFetch(fn) { fetchImpl = fn; },
    setClientState(state) { clientState = state; },
    seedCache(name, entries) {
      const cache = openCache(name);
      for (const [url, label] of Object.entries(entries || {})) {
        cache.entries.set(normalizeKey(url), makeResponse(label));
      }
      return cache;
    },
    cachedLabel(cacheName, url) {
      const cache = cacheMap.get(cacheName);
      const entry = cache && cache.entries.get(normalizeKey(url));
      return entry && entry.label;
    }
  };
}

function request(url, method, options) {
  const opts = options || {};
  return {
    url: new URL(url, SCOPE).href,
    method: method || 'GET',
    mode: opts.mode,
    destination: opts.destination
  };
}

test('service worker cache names are hashed, distinct and app-scoped', () => {
  assert.match(SHELL_CACHE, /^g12-entrance-shell-[0-9a-f]{12}$/);
  assert.match(BANK_CACHE, /^g12-entrance-bank-[0-9a-f]{12}$/);
  assert.ok(SHELL_CACHE.startsWith(APP_PREFIX));
  assert.ok(BANK_CACHE.startsWith(APP_PREFIX));
  assert.notEqual(SHELL_CACHE, BANK_CACHE);
  assert.match(swSource, /const SHELL_ASSETS = \[/);
  assert.match(swSource, /const BANK_ASSETS = \[/);
  assert.match(swSource, /'\.\/questions\.js'/);
  assert.doesNotMatch(swSource.match(/const SHELL_ASSETS = \[[\s\S]*?\];/)[0], /questions\.js/);
  assert.doesNotMatch(swSource.match(/const BANK_ASSETS = \[[\s\S]*?\];/)[0], /index\.html|app\.js|styles\.css/);
});

test('install precaches the shell and bank into separate, reload-fetched caches', async () => {
  const env = createServiceWorkerEnv({
    fetch: async (input) => {
      const url = typeof input === 'string' ? input : input.url;
      return makeResponse('net:' + url);
    }
  });

  await env.dispatchLifecycle('install');

  assert.equal(env.lifecycle.skipWaiting, 1, 'a new worker must activate without waiting');
  const shell = env.cacheMap.get(SHELL_CACHE);
  const bank = env.cacheMap.get(BANK_CACHE);
  assert.ok(shell, 'shell cache must be opened');
  assert.ok(bank, 'bank cache must be opened');
  assert.equal(env.fetchCalls.length, shell.entries.size + bank.entries.size);
  assert.ok(env.fetchCalls.every(call => call.init && call.init.cache === 'reload'),
    'precache must bypass the HTTP cache');

  const shellUrls = [...shell.entries.keys()];
  const bankUrls = [...bank.entries.keys()];
  assert.ok(shellUrls.includes(SCOPE), 'the scope root must be precached');
  for (const asset of ['index.html', 'styles.css', 'app.js', 'tutor.js', 'manifest.json', 'icon.svg',
    'assets/ic_launcher.png', 'assets/favicon-32.png', 'assets/apple-touch-icon.png',
    'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-192.png', 'assets/icon-maskable-512.png']) {
    assert.ok(shellUrls.includes(SCOPE + asset), `shell cache must include ${asset}`);
  }
  assert.deepEqual(bankUrls, [SCOPE + 'questions.js']);
  assert.ok(!shellUrls.some(url => url.endsWith('/questions.js')), 'the bank must not leak into the shell cache');
  assert.ok(!bankUrls.some(url => /app\.js|index\.html|styles\.css/.test(url)));

  // A repeat install keeps already precached bytes and downloads nothing.
  env.fetchCalls.length = 0;
  await env.dispatchLifecycle('install');
  assert.equal(env.fetchCalls.length, 0, 'existing precache entries must be reused');
  assert.equal(env.lifecycle.skipWaiting, 2);
});

test('install fails rather than activating with a missing/failed precache', async () => {
  const env = createServiceWorkerEnv({
    fetch: async (input) => {
      const url = typeof input === 'string' ? input : input.url;
      return url.endsWith('questions.js') ? makeResponse('missing', { ok: false, status: 404 }) : makeResponse('ok');
    }
  });
  await assert.rejects(env.dispatchLifecycle('install'), /precache failed/);
  assert.equal(env.lifecycle.skipWaiting, 0, 'a broken precache must not skipWaiting');
});

test('activate cleans only stale app caches and claims clients', async () => {
  const env = createServiceWorkerEnv();
  env.cacheMap.set(SHELL_CACHE, new FakeCache(SHELL_CACHE));
  env.cacheMap.set(BANK_CACHE, new FakeCache(BANK_CACHE));
  env.cacheMap.set('g12-entrance-shell-oldhash', new FakeCache('g12-entrance-shell-oldhash'));
  env.cacheMap.set('g12-entrance-bank-oldhash', new FakeCache('g12-entrance-bank-oldhash'));
  env.cacheMap.set('another-app-cache', new FakeCache('another-app-cache'));

  await env.dispatchLifecycle('activate');

  assert.ok(env.cacheMap.has(SHELL_CACHE));
  assert.ok(env.cacheMap.has(BANK_CACHE));
  assert.ok(!env.cacheMap.has('g12-entrance-shell-oldhash'));
  assert.ok(!env.cacheMap.has('g12-entrance-bank-oldhash'));
  assert.ok(env.cacheMap.has('another-app-cache'), 'unrelated origin caches must be untouched');
  assert.equal(env.lifecycle.claim, 1);
});

test('activate refreshes the open pages when it replaces an older worker', async () => {
  const env = createServiceWorkerEnv();
  env.cacheMap.set(SHELL_CACHE, new FakeCache(SHELL_CACHE));
  env.cacheMap.set(BANK_CACHE, new FakeCache(BANK_CACHE));
  env.cacheMap.set('g12-entrance-shell-oldhash', new FakeCache('g12-entrance-shell-oldhash'));

  await env.dispatchLifecycle('activate');

  assert.equal(env.lifecycle.navigations.length, 1,
    'an idle page must be refreshed straight away, never left on an old shell');
  assert.equal(env.lifecycle.navigations[0], SCOPE);
  assert.ok(env.lifecycle.messages.some((message) => message.type === 'REQUEST_STATE'),
    'the worker must ask the page whether it is safe to refresh it');
  assert.equal(env.lifecycle.claim, 1);
});

test('a page in the middle of an exam is never interrupted', async () => {
  const env = createServiceWorkerEnv();
  env.setClientState('busy');
  env.cacheMap.set('g12-entrance-shell-oldhash', new FakeCache('g12-entrance-shell-oldhash'));

  await env.dispatchLifecycle('activate');

  assert.equal(env.lifecycle.navigations.length, 0,
    'a running exam must not be reloaded under the student');
  assert.ok(env.lifecycle.messages.some((message) => message.type === 'APP_UPDATED'),
    'the page must be told to refresh once the exam is over');
});

test('a first install does not ask the page to reload', async () => {
  const env = createServiceWorkerEnv();
  await env.dispatchLifecycle('activate');
  assert.equal(env.lifecycle.messages.length, 0,
    'a fresh install has nothing to update');
  assert.equal(env.lifecycle.navigations.length, 0);
});

test('fetch ignores non-GET and unrelated cross-origin requests', async () => {
  const env = createServiceWorkerEnv();
  env.seedCache(SHELL_CACHE, { './index.html': 'shell-index' });

  const post = await env.dispatchFetch(request('index.html', 'POST'));
  assert.equal(post.responded, false);

  const foreign = await env.dispatchFetch(request('https://other.example.net/data.json'));
  assert.equal(foreign.responded, false);

  const externalGet = await env.dispatchFetch(request('https://fonts.googleapis.com/css2?family=Inter'));
  assert.equal(externalGet.responded, true);
});

test('the app files are served from the network first so nobody is left on an old shell', async () => {
  const env = createServiceWorkerEnv({
    fetch: async (input) => makeResponse('network:' + (input.url || input))
  });
  env.seedCache(SHELL_CACHE, {
    './index.html': 'shell-index',
    './app.js': 'shell-app'
  });

  const index = request('index.html');
  const indexResult = await env.dispatchFetch(index);
  assert.equal(indexResult.responded, true);
  assert.equal(indexResult.response.label, 'network:' + index.url,
    'the app files must come from the network even when the cache holds an older copy');

  const app = request('app.js');
  const appResult = await env.dispatchFetch(app);
  assert.equal(appResult.response.label, 'network:' + app.url);

  assert.match(env.cachedLabel(SHELL_CACHE, index.url), /^network:/,
    'the fresh copy must replace the stale one in the cache');
  assert.match(env.cachedLabel(SHELL_CACHE, app.url), /^network:/);
});

test('the question bank and the static assets stay cache-first', async () => {
  const env = createServiceWorkerEnv();
  env.seedCache(SHELL_CACHE, { './assets/icon-192.png': 'icon' });
  env.seedCache(BANK_CACHE, { './questions.js': 'bank-questions' });

  const bank = await env.dispatchFetch(request('questions.js'));
  assert.equal(bank.response.label, 'bank-questions',
    'bank cache entries must be found on fetch even though they live in a separate cache');

  const icon = await env.dispatchFetch(request('assets/icon-192.png'));
  assert.equal(icon.response.label, 'icon');

  assert.equal(env.fetchCalls.length, 0, 'cache hits must not hit the network');
});

test('a live app file falls back to the cached shell when the network fails', async () => {
  const offline = async () => { throw new Error('offline'); };
  const env = createServiceWorkerEnv({ fetch: offline });
  env.seedCache(SHELL_CACHE, { './index.html': 'shell-index' });

  const index = await env.dispatchFetch(request('index.html'));
  assert.equal(index.responded, true);
  assert.equal(index.response.label, 'shell-index',
    'the cached shell must keep the app usable offline');
});

test('same-origin cache miss goes to network and caches a successful shell response', async () => {
  const env = createServiceWorkerEnv({
    fetch: async (input) => makeResponse('network:' + (input.url || input))
  });
  env.seedCache(SHELL_CACHE, { './index.html': 'shell-index' });

  const req = request('assets/new.svg');
  const first = await env.dispatchFetch(req);
  assert.equal(first.responded, true);
  assert.equal(first.response.label, 'network:' + req.url);
  assert.equal(env.fetchCalls.length, 1);
  assert.match(env.cachedLabel(SHELL_CACHE, req.url), /^network:/);
  assert.equal(env.cacheMap.get(BANK_CACHE), undefined, 'runtime caching must not touch the bank cache');

  // Second request is answered from the shell cache.
  const second = await env.dispatchFetch(req);
  assert.equal(second.response.label, first.response.label);
  assert.equal(env.fetchCalls.length, 1);
});

test('same-origin non-200 responses are returned but never cached', async () => {
  const env = createServiceWorkerEnv({
    fetch: async () => makeResponse('not-found', { ok: false, status: 404 })
  });
  env.seedCache(SHELL_CACHE, { './index.html': 'shell-index' });

  const req = request('missing-page.html');
  const result = await env.dispatchFetch(req);
  assert.equal(result.responded, true);
  assert.equal(result.response.label, 'not-found');
  assert.equal(result.response.status, 404);
  assert.equal(env.cachedLabel(SHELL_CACHE, req.url), undefined);
});

test('same-origin offline fallback applies only to navigation requests with a cached shell', async () => {
  const offline = async () => { throw new Error('offline'); };
  const env = createServiceWorkerEnv({ fetch: offline });
  env.seedCache(SHELL_CACHE, { './index.html': 'shell-index' });

  const navigation = await env.dispatchFetch(
    request('unvisited/page.html', 'GET', { mode: 'navigate', destination: 'document' }));
  assert.equal(navigation.responded, true);
  assert.equal(navigation.response.label, 'shell-index');

  // Failed subresources must surface an honest network error, never app HTML.
  for (const [url, mode, destination] of [
    ['assets/missing.png', 'no-cors', 'image'],
    ['missing-script.js', 'cors', 'script'],
    ['missing-style.css', 'no-cors', 'style'],
    ['api/data.json', 'cors', ''],
    ['questions-missing.js', 'cors', 'script']
  ]) {
    const failed = await env.dispatchFetch(request(url, 'GET', { mode, destination }));
    assert.equal(failed.responded, true, `${url} should be handled by the worker`);
    assert.equal(failed.response.type, 'error', `${url} must reject with a network error`);
    assert.equal(failed.response.status, 0);
    assert.notEqual(failed.response.label, 'shell-index');
  }

  // A navigation request without a cached shell also fails honestly.
  const bare = createServiceWorkerEnv({ fetch: offline });
  const failedNavigation = await bare.dispatchFetch(
    request('unvisited/page.html', 'GET', { mode: 'navigate', destination: 'document' }));
  assert.equal(failedNavigation.responded, true);
  assert.equal(failedNavigation.response.type, 'error');
  assert.equal(failedNavigation.response.status, 0);
});

test('font requests are served from cache and opaque/200 responses are cached in the shell cache', async () => {
  const fontUrl = 'https://fonts.gstatic.com/s/inter/v13/font.woff2';
  const env = createServiceWorkerEnv({
    fetch: async (input) => makeResponse('font-net:' + (input.url || input))
  });

  const req = request(fontUrl);
  const first = await env.dispatchFetch(req);
  assert.equal(first.responded, true);
  assert.equal(first.response.label, 'font-net:' + fontUrl);
  assert.equal(env.cachedLabel(SHELL_CACHE, fontUrl), 'font-net:' + fontUrl);
  assert.equal(env.fetchCalls.length, 1);

  const second = await env.dispatchFetch(req);
  assert.equal(second.response.label, first.response.label);
  assert.equal(env.fetchCalls.length, 1, 'a cached font must be served offline');

  // Opaque responses (status 0, no-cors) are still valid for the font cache.
  const opaqueUrl = 'https://fonts.gstatic.com/s/inter/v13/opaque.woff2';
  env.setFetch(async () => makeResponse('font-opaque', { ok: false, status: 0, type: 'opaque' }));
  const opaqueReq = request(opaqueUrl);
  const opaque = await env.dispatchFetch(opaqueReq);
  assert.equal(opaque.response.label, 'font-opaque');
  assert.equal(env.cachedLabel(SHELL_CACHE, opaqueUrl), 'font-opaque');

  // A broken font response must not poison the cache.
  const brokenUrl = 'https://fonts.googleapis.com/css?family=Broken';
  env.setFetch(async () => makeResponse('font-broken', { ok: false, status: 500 }));
  const broken = await env.dispatchFetch(request(brokenUrl));
  assert.equal(broken.response.label, 'font-broken');
  assert.equal(env.cachedLabel(SHELL_CACHE, brokenUrl), undefined);
});
