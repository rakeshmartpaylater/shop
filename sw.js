// Mera Khata - Rakesh Mart : Service Worker
// Only caches the static app shell (HTML/icons/manifest).
// Bump this version string whenever you redeploy index.html so old caches get cleared.
const CACHE_VERSION = 'rakesh-mart-paylater-v3';
const APP_SHELL = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never intercept API calls to Google Apps Script - always go live to the network,
  // since Udhar/balance/customer data must always be fresh.
  if (request.method !== 'GET' || request.url.includes('script.google.com')) {
    return;
  }

  // Network-first for the HTML page itself, so users always get the latest
  // deployed version when online, but still get something when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Cache-first for the static app-shell assets (icons, manifest).
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
