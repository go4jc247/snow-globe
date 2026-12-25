// Keeps the whole app on the phone so it opens without internet.
// build.mjs fills in the file list; each address carries a fingerprint of its contents.
const FILES = '@FILES@';
const CACHE = '@CACHE@';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map(async url => {
      // Unchanged big files are taken from the previous version instead of downloaded again.
      const old = url.includes('?') && await caches.match(url);
      const response = old || await fetch(url, { cache: 'reload' });
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('snow-globe-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request.mode === 'navigate' ? './' : request);
    return saved || fetch(request);
  })());
});
