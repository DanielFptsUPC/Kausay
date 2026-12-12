import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFile } from 'node:child_process';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const raw = (port, pathname, headers = {}) => new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port, path: pathname, headers }, res => { const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) })); }).on('error', reject));

test('modo público: solo lectura, cualquier dominio, caché y compresión', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-public-'));
  const port = 45000 + Math.floor(Math.random() * 1000), origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [path.join(root, 'server.mjs')], { env: { ...process.env, KAUSAY_PUBLIC: '1', KAUSAY_WEB: '1', HOST: '127.0.0.1', PORT: String(port), KAUSAY_SENAMHI_DISABLED: '1', KAUSAY_DATA_DIR: folder }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((resolve, reject) => { child.stdout.once('data', resolve); child.once('exit', code => reject(new Error('Servidor detenido: ' + code))); });
    const home = await raw(port, '/', { Host: 'kausay.example', 'Accept-Encoding': 'gzip' });
    assert.equal(home.status, 200);
    assert.equal(home.headers['content-encoding'], 'gzip');
    assert.match(gunzipSync(home.body).toString(), /<kausay-root>/);
    assert.match(home.headers['cache-control'], /public/);
    assert.ok(!home.headers['content-security-policy'].includes('openstreetmap'));
    assert.match(home.headers['content-security-policy'], /frame-ancestors 'none'/);
    assert.match((await raw(port, '/widget.html')).headers['content-security-policy'], /frame-ancestors \*/);
    const avisos = await fetch(origin + '/data/v1/avisos.json');
    assert.match(avisos.headers.get('cache-control'), /stale-if-error/);
    assert.equal((await avisos.json()).status, 'disabled');
    const edition = await (await fetch(origin + '/data/v1/edicion.json')).json();
    assert.equal(edition.avisos.status, 'disabled');
    assert.equal(edition.rios.status, 'disabled');
    assert.equal(edition.estado.mode, 'public');
    assert.equal((await (await fetch(origin + '/data/v1/distritos.json')).json()).length, 78);
    assert.match((await fetch(origin + '/data/v1/boletin.txt')).headers.get('content-type'), /text\/plain/);
    assert.equal(JSON.parse(await (await fetch(origin + '/data/v1/estado.json')).text()).mode, 'public');
    for (const blocked of ['/data/v1/__proto__', '/api/official-archive', '/server.mjs', '/../server.mjs', '/%2e%2e/server.mjs', '/..%5Cserver.mjs', '/.env']) assert.equal((await fetch(origin + blocked)).status, 404, blocked);
    const widget = await raw(port, '/widget.html');
    assert.equal(widget.status, 200);
    const script = /src="(main-[A-Z0-9]+\.js)"/.exec(gunzipSync(home.body).toString())?.[1];
    assert.ok(script, 'la portada carga el paquete principal');
    assert.match((await raw(port, '/' + script)).headers['cache-control'], /immutable/);
    assert.equal((await fetch(origin + '/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 405);
    assert.equal((await fetch(origin + '/', { method: 'HEAD' })).status, 200);
    assert.equal((await fetch(origin + '//')).status, 400, 'una URL inválida no tumba el servidor');
    assert.equal((await fetch(origin + '/data/v1/estado.json')).status, 200);
  } finally { if (child.exitCode === null) { const done = once(child, 'exit'); child.kill(); await done; } await rm(folder, { recursive: true, force: true }); }
});

test('exportación estática: página, service worker y datos públicos en una carpeta', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-static-'));
  try {
    await promisify(execFile)(process.execPath, [path.join(root, 'scripts', 'build-static.mjs'), folder], { windowsHide: true });
    for (const file of ['index.html', 'sw.js', 'widget.html', 'data/v1/edicion.json', 'data/v1/avisos.json', 'data/v1/distritos.json', 'data/v1/limites.json', 'data/v1/boletin.txt', 'data/v1/avisos.csv']) assert.ok(existsSync(path.join(folder, file)), file);
    assert.equal(JSON.parse(await readFile(path.join(folder, 'data/v1/estado.json'), 'utf8')).mode, 'static');
    assert.ok(!existsSync(path.join(folder, 'server.mjs')));
    const html = await readFile(path.join(folder, 'index.html'), 'utf8');
    assert.ok(!/(src|href)="\//.test(html), 'rutas relativas para publicar en una subcarpeta');
  } finally { await rm(folder, { recursive: true, force: true }); }
});
