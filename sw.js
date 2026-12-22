/* My Aura opens without internet: the page itself is kept here, the last data is kept by the page. No link and no member data is ever stored in this cache. */
const BOX = 'my-aura-1', FILES = ['logo-zero-background.png', 'portal/favicon.png', 'portal/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(BOX).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.indexOf('my-aura-') === 0 && k !== BOX).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), home = new URL('./', self.registration.scope); if (e.request.method !== 'GET' || u.origin !== home.origin) return;
  const path = u.pathname.slice(home.pathname.length);
  if (e.request.mode === 'navigate' && (path === '' || path === 'index.html')) { // the newest page first; the kept one after four seconds or without internet
    e.respondWith((async () => { const box = await caches.open(BOX), old = await box.match('./'), net = fetch(e.request).then(r => { if (r.ok) e.waitUntil(box.put('./', r.clone())); return r; });
      if (!old) return net; return Promise.race([net.catch(() => old.clone()), new Promise(ok => setTimeout(() => ok(old), 4000))]); })()); return;
  }
  if (FILES.indexOf(path) >= 0) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
