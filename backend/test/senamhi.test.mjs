import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSenamhiConnector, normalizeWarning, parseOfficialDate } from '../senamhi.mjs';

const item = { id: 123, number: 451, title: 'PRECIPITACIONES EN LA COSTA NORTE Y SIERRA', startDate: '04/11/2026 12:00 horas', endDate: '06/11/2026 23:59 horas' };
const detail = { legends: [{ code: 4, advice: 'Consejo original del nivel máximo.', danger: 'Texto original.' }], weatherWarning: { id: 123, title: item.title, publicationDate: '02/11/2026 15:42 horas', description: 'Texto de prueba que distingue costa norte y sierra.', level: { code: 4, name: 'Extrema' }, maps: [{ date: 'miércoles, 04 de noviembre de 2026', startHour: '12:00 horas', endHour: '23:59 horas', description: 'Acumulados regionales de prueba.', departments: [{ id: '20', name: 'PIURA', provinces: [{ name: 'SULLANA' }] }, { id: '15', name: 'LIMA', provinces: [{ name: 'LIMA' }] }] }] } };
test('filtra cobertura del piloto sin convertir el nivel máximo en nivel local ni en probabilidad', () => {
  const normalized = normalizeWarning(item, detail);
  assert.deepEqual(normalized.coverage.map(area => area.name), ['Piura']);
  assert.deepEqual(normalized.coverage[0].provinces, ['SULLANA']);
  assert.equal(normalized.probability, null);
  assert.equal(normalized.maxLevel.name, 'Extrema');
  assert.equal(normalized.start, '2026-11-04T12:00:00-05:00');
  const unrelated = structuredClone(detail); unrelated.weatherWarning.maps[0].departments.shift();
  assert.equal(normalizeWarning(item, unrelated), null);
});
test('un cambio de formato o fecha inválida bloquea la importación', () => {
  assert.throws(() => parseOfficialDate('30/02/2026 12:00 horas'));
  assert.throws(() => parseOfficialDate('mañana por la noche'));
  assert.throws(() => normalizeWarning(item, { weatherWarning: {} }));
});
test('guarda evidencia, conserva la última copia ante fallo y recupera cambios sin duplicados', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-senamhi-'));
  const cachePath = path.join(folder, 'cache.json');
  let fail = false, content = structuredClone(detail), calls = 0;
  const clock = new Date('2026-11-03T10:00:00-05:00');
  const fetchImpl = async url => { calls++; if (fail && url.endsWith('/123')) throw new Error('Fuente no disponible'); return { ok: true, text: async () => JSON.stringify({ status: true, data: url.endsWith('/123') ? content : [item] }) }; };
  try {
    const connector = await createSenamhiConnector({ cachePath, fetchImpl, now: () => clock });
    await Promise.all([connector.refresh(), connector.refresh()]);
    assert.equal(calls, 2);
    const good = connector.snapshot();
    assert.equal(good.status, 'ok', good.error); assert.equal(good.items.length, 1);
    assert.ok(JSON.parse(await readFile(cachePath, 'utf8')).receipts.details.length);
    fail = true; clock.setMinutes(clock.getMinutes() + 15); await connector.refresh();
    const bad = connector.snapshot();
    assert.equal(bad.status, 'error'); assert.equal(bad.stale, true);
    assert.equal(bad.lastSuccessAt, good.lastSuccessAt);
    assert.equal(bad.items[0].retrievedAt, good.items[0].retrievedAt);
    assert.equal(bad.items[0].description, good.items[0].description);
    assert.deepEqual(bad.items[0].days, good.items[0].days);
    assert.equal(bad.items[0].stale, true);
    fail = false; content.weatherWarning.description = 'Texto oficial corregido de prueba.';
    await connector.refresh();
    const saved = JSON.parse(await readFile(cachePath, 'utf8'));
    assert.equal(saved.items.length, 1); assert.equal(saved.history.length, 1);
    assert.equal(saved.history[0].items[0].description, detail.weatherWarning.description);
    clock.setHours(clock.getHours() + 1);
    assert.equal(connector.snapshot().stale, true);
    const restored = await createSenamhiConnector({ cachePath, fetchImpl, now: () => clock });
    assert.equal(restored.snapshot().items.length, 1);
  } finally {
    const resolved = path.resolve(folder);
    assert.ok(resolved.startsWith(path.resolve(tmpdir()) + path.sep) && path.basename(resolved).startsWith('kausay-senamhi-'));
    await rm(resolved, { recursive: true, force: true });
  }
});
