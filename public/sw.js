const CACHE_NAME = 'rally-cache-v3';
const ASSETS = [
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
  '/js/navigation.js',
  '/js/ai-picker.js',
  '/js/ui-interactions.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // On ne cache pas les API
  if (url.pathname.startsWith('/api/') || url.protocol === 'ws:') return;

  // Pages HTML : Network First (pour avoir la dernière version)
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

  // Ressources (CSS, JS, images) : Cache First
  event.respondWith(
    caches.match(event.request).then(cached => {
      return cached || fetch(event.request).then(response => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      });
    })
  );
});
