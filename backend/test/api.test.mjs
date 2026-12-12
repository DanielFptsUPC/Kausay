import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createVerifyHandler, parseRequest, editionFromSite } from '../verifier-server.mjs';
import { EDITION, DISTRICTS } from './fixture-edition.mjs';

async function serve(options) {
  const handle = createVerifyHandler({ loadEdition: async () => ({ edition: EDITION, districts: DISTRICTS }), log: () => {}, ...options });
  const server = http.createServer(handle);
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/verificar';
  const post = body => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { server, url, post };
}

test('POST /api/verificar valida la entrada, responde y reutiliza el veredicto del mismo rumor', async () => {
  let calls = 0;
  const { server, url, post } = await serve({ verify: async ({ text }) => { calls++; return { verdict: 'contradice', label: 'SENAMHI dice otra cosa', claims: [], message: text }; } });
  try {
    const first = await post({ texto: 'el río Piura llegó a 1.267' });
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('cache-control'), 'no-store');
    assert.equal((await first.json()).verdict, 'contradice');
    await post({ texto: 'el río Piura llegó a 1.267' });
    assert.equal(calls, 1);
    assert.equal((await post('{no es json')).status, 400);
    assert.equal((await post({ texto: '   ' })).status, 400);
    assert.equal((await post({ imagen: { tipo: 'image/gif', datos: 'AAAA' } })).status, 400);
    assert.equal((await post({ texto: 'x'.repeat(7 * 1024 * 1024) })).status, 413);
    assert.equal((await fetch(url)).status, 405);
  } finally { server.close(); }
});

test('limita las consultas por IP y no guarda en caché los fallos', async () => {
  let calls = 0;
  const { server, post } = await serve({ verify: async () => { calls++; return { verdict: 'no_verificable', label: 'No se pudo verificar', claims: [], error: 'HTTP 503' }; } });
  try {
    const answers = [];
    for (let i = 0; i < 12; i++) answers.push((await post({ texto: 'alerta roja' })).status);
    assert.deepEqual(answers.slice(0, 10), Array(10).fill(200));
    assert.equal(answers.at(-1), 429);
    assert.equal(calls, 10);
    const body = await (await post({ texto: 'otra' })).json();
    assert.equal(body.error, 'Demasiadas consultas. Intenta en un minuto.');
  } finally { server.close(); }
});

test('acepta capturas válidas y lee la edición del sitio con copia de respaldo', async () => {
  assert.deepEqual(parseRequest({ texto: '', imagen: { tipo: 'image/png', datos: 'iVBORw0KGgo=' } }).image, { mimeType: 'image/png', data: 'iVBORw0KGgo=' });
  let online = true;
  const fetchImpl = async url => online ? { ok: true, json: async () => url.endsWith('distritos.json') ? DISTRICTS : EDITION } : { ok: false, status: 503 };
  const load = editionFromSite('https://kausay.web.app/data/v1/', { ttl: 0, fetchImpl });
  assert.equal((await load()).districts.length, 4);
  online = false;
  assert.equal((await load()).edition.avisos.items[0].number, 506);
  await assert.rejects(editionFromSite('https://x', { fetchImpl })(), /HTTP 503/);
});
