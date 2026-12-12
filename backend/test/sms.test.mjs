import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { peruPhone, weatherSmsText, sendSms } from '../sms.mjs';
import { uniqueRegistrations, readRegistrations, createSmsBatcher } from '../sms-batch.mjs';
import { limaDay } from '../../shared/official-domain.mjs';
import { DISTRICTS, EDITION, NOW } from './fixture-edition.mjs';

test('peruPhone arma el número en E.164 para Perú', () => {
  assert.equal(peruPhone('969 111 222'), '+51969111222');
  assert.equal(peruPhone('+51 999888777'), '+51999888777');
  assert.equal(peruPhone('12'), null);
});

test('weatherSmsText resume el clima de hoy del distrito', () => {
  const piura = DISTRICTS.find(d => d.id === '200101');
  const text = weatherSmsText({ district: piura, edition: EDITION, now: NOW });
  assert.match(text, /^Kawsay: Hoy /);
  assert.match(text, /Piura/);
  assert.match(text, /SENAMHI/);
  assert.match(text, /STOP/);
  assert.ok(text.length <= 300);
});

test('sendSms llama a TextBelt con el celular y la clave gratuita', async () => {
  let body;
  const sent = await sendSms({
    phone: '969111222',
    message: 'Hola',
    apiKey: 'textbelt',
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://textbelt.com/text');
      body = JSON.parse(options.body);
      return { ok: true, status: 200, json: async () => ({ success: true, textId: 7, quotaRemaining: 0 }) };
    }
  });
  assert.deepEqual(body, { phone: '+51969111222', message: 'Hola', key: 'textbelt' });
  assert.deepEqual(sent, { id: 7, quota: 0, phone: '+51969111222' });
  await assert.rejects(sendSms({
    phone: '969111222', message: 'x', apiKey: 'textbelt',
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ success: false, error: 'Out of quota' }) })
  }), /Out of quota/);
});

test('uniqueRegistrations deja un celular por persona', () => {
  const list = uniqueRegistrations([
    { celular: '969111222', ubigeo: '200101', nombre: 'Ana', distrito: 'Piura' },
    { celular: '969-111-222', ubigeo: '200501', nombre: 'Ana 2', distrito: 'Castilla' },
    { celular: '999888777', ubigeo: '240101', nombre: 'Luis', distrito: 'Tumbes' },
    { celular: '', ubigeo: '200101' }
  ]);
  assert.deepEqual(list, [
    { nombre: 'Ana 2', celular: '969111222', ubigeo: '200501', distrito: 'Castilla' },
    { nombre: 'Luis', celular: '999888777', ubigeo: '240101', distrito: 'Tumbes' }
  ]);
});

test('tras una actualización de SENAMHI envía un SMS al día y no lo repite el mismo día', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'kausay-sms-'));
  await writeFile(path.join(folder, 'registros.jsonl'), [
    JSON.stringify({ nombre: 'Ana', celular: '969111222', ubigeo: '200101', distrito: 'Piura' }),
    JSON.stringify({ nombre: 'Luis', celular: '999888777', ubigeo: '240101', distrito: 'Tumbes' })
  ].join('\n') + '\n');
  const sent = [];
  const day = limaDay(NOW);
  const batch = createSmsBatcher({
    dataDir: folder,
    districts: DISTRICTS,
    loadEdition: async () => ({ edition: EDITION, districts: DISTRICTS }),
    send: async ({ phone, message }) => { sent.push({ phone, message }); return { id: 1, quota: 9, phone: '+51' + phone }; },
    enabled: () => true,
    now: () => NOW,
    log: () => {},
    warn: () => {}
  }).start();
  try {
    assert.deepEqual((await readRegistrations(path.join(folder, 'registros.jsonl'))).map(r => r.celular), ['969111222', '999888777']);
    await batch.onUpdate();
    assert.equal(sent.length, 2);
    assert.match(sent[0].message, /Piura/);
    assert.match(sent[1].message, /Tumbes/);
    const log = JSON.parse(await readFile(path.join(folder, 'sms-diario.json'), 'utf8'));
    assert.deepEqual(log, { '969111222': day, '999888777': day });
    await batch.onUpdate();
    assert.equal(sent.length, 2, 'el mismo día no vuelve a enviar');
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
