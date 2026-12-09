import { selectDays, normalizedName } from './official-domain.mjs';

// Encuadres de navegación; no representan zonas de peligro.
export const REGION_BOUNDS = {
  Tumbes: [[-4.24, -81.06], [-3.37, -80.12]],
  Piura: [[-6.40, -81.35], [-4.00, -79.20]],
  both: [[-6.40, -81.35], [-3.37, -79.20]]
};

export function validBox(box) {
  return Array.isArray(box) && box.length === 4 && box.every(Number.isFinite) &&
    box[0] < box[2] && box[1] < box[3] && box[0] >= -90 && box[2] <= 90 && box[1] >= -180 && box[3] <= 180;
}

export function officialWms(map) {
  if (!map) return null;
  let url;
  try { url = new URL(map.url); } catch { return null; }
  if (url.origin !== 'https://idesep.senamhi.gob.pe' || !url.pathname.endsWith('/wms') || !map.layer) return null;
  const parameters = {};
  for (const key of ['viewparams', 'cql_filter']) if (map.parameters?.[key] != null) parameters[key] = String(map.parameters[key]);
  return { url: url.origin + url.pathname, layer: String(map.layer), parameters };
}

export function buildMapPlan(snapshot, zone = {}, period = 'today', preferredDate = '', now = Date.now()) {
  const selected = (snapshot?.items || []).flatMap(item => selectDays(item, { ...zone, period, now }).map(day => ({ item, day })));
  const dates = [...new Set(selected.map(x => x.day.date))].sort();
  const date = dates.includes(preferredDate) ? preferredDate : dates[0] || '';
  const entries = selected.filter(x => x.day.date === date);
  const layers = [];
  const boxes = [];
  for (const { item, day } of entries) {
    for (const area of day.areas) {
      const province = zone.province && area.provinces.find(p => normalizedName(p.name) === normalizedName(zone.province));
      const box = province?.boundingBox || area.boundingBox;
      if (validBox(box)) boxes.push(box);
    }
    const wms = officialWms(day.map);
    if (wms) layers.push({ ...wms, id: item.id, key: JSON.stringify([item.id, day.date, wms, item.retrievedAt]), number: item.number, stale: Boolean(item.stale || snapshot.stale), sourceUrl: item.sourceUrl, retrievedAt: item.retrievedAt });
  }
  const bounds = boxes.length ? [[Math.min(...boxes.map(b => b[0])), Math.min(...boxes.map(b => b[1]))], [Math.max(...boxes.map(b => b[2])), Math.max(...boxes.map(b => b[3]))]] : REGION_BOUNDS[zone.department || 'both'];
  return {
    dates, date, bounds, layers,
    count: entries.length,
    incomplete: Boolean(snapshot?.stale || snapshot?.status === 'error' || snapshot?.status === 'partial' || layers.some(l => l.stale)),
    latestCheck: snapshot?.lastIndexAt || snapshot?.lastSuccessAt || null
  };
}
