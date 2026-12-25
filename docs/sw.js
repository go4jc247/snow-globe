// Keeps the whole app on the phone so it opens without internet.
// build.mjs fills in the file list; each address carries a fingerprint of its contents.
const FILES = [
  "./",
  "app.js?7517ba9411",
  "pwa.js?ab1b30cd10",
  "great-vibes.woff2?1aa4e208cd",
  "scene.json?e45a5b2e3f",
  "scene.bin?cea81b24f5",
  "picture0.jpg?f04535ea22",
  "picture1.jpg?54c19f3ef9",
  "picture2.jpg?4195c2eccc",
  "manifest.webmanifest",
  "icons/icon-64.png",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
const CACHE = 'snow-globe-c0b42c784a';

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
