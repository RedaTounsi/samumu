// Met le jeu en cache pour qu'il marche hors ligne.
// Monter CACHE_VERSION à chaque mise en ligne pour que les téléphones récupèrent la nouvelle version.

const CACHE_VERSION = 'samumu-v22';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/main.js',
  'js/game.js',
  'js/audio.js',
  'js/audio-files.js',
  'js/music.js',
  'js/storage.js',
  'js/trophies.js',
  'js/ui.js',
  'js/pixel.js',
  'js/content.js',
  'js/scenes/hub.js',
  'js/scenes/rhythm.js',
  'js/scenes/kart.js',
  'js/scenes/bench.js',
  'js/scenes/ending.js',
  'js/scenes/rooms.js',
  'js/scenes/bar.js',
  'js/scenes/frisbee.js',
  'js/scenes/intro.js',
  'js/scenes/bodycount.js',
  'js/characters.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

// Réseau d'abord (pour voir les mises à jour), cache si hors ligne.
// « no-cache » : on redemande toujours au serveur, sinon le navigateur ressert ses copies
// pendant 10 minutes après une mise en ligne.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.location.origin)) return;
  event.respondWith(
    fetch(new Request(event.request.url, { cache: 'no-cache' }))
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true })),
  );
});
