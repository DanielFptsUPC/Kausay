// Copia sin conexión: la página abre aunque falle la señal, con los últimos datos descargados.
// Cambiar el nombre borra las copias anteriores al activarse.
const CACHE = 'kausay-4.2';
const EDITION = 'data/v1/edicion.json';
const SHELL = ['./', 'styles.css', 'app.js', 'official-forecasts.js', 'verify.js', 'district-map.js', 'official-domain.mjs', 'geo.mjs', 'icons.js', 'favicon.svg', 'widget.html', 'widget.js', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'data/v1/distritos.json'];

async function install() {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL);
  await dataResponse(new URL(EDITION, self.registration.scope).href);
  await self.skipWaiting();
}
self.addEventListener('install', event => event.waitUntil(install()));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('kausay-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));

async function save(request, response) {
  if (response.ok) {
    const copy = response.clone();
    try { await (await caches.open(CACHE)).put(request, copy); } catch { /* La respuesta sigue disponible si el almacenamiento falla. */ }
  }
  return response;
}

async function dataResponse(request) {
  const fallback = async () => (await caches.match(request, { cacheName: CACHE }).catch(() => null)) || Response.error();
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(5000) });
    if (response.status >= 500 || response.status === 429) {
      const cached = await fallback();
      return cached.ok ? cached : response;
    }
    if (response.ok && (request.url || request).endsWith('/' + EDITION)) {
      const edition = await response.clone().json();
      if (!Array.isArray(edition?.avisos?.items) || !Array.isArray(edition?.rios?.stations)) return fallback();
    }
    return save(request, response);
  } catch {
    return fallback();
  }
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  // Datos: primero la red; sin señal, la última copia guardada.
  if (url.pathname.includes('/data/v1/')) {
    event.respondWith(dataResponse(event.request));
    return;
  }
  // Página: primero la red, para que HTML y JavaScript sean siempre de la misma versión; sin señal, la última copia.
  // Una copia servida antes que la red mezclaba archivos de versiones distintas y la página no llegaba a mostrar datos.
  const cached = () => caches.match(event.request, { cacheName: CACHE, ignoreSearch: true });
  event.respondWith(fetch(event.request).then(response => response.ok ? save(event.request, response) : cached().then(hit => hit || response), () => cached().then(hit => hit || Response.error())));
});
