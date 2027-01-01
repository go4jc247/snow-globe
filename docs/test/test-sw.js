// Test copy only (the Globe Test pages in this folder). It keeps them on the phone for offline use.
// Its caches start with "globe-test-", so the real Snow Globe app's caches are never touched.
const FILES = [
  "index.html",
  "tour.html",
  "explore.html",
  "test.webmanifest",
  "scene-mesh.bin",
  "scene-meta.json",
  "scene-texture-0.jpg",
  "scene-texture-1.jpg",
  "scene-texture-2.jpg",
  "scene-texture-3.jpg",
  "scene-texture-4.jpg",
  "scene-texture-5.jpg",
  "scene-texture-6.jpg"
];
const CACHE = 'globe-test-4ff18c85bd';
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all(FILES.map(async u => { const r = await fetch(u, { cache: 'reload' }); if (!r.ok) throw new Error(u + ': ' + r.status); await c.put(u, r); }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('globe-test-') && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL(registration.scope).pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    // The pages themselves come fresh from the site whenever the phone is online, so a change shows on the first visit;
    // the saved copy is used only when there is no connection. Scene files still come from the saved copy.
    if (q.mode === 'navigate' || u.pathname.endsWith('.html')) {
      try { const r = await fetch(q, { cache: 'no-store' }); if (r.ok) { c.put(u.pathname.split('/').pop() || 'index.html', r.clone()); return r; } } catch (err) { }
      return (await c.match(q, { ignoreSearch: true })) || fetch(q);
    }
    return (await c.match(q, { ignoreSearch: q.mode === 'navigate' })) || fetch(q);
  })());
});
