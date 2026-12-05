const CACHE_NAME = 'edubridge-v13';
const ASSETS = [
  './',
  './index.html',
  './notes-data.json',
  './mcq-bank.json',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './notes/class-8-notes.pdf',
  './notes/class-9-notes.pdf',
  './notes/class-10-notes.pdf',
  './notes/class-11-notes.pdf',
  './notes/class-12-notes.pdf',
  './formulas/class-8-formulas.pdf',
  './formulas/class-9-formulas.pdf',
  './formulas/class-10-formulas.pdf',
  './formulas/class-11-formulas.pdf',
  './formulas/class-12-formulas.pdf',
  './pyqs/class-8-maths-pyq.pdf',
  './pyqs/class-8-science-pyq.pdf',
  './pyqs/class-8-social-pyq.pdf',
  './pyqs/class-9-maths-pyq.pdf',
  './pyqs/class-9-physics-pyq.pdf',
  './pyqs/class-9-chemistry-pyq.pdf',
  './pyqs/class-10-maths-pyq.pdf',
  './pyqs/class-10-physics-pyq.pdf',
  './pyqs/class-10-biology-pyq.pdf',
  './pyqs/class-10-chemistry-pyq.pdf',
  './pyqs/class-11-maths-pyq.pdf',
  './pyqs/class-11-physics-pyq.pdf',
  './pyqs/class-11-chemistry-pyq.pdf',
  './pyqs/class-12-maths-pyq.pdf',
  './pyqs/class-12-physics-pyq.pdf',
  './pyqs/class-12-biology-pyq.pdf',
  './pyqs/class-12-chemistry-pyq.pdf'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((cached) => cached || fetch(e.request)));
});
