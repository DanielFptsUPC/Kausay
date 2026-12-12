import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeClaims, normalizeClaims, scrub, resolvePlace, verifyMessage } from '../verifier.mjs';
import { extractClaims, CLAIMS_SCHEMA } from '../gemini.mjs';
import { NOW, DISTRICTS, EDITION } from './fixture-edition.mjs';

const claim = fields => normalizeClaims({ afirmaciones: [{ texto: 'x', ...fields }] })[0];
const judge = (fields, now = NOW) => judgeClaims([claim(fields)], { edition: EDITION, districts: DISTRICTS, now }).claims[0];
const verdict = (fields, now) => judge(fields, now).verdict;

test('nivel de aviso por distrito: coincide, contradice o no lo dice ningún aviso', () => {
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Piura', nivel: 4 }), 'coincide');
  assert.match(judge({ tipo: 'aviso_lluvia', lugar: 'Piura', nivel: 4 }).detail, /Piura, extrema \(aviso 506\)/);
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'distrito de Castilla', nivel: 4 }), 'contradice');
  assert.match(judge({ tipo: 'aviso_lluvia', lugar: 'Castilla', nivel: 4 }).detail, /Castilla, fuerte/);
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Tumbes', nivel: 3 }), 'sin_respaldo');
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Castilla', nivel: 3, fecha: '2026-12-11' }), 'coincide');
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Castilla', nivel: 4, fecha: '2026-12-20' }), 'sin_respaldo');
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Castilla', nivel: 4, fecha: '2026-12-09' }), 'no_verificable');
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Lima', nivel: 4 }), 'no_verificable');
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Tambogrande', nivel: 3 }), 'coincide');
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Piura', nivel: 0 }), 'contradice');
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'región Piura', nivel: 0 }), 'contradice');
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Tumbes', nivel: 0 }), 'coincide');
  assert.equal(verdict({ tipo: 'alerta_rio', rio: 'Chira', nivel: 0 }), 'contradice');
});

test('milímetros: nunca «coincide» con un rango por zona; contradice si supera el máximo del aviso', () => {
  const within = judge({ tipo: 'lluvia', lugar: 'Piura', cifra: 50, unidad: 'mm' });
  assert.equal(within.verdict, 'no_verificable');
  assert.match(within.detail, /Aviso 506: «El jueves 10 de diciembre/);
  assert.equal(verdict({ tipo: 'lluvia', lugar: 'Piura', cifra: 150, unidad: 'mm', fuente: 'SENAMHI' }), 'contradice');
  assert.equal(verdict({ tipo: 'lluvia', lugar: 'Tumbes', cifra: 50, unidad: 'mm' }), 'sin_respaldo');
});

test('caudales: compara con la última medición de las estaciones del río', () => {
  const piura = judge({ tipo: 'caudal', rio: 'río Piura', cifra: 1267, unidad: 'm3/s' });
  assert.equal(piura.verdict, 'contradice');
  assert.match(piura.detail, /Tambogrande .*768 m³\/s.*Puente Ñacara .*728 m³\/s/);
  assert.equal(verdict({ tipo: 'caudal', rio: 'Piura', cifra: 770, unidad: 'm3/s' }), 'coincide');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Chira', cifra: 1267, unidad: 'm3/s' }), 'coincide');
  assert.equal(verdict({ tipo: 'caudal', estacion: 'Puente Simón Rodríguez', cifra: 1267, unidad: 'm3/s' }), 'coincide');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Piura', cifra: 5.45, unidad: 'm' }), 'coincide');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Piura', cifra: 1267 }), 'no_verificable');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Piura', cifra: 1267, unidad: 'm3/s', fecha: '2026-12-08' }), 'no_verificable');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Chira', cifra: 700, unidad: 'm3/s' }), 'no_verificable');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Chira', cifra: 2000, unidad: 'm3/s' }), 'contradice');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Chira', cifra: 100, unidad: 'm3/s' }), 'contradice');
  const bridge = judge({ tipo: 'caudal', rio: 'Piura', estacion: 'puente Sánchez Cerro', cifra: 1267, unidad: 'm3/s' });
  assert.equal(bridge.verdict, 'contradice');
  assert.match(bridge.detail, /^SENAMHI no mide en ese punto\. Última medición: Tambogrande/);
  assert.equal(verdict({ tipo: 'caudal', rio: 'Piura', estacion: 'puente Sánchez Cerro', cifra: 760, unidad: 'm3/s' }), 'no_verificable');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Quiroz', cifra: 300, unidad: 'm3/s', fuente: 'Senamhi' }), 'sin_respaldo');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Quiroz', cifra: 300, unidad: 'm3/s' }), 'no_verificable');
});

test('alertas de río y afirmaciones que Kausay no puede contrastar', () => {
  assert.equal(verdict({ tipo: 'alerta_rio', rio: 'Chira', nivel: 4 }), 'contradice');
  assert.equal(verdict({ tipo: 'alerta_rio', rio: 'Piura', nivel: 3 }), 'coincide');
  assert.equal(verdict({ tipo: 'otro', texto: 'Se cayó el puente Bolognesi' }), 'no_verificable');
});

test('sin una consulta reciente no se afirma nada', () => {
  const later = NOW + 2 * 3600e3;
  assert.equal(verdict({ tipo: 'aviso_lluvia', lugar: 'Piura', nivel: 4 }, later), 'no_verificable');
  assert.equal(verdict({ tipo: 'caudal', rio: 'Piura', cifra: 770, unidad: 'm3/s' }, later), 'no_verificable');
});

test('el veredicto general es «coincide» solo si coinciden todas', () => {
  const overall = list => judgeClaims(normalizeClaims({ afirmaciones: list.map(f => ({ texto: 'x', ...f })) }), { edition: EDITION, districts: DISTRICTS, now: NOW }).verdict;
  const yes = { tipo: 'aviso_lluvia', lugar: 'Piura', nivel: 4 }, no = { tipo: 'aviso_lluvia', lugar: 'Castilla', nivel: 4 }, unknown = { tipo: 'otro' };
  assert.equal(overall([yes, yes]), 'coincide');
  assert.equal(overall([yes, unknown]), 'no_verificable');
  assert.equal(overall([yes, unknown, no]), 'contradice');
  assert.equal(overall([]), 'no_verificable');
});

test('limpia datos personales y valida lo que devuelve el modelo', () => {
  const clean = scrub('Llama al 987 654 321 o +51 912345678, escribe a juan.perez@gmail.com, DNI 45678912. Río a 1.267 m3/s el 10/12.');
  assert.equal(clean, 'Llama al [teléfono] o [teléfono], escribe a [correo], DNI [documento]. Río a 1.267 m3/s el 10/12.');
  const claims = normalizeClaims({ afirmaciones: [{ tipo: 'caudal', texto: 'a', cifra: '1267', unidad: 'litros', nivel: 9, fecha: 'mañana', rio: '  Piura ' }, { tipo: 'inventado', texto: 'b' }, null] });
  assert.deepEqual(claims, [{ tipo: 'caudal', texto: 'a', lugar: null, rio: 'Piura', estacion: null, cifra: null, unidad: null, nivel: null, fecha: null, fuente: null }]);
  assert.equal(normalizeClaims({ afirmaciones: Array(20).fill({ tipo: 'otro', texto: 'c' }) }).length, 10);
  assert.deepEqual(normalizeClaims({ afirmaciones: [{ tipo: 'aviso_lluvia', texto: 'r', lugar: 'Castilla y Veintiséis de Octubre, Tumbes', nivel: 4 }] }).map(c => c.lugar), ['Castilla', 'Veintiséis de Octubre', 'Tumbes']);
  assert.equal(resolvePlace('la región Piura', DISTRICTS).districts.length, 1);
  assert.equal(resolvePlace('provincia de Piura', DISTRICTS).label, 'Piura');
  assert.equal(resolvePlace('Piura por lluvias', DISTRICTS).districts[0].id, '200101');
  assert.equal(resolvePlace('Tambo Grande centro', DISTRICTS).districts[0].id, '200114');
  assert.equal(resolvePlace('costa norte', DISTRICTS), null);
});

test('verifica un mensaje de punta a punta sin datos personales ni modelo cuando está apagado', async () => {
  let sent = null;
  const extract = async input => { sent = input; return { afirmaciones: [{ tipo: 'caudal', texto: 'El río Piura llegó a 1.267', rio: 'Piura', cifra: 1267, unidad: 'm3/s', fuente: 'SENAMHI' }] }; };
  const out = await verifyMessage({ text: 'URGENTE: el río Piura llegó a 1.267 m3/s según SENAMHI. Info: 987654321', edition: EDITION, districts: DISTRICTS, now: NOW, extract, siteUrl: 'https://kausay.pe' });
  assert.equal(out.verdict, 'contradice');
  assert.doesNotMatch(sent.text, /987654321/);
  assert.equal(sent.today, '2026-12-10');
  assert.match(out.message, /^Kausay revisó este mensaje: SENAMHI dice otra cosa\.\n• «El río Piura llegó a 1\.267»: SENAMHI dice otra cosa\. Última medición:/);
  assert.match(out.message, /Fuente: SENAMHI · https:\/\/kausay\.pe$/);
  const failing = await verifyMessage({ text: 'hola', edition: EDITION, districts: DISTRICTS, now: NOW, extract: async () => { throw Error('HTTP 429'); } });
  assert.equal(failing.verdict, 'no_verificable');
  assert.equal((await verifyMessage({ text: '', edition: EDITION, districts: DISTRICTS, now: NOW, extract })).reason, 'El mensaje está vacío.');
  process.env.KAUSAY_IA = 'off';
  try {
    sent = null;
    assert.equal((await verifyMessage({ text: 'alerta roja', edition: EDITION, districts: DISTRICTS, now: NOW, extract })).reason, 'El verificador está apagado.');
    assert.equal(sent, null);
  } finally { delete process.env.KAUSAY_IA; }
});

test('pide a Gemini salida estructurada con la clave en la cabecera', async () => {
  let request = null;
  const fetchImpl = async (url, options) => { request = { url, options }; return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"afirmaciones":[{"tipo":"otro","texto":"x"}]}' }] } }] }) }; };
  const out = await extractClaims({ text: 'mensaje', today: '2026-12-10', apiKey: 'clave-de-prueba', models: ['gemini-x'], fetchImpl, image: { mimeType: 'image/png', data: 'AAAA' } });
  assert.deepEqual(out, { afirmaciones: [{ tipo: 'otro', texto: 'x' }], modelo: 'gemini-x' });
  assert.equal(request.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-x:generateContent');
  assert.equal(request.options.headers['x-goog-api-key'], 'clave-de-prueba');
  const body = JSON.parse(request.options.body);
  assert.deepEqual(body.generationConfig.responseSchema, CLAIMS_SCHEMA);
  assert.equal(body.contents[0].parts[1].inlineData.mimeType, 'image/png');
  assert.doesNotMatch(request.url, /clave/);
  await assert.rejects(extractClaims({ text: 'x', today: '2026-12-10', apiKey: 'k', models: ['a'], fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({ error: { status: 'RESOURCE_EXHAUSTED' } }) }) }), /a: Gemini respondió HTTP 429 RESOURCE_EXHAUSTED/);
  await assert.rejects(extractClaims({ text: 'x', today: '2026-12-10', apiKey: '' }), /Falta GEMINI_API_KEY/);
});

test('si un modelo está saturado prueba el siguiente; un error del pedido no se reintenta', async () => {
  const asked = [];
  const reply = (status, model) => status === 200
    ? { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"afirmaciones":[]}' }] } }] }) }
    : { ok: false, status, json: async () => ({ error: { status: 'X' } }) };
  const statuses = { a: 503, b: 200, c: 200 };
  const fetchImpl = async url => { const model = url.match(/models\/(\w+):/)[1]; asked.push(model); return reply(statuses[model], model); };
  assert.equal((await extractClaims({ text: 'x', today: '2026-12-10', apiKey: 'k', models: ['a', 'b', 'c'], fetchImpl })).modelo, 'b');
  assert.deepEqual(asked, ['a', 'b']);
  statuses.a = 404; asked.length = 0; // un modelo que no existe para la clave no deja al chat sin respuesta
  assert.equal((await extractClaims({ text: 'x', today: '2026-12-10', apiKey: 'k', models: ['a', 'b'], fetchImpl })).modelo, 'b');
  assert.deepEqual(asked, ['a', 'b']);
  statuses.a = 400; asked.length = 0;
  await assert.rejects(extractClaims({ text: 'x', today: '2026-12-10', apiKey: 'k', models: ['a', 'b'], fetchImpl }), /a: Gemini respondió HTTP 400/);
  assert.deepEqual(asked, ['a']);
});
