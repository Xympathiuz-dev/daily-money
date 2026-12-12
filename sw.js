// Offline support for บัญชีรายวัน. Bump VERSION when any app file changes.
const VERSION='v7'; // 1.7: sync + claude.ai shortcut
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;            // API calls (POST) go straight to the network
  const url = new URL(req.url);

  // The page itself: network first so updates arrive, cache when offline.
  // no-store skips the browser's HTTP cache (GitHub Pages says max-age=600), so a new version shows at once.
  if (req.mode === 'navigate') {
    const isApp = /\/(index\.html)?$/.test(url.pathname);
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(() => fetch(req)).then(res => {
      if (isApp && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put('index.html', copy));
      }
      return res;
    }).catch(() => caches.match('index.html')));
    return;
  }

  // App files and Google Fonts: cache first, fill the cache on first use
  if (url.origin === location.origin || FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));
      }
      return res;
    })));
  }
});
