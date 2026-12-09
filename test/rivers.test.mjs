import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { summarizeHydrogram, createRiversConnector } from '../rivers.mjs';
import { createJsonFetcher } from '../fetch-json.mjs';

const hydrogram = values => ({ unit: 'm3/s', thresholds: { red: 1900, orange: 1290, yellow: 900 }, station: { river: 'RÍO PIURA' }, hourly: values.map(([hour, value]) => ({ time: `2026-12-03T${String(hour).padStart(2, '0')}:00:00`, value })) });

test('hidrograma: faltantes no cuentan y la tendencia compara con seis horas antes', () => {
  const up = summarizeHydrogram(hydrogram([[10, 200], [14, -999], [16, 300], [17, null]]));
  assert.deepEqual([up.value, up.trend, up.time, up.river, up.thresholds.yellow], [300, 'up', '2026-12-03T21:00:00.000Z', 'Río Piura', 900]);
  assert.equal(summarizeHydrogram(hydrogram([[10, 100], [16, 103]])).trend, 'flat');
  assert.equal(summarizeHydrogram(hydrogram([[10, 300], [16, 200]])).trend, 'down');
  assert.equal(summarizeHydrogram(hydrogram([[15, 300], [16, 310]])).trend, null);
  assert.equal(summarizeHydrogram(hydrogram([[16, -999]])).value, null);
  assert.equal(summarizeHydrogram(hydrogram([[2, 100], [16, 300]])).trend, null, 'tras un hueco largo no hay tendencia');
  assert.equal(summarizeHydrogram(hydrogram([[10, 0], [16, 400]])).trend, 'up');
  const level = values => ({ ...hydrogram(values), unit: 'm.s.n.m' });
  assert.equal(summarizeHydrogram(level([[10, 23.4], [16, 24.4]]), 'LEVEL').trend, 'up', 'un metro en seis horas no es estable');
  assert.equal(summarizeHydrogram(level([[10, 23.4], [16, 23.46]]), 'LEVEL').trend, 'flat');
  assert.throws(() => summarizeHydrogram({ hourly: 'x' }));
});

test('conector de ríos: solo Piura y Tumbes, hidrograma solo con dato nuevo, avisos vigentes y datos viejos marcados', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-rivers-'));
  const clock = new Date('2026-12-03T21:30:00-05:00');
  let lastDate = '2026-12-03T20:00:00', hydro = 0, failCatalog = false, reading = 300, failWarnings = false;
  const station = (code, zoneCode) => ({ code, name: 'PUENTE EGUIGUREN', zoneCode, latitude: -5.19, longitude: -80.62, lastDate, alertLevel: 'NORMAL', variableOption: 'FLOW' });
  const warning = (id, department, status) => ({ id, number: 9, title: 'CAUDAL DEL RÍO PIURA', status, department, stationCode: '210503', stationName: 'PUENTE EGUIGUREN', waterBody: 'PIURA', level: { code: 3, name: 'Fuerte' }, startDate: '03/12/2026 19:00 horas', endDate: '04/12/2026 19:00 horas', emissionDate: '03/12/2026 19:19 horas' });
  const fetchImpl = async url => {
    let data;
    if (url.includes('/stations?')) { if (failCatalog) throw Error('Sin conexión'); data = [station('210503', '01'), station('106138', '02')]; }
    else if (url.includes('/hydrogram')) { hydro++; data = hydrogram([[14, 250], [20, reading]]); }
    else if (failWarnings) return { ok: false, status: 502, headers: { get: () => null } };
    else data = [warning(1, 'PIURA', 'Vigente'), warning(2, 'LORETO', 'Vigente'), warning(3, 'TUMBES', 'Vencido')];
    return { ok: true, text: async () => JSON.stringify({ status: true, data }) };
  };
  try {
    const rivers = await createRiversConnector({ cachePath: path.join(folder, 'rivers.json'), fetchImpl, now: () => clock, sleepImpl: async () => {} });
    let snap = await rivers.refresh();
    assert.equal(snap.status, 'ok');
    assert.deepEqual(snap.stations.map(s => [s.code, s.name, s.value, s.trend, s.warning?.level, s.stale]), [['210503', 'Puente Eguiguren', 300, 'up', 3, false]]);
    assert.equal(snap.warnings.length, 1);
    await rivers.refresh(); assert.equal(hydro, 1);
    lastDate = '2026-12-03T21:00:00'; await rivers.refresh(); assert.equal(hydro, 2);
    // Si fallan los avisos hidrológicos, la lectura nueva se conserva y el aviso anterior sigue.
    reading = 1500; lastDate = '2026-12-03T21:15:00'; failWarnings = true;
    snap = await rivers.refresh();
    assert.deepEqual([snap.status, snap.stations[0].value, snap.stations[0].warning?.level], ['partial', 1500, 3]);
    failWarnings = false;
    clock.setHours(clock.getHours() + 7); failCatalog = true;
    snap = await rivers.refresh();
    assert.equal(snap.status, 'error'); assert.equal(snap.stale, true);
    assert.equal(snap.stations[0].value, 1500); assert.equal(snap.stations[0].stale, true);
    const restored = await createRiversConnector({ cachePath: path.join(folder, 'rivers.json'), fetchImpl, now: () => clock });
    assert.equal(restored.snapshot().stations.length, 1);
  } finally { await rm(folder, { recursive: true, force: true }); }
});

test('una respuesta cortada a mitad del cuerpo se reintenta', async () => {
  let calls = 0;
  const getJson = createJsonFetcher({ fetchImpl: async () => ({ ok: true, text: async () => { if (++calls === 1) throw Error('socket hang up'); return '{"status":true,"data":1}'; } }), sleepImpl: async () => {}, cooldowns: {} });
  const requests = [];
  assert.equal((await getJson('https://servicios.senamhi.gob.pe/x', requests)).data, 1);
  assert.equal(requests.length, 2);
});
