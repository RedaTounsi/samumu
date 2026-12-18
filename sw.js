// Met le jeu en cache pour qu'il marche hors ligne.
// Monter CACHE_VERSION à chaque mise en ligne pour que les téléphones récupèrent la nouvelle version.

const CACHE_VERSION = 'samumu-v35';
// Les fichiers audio ont leur propre cache, gardé d'une version à l'autre (lourds, ils ne changent pas).
// Si tu remplaces un fichier audio en gardant son nom, monte AUDIO_CACHE.
const AUDIO_CACHE = 'samumu-audio-v1';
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
  'js/talks.js',
  'js/photo.js',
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
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION && key !== AUDIO_CACHE).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

// Réseau d'abord (pour voir les mises à jour), cache si hors ligne.
// « no-cache » : on redemande toujours au serveur, sinon le navigateur ressert ses copies
// pendant 10 minutes après une mise en ligne.
// Audio : cache d'abord (téléchargé une seule fois, puis instantané).
function audioFromCache(request) {
  return caches.open(AUDIO_CACHE).then((cache) => cache.match(request, { ignoreSearch: true }).then((cached) => {
    if (cached) return cached;
    return fetch(request).then((response) => {
      if (response.ok && response.status === 200) cache.put(request, response.clone());
      return response;
    });
  }));
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.location.origin)) return;
  if (new URL(event.request.url).pathname.includes('/audio/')) {
    event.respondWith(audioFromCache(event.request));
    return;
  }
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
