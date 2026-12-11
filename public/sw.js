const CACHE_NAME = 'rally-cache-v2';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/dashboard.html',
  '/chat.html',
  '/css/style.css',
  '/css/feed.css',
  '/css/chat.css',
  '/css/account.css',
  '/css/pro.css',
  '/js/api.js',
  '/js/theme.js',
  '/js/dashboard.js',
  '/js/feed.js',
  '/js/chat.js',
  '/js/ai.js',
  '/js/ai-models.js',
  '/js/conversations.js',
  '/js/notifications.js',
  '/js/badges.js',
  '/js/navigation.js'
];

// Installation : on met en cache les fichiers essentiels
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Activation : on supprime les anciens caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Interception des requêtes : Network First (pour le HTML), Cache First (pour le reste)
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Ne pas intercepter les requêtes API ou WebSocket
  if (url.pathname.startsWith('/api/') || url.protocol === 'ws:') {
    return;
  }

  // Pour les pages HTML : Network First
  if (event.request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Pour les autres fichiers (CSS, JS, images) : Cache First
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      return cachedResponse || fetch(event.request).then(response => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      });
    })
  );
});
