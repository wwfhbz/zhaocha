// 离线缓存
const CACHE = 'zhaocha-v2';
const FILES = ['./', 'index.html', 'css/style.css', 'js/platform-web.js', 'js/util.js', 'js/draw.js', 'js/scene.js', 'js/store.js', 'js/meta.js', 'js/puzzle.js', 'js/round.js', 'js/net.js', 'js/audio.js', 'js/game.js', 'js/ui.js', 'js/main.js', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
