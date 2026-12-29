// Keeps the whole app on the phone so it opens without internet.
// build.mjs fills in the file list; each address carries a fingerprint of its contents.
const FILES = [
  "./",
  "app.js?5f36394cec",
  "pwa.js?e14cac6ebd",
  "great-vibes.woff2?1aa4e208cd",
  "scene.json?546b8e0784",
  "scene.bin?a30c7bab4c",
  "picture0.jpg?f04535ea22",
  "picture1.jpg?54c19f3ef9",
  "picture2.jpg?4195c2eccc",
  "picture3.jpg?014f7de42a",
  "picture4.jpg?3af6551057",
  "picture5.jpg?62f2833c2a",
  "manifest.webmanifest",
  "icons/icon-64.png",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
const CACHE = 'snow-globe-8698099bd8';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map(async url => {
      // Unchanged big files are taken from the previous version instead of downloaded again.
      const stamped = url.includes('?');
      const old = stamped && await caches.match(url);
      const response = old || await fetch(url, { cache: stamped ? 'default' : 'reload' });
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
  if (new URL(request.url).pathname.startsWith(new URL('test/', registration.scope).pathname)) return;   // the Globe Test pages in test/ look after themselves
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request.mode === 'navigate' ? './' : request);
    if (saved) return saved;
    // Only if the phone lost a file: fetch it once more and keep it.
    const response = await fetch(request);
    const lost = request.mode === 'navigate' ? './' : FILES.find(url => new URL(url, registration.scope).href === request.url);
    if (response.ok && lost && (lost !== './' || new URL(request.url).pathname === new URL(registration.scope).pathname)) {
      await cache.put(lost, response.clone());
    }
    return response;
  })());
});
