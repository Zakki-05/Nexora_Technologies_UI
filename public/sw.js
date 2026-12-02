const CACHE_NAME = 'nexora-workforce-v3';
const STATIC_ASSETS = [
  '/',
  '/offline.html',
  '/favicon.svg',
  '/nexora-official-logo.png'
];

// Install: Cache critical shell assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(STATIC_ASSETS.map((asset) => cache.add(asset)));
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean older caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Strategy
// 1. Strictly bypass cache for non-GET, non-http(s), cross-origin API calls, and dynamic endpoints
// 2. Network-first for navigation with safe offline fallback
// 3. Stale-while-revalidate for same-origin static assets
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }

  // Ignore chrome-extension://, data:, blob:, and all cross-origin requests (e.g. Render API)
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.origin !== self.location.origin) {
    return;
  }

  // Strictly NETWORK-ONLY for all dynamic API calls, authentication, and corporate employee data
  if (
    url.pathname.startsWith('/auth') ||
    url.pathname.startsWith('/employees') ||
    url.pathname.startsWith('/departments') ||
    url.pathname.startsWith('/attendance') ||
    url.pathname.startsWith('/leaves') ||
    url.pathname.startsWith('/salaries') ||
    url.pathname.startsWith('/expenses') ||
    url.pathname.startsWith('/projects') ||
    url.pathname.startsWith('/assets') ||
    url.pathname.startsWith('/onboarding') ||
    url.pathname.startsWith('/timesheets') ||
    url.pathname.startsWith('/documents') ||
    url.pathname.startsWith('/notifications') ||
    url.pathname.startsWith('/dashboard') ||
    url.pathname.startsWith('/api')
  ) {
    return;
  }

  // Navigation requests: Network first, fallback to offline.html or 503 Response
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const offline = await caches.match('/offline.html');
        return offline || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      })
    );
    return;
  }

  // Static Assets: Stale-While-Revalidate (never resolve with undefined)
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => cachedResponse || Response.error());

      return cachedResponse || fetchPromise;
    })
  );
});
