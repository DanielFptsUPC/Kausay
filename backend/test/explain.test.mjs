import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { dayFacts, explainDay, createExplainer } from '../explain.mjs';
import { AVISOS, NOW } from './fixture-edition.mjs';

const item = AVISOS.items[0], [today] = item.days;
const [facts, fuerte] = dayFacts(item, today);
const good = 'SENAMHI avisa lluvia extrema el jueves 10 de diciembre en Piura: hasta 100 mm. Aléjate de quebradas y cauces.';

test('arma los datos del día con el nivel más alto de los distritos de la región', () => {
  assert.equal(facts.level, 4);
  assert.equal(facts.levelName, 'extrema');
  assert.equal(facts.place, 'Piura');
  assert.equal(facts.day, 'jueves, 10 de diciembre');
  assert.equal(fuerte.levelName, 'fuerte');
  assert.deepEqual(dayFacts(item, { ...today, districts: { 200101: 4, 240101: 3 } }).map(f => f.place + ' ' + f.level), ['Piura 4', 'Tumbes 3']);
  assert.deepEqual(dayFacts(item, { ...today, districts: { 240101: 0 } }), []);
  assert.deepEqual(dayFacts(item, { ...today, districts: null, areas: [{ name: 'Tumbes' }] }).map(f => f.place + ' ' + f.level), ['Tumbes 4']);
});

test('publica el texto de Gemini solo si pasa el validador; si no, la plantilla', async () => {
  assert.deepEqual(await explainDay(facts, { generate: async () => ({ text: good, modelo: 'm' }) }), { metodo: 'gemini', texto: good, modelo: 'm' });
  const invented = await explainDay(facts, { generate: async () => ({ text: good.replace('100 mm', '150 mm'), modelo: 'm' }) });
  assert.equal(invented.metodo, 'plantilla');
  assert.equal(invented.rechazo, 'invented_number');
  assert.match(invented.texto, /^SENAMHI, aviso 506: lluvia extrema el jueves, 10 de diciembre en Piura\. Sea extremadamente precavido\.$/);
  assert.equal((await explainDay(facts, { generate: async () => { throw Error('503'); } })).rechazo, 'sin_respuesta');
  process.env.KAUSAY_IA = 'off';
  try { assert.equal((await explainDay(facts, { generate: async () => assert.fail('no debe llamar a Gemini') })).rechazo, 'apagado'); }
  finally { delete process.env.KAUSAY_IA; }
});

test('redacta cada día una sola vez, reintenta los fallos de red y adjunta la explicación', async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'kausay-explain-'));
  try {
    let calls = 0, down = true;
    const generate = async () => { calls++; if (down) throw Error('sin red'); return { text: good, modelo: 'm' }; };
    const explainer = createExplainer({ cachePath: path.join(folder, 'explicaciones.json'), generate });
    await explainer.update(AVISOS, NOW);
    assert.equal(calls, 3);
    down = false;
    await explainer.update(AVISOS, NOW);
    await explainer.update(AVISOS, NOW);
    assert.equal(calls, 6);
    const days = explainer.apply(AVISOS).items[0].days;
    assert.deepEqual(days[0].explicaciones.map(e => [e.lugar, e.nivel, e.metodo, e.rechazo]), [['Piura', 4, 'gemini', undefined], ['Piura', 3, 'plantilla', 'missing_level']]);
    assert.deepEqual(days[1].explicaciones.map(e => [e.nivel, e.metodo]), [[3, 'plantilla']]);
    assert.equal(AVISOS.items[0].days[0].explicaciones, undefined);
    const stored = JSON.parse(await readFile(path.join(folder, 'explicaciones.json'), 'utf8'));
    assert.equal(Object.keys(stored).length, 3);
    const reloaded = createExplainer({ cachePath: path.join(folder, 'explicaciones.json'), generate });
    await reloaded.update(AVISOS, NOW);
    assert.equal(calls, 6);
  } finally { await rm(folder, { recursive: true, force: true }); }
});
