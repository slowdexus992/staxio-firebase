const CACHE_NAME = 'staxio-cache-v1';

// A list of files to cache on service worker installation.
// This forms the "app shell".
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  // Note: The main JS/CSS files are loaded via import maps from a CDN.
  // We will cache them dynamically as they are requested.
  // Adding the main entry point to be safe.
  '/index.tsx'
];

// The install handler takes care of precaching the resources we always need.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(APP_SHELL_URLS);
      })
      .catch(error => {
        console.error('Failed to open cache', error);
      })
  );
});

// The activate handler takes care of cleaning up old caches.
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// The fetch handler serves responses for network requests.
// It uses a "cache-first" strategy for most assets.
// Requests to Firebase are "network-only".
self.addEventListener('fetch', event => {
  const { request } = event;

  // For Firebase and Google API calls, always go to the network.
  if (request.url.includes('firebase') || request.url.includes('googleapis.com')) {
    // Respond with a network request
    event.respondWith(fetch(request));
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
            if (networkResponse && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME)
                .then(cache => {
                  cache.put(request, responseToCache);
                });
            }
            return networkResponse;
          });
      })
      .catch(error => {
        // This catch handles errors like the user being offline.
        // You could return a custom offline page here.
        console.error('Fetch failed; the user is likely offline.', error);
        // Let the browser's default offline error show.
      })
  );
});