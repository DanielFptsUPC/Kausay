// Archivos públicos de Kausay: los sirve el servidor y los escribe la exportación estática para un CDN.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepare } from './geo.mjs';
import { bulletinText, districtCsv, isOutdated } from './official-domain.mjs';

export const root = path.dirname(fileURLToPath(import.meta.url));
export const VERSION = '4.0.0';
const JS = 'text/javascript; charset=utf-8';
export const TYPES = { '.html': 'text/html; charset=utf-8', '.js': JS, '.mjs': JS, '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
export const typeOf = file => TYPES[path.extname(file)] || 'application/octet-stream';

// Ruta pública → archivo del proyecto. La página pública no necesita nada más.
const shared = ['official-domain.mjs', 'geo.mjs', 'forecast-rules.mjs'];
const publicFiles = ['index.html', 'app.js', 'forecasts.js', 'official-forecasts.js', 'district-map.js', 'icons.js', 'styles.css', 'favicon.svg', 'sw.js', 'widget.html', 'widget.js', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2'];
export const PUBLIC_ASSETS = Object.fromEntries([...publicFiles.map(f => [f, 'public/' + f]), ...shared.map(f => [f, f])]);
// Solo en la versión local: mapa detallado con teselas de OpenStreetMap, cuya política no admite uso masivo.
const localFiles = ['live-map.js', 'terrain-map.js', 'vendor/maplibre/maplibre-gl.js', 'vendor/maplibre/maplibre-gl.css', 'vendor/maplibre/LICENSE.txt', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'vendor/leaflet/LICENSE', ...['layers.png', 'layers-2x.png', 'marker-icon.png', 'marker-icon-2x.png', 'marker-shadow.png'].map(f => 'vendor/leaflet/images/' + f)];
export const LOCAL_ASSETS = Object.fromEntries([...localFiles.map(f => [f, 'public/' + f]), ['live-map-domain.mjs', 'live-map-domain.mjs'], ['map-3d-domain.mjs', 'map-3d-domain.mjs']]);

export const DISABLED = { status: 'disabled', stale: true, items: [], stations: [], warnings: [], lastSuccessAt: null, lastAttemptAt: null, error: 'Consulta desactivada en este entorno.' };

export async function loadDistricts(file = path.join(root, 'data', 'districts.json')) {
  const data = JSON.parse(await readFile(file, 'utf8'));
  if (!Array.isArray(data.districts) || !data.districts.length) throw Error('Límites distritales ausentes.');
  return {
    districts: data.districts.map(d => ({ ...d, shape: prepare(d.polygons) })),
    files: {
      'distritos.json': JSON.stringify(data.districts.map(({ polygons, ...d }) => d)),
      'limites.json': JSON.stringify(data.districts.map(({ id, polygons }) => ({ id, polygons })))
    }
  };
}

const health = s => ({ status: s.status, stale: s.stale, lastSuccessAt: s.lastSuccessAt, lastAttemptAt: s.lastAttemptAt, error: s.error });
export function buildPublicFiles({ official, rivers, districts, sources = [], mode, now = Date.now(), siteUrl = '' }) {
  return {
    'avisos.json': JSON.stringify(official),
    'rios.json': JSON.stringify(rivers),
    'fuentes.json': JSON.stringify(sources),
    'estado.json': JSON.stringify({ version: VERSION, mode, generatedAt: new Date(now).toISOString(), avisos: health(official), rios: health(rivers) }),
    'boletin.txt': bulletinText({ items: official.items, districts, stations: rivers.stations, now, url: siteUrl, updatedAt: official.lastSuccessAt, stale: isOutdated(official, now) }),
    'avisos.csv': districtCsv({ items: official.items, districts, now, stale: isOutdated(official, now) })
  };
}

export async function writeDataFiles(dir, files) {
  const target = path.join(dir, 'data', 'v1');
  await mkdir(target, { recursive: true });
  for (const [name, body] of Object.entries(files)) {
    await writeFile(path.join(target, name + '.tmp'), body);
    await rename(path.join(target, name + '.tmp'), path.join(target, name));
  }
}
