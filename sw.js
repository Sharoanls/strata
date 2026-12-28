// Keeps the last copy of the site on the phone, so Strata opens in a gym with no signal. Always tries the network first.
const NAME = 'strata-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), old = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.status === 200) c.put(e.request, r.clone()); return r; });
    if (!old) return net; const slow = new Promise(ok => setTimeout(ok, 2500, old)); return Promise.race([net.catch(() => old), slow]);
  })());
});
