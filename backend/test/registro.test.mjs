import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRegistroHandler, parseRegistro } from '../registro.mjs';
import { DISTRICTS } from './fixture-edition.mjs';

test('parseRegistro exige nombre, distrito de la lista y celular', () => {
  const ok = parseRegistro({ nombre: 'Ana Pérez', provincia: 'Piura', distrito: 'Piura', ubigeo: '200101', celular: '969 111 222' }, DISTRICTS);
  assert.deepEqual(ok, { nombre: 'Ana Pérez', provincia: 'Piura', distrito: 'Piura', departamento: 'Piura', ubigeo: '200101', celular: '969111222' });
  assert.throws(() => parseRegistro({ nombre: 'A', provincia: 'Piura', distrito: 'Piura', ubigeo: '200101', celular: '969111222' }, DISTRICTS), /nombre/i);
  assert.throws(() => parseRegistro({ nombre: 'Ana', provincia: 'Piura', distrito: 'Castilla', ubigeo: '200101', celular: '969111222' }, DISTRICTS), /coinciden/i);
  assert.throws(() => parseRegistro({ nombre: 'Ana', provincia: 'Piura', distrito: 'Piura', ubigeo: '200101', celular: '12' }, DISTRICTS), /celular/i);
});

test('POST /api/registro guarda una línea en registros.jsonl', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-reg-'));
  const handle = createRegistroHandler({ dataDir: folder, districts: DISTRICTS, now: () => Date.parse('2026-12-12T20:00:00-05:00') });
  const server = http.createServer(handle);
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/registro';
  try {
    const bad = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(bad.status, 400);
    const ok = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: 'Kevin Q', provincia: 'Tumbes', distrito: 'Tumbes', ubigeo: '240101', celular: '999888777' })
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { ok: true });
    const line = JSON.parse((await readFile(path.join(folder, 'registros.jsonl'), 'utf8')).trim());
    assert.equal(line.nombre, 'Kevin Q');
    assert.equal(line.ubigeo, '240101');
    assert.equal(line.celular, '999888777');
    assert.equal(line.registradoEn, '2026-12-13T01:00:00.000Z');
  } finally {
    server.close();
    await rm(folder, { recursive: true, force: true });
  }
});
