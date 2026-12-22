// Offline support. Every page and script is fetched from the network when
// there is one, so nobody is stuck on an old version, and a copy is kept for
// when there is not. src/build.js fills in the two names at the top.

const BUILD = '__BUILD_ID__';
const CACHE = `filetools-${BUILD}`;
const START_WITH = __START_WITH__;

/** Saves a file as this version has it. The ?v= steps around any older copy the browser still holds. */
async function save(cache, path) {
  const response = await fetch(`${path}?v=${BUILD}`);
  if (response.status === 200) await cache.put(path, response);
  else if (response.status !== 404) throw new Error(`${path}: ${response.status}`);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(START_WITH.map((path) => save(cache, path)));
    // Whoever kept other pages for offline use still has them after an update,
    // in this version, because an old page and a new script may not fit.
    const kept = new Set();
    for (const name of await caches.keys()) {
      if (name === CACHE || !name.startsWith('filetools-')) continue;
      for (const { url } of await (await caches.open(name)).keys()) kept.add(new URL(url).pathname);
    }
    const waiting = [...kept].filter((path) => !path.startsWith('/kept') && !START_WITH.includes(path));
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (waiting.length) await save(cache, waiting.shift());
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name !== CACHE && name.startsWith('filetools-')) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const key = url.origin + url.pathname;
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request);
    } catch (offline) {
      // Storage can be blocked or full. Then there is simply no copy.
      const saved = await caches.open(CACHE)
        .then(async (cache) => (await cache.match(key)) || (request.mode === 'navigate' ? cache.match('/offline/') : undefined))
        .catch(() => undefined);
      if (saved) return saved;
      throw offline;
    }
    if (response.status === 200 && response.type === 'basic') {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)).catch(() => {}));
    }
    return response;
  })());
});
