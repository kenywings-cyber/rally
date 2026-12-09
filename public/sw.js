const CACHE = 'rally-pwa-v5';
const ASSETS = [
  './', './index.html', './dashboard.html', './chat.html', './forgot.html', './reset.html',
  './css/style.css', './css/feed.css', './css/chat.css', './css/ai.css', './css/onboarding.css', './css/pro.css',
  './js/theme.js', './js/security.js', './js/api.js', './js/dashboard.js', './js/feed.js',
  './js/chat.js', './js/ai.js', './js/ai-models.js', './js/onboarding.js', './js/forgot.js', './js/reset.js', './js/pwa.js',
  './assets/icon-192.png', './assets/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => {}))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Jamais de cache pour l'API, le WebSocket ou les autres origines : données privées
  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/ws') return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req))
  );
});