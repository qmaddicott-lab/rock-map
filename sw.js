// Offline support. Shell: newest copy when online, saved copy otherwise. Map tiles: saved copy first.
const SHELL = 'shell-1', DATA = 'data-1', SEEN = 'seen-tiles', MAX = 3000;
const files = ['./', 'app.js', 'rocks.js', 'places.js', 'style.css', 'manifest.webmanifest', 'vendor/leaflet.js', 'vendor/leaflet.css', 'icons/icon-192.png', 'icons/icon-180.png',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-latin-700-normal.woff2', 'fonts/barlow-semi-condensed-latin-700-normal.woff2'];
const data = ['bed', 'sup', 'dyke', 'fault', 'towns'].map(n => `data/${n}.json`);
const tile = u => /(^|\.)(tile\.openstreetmap\.org|arcgisonline\.com|api\.os\.uk)$/.test(u.hostname) || (u.hostname === 's3.amazonaws.com' && u.pathname.includes('terrarium')) || (u.hostname === 'map.bgs.ac.uk' && /GetMap|\/export/.test(u.href));
const fresh = l => l.map(f => new Request(f, {cache:'no-cache'}));
self.addEventListener('install', e => e.waitUntil(Promise.all([caches.open(SHELL).then(c => c.addAll(fresh(files))), caches.open(DATA).then(c => c.addAll(fresh(data)))]).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^(shell|data)-/.test(k) && k !== SHELL && k !== DATA).map(k => caches.delete(k)))).then(() => clients.claim())));
let puts = 0;
async function trim() { const c = await caches.open(SEEN), k = await c.keys(); if (k.length > MAX) await Promise.all(k.slice(0, k.length - MAX + 400).map(r => c.delete(r))); }
async function getTile(e) {
  const hit = await caches.match(e.request.url, {ignoreVary:true}); if (hit) return hit;
  const r = await fetch(e.request);
  if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) { const copy = r.clone(); e.waitUntil(caches.open(SEEN).then(c => c.put(e.request.url, copy)).then(() => ++puts % 60 ? 0 : trim()).catch(() => {})); }
  return r;
}
async function getShell(e) {
  const key = e.request.mode === 'navigate' ? './' : e.request.url, c = await caches.open(SHELL), hit = await c.match(key, {ignoreSearch:true, ignoreVary:true});
  const net = fetch(e.request.url, {cache:'no-cache'}).then(async r => { if (r.ok) await c.put(key, r.clone()); return r; });
  if (!hit) return net;
  net.catch(() => {}); e.waitUntil(net.catch(() => {}));
  return Promise.race([net.then(r => r.ok ? r : hit, () => hit), new Promise(ok => setTimeout(ok, 3500, hit))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || e.request.cache === 'reload' || u.searchParams.has('probe')) return;
  if (tile(u)) e.respondWith(getTile(e));
  else if (u.origin === location.origin && u.href.startsWith(registration.scope)) e.respondWith(u.pathname.includes('/data/') ? caches.match(e.request.url, {ignoreVary:true}).then(h => h || fetch(e.request)) : getShell(e));
});
