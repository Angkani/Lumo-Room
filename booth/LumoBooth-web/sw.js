// Keeps a copy of the app so it opens without internet. Newer versions are picked up when online.
const CACHE = 'lumo-booth', FILES = ['./index.html', './view.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const fresh = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  // your pictures open at once from the saved copy and refresh behind the scenes; the app itself checks online first
  if (/\/booth-files\/.+\.(png|jpe?g|webp)$/i.test(new URL(e.request.url).pathname)) {
    e.waitUntil(fresh.catch(() => {}));
    return e.respondWith(caches.match(e.request).then(saved => saved || fresh));
  }
  e.respondWith(fresh.catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
