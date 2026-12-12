import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

test('versión local: solo esta PC, archivo oficial descargable y sin rutas del archivo de eventos', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-local-'));
  const port = 44000 + Math.floor(Math.random() * 1000);
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], { env: { ...process.env, KAUSAY_SENAMHI_DISABLED: '1', PORT: String(port), KAUSAY_DATA_DIR: folder }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((resolve, reject) => { child.stdout.once('data', resolve); child.once('exit', code => reject(new Error('Servidor detenido: ' + code))); });
    const home = await fetch(origin);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(!home.headers.get('content-security-policy').includes('openstreetmap'));
    assert.match(home.headers.get('content-type'), /text\/html/);
    assert.match(await home.text(), /El servicio backend de Kausay está disponible\./, 'la raíz solo informa que el servicio está activo');
    for (const page of ['/index.html', '/sw.js', '/widget.html', '/main.js', '/official-domain.mjs']) assert.equal((await fetch(origin + page)).status, 404, page + ': la página solo se sirve desde el frontend Angular');
    assert.equal((await (await fetch(origin + '/data/v1/fuentes.json')).json()).length > 0, true);
    assert.deepEqual((await (await fetch(origin + '/api/official-archive')).json()).records, []);
    const csv = await fetch(origin + '/api/official-archive?format=csv');
    assert.match(csv.headers.get('content-type'), /text\/csv/);
    assert.ok((await csv.text()).includes('provinceCode'));
    assert.equal((await fetch(origin + '/api/official-archive', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403, 'otra web no usa la API local');
    for (const gone of ['/api/data', '/api/export', '/api/map-wms', '/live-map.js', '/forecasts.js', '/vendor/leaflet/leaflet.js']) assert.equal((await fetch(origin + gone)).status, 404, gone);
    assert.equal((await fetch(origin + '/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: '{}' })).status, 404);
  } finally { if (child.exitCode === null) { const done = once(child, 'exit'); child.kill(); await done; } await rm(folder, { recursive: true, force: true }); }
});
