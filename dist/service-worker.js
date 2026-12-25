// Cache names are written by build.js. Each name is derived from a hash of the
// content its cache holds:
//   * SHELL_CACHE_NAME covers the app shell, styles, app logic, tutor, manifest,
//     icon and the generated paper pages that can be cached while browsing;
//   * BANK_CACHE_NAME covers only the question bank (questions.js).
// Keeping the bank in its own cache means an app-only change does not make
// returning visitors re-download the 4 MB question bank.
const APP_CACHE_PREFIX = 'g12-entrance-';
const SHELL_CACHE_NAME = 'g12-entrance-shell-f55031812bb4';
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

// The app files are served network-first. A returning visitor must never be
// held on an old shell while the site has already moved on, so these are
// fetched from the network and the cache is the offline fallback. The icons
// and the question bank stay cache-first: their cache name is a hash of
// their content, so a cache hit is always the current bytes.
const SHELL_LIVE = [
  './',
  './index.html',
  './app.js',
  './styles.css',
  './tutor.js'
];
const LIVE_TIMEOUT_MS = 4000;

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

// A new worker only replaces the old one after the page it controls has been
// painted, so a visitor can be left looking at a shell that is already out
// of date. The new worker asks each page whether it is safe to refresh it.
// A page that is mid-exam is never interrupted: it is told to refresh later,
// when the student is back on the home screen.
function askClientState(client) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      resolve('unknown');
    }, 400);
    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(event.data && event.data.state ? event.data.state : 'unknown');
    };
    try {
      client.postMessage({ type: 'REQUEST_STATE' }, [channel.port2]);
    } catch (_) {
      clearTimeout(timer);
      channel.port1.close();
      resolve('unknown');
    }
  });
}

function tellClientToRefreshLater(client) {
  try {
    client.postMessage({ type: 'APP_UPDATED' });
  } catch (_) {
    // The page is gone. There is nothing left to refresh.
  }
}

async function refreshClientsForUpdate() {
  let clientList = [];
  try {
    clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  } catch (_) {
    return;
  }
  for (const client of clientList) {
    const state = await askClientState(client);
    if (state === 'busy') {
      // An exam is running. The page refreshes itself when it is safe.
      tellClientToRefreshLater(client);
      continue;
    }
    // An idle page is refreshed straight away. A page running older code
    // cannot answer, and it is refreshed too: its session is persisted.
    try {
      await client.navigate(client.url);
    } catch (_) {
      tellClientToRefreshLater(client);
    }
  }
}

self.addEventListener('activate', (event) => {
  // An activation must never fail. A rejected activation leaves the page
  // without a worker at all, which is worse than a stale shell, so every
  // step here is best effort and the claim always happens.
  event.waitUntil((async () => {
    let replaced = false;
    try {
      const keys = await caches.keys();
      const keep = new Set([SHELL_CACHE_NAME, BANK_CACHE_NAME]);
      const stale = keys.filter((key) => key.startsWith(APP_CACHE_PREFIX) && !keep.has(key));
      replaced = stale.length > 0;
      await Promise.all(stale.map((key) => caches.delete(key)));
    } catch (_) {
      // Cache cleanup is best effort.
    }
    if (replaced) {
      try {
        await refreshClientsForUpdate();
      } catch (_) {
        // A page that cannot be refreshed is not a reason to fail.
      }
    }
    await self.clients.claim();
  })());
});

async function matchCached(request) {
  return (await caches.match(request, { cacheName: SHELL_CACHE_NAME })) ||
         (await caches.match(request, { cacheName: BANK_CACHE_NAME }));
}

function isLiveRequest(request) {
  if (request.mode === 'navigate') return true;
  return SHELL_LIVE.some((asset) => new URL(asset, self.registration.scope).href === request.url);
}

// A request that never answers must not hold the page hostage: after the
// timeout the cached shell is used instead.
function fetchWithTimeout(request, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(null);
    }, timeoutMs);
    fetch(request).then(
      (response) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(response);
      },
      () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(null);
      }
    );
  });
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
    if (isLiveRequest(event.request)) {
      const fresh = await fetchWithTimeout(event.request, LIVE_TIMEOUT_MS);
      if (fresh) {
        if (fresh.status === 200) {
          const copy = fresh.clone();
          const cache = await caches.open(SHELL_CACHE_NAME);
          await cache.put(event.request, copy);
        }
        return fresh;
      }
      // The network failed or was too slow. The cached shell keeps the app
      // usable offline, and a navigation still falls back to the app.
      const cached = await matchCached(event.request);
      if (cached) return cached;
      if (event.request.mode === 'navigate') {
        const fallback = (await caches.match('./index.html', { cacheName: SHELL_CACHE_NAME })) ||
          (await caches.match('./index.html'));
        if (fallback) return fallback;
      }
      return Response.error();
    }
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
