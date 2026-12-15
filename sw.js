// Offline support: always try the network first so updates arrive on the next launch,
// and fall back to the cached copy when offline.
const CACHE = 'highrise-v6';
const FILES = ['./', './index.html', './css/style.css', './js/data.js', './js/state.js', './js/sim.js', './js/tower.js', './js/boss.js', './js/legacy.js', './js/render.js', './js/ui.js', './js/main.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const same = new URL(e.request.url).origin === location.origin;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && same) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('./') : undefined))));
});
