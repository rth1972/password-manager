// Simple Service Worker for PWA / offline support
const CACHE_NAME = "password-manager-v1";
const urlsToCache = [
  "/",
  "/login",
  "/register",
  "/offline",
  "/_next/static/css/",
  "/_next/static/js/",
];

self.addEventListener("install", (event: any) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener("fetch", (event: any) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).then((fetchResponse) => {
        // Cache successful GET requests
        if (fetchResponse && fetchResponse.status === 200 && event.request.method === "GET") {
          const responseToCache = fetchResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return fetchResponse;
      });
    })
  );
});

self.addEventListener("activate", (event: any) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
          return null;
        })
      );
    })
  );
});

// Handle offline sync when connection returns
self.addEventListener("sync", (event: any) => {
  if (event.tag === "sync-vault") {
    event.waitUntil(syncVault());
  }
});

async function syncVault() {
  // Placeholder for offline vault sync
  console.log("Syncing vault...");
}
