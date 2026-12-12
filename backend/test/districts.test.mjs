import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { prepare, districtLevels, districtAt } from '../../shared/geo.mjs';
import { districtOutlook, bulletinText, districtCsv, isOutdated, levelLabel, officialDay } from '../../shared/official-domain.mjs';
import { normalizeWarning, createSenamhiConnector } from '../senamhi.mjs';

const square = (x1, y1, x2, y2) => [[[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]];
const district = (id, name, province, department, polygon) => ({ id, name, province, department, center: [polygon[0][0][1], polygon[0][0][0]], polygons: [polygon], shape: prepare([polygon]) });
const piura = district('200101', 'Piura', 'Piura', 'Piura', square(-80.7, -5.2, -80.6, -5.1));
const castilla = district('200104', 'Castilla', 'Piura', 'Piura', square(-80.6, -5.2, -80.5, -5.1));
const tumbes = district('240101', 'Tumbes', 'Tumbes', 'Tumbes', square(-80.5, -3.6, -80.4, -3.5));
const districts = [piura, castilla, tumbes];
const feature = (nivel, coordinates) => ({ properties: { nivel }, geometry: { type: 'Polygon', coordinates } });
// Nivel 4 solo toca Piura; nivel 3 cubre Piura y Castilla; la franja de nivel 2 cruza Tumbes sin vértices dentro.
const features = [feature('Nivel 3', square(-80.75, -5.3, -80.45, -5.0)), feature('Nivel 4', square(-80.72, -5.25, -80.65, -5.05)), feature('Nivel 2', square(-80.6, -3.56, -80.3, -3.54)), feature('Nivel 1', square(-82, -7, -78, -3))];

test('cruce de polígonos: nivel más alto que toca cada distrito, incluso si solo se cruzan los bordes', () => {
  assert.deepEqual(districtLevels(districts, features), { 200101: 4, 200104: 3, 240101: 2 });
  assert.deepEqual(districtLevels(districts, [features[3]]), {});
  assert.throws(() => districtLevels(districts, [feature('Peligro', square(0, 0, 1, 1))]), /Nivel/);
  assert.throws(() => districtLevels(districts, [{ properties: { nivel: 'Nivel 4' }, geometry: { type: 'Point', coordinates: [0, 0] } }]), /Geometría/);
  assert.equal(districtAt(districts, [-80.65, -5.15]).id, '200101');
  assert.equal(districtAt(districts, [-80, -4]), null);
});

const day = (date, maxLevel, levels) => ({ date, start: date + 'T00:00:00-05:00', end: date + 'T23:59:00-05:00', description: 'Prueba', maxLevel: { code: maxLevel }, areas: [{ id: '20', name: 'Piura', provinces: [{ name: 'PIURA' }] }], districts: levels });
const item = { id: '1', number: 496, maxLevel: { code: 4, name: 'Extrema' }, sourceUrl: 'https://observatorio.senamhi.gob.pe/x/1', legends: [4, 3, 2].map(code => ({ code, advice: 'Consejo ' + code })), days: [day('2026-12-03', 4, { 200101: 4, 200104: 3 }), day('2026-12-04', 3, null)] };
const now = Date.parse('2026-12-03T10:00:00-05:00');

test('nivel por distrito con su propia recomendación; sin polígonos se marca como provincial', () => {
  const p = districtOutlook([item], piura, { now }), c = districtOutlook([item], castilla, { now });
  assert.deepEqual([p.level, p.exact, p.advice, p.warnings[0].number], [4, true, 'Consejo 4', 496]);
  assert.deepEqual([c.level, c.name, c.advice], [3, 'Fuerte', 'Consejo 3']);
  assert.equal(districtOutlook([item], tumbes, { now }).name, 'Sin aviso');
  const tomorrow = districtOutlook([item], castilla, { now, period: 'tomorrow' });
  assert.deepEqual([tomorrow.level, tomorrow.exact], [3, false]);
  assert.equal(districtOutlook([item], tumbes, { now, period: 'tomorrow' }).level, 0);
  assert.equal(districtOutlook([item], piura, { now: Date.parse('2026-12-04T00:30:00-05:00'), date: '2026-12-03' }).level, 0);
  assert.equal(districtOutlook([item], piura, { now: Date.parse('2026-12-03T23:59:30-05:00') }).level, 4, '«23:59» incluye ese minuto');
  // Un acierto exacto de nivel 4 no se vuelve «hasta» por otro aviso provincial de nivel 3.
  const provincial = { ...item, id: '2', number: 497, days: [day('2026-12-03', 3, null)] };
  assert.equal(districtOutlook([item, provincial], piura, { now }).exact, true);
  assert.equal(officialDay('martes, 15 de setiembre de 2026'), '2026-09-15');
});

test('boletín agrupa por nivel y provincia; CSV abierto trae un registro por distrito y día', () => {
  const text = bulletinText({ items: [item], districts, now, updatedAt: '2026-12-03T09:50:00-05:00' });
  assert.match(text, /Consultado 3 de diciembre, 09:50/);
  assert.match(text, /EXTREMA · 1 distrito\n  Piura: Piura/);
  assert.match(text, /FUERTE · 2 distritos \(por provincia\)\n  Piura: Piura, Castilla/);
  assert.match(text, /115 Defensa Civil/);
  assert.doesNotMatch(bulletinText({ items: [], districts, now }), /Sin avisos/, 'sin consulta completa no se afirma que no hay avisos');
  const old = bulletinText({ items: [], districts, now, updatedAt: '2026-12-03T09:00:00-05:00' });
  assert.match(old, /Sin actualizar desde/);
  assert.doesNotMatch(old, /Sin avisos/, 'con una copia vieja no se afirma que no hay avisos');
  // Copia guardada sin conexión: stale:false pero con horas de antigüedad.
  assert.equal(isOutdated({ stale: false, lastSuccessAt: '2026-12-03T09:00:00-05:00' }, now), true);
  assert.equal(isOutdated({ stale: false, lastIndexAt: '2026-12-03T09:50:00-05:00' }, now), false);
  assert.equal(isOutdated({ lastSuccessAt: 'roto' }, now), true);
  assert.equal(levelLabel({ level: 0, name: 'Sin aviso' }, true), 'Sin datos recientes');
  assert.equal(levelLabel({ level: 3, name: 'Fuerte', exact: false }, true), 'Hasta fuerte');
  // Un aviso hidrológico vigente se lista aunque la estación no transmita; uno vencido, no.
  const gauge = { name: 'Puente Eguiguren', river: 'Río Piura', value: 300, unit: 'm3/s', stale: true, level: 4, warning: { level: 3, end: '2026-12-04T19:00:00-05:00' } };
  const fresh = '2026-12-03T09:50:00-05:00';
  assert.match(bulletinText({ items: [item], districts, now, updatedAt: fresh, stations: [gauge] }), /RÍOS EN ALERTA\n  Puente Eguiguren \(Río Piura\): sin dato reciente · alerta naranja/);
  assert.doesNotMatch(bulletinText({ items: [item], districts, now, updatedAt: fresh, stations: [{ ...gauge, warning: { level: 3, end: '2026-12-03T08:00:00-05:00' } }] }), /RÍOS EN ALERTA/);
  const rows = districtCsv({ items: [item], districts, now }).split('\r\n');
  assert.equal(rows.length, 1 + 2 * 3);
  assert.ok(rows.includes('"2026-12-03","200101","Piura","Piura","Piura","4","Extrema","si","496"'));
  assert.ok(rows.includes('"2026-12-04","240101","Tumbes","Tumbes","Tumbes","0","Sin aviso","si",""'));
  assert.ok(districtCsv({ items: [item], districts, now, stale: true }).includes('"2026-12-04","240101","Tumbes","Tumbes","Tumbes","","Sin datos recientes","si",""'));
});

// Singular a propósito: «LLUVIA» también es un aviso de lluvia.
const index = { id: 123, number: 451, title: 'LLUVIA EN LA COSTA NORTE', startDate: '04/11/2026 12:00 horas', endDate: '06/11/2026 23:59 horas' };
const map = (date, mapNumber, extra = {}) => ({ date, startHour: '12:00 horas', endHour: '23:59 horas', description: 'Acumulados', mapNumber, departments: [{ id: '20', name: 'PIURA', provinces: [{ name: 'PIURA' }] }], ...extra });
const detail = () => ({ legends: [{ code: 4, name: 'Extrema', advice: 'Consejo 4', danger: 'Peligro 4' }], weatherWarning: { id: 123, title: index.title, publicationDate: '02/11/2026 15:42 horas', description: 'Texto oficial', level: { code: 4, name: 'Extrema' }, maps: [map('miércoles, 04 de noviembre de 2026', 1), map('jueves, 05 de noviembre de 2026', 2, { cancelled: true })] } });

test('la capa del día se arma con número, mapa y año; los mapas cancelados no cuentan', () => {
  const normalized = normalizeWarning(index, detail());
  assert.equal(normalized.days.length, 1);
  assert.equal(normalized.days[0].map.parameters.viewparams, 'qry:451_1_2026');
  assert.equal(normalized.legends[0].advice, 'Consejo 4');
});

test('conector calcula niveles por distrito, no repite la consulta y vuelve a la lista provincial si falla', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-districts-'));
  let wfs = 0, failWfs = false, content = detail(), listed = [index];
  const clock = new Date('2026-11-03T10:00:00-05:00');
  const fetchImpl = async url => {
    if (url.includes('/ows?')) { wfs++; if (failWfs) throw Error('GeoServer caído'); return { ok: true, text: async () => JSON.stringify({ type: 'FeatureCollection', features }) }; }
    if (url.endsWith('/124')) throw Error('Detalle caído');
    return { ok: true, text: async () => JSON.stringify({ status: true, data: url.endsWith('/123') ? content : listed }) };
  };
  try {
    const connector = await createSenamhiConnector({ cachePath: path.join(folder, 'cache.json'), fetchImpl, now: () => clock, sleepImpl: async () => {}, districts });
    await connector.refresh();
    assert.deepEqual(connector.snapshot().items[0].days[0].districts, { 200101: 4, 200104: 3, 240101: 2 });
    await connector.refresh(); assert.equal(wfs, 1);
    clock.setHours(clock.getHours() + 4); await connector.refresh(); assert.equal(wfs, 2);
    failWfs = true; content = detail(); content.weatherWarning.description = 'Texto corregido';
    await connector.refresh();
    const snap = connector.snapshot();
    assert.equal(snap.items[0].days[0].districts, null);
    assert.equal(snap.status, 'ok');
    assert.equal(districtOutlook(snap.items, castilla, { date: '2026-11-04', now: clock }).exact, false);
    // Un aviso nuevo sin detalle: no se sabe qué distritos cubre, así que la copia queda incompleta.
    listed = [index, { ...index, id: 124, number: 452 }]; await connector.refresh();
    const partial = connector.snapshot();
    assert.deepEqual([partial.status, partial.stale, isOutdated(partial, clock)], ['partial', false, true]);
  } finally { await rm(folder, { recursive: true, force: true }); }
});

test('un historial ilegible se aparta sin sobrescribirlo y el conector arranca igual', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-archive-'));
  try {
    await writeFile(path.join(folder, 'senamhi-archive.json'), '{"schema":1,"rec');
    const connector = await createSenamhiConnector({ cachePath: path.join(folder, 'cache.json'), fetchImpl: async () => { throw Error('sin red'); }, sleepImpl: async () => {}, districts });
    assert.match(connector.snapshot().error, /Historial ilegible/);
    assert.ok((await readdir(folder)).some(f => f.startsWith('senamhi-archive.json.ilegible-')));
  } finally { await rm(folder, { recursive: true, force: true }); }
});
