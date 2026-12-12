import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildSeed } from '../db/generate-seed.mjs';
import { createDatabaseSync } from '../db/sync.mjs';

const quiet = { log() {}, warn() {} };
const fakeSeed = async () => ({ sql: 'SELECT 1;', counts: { distritos: 78, avisos: 1, estaciones_rio: 15, registro_consultas: 2 } });

test('la semilla funciona sin cachés, como en una instalación nueva', async () => {
  const empty = await mkdtemp(path.join(tmpdir(), 'kausay-seed-'));
  try {
    const { sql, counts } = await buildSeed(empty);
    assert.equal(counts.distritos, 78);
    assert.equal(counts.avisos, 0);
    assert.match(sql, /^-- Generado[\s\S]*BEGIN;\nTRUNCATE[\s\S]*COMMIT;\n$/);
    assert.match(sql, /INSERT INTO distritos/);
  } finally { await rm(empty, { recursive: true, force: true }); }
});

test('levanta la base una vez y carga los datos cada vez', async () => {
  const calls = [];
  const sync = createDatabaseSync({ seed: fakeSeed, log: quiet, exec: async (cmd, args, options) => { calls.push({ cmd, args, input: options?.input }); return { code: 0, stdout: '', stderr: '' }; } });
  await sync.sync();
  await sync.sync();
  assert.deepEqual(calls.filter(c => c.args.includes('up')).map(c => c.args), [['compose', 'up', '-d', '--wait', 'db']]);
  const loads = calls.filter(c => c.args.includes('exec'));
  assert.equal(loads.length, 2);
  assert.equal(loads[0].input, 'SELECT 1;');
});

test('las cargas simultáneas se funden en una sola pendiente', async () => {
  let loads = 0, release;
  const gate = new Promise(resolve => { release = resolve; });
  const sync = createDatabaseSync({ seed: fakeSeed, log: quiet, exec: async (cmd, args) => { if (args.includes('exec')) { loads++; await gate; } return { code: 0, stdout: '', stderr: '' }; } });
  const first = sync.sync();
  sync.sync(); sync.sync(); sync.sync();
  release();
  await first;
  assert.equal(loads, 2);
});

test('sin Docker avisa una vez y no lanza', async () => {
  const warnings = [];
  const sync = createDatabaseSync({ seed: fakeSeed, log: { log() {}, warn: m => warnings.push(m) }, exec: async () => { throw Object.assign(Error('spawn docker ENOENT'), { code: 'ENOENT' }); } });
  await sync.sync();
  await sync.sync();
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /Docker/);
});

test('un fallo de la base se registra y la siguiente carga reintenta levantarla', async () => {
  const warnings = [];
  let fail = true, ups = 0;
  const sync = createDatabaseSync({ seed: fakeSeed, log: { log() {}, warn: m => warnings.push(m) }, exec: async (cmd, args) => {
    if (args.includes('up')) ups++;
    if (args.includes('exec') && fail) { fail = false; return { code: 1, stdout: '', stderr: 'ERROR: algo falló' }; }
    return { code: 0, stdout: '', stderr: '' };
  } });
  await sync.sync();
  assert.match(warnings[0], /No se pudieron cargar los datos: ERROR: algo falló/);
  await sync.sync();
  assert.equal(ups, 2);
});
