// Service Worker: macht die App offline nutzbar.
const CACHE = 'fangtagebuch-v1';
const DATEIEN = [
  './', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'lib/leaflet/images/marker-icon.png', 'lib/leaflet/images/marker-icon-2x.png', 'lib/leaflet/images/marker-shadow.png',
  'lib/leaflet/leaflet.css',
  'lib/leaflet/leaflet.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Wetter immer live laden (nicht cachen)
  if (url.hostname.endsWith('open-meteo.com')) return;

  // Kartenkacheln: aus dem Cache, sonst laden und merken (zuletzt gesehene Gebiete gehen offline)
  if (url.hostname === 'tile.openstreetmap.org') {
    e.respondWith(caches.open(CACHE + '-karte').then(async c => {
      const treffer = await c.match(e.request);
      if (treffer) return treffer;
      const antwort = await fetch(e.request);
      if (antwort.ok) c.put(e.request, antwort.clone());
      return antwort;
    }));
    return;
  }

  // App-Dateien: erst Netz (für Updates), bei Offline aus dem Cache
  e.respondWith(fetch(e.request)
    .then(antwort => {
      if (antwort.ok) { const kopie = antwort.clone(); caches.open(CACHE).then(c => c.put(e.request, kopie)); }
      return antwort;
    })
    .catch(() => caches.match(e.request).then(t => t || caches.match('index.html'))));
});
