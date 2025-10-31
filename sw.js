const CACHE_NAME = 'staxio-cache-v2';

// A list of files to cache on service worker installation.
// This forms the "app shell".
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json'
];

// The install handler takes care of precaching the resources we always need.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache:', CACHE_NAME);
        return cache.addAll(APP_SHELL_URLS);
      })
      .catch(error => {
        console.error('Failed to open cache:', error);
      })
  );
  // Force the waiting service worker to become the active service worker
  self.skipWaiting();
});

// The activate handler takes care of cleaning up old caches.
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // Take control of all pages immediately
      return self.clients.claim();
    })
  );
});

// The fetch handler serves responses for network requests.
// It uses a "cache-first" strategy for most assets.
// Requests to Firebase are "network-only".
self.addEventListener('fetch', event => {
  const { request } = event;

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // For Firebase, Google API, and CDN calls, always go to the network.
  if (request.url.includes('firebase') ||
      request.url.includes('googleapis.com') ||
      request.url.includes('esm.sh') ||
      request.url.includes('cdn.tailwindcss.com') ||
      request.url.includes('cdn.jsdelivr.net')) {
    event.respondWith(
      fetch(request).catch(error => {
        console.error('Network request failed:', request.url, error);
        throw error;
      })
    );
    return;
  }

  // For other requests (app shell, assets), use a cache-first strategy.
  event.respondWith(
    caches.match(request)
      .then(cachedResponse => {
        // Return the cached response if it's found.
        if (cachedResponse) {
          return cachedResponse;
        }

        // If the resource is not in the cache, fetch it from the network.
        return fetch(request)
          .then(networkResponse => {
            // If we got a valid response, clone it and cache it.
            if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME)
                .then(cache => {
                  cache.put(request, responseToCache);
                })
                .catch(err => console.error('Cache put failed:', err));
            }
            return networkResponse;
          });
      })
      .catch(error => {
        // This catch handles errors like the user being offline.
        console.error('Fetch failed; the user is likely offline.', error);
        // Return a basic response indicating offline status
        return new Response('Offline - resource not available', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'text/plain' })
        });
      })
  );
});