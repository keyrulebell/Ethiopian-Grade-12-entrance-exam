// Cache names are written by build.js. Each name is derived from a hash of the
// content its cache holds:
//   * SHELL_CACHE_NAME covers the app shell, styles, app logic, tutor, manifest,
//     icon and the generated paper pages that can be cached while browsing;
//   * BANK_CACHE_NAME covers only the question bank (questions.js).
// Keeping the bank in its own cache means an app-only change does not make
// returning visitors re-download the 4 MB question bank.
const APP_CACHE_PREFIX = 'g12-entrance-';
const SHELL_CACHE_NAME = 'g12-entrance-shell-db83eeda803a';
const BANK_CACHE_NAME = 'g12-entrance-bank-abcdf55f87bd';
const SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './tutor.js',
  './manifest.json',
  './icon.svg',
  './assets/hidden-sa-monogram.png',
  './assets/ic_launcher.png',
  './assets/favicon-32.png',
  './assets/apple-touch-icon.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-192.png',
  './assets/icon-maskable-512.png'
];
const BANK_ASSETS = [
  './questions.js'
];

async function precache(cache, assets) {
  await Promise.all(assets.map(async (asset) => {
    const url = new URL(asset, self.registration.scope).toString();
    // A cache is only reused while its name (its content hash) is unchanged,
    // so an entry that is already present is already the right bytes. Skip it
    // and fetch only what is missing. cache: 'reload' bypasses the HTTP cache
    // for new files, so a precache can never be filled with a stale copy of a
    // file that has just changed on the server.
    if (await cache.match(url)) return;
    const response = await fetch(url, { cache: 'reload' });
    if (!response || !response.ok) throw new Error('precache failed: ' + url);
    await cache.put(url, response);
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const [shell, bank] = await Promise.all([
      caches.open(SHELL_CACHE_NAME),
      caches.open(BANK_CACHE_NAME)
    ]);
    await precache(shell, SHELL_ASSETS);
    await precache(bank, BANK_ASSETS);
  })().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      const keep = new Set([SHELL_CACHE_NAME, BANK_CACHE_NAME]);
      return Promise.all(keys
        .filter((key) => key.startsWith(APP_CACHE_PREFIX) && !keep.has(key))
        .map((key) => caches.delete(key)));
    }).then(() => self.clients.claim())
  );
});

async function matchCached(request) {
  return (await caches.match(request, { cacheName: SHELL_CACHE_NAME })) ||
         (await caches.match(request, { cacheName: BANK_CACHE_NAME }));
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith((async () => {
      const cached = await caches.match(event.request, { cacheName: SHELL_CACHE_NAME });
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response && (response.status === 200 || response.type === 'opaque')) {
        const copy = response.clone();
        const cache = await caches.open(SHELL_CACHE_NAME);
        await cache.put(event.request, copy);
      }
      return response;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cached = await matchCached(event.request);
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      if (!response || response.status !== 200) return response;
      const copy = response.clone();
      const cache = await caches.open(SHELL_CACHE_NAME);
      await cache.put(event.request, copy);
      return response;
    } catch (_) {
      // Only navigation requests may fall back to the app shell. A failed
      // script, stylesheet or image must stay a network error instead of
      // being silently replaced with HTML.
      if (event.request.mode === 'navigate') {
        const fallback = (await caches.match('./index.html', { cacheName: SHELL_CACHE_NAME })) ||
          (await caches.match('./index.html'));
        if (fallback) return fallback;
      }
      return Response.error();
    }
  })());
});
