/* The portal's own files stay on this device, so it opens at once. Only scripts and styles with a version are kept: never an answer of the server, never anybody's data.
   The page itself is always asked from the net first, so a new version arrives at the next opening. */
'use strict';
const BOX = 'aura-files-1', PAGE = new URL('./', self.location.href).href, HERE = new URL('./', self.location.href).pathname, WAIT = 2500;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^aura-files-/.test(x) && x !== BOX).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.indexOf(HERE) !== 0) return;
  const name = u.pathname.slice(HERE.length);
  if (r.mode === 'navigate') { if (name === '' || name === 'index.html') e.respondWith(page(r)); return; }
  if (/^[a-z0-9-]+\.(js|css)$/.test(name) && u.searchParams.get('v')) e.respondWith(file(r));
});
async function file(r) {
  const box = await caches.open(BOX), hit = await box.match(r.url);
  if (hit) { if (early(hit)) fetch(r.url, { cache: 'no-cache' }).then(res => { if (res.ok) return box.put(r.url, res); }).catch(() => {}); return hit; }
  const res = await fetch(r); if (res.ok && res.type === 'basic') box.put(r.url, res.clone()).catch(() => {}); return res;
}
/** A file taken within a quarter of an hour of a new version may still be the one before it: it is asked for once more, in the background. */
function early(res) { const at = Date.parse(res.headers.get('date')), made = Date.parse(res.headers.get('last-modified')); return at - made < 9e5; }
async function page(r) {
  const box = await caches.open(BOX), old = await box.match(PAGE);
  const net = fetch(r).then(res => { if (res.ok && !res.redirected) keep(box, res.clone()).catch(() => {}); return res; });
  if (!old) return net; net.catch(() => {});
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), WAIT))]);
}
/** Keeps the page, and lets go of the files it does not name any more. */
async function keep(box, res) {
  const html = await res.clone().text(), want = new Set([PAGE]); if (html.indexOf('app.js?v=') < 0) return;
  (html.match(/[a-z0-9-]+\.(?:js|css)\?v=[a-z0-9]+/g) || []).forEach(x => want.add(new URL(x, PAGE).href));
  await box.put(PAGE, res); (await box.keys()).forEach(k => { if (!want.has(k.url)) box.delete(k); });
}
