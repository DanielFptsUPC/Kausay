// Cruce exacto entre polígonos oficiales de aviso y límites distritales. Coordenadas [lon, lat] en grados.
// Sin dependencias de Node: lo usan el servidor y el navegador.
const bbox = polygon => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of polygon[0]) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; }
  return [a, b, c, d];
};
const overlaps = (p, q) => p[0] <= q[2] && q[0] <= p[2] && p[1] <= q[3] && q[1] <= p[3];
function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inPolygon = ([x, y], polygon) => inRing(x, y, polygon[0]) && !polygon.slice(1).some(hole => inRing(x, y, hole));
const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const crosses = (a, b, c, d) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
function edgesCross(r, s) {
  for (let i = 1; i < r.length; i++) for (let j = 1; j < s.length; j++) if (crosses(r[i - 1], r[i], s[j - 1], s[j])) return true;
  return false;
}
// Se cruzan si uno contiene un vértice del otro o si sus bordes se cortan.
const polygonsIntersect = (p, q) => p[0].some(v => inPolygon(v, q)) || q[0].some(v => inPolygon(v, p)) || p.some(r => q.some(s => edgesCross(r, s)));

export const prepare = polygons => polygons.map(polygon => ({ polygon, box: bbox(polygon) }));
export const intersects = (a, b) => a.some(p => b.some(q => overlaps(p.box, q.box) && polygonsIntersect(p.polygon, q.polygon)));
export const districtAt = (districts, point) => districts.find(d => d.shape.some(p => overlaps(p.box, [point[0], point[1], point[0], point[1]]) && inPolygon(point, p.polygon))) || null;

export function geometryPolygons(geometry) {
  if (geometry?.type === 'Polygon') return [geometry.coordinates];
  if (geometry?.type === 'MultiPolygon') return geometry.coordinates;
  throw new Error('Geometría de aviso con formato inesperado.');
}

// Nivel máximo (2–4) de los polígonos que tocan cada distrito; los distritos sin aviso no aparecen.
export function districtLevels(districts, features) {
  if (!Array.isArray(features)) throw new Error('Polígonos de aviso con formato inesperado.');
  const shapes = features.map(feature => {
    const match = /^Nivel ([1-4])$/.exec(feature?.properties?.nivel || '');
    if (!match) throw new Error('Nivel de aviso no reconocido.');
    return { level: Number(match[1]), shape: prepare(geometryPolygons(feature.geometry)) };
  }).filter(item => item.level >= 2).sort((a, b) => b.level - a.level);
  const levels = {};
  for (const district of districts) {
    const hit = shapes.find(item => intersects(district.shape, item.shape));
    if (hit) levels[district.id] = hit.level;
  }
  return levels;
}

export function regionBox(districts) {
  const boxes = districts.flatMap(d => d.shape.map(part => part.box));
  return [Math.min(...boxes.map(b => b[0])), Math.min(...boxes.map(b => b[1])), Math.max(...boxes.map(b => b[2])), Math.max(...boxes.map(b => b[3]))];
}
