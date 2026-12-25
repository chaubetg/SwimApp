// BUMP THIS ON EVERY UPLOAD. The activate handler deletes every cache whose name differs,
// so changing the number is what forces an already-installed PWA to drop the old build.
// Without a bump, a phone can keep serving the previous version for days.
const CACHE = 'split-compass-v95';
// Each file is saved on its own: OPTIONAL in effect, so one missing upload cannot break offline use.
const CORE = ['./index.html', './coach.html', './swimmer.html', './privacy.html', './support.html',
  './manifest.webmanifest', './manifest-start.webmanifest', './manifest-swimmer.webmanifest', './icon-192.png', './icon-512.png',
  './font-inter.woff2', './font-mono.woff2', './jspdf.min.js', './jspdf-autotable.min.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.map((k) => (k === CACHE ? null : caches.delete(k))))).then(() => self.clients.claim()));
});
function fromCache(req) { return caches.match(req).then((h) => h || caches.match('./index.html')); }
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const accept = req.headers.get('accept') || '';
  const isHTML = req.mode === 'navigate' || accept.includes('text/html');
  if (isHTML) {
    // Open from the saved copy straight away (v88): pool wifi used to hold every launch for up to
    // 2.5 s. The network copy still refreshes the cache for the next launch, and a new CACHE
    // number above shows "A new version is ready" in the app as soon as it is installed.
    const net = fetch(req).then((res) => {
      if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then((x) => x.put(req, c)); }
      return res;
    });
    e.waitUntil(net.catch(() => {}));
    // Only this version's cache: an older one can linger for a moment while it is being deleted.
    e.respondWith(caches.open(CACHE).then((x) => x.match(req)).then((h) => h || net.catch(() => fromCache(req))));
  } else {
    // Static assets (fonts, icons, the PDF tool): cache-first.
    e.respondWith(caches.match(req).then((h) => h || fetch(req).then((res) => {
      try { if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } } catch (_) {}
      return res;
    }).catch(() => h)));
  }
});
