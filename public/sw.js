// Copia sin conexión: la página abre aunque falle la señal, con los últimos datos descargados.
const CACHE = 'kausay-4.0.0';
const SHELL = ['./', 'styles.css', 'app.js', 'official-forecasts.js', 'district-map.js', 'forecasts.js', 'forecast-rules.mjs', 'official-domain.mjs', 'geo.mjs', 'icons.js', 'favicon.svg', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'data/v1/distritos.json'];

self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));

function save(request, response) {
  if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(request, copy)); }
  return response;
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/') || url.pathname.includes('/vendor/')) return;
  // Datos: primero la red; sin señal, la última copia guardada.
  if (url.pathname.includes('/data/v1/')) {
    event.respondWith(fetch(event.request).then(response => save(event.request, response)).catch(() => caches.match(event.request).then(hit => hit || Response.error())));
    return;
  }
  // Página: la copia guardada al instante; la red la renueva para la próxima visita.
  const network = fetch(event.request).then(response => save(event.request, response));
  event.waitUntil(network.catch(() => null));
  event.respondWith(caches.match(event.request, { ignoreSearch: true }).then(hit => hit || network));
});
