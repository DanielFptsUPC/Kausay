import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { runInNewContext } from 'node:vm';
import { buildPublicFiles, DISABLED, loadDistricts } from '../public-data.mjs';
import { saveCandidate } from '../scripts/edition-store.mjs';

const release = fileURLToPath(new URL('../scripts/release-edition.mjs', import.meta.url));
const exec = promisify(execFile);

test('la entrega requiere una aprobación vigente y conserva los datos exactos de la edición', async () => {
  const stateDir = await mkdtemp(path.join(tmpdir(), 'kausay-release-'));
  const cli = (...args) => exec(process.execPath, [release, ...args], { env: { ...process.env, KAUSAY_STATE_DIR: stateDir, KAUSAY_CLOUDFLARE_NAME: 'kausay-test' } });
  const { districts, files: districtFiles } = await loadDistricts();
  const recent = new Date().toISOString();
  const files = {
    ...buildPublicFiles({ official: { ...DISABLED, status: 'ok', stale: false, lastSuccessAt: recent }, rivers: DISABLED, districts, mode: 'reviewed' }),
    ...districtFiles
  };
  try {
    const id = await saveCandidate(files, stateDir);
    const folder = path.join(stateDir, 'releases', id);
    await cli('review', id);
    await assert.rejects(cli('check', id));
    await assert.rejects(cli('approve', id), /quién revisó/);
    await Promise.all([cli('approve', id, 'Revisor de prueba'), cli('approve', id, 'Revisor de prueba')]);
    await cli('check', id);
    const config = JSON.parse(await readFile(path.join(folder, 'wrangler.json'), 'utf8'));
    assert.deepEqual(config.assets, { directory: './site', html_handling: 'none' });
    assert.equal(await readFile(path.join(folder, 'site', '_redirects'), 'utf8'), '/ /index.html 200\n');
    const firebase = JSON.parse(await readFile(path.join(folder, 'firebase.json'), 'utf8')).hosting;
    assert.equal(firebase.public, 'site');
    assert.deepEqual(firebase.rewrites, ['/api/verificar', '/api/chat'].map(source => ({ source, run: { serviceId: 'kausay-verificador', region: 'us-central1' } })));
    assert.match(firebase.headers[0].headers.find(h => h.key === 'Content-Security-Policy').value, /connect-src 'self'/);
    const published = path.join(folder, 'site', 'data', 'v1');
    assert.equal(await readFile(path.join(published, 'edicion.json'), 'utf8'), files['edicion.json']);
    assert.equal(JSON.parse(await readFile(path.join(published, 'publicacion.json'), 'utf8')).id, id);
    await assert.rejects(readFile(path.join(folder, 'site', 'review.json')), { code: 'ENOENT' });
    await writeFile(path.join(published, 'edicion.json'), '{}');
    await assert.rejects(cli('check', id), /Cambió un archivo/);
    await writeFile(path.join(published, 'edicion.json'), files['edicion.json']);
    const older = JSON.parse(files['edicion.json']);
    older.avisos.lastSuccessAt = '2020-01-01T00:00:00Z';
    const staleId = await saveCandidate({ ...files, 'edicion.json': JSON.stringify(older) }, stateDir);
    await assert.rejects(cli('approve', staleId, 'Revisor de prueba'), /consulta completa y reciente/);
    await assert.rejects(cli('check', id), /consulta más reciente/);
  } finally {
    await rm(stateDir, { recursive: true, force: true });
  }
});

test('la caché recupera una edición completa ante desconexión, 503 o JSON inválido', async () => {
  const source = await readFile(new URL('../../frontend/public/sw.js', import.meta.url), 'utf8');
  const listeners = new Map();
  const edition = JSON.stringify({ avisos: { items: [] }, rios: { stations: [] } });
  let cached, network;
  runInNewContext(source, {
    self: { addEventListener: (type, listener) => listeners.set(type, listener) },
    location: { origin: 'https://kausay.test' }, Response, URL, AbortSignal,
    caches: { open: async () => ({ put: async (_request, response) => { cached = response; } }), match: async () => cached?.clone() },
    fetch: async () => network()
  });
  const visit = () => new Promise(resolve => listeners.get('fetch')({
    request: { method: 'GET', url: 'https://kausay.test/data/v1/edicion.json' }, respondWith: resolve
  }));
  network = () => new Response(edition);
  assert.equal(await (await visit()).text(), edition);
  network = () => { throw Error('offline'); };
  assert.equal(await (await visit()).text(), edition);
  network = () => new Response('fuera de servicio', { status: 503 });
  assert.equal(await (await visit()).text(), edition);
  network = () => new Response('{}');
  assert.equal(await (await visit()).text(), edition);
  cached = undefined;
  network = () => new Response('', { status: 503 });
  assert.equal((await visit()).status, 503);
});
