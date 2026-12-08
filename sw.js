// Offline support. Network first, so an update shows on the next open;
// falls back to the cached copy when there's no connection.
// Bump CACHE whenever files change.
const CACHE = 'wird-v5';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './fonts/fonts.css',
  './js/app.js',
  './js/dates.js',
  './js/html.js',
  './js/icons.js',
  './js/qadha.js',
  './js/sheets-qadha.js',
  './js/sheets.js',
  './js/stats.js',
  './js/store.js',
  './js/theme.js',
  './js/view-insights.js',
  './js/view-qadha.js',
  './js/view-today.js',
  './fonts/plex-arabic-400-arabic.woff2',
  './fonts/plex-arabic-400-latin-ext.woff2',
  './fonts/plex-arabic-400-latin.woff2',
  './fonts/plex-arabic-500-arabic.woff2',
  './fonts/plex-arabic-500-latin-ext.woff2',
  './fonts/plex-arabic-500-latin.woff2',
  './fonts/plex-arabic-600-arabic.woff2',
  './fonts/plex-arabic-600-latin-ext.woff2',
  './fonts/plex-arabic-600-latin.woff2',
  './fonts/plex-arabic-700-arabic.woff2',
  './fonts/plex-arabic-700-latin-ext.woff2',
  './fonts/plex-arabic-700-latin.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }))
  );
});
