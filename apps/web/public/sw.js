// Offline-First Field PWA Service Worker for RaidLab (Phase R6).
const CACHE_NAME = 'raidlab-field-v2';
const PRECACHE_URLS = [
  '/pt/',
  '/pt/raids/',
  '/pt/max/',
  '/pt/roi/',
  '/pt/tools/',
  '/en/',
  '/en/raids/',
  '/en/max/',
  '/en/roi/',
  '/en/tools/',
  '/favicon.svg',
  '/theme-init.js',
  '/img-fallback.js',
  '/copy-string.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for immutable hashed bundles & local sprites.
  if (url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/sprites/')) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, clone));
            }
            return res;
          })
      )
    );
    return;
  }

  // Network-first with locale-aware offline cache fallback for HTML navigations.
  if (req.mode === 'navigate') {
    const fallback = url.pathname.startsWith('/en/') ? '/en/' : '/pt/';
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match(fallback)))
    );
  }
});
