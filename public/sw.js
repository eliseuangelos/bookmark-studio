const C = 'bs-v3';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(['./', 'index.html', 'manifest.webmanifest'])));
  self.skipWaiting();
});
self.addEventListener('activate', (e) =>
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim()))
);
self.addEventListener('fetch', (e) => {
  const q = e.request;
  if (q.method !== 'GET') return;
  const put = (n) => { if (n.ok) { const cp = n.clone(); caches.open(C).then((c) => c.put(q, cp)); } return n; };
  e.respondWith(q.mode === 'navigate' ? fetch(q).then(put).catch(() => caches.match('index.html')) : caches.match(q).then((r) => r || fetch(q).then(put)));
});
