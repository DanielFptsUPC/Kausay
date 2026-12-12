import test from 'node:test';
import assert from 'node:assert/strict';
import { validateText } from '../validator.mjs';
import { bulletinText, dayName, riverLine } from '../../shared/official-domain.mjs';
import { NOW, CHECKED, DISTRICTS, AVISOS, RIOS } from './fixture-edition.mjs';

const facts = { levels: 'fuerte', places: 'Castilla', dates: dayName('2026-12-10'), numbers: [AVISOS.items[0].days[0].description] };
const good = 'SENAMHI: lluvia fuerte en Castilla el jueves 10 de diciembre, entre 12 y 100 mm. Emergencias: 115.';

test('acepta un texto con SENAMHI, nivel, lugar, fecha y cifras del aviso', () => {
  assert.deepEqual(validateText(good, facts), { ok: true });
  assert.deepEqual(validateText('SENAMHI, viernes 11 de diciembre: lluvia FUERTE en castilla.', { ...facts, dates: dayName('2026-12-11') }), { ok: true });
});

test('rechaza lo que no está en los datos', () => {
  const reason = (text, extra = {}) => validateText(text, { ...facts, ...extra }).reason;
  assert.equal(reason(good.replace('100 mm', '80 mm')), 'invented_number');
  assert.equal(reason(good.replace('SENAMHI', 'El gobierno')), 'missing_senamhi');
  assert.equal(reason(good, { levels: 'extrema' }), 'missing_level');
  assert.equal(reason(good, { places: 'Tumbes' }), 'missing_place');
  assert.equal(reason(good, { dates: dayName('2026-12-11') }), 'missing_date');
  assert.equal(reason(good + ' Más en bit.ly/lluvia'), 'contains_url');
  assert.equal(reason(good + ' No hay peligro.'), 'forbidden_phrase');
  assert.equal(reason(good, { maxLength: 40 }), 'too_long');
  assert.equal(reason(''), 'empty');
});

test('lee cifras con punto o coma de miles y decimales', () => {
  const river = { ...facts, numbers: [1267, 767.67] };
  assert.equal(validateText(good.replace('entre 12 y 100 mm', 'el río subió a 1.267 m³/s y luego 767,67'), river).ok, true);
  assert.equal(validateText(good.replace('entre 12 y 100 mm', 'el río subió a 1.300 m³/s'), river).reason, 'invented_number');
});

test('el boletín de texto pasa el validador con los datos que lo generaron', () => {
  const url = 'https://kausay.pe';
  const text = bulletinText({ items: AVISOS.items, districts: DISTRICTS, stations: RIOS.stations, now: NOW, url, updatedAt: CHECKED });
  const time = new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(CHECKED));
  const result = validateText(text, {
    levels: ['moderada', 'fuerte', 'extrema'], places: DISTRICTS.map(d => d.name), dates: dayName('2026-12-10'), urls: [url],
    numbers: [dayName('2026-12-11'), time, ...DISTRICTS.map((_, i) => i + 1), ...RIOS.stations.map(s => riverLine(s, NOW))]
  });
  assert.deepEqual(result, { ok: true }, text);
});
