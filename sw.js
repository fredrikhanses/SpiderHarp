// Keeps Spider Harp playable offline. The network wins when it is there, so
// updates show up on the next visit without changing anything in this file.
const CACHE = 'spiderharp-v5';
const FILES = ['./', 'css/style.css', 'js/app.js', 'js/art.js', 'js/backs.js', 'js/engine.js', 'js/i18n.js', 'js/progress.js', 'js/table.js',
  'fonts/besley-latin.woff2', 'fonts/libre-franklin-latin.woff2', 'manifest.webmanifest', 'manifest.sv.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Other pages on this domain have caches too, so only touch our own.
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('spiderharp-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Ask the server whether files changed instead of trusting the browser's own cache.
      const fresh = await fetch(e.request, { cache: 'no-cache' });
      if (fresh.ok) e.waitUntil(cache.put(e.request, fresh.clone()));
      return fresh;
    } catch (err) {
      const saved = await cache.match(e.request, { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
