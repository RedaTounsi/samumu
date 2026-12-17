// Met le jeu en cache pour qu'il marche hors ligne.
// Monter CACHE_VERSION à chaque mise en ligne pour que les téléphones récupèrent la nouvelle version.

const CACHE_VERSION = 'samumu-v1';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/main.js',
  'js/game.js',
  'js/audio.js',
  'js/storage.js',
  'js/ui.js',
  'js/pixel.js',
  'js/content.js',
  'js/scenes/hub.js',
  'js/scenes/rhythm.js',
  'js/scenes/kart.js',
  'js/scenes/bench.js',
  'js/scenes/ending.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

// Réseau d'abord (pour voir les mises à jour), cache si hors ligne.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true })),
  );
});
