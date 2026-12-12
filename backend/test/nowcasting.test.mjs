import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { parseNowcast, createNowcastConnector, NOWCAST_API } from '../nowcasting.mjs';
import { districtNowcast } from '../../shared/official-domain.mjs';

// Recorte del reporte real de SENAMHI del 11/12/2026 a las 12:20, con un distrito de Tumbes agregado.
const zone = (id, districts) => ({ id, name: id, level: { code: 1 }, provinces: [{ id: id + '01', name: id, level: { code: 1 }, districts: districts.map(([did, code]) => ({ id: did, name: did, level: { code, name: 'x' }, minimumPrecipitation: 1, maximumPrecipitation: 2 })) }] });
const REPORT = {
  emissionDate: '11/12/2026 12:20 horas',
  legends: [{ code: 3, name: 'Extrema', advice: 'Sea extremadamente precavido.' }, { code: 2, name: 'Fuerte', advice: 'Tome precauciones.' }, { code: 1, name: 'Moderada', advice: ' Manténgase al corriente. ' }],
  currentConditions: { validDate: '11/12/2026 12:20 horas', affectedZones: [zone('20', [['200706', 1]]), zone('19', [['190101', 3]])] },
  oneHourForecast: { validDate: '11/12/2026 13:20 horas', affectedZones: [zone('24', [['240101', 2]])] },
  twoHourForecast: { validDate: '11/12/2026 14:20 horas', affectedZones: [zone('20', [['200801', 1], ['200706', 3]])] }
};
const at = time => Date.parse('2026-12-11T' + time + ':00-05:00');

test('lee el reporte: solo Piura y Tumbes, con la escala de niveles de los avisos', () => {
  const nowcast = parseNowcast(REPORT);
  assert.equal(nowcast.emittedAt, '2026-12-11T12:20:00-05:00');
  assert.deepEqual(nowcast.horizons.map(h => [h.kind, h.validAt, h.districts]), [
    ['ahora', '2026-12-11T12:20:00-05:00', { 200706: 2 }],
    ['1h', '2026-12-11T13:20:00-05:00', { 240101: 3 }],
    ['2h', '2026-12-11T14:20:00-05:00', { 200801: 2, 200706: 4 }]
  ]);
  assert.deepEqual(nowcast.advice, { 2: 'Manténgase al corriente.', 3: 'Tome precauciones.', 4: 'Sea extremadamente precavido.' });
  assert.throws(() => parseNowcast({ emissionDate: '11/12/2026 12:20 horas' }), /formato inesperado/);
});

test('el distrito ve solo los horizontes que aún no pasaron', () => {
  const nowcast = { ...parseNowcast(REPORT), sourceUrl: 'https://www.senamhi.gob.pe/' };
  const mancora = districtNowcast(nowcast, '200706', at('12:25'));
  assert.equal(mancora.level, 4);
  assert.equal(mancora.name, 'Extrema');
  assert.deepEqual(mancora.hits.map(h => h.kind), ['ahora', '2h']);
  assert.equal(mancora.advice, 'Sea extremadamente precavido.');
  assert.deepEqual(districtNowcast(nowcast, '200706', at('12:40')).hits.map(h => h.kind), ['2h']);
  assert.equal(districtNowcast(nowcast, '200706', at('14:31')), null);
  assert.equal(districtNowcast(nowcast, '240101', at('13:25')).name, 'Fuerte');
  assert.equal(districtNowcast(nowcast, '200101', at('12:25')), null);
  assert.equal(districtNowcast(null, '200706'), null);
});

test('pide el reporte solo cuando hay uno nuevo y conserva el último si falla', async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'kausay-nowcast-'));
  try {
    let file = 'nowcasting_20261211-1220_analysis_20261211-1220_web', reports = 0, down = false;
    const json = data => ({ ok: true, status: 200, text: async () => JSON.stringify({ status: true, data }) });
    const fetchImpl = async url => {
      if (down) throw Error('sin red');
      if (url === NOWCAST_API + '/downloads') return json([{ id: 1, file }]);
      reports++;
      assert.equal(url, NOWCAST_API + '/report?file=' + file);
      return json(REPORT);
    };
    let clock = new Date(at('12:25'));
    const connector = await createNowcastConnector({ cachePath: path.join(folder, 'nowcast.json'), fetchImpl, now: () => clock, sleepImpl: async () => {} });
    const first = await connector.refresh();
    assert.equal(first.status, 'ok');
    assert.equal(first.stale, false);
    assert.equal(first.horizons.length, 3);
    await connector.refresh();
    assert.equal(reports, 1);
    file = 'nowcasting_20261211-1230_analysis_20261211-1230_web';
    await connector.refresh();
    assert.equal(reports, 2);
    down = true;
    clock = new Date(at('13:00'));
    const failed = await connector.refresh();
    assert.equal(failed.status, 'error');
    assert.equal(failed.stale, true);
    assert.equal(failed.horizons.length, 3);
    const reopened = await createNowcastConnector({ cachePath: path.join(folder, 'nowcast.json'), fetchImpl, now: () => clock });
    assert.equal(reopened.snapshot().emittedAt, '2026-12-11T12:20:00-05:00');
  } finally { await rm(folder, { recursive: true, force: true }); }
});
