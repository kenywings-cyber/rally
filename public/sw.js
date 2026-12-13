// Service worker Rally.
// Règle d'or : ne JAMAIS servir un vieux JS/CSS après un déploiement.
//  - HTML / JS / CSS   : réseau d'abord (repli sur le cache hors ligne) => toujours des fichiers cohérents entre eux
//  - images            : cache tout de suite ET rafraîchi en arrière-plan
//  - /api et /ws       : jamais interceptés
const CACHE_NAME = 'rally-cache-v7';
const ASSETS = [
  '/', '/index.html', '/dashboard.html', '/chat.html', '/manifest.json',
  '/css/style.css', '/css/feed.css', '/css/chat.css', '/css/account.css', '/css/ai.css',
  '/css/notifications.css', '/css/onboarding.css', '/css/pro.css',
  '/js/theme.js', '/js/security.js', '/js/format.js', '/js/api.js', '/js/realtime.js',
  '/js/conversations.js', '/js/dashboard.js', '/js/feed.js', '/js/posts.js', '/js/chat.js',
  '/js/ai.js', '/js/ai-models.js', '/js/ai-picker.js', '/js/notifications.js',
  '/js/badges.js', '/js/navigation.js', '/js/ui-interactions.js', '/js/onboarding.js', '/js/pwa.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // un fichier introuvable ne doit pas faire échouer toute l'installation
      Promise.allSettled(ASSETS.map((u) => cache.add(u)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                       // polices Google, etc. : le navigateur gère
  if (url.pathname.startsWith('/api/') || url.pathname === '/ws' || url.pathname === '/healthz') return;

  const isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  const isCode = /\.(js|css|json)$/.test(url.pathname);

  if (isPage || isCode) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('/index.html')))
    );
    return;
  }

  // images : stale-while-revalidate
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
