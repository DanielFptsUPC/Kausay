// Archivos públicos de Kausay: los sirve el servidor y los escribe la exportación estática para un CDN.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepare, regionBox } from './geo.mjs';
import { bulletinText, districtCsv, isOutdated } from './official-domain.mjs';

export const root = path.dirname(fileURLToPath(import.meta.url));
export const VERSION = '4.1.0';
const JS = 'text/javascript; charset=utf-8';
export const TYPES = { '.html': 'text/html; charset=utf-8', '.js': JS, '.mjs': JS, '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
export const typeOf = file => TYPES[path.extname(file)] || 'application/octet-stream';

// Ruta pública → archivo del proyecto. La página pública no necesita nada más.
const shared = ['official-domain.mjs', 'geo.mjs'];
const publicFiles = ['index.html', 'app.js', 'official-forecasts.js', 'verify.js', 'district-map.js', 'icons.js', 'styles.css', 'favicon.svg', 'sw.js', 'widget.html', 'widget.js', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2'];
export const PUBLIC_ASSETS = Object.fromEntries([...publicFiles.map(f => [f, 'public/' + f]), ...shared.map(f => [f, f])]);
export const DISABLED = { status: 'disabled', stale: true, items: [], stations: [], warnings: [], lastSuccessAt: null, lastAttemptAt: null, error: 'Consulta desactivada en este entorno.' };

// Catálogo de fuentes que muestra la pestaña Fuentes.
export async function loadSources(file = path.join(root, 'data', 'sources.json')) {
  const sources = JSON.parse(await readFile(file, 'utf8'));
  if (!Array.isArray(sources)) throw Error('Catálogo de fuentes inválido.');
  return sources;
}

// Límites y antecedentes (npm run datasets) cambian por temporada, no en cada consulta.
export async function loadDistricts(file = path.join(root, 'data', 'districts.json'), background = path.join(root, 'data', 'antecedentes.json')) {
  const data = JSON.parse(await readFile(file, 'utf8'));
  if (!Array.isArray(data.districts) || !data.districts.length) throw Error('Límites distritales ausentes.');
  const history = JSON.parse(await readFile(background, 'utf8'));
  if (!history?.emergencias || !history.decretos || !history.dengue?.casos) throw Error('Antecedentes inválidos; ejecuta npm run datasets.');
  const districts = data.districts.map(d => ({ ...d, shape: prepare(d.polygons) }));
  return {
    districts,
    files: {
      // box: recuadro [oeste, sur, este, norte] para pedir mapas del distrito sin descargar sus límites.
      'distritos.json': JSON.stringify(districts.map(({ polygons, shape, ...d }) => ({ ...d, box: regionBox([{ shape }]).map(n => Math.round(n * 1e4) / 1e4) }))),
      'limites.json': JSON.stringify(data.districts.map(({ id, polygons }) => ({ id, polygons }))),
      'antecedentes.json': JSON.stringify(history)
    }
  };
}

const health = s => ({ status: s.status, stale: s.stale, lastSuccessAt: s.lastSuccessAt, lastAttemptAt: s.lastAttemptAt, error: s.error });
const NO_AID = { estado: 'sin_consulta', consultadoEn: null, fuente: 'https://cercaperu.com', puntos: [] };
export function buildPublicFiles({ official, rivers, nowcast = null, aid = NO_AID, districts, sources = [], mode, now = Date.now(), siteUrl = '' }) {
  const state = { version: VERSION, mode, generatedAt: new Date(now).toISOString(), avisos: health(official), rios: health(rivers), ...(nowcast ? { ahora: health(nowcast) } : {}) };
  return {
    'edicion.json': JSON.stringify({ avisos: official, rios: rivers, ahora: nowcast, estado: state }),
    'avisos.json': JSON.stringify(official),
    'rios.json': JSON.stringify(rivers),
    'fuentes.json': JSON.stringify(sources),
    'ayuda.json': JSON.stringify(aid),
    'estado.json': JSON.stringify(state),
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
