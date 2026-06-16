const CACHE_NAME = 'block-blast-cache-v2'; // Zmienione z v1 na v2
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './manifest.json',
    './icon.png' // Pamiętaj o dodaniu obrazka do folderu!
];

// Instalacja robota i pobranie plików do pamięci
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
        .then(cache => {
            console.log('Cache otwarty, pobieram pliki...');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
});

// Serwowanie plików z pamięci telefonu (nawet bez internetu)
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
        .then(response => {
            // Zwróć plik z pamięci, a jak nie ma, to pobierz z neta
            return response || fetch(event.request);
        })
    );
});