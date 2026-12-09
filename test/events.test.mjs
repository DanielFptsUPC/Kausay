import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { applyEvent, toCsv } from '../model.mjs';

const seed = JSON.parse(await readFile(new URL('../data/seed.json', import.meta.url), 'utf8'));
const input = { title: 'Registro documental de prueba', department: 'Piura', province: 'Piura', district: 'Castilla', locality: 'Estación de prueba', category: 'Observación', hazard: 'Lluvias intensas', occurredAt: '2026-11-02', publishedAt: '2026-11-02', summary: 'Registro ficticio que solo se utiliza para probar el guardado local.', status: 'Pendiente de revisión', note: '', sourceIds: ['senamhi-dz1'], evidenceUrl: 'https://www.senamhi.gob.pe/' };
test('rechaza cifras sin procedencia y enlaces peligrosos', () => {
  for (const patch of [{ sourceIds: [] }, { evidenceUrl: 'javascript:alert(1)' }, { occurredAt: '2026-02-30' }, { publishedAt: '' }, { department: 'Lima' }]) assert.throws(() => applyEvent(structuredClone(seed), { ...input, ...patch }));
});
test('revisar exige una explicación y conserva las versiones anteriores', () => {
  const store = structuredClone(seed);
  const event = applyEvent(store, input);
  assert.throws(() => applyEvent(store, { ...input, status: 'Revisado' }, event.id));
  applyEvent(store, { ...input, title: 'Título corregido del evento', status: 'Revisado', note: 'Contrastado con el documento original.' }, event.id);
  assert.equal(event.history[0].previous.title, input.title);
  assert.equal(event.history.length, 2);
  assert.ok(event.reviewedAt);
  applyEvent(store, { ...input, note: 'Necesita un nuevo contraste.' }, event.id);
  assert.equal(event.reviewedAt, null);
});
test('evita registrar dos veces el mismo fenómeno en el mismo lugar y fecha', () => {
  const store = structuredClone(seed);
  applyEvent(store, input);
  assert.throws(() => applyEvent(store, { ...input, title: 'Otra publicación del mismo evento' }), /Ya existe/);
});
test('el CSV protege fórmulas y conserva comillas y saltos', () => {
  const csv = toCsv([{ ...input, title: '=SUM(1,2)', summary: 'Texto "citado"\nsegunda línea' }]);
  assert.ok(csv.includes("'=SUM(1,2)"));
  assert.ok(csv.includes('Texto ""citado""\nsegunda línea'));
});
test('API: guarda, actualiza, exporta y conserva datos al reiniciar', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-test-'));
  const db = path.join(folder, 'store.json');
  const port = 44000 + Math.floor(Math.random() * 1000);
  const origin = `http://127.0.0.1:${port}`;
  const script = fileURLToPath(new URL('../server.mjs', import.meta.url));
  let child;
  async function start() {
    child = spawn(process.execPath, [script], { env: { ...process.env, KAUSAY_SENAMHI_DISABLED: '1', PORT: String(port), KAUSAY_DATA_PATH: db }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    await new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error('El servidor no inició.')), 8000); child.stdout.once('data', () => { clearTimeout(timer); resolve(); }); child.once('error', error => { clearTimeout(timer); reject(error); }); child.once('exit', code => { clearTimeout(timer); reject(new Error(`Servidor detenido: ${code}`)); }); });
  }
  async function stop() { if (child && child.exitCode === null) { const done = once(child, 'exit'); child.kill(); await done; } }
  try {
    await start();
    assert.equal((await fetch(origin)).status, 200);
    assert.equal((await fetch(origin + '/api/data')).status, 200);
    assert.equal((await fetch(origin + '/api/data', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403, 'otra web no usa la API local');
    const officialArchive = await (await fetch(origin + '/api/official-archive')).json();
    assert.deepEqual(officialArchive.records, []);
    const officialExport = await fetch(origin + '/api/official-archive?format=csv');
    assert.match(officialExport.headers.get('content-type'), /text\/csv/);
    assert.ok((await officialExport.text()).includes('provinceCode'));
    assert.equal((await fetch(origin + '/official-domain.mjs')).status, 200);
    assert.equal((await fetch(origin + '/live-map-domain.mjs')).status, 200);
    assert.equal((await fetch(origin + '/live-map.js')).status, 200);
    assert.equal((await fetch(origin + '/vendor/leaflet/leaflet.js')).status, 200);
    assert.equal((await fetch(origin + '/vendor/leaflet/leaflet.css')).status, 200);
    assert.equal((await fetch(origin + '/terrain-map.js')).status, 200);
    assert.equal((await fetch(origin + '/map-3d-domain.mjs')).status, 200);
    assert.equal((await fetch(origin + '/vendor/maplibre/maplibre-gl.js')).status, 200);
    assert.equal((await fetch(origin + '/api/map-wms?warning=29359&date=2026-11-10&bbox=0,0,1,1')).status, 404);
    assert.equal((await fetch(origin + '/api/map-wms?url=https://otro.example')).status, 400);
    const home = await fetch(origin);
    assert.equal(home.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(home.headers.get('content-security-policy').includes('https://tile.openstreetmap.org'));
    const options = { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(input) };
    assert.equal((await fetch(origin + '/api/events', { ...options, headers: { ...options.headers, Origin: 'https://otro-sitio.example' } })).status, 403);
    const response = await fetch(origin + '/api/events', options);
    assert.equal(response.status, 201);
    const event = await response.json();
    const revised = { ...input, status: 'Revisado', note: 'Revisado contra la publicación original.' };
    assert.equal((await fetch(origin + '/api/events/' + event.id, { ...options, method: 'PUT', body: JSON.stringify(revised) })).status, 200);
    const csv = await (await fetch(origin + '/api/export?department=Piura')).text();
    assert.ok(csv.includes(input.title));
    assert.ok(!csv.includes('Corralitos'));
    await stop(); await start();
    const persisted = await (await fetch(origin + '/api/data')).json();
    const saved = persisted.events.find(item => item.id === event.id);
    assert.equal(saved.status, 'Revisado');
    assert.equal(saved.history.length, 2);
  } finally { await stop(); await rm(folder, { recursive: true, force: true }); }
});
