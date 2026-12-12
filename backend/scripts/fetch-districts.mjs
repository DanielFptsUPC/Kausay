// Descarga una vez los límites distritales oficiales de Piura y Tumbes (GeoServer IDESEP de SENAMHI, fuente INEI)
// y los guarda simplificados en data/districts.json. Uso: node scripts/fetch-districts.mjs
import { writeFile } from 'node:fs/promises';
import { titleCase } from '../../shared/official-domain.mjs';

const WFS = 'https://idesep.senamhi.gob.pe/geoserver/g_carto_fundamento/ows';
const DEPARTMENTS = { 20: 'Piura', 24: 'Tumbes' };
const PROVINCES = { 2001: 'Piura', 2002: 'Ayabaca', 2003: 'Huancabamba', 2004: 'Morropón', 2005: 'Paita', 2006: 'Sullana', 2007: 'Talara', 2008: 'Sechura', 2401: 'Tumbes', 2402: 'Contralmirante Villar', 2403: 'Zarumilla' };
// INEI publica en mayúsculas y sin tildes; estos nombres no salen bien con la regla general.
const NAMES = { 200108: 'El Tallán', 200110: 'La Unión', 200115: 'Veintiséis de Octubre', 200202: 'Frías', 200203: 'Jililí', 200209: 'Sícchez', 200306: 'San Miguel de El Faique', 200307: 'Sóndor', 200405: 'Morropón', 200504: 'Colán', 200701: 'Pariñas', 200705: 'Los Órganos', 200706: 'Máncora', 200802: 'Bellavista de la Unión' };
const TOLERANCE = 0.0008; // ~90 m: los polígonos de aviso se dibujan a escala regional

export function simplify(ring, tolerance) {
  if (ring.length <= 4) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[ring.length - 1] = 1;
  const stack = [[0, ring.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = ring[a], [bx, by] = ring[b], dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
    let max = 0, index = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = ring[i];
      const distance = length ? Math.abs(dy * px - dx * py + bx * ay - by * ax) / length : Math.hypot(px - ax, py - ay);
      if (distance > max) { max = distance; index = i; }
    }
    if (max > tolerance) { keep[index] = 1; stack.push([a, index], [index, b]); }
  }
  return ring.filter((_, i) => keep[i]);
}

function centroid(ring) {
  let area = 0, x = 0, y = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    area += f; x += (ring[j][0] + ring[i][0]) * f; y += (ring[j][1] + ring[i][1]) * f;
  }
  return { area: Math.abs(area / 2), point: [y / (3 * area), x / (3 * area)] };
}

const round = n => Math.round(n * 1e5) / 1e5;

const url = new URL(WFS);
for (const [key, value] of Object.entries({ service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: 'g_carto_fundamento:distritos', outputFormat: 'application/json', cql_filter: "iddist LIKE '20%' OR iddist LIKE '24%'" })) url.searchParams.set(key, value);
const response = await fetch(url, { signal: AbortSignal.timeout(120000), headers: { Accept: 'application/json', 'User-Agent': 'Kausay/4.0 (limites distritales)' } });
if (!response.ok) throw new Error('El GeoServer respondió HTTP ' + response.status);
const collection = await response.json();
if (!Array.isArray(collection.features) || collection.features.length < 70) throw new Error('Respuesta inesperada: faltan distritos.');

const districts = collection.features.map(feature => {
  const id = String(feature.properties.iddist);
  if (!/^(20|24)\d{4}$/.test(id) || !PROVINCES[id.slice(0, 4)]) throw new Error('Ubigeo inesperado: ' + id);
  const source = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  let polygons = source.map(polygon => polygon.map(ring => simplify(ring, TOLERANCE).map(([x, y]) => [round(x), round(y)])).filter(ring => ring.length >= 4)).filter(polygon => polygon.length);
  if (!polygons.length) polygons = source.map(polygon => polygon.map(ring => ring.map(([x, y]) => [round(x), round(y)])));
  const largest = polygons.map(polygon => centroid(polygon[0])).sort((a, b) => b.area - a.area)[0];
  return { id, name: NAMES[id] || titleCase(feature.properties.distrito), province: PROVINCES[id.slice(0, 4)], department: DEPARTMENTS[id.slice(0, 2)], center: largest.point.map(n => Math.round(n * 1e4) / 1e4), polygons };
}).sort((a, b) => a.id.localeCompare(b.id));

const vertices = districts.reduce((sum, d) => sum + d.polygons.flat().reduce((n, ring) => n + ring.length, 0), 0);
await writeFile(new URL('../data/districts.json', import.meta.url), JSON.stringify({ source: 'SENAMHI IDESEP g_carto_fundamento:distritos (fuente INEI)', fetchedAt: new Date().toISOString(), tolerance: TOLERANCE, districts }));
console.log(`${districts.length} distritos, ${vertices} vértices tras simplificar.`);
