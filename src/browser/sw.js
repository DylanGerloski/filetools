// Offline support. Every page and script is fetched from the network when
// there is one, so nobody is stuck on an old version, and a copy is kept for
// when there is not. src/build.js fills in the two names at the top.

const CACHE = 'filetools-__BUILD_ID__';
const START_WITH = __START_WITH__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(START_WITH)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const name of await caches.keys()) {
      if (name === CACHE || !name.startsWith('filetools-')) continue;
      // Somebody who saved the whole toolbox still has it after an update:
      // carry over what the new version has not fetched yet.
      const old = await caches.open(name);
      for (const request of await old.keys()) {
        if (!(await cache.match(request))) await cache.put(request, await old.match(request));
      }
      await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = url.origin + url.pathname;
    try {
      const response = await fetch(request);
      if (response.status === 200 && response.type === 'basic') event.waitUntil(cache.put(key, response.clone()));
      return response;
    } catch (offline) {
      const saved = await cache.match(key);
      if (saved) return saved;
      if (request.mode === 'navigate') return cache.match('/offline/');
      throw offline;
    }
  })());
});
