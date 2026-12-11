const CACHE_NAME = 'rally-cache-v4';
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

  // 1. Ne pas intercepter les API ni les WebSockets
  if (url.pathname.startsWith('/api/') || url.protocol === 'ws:') return;

  // 2. Les images : Network First (on va toujours chercher la dernière version)
  if (event.request.destination === 'image') {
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

  // 3. Les pages HTML : Network First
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

  // 4. Le reste (CSS, JS) : Cache First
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
