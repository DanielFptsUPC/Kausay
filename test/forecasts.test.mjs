import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent, toCsv } from '../model.mjs';
import { validateForecast, forecastWindow, highProbability, limaTime } from '../forecast-rules.mjs';
const forecast = { forecastIssuer: 'Institución de prueba', forecastOrigin: 'Oficial', forecastModel: 'Modelo de prueba', forecastIssuedAt: '2026-11-03T10:00', forecastStart: '2026-11-05T18:00', forecastEnd: '2026-11-06T06:00', forecastIntensity: 'Fuerte según fuente', probabilityKind: 'Porcentaje publicado', probabilityPercent: 80, probabilityBasis: '80% de superar 20 mm en 12 horas en el punto de prueba.' };
test('no infiere alta probabilidad a partir de intensidad extrema', () => {
  assert.equal(highProbability({ ...forecast, forecastIntensity: 'Extrema', probabilityKind: 'No especificada', probabilityPercent: null }), false);
  assert.equal(highProbability({ ...forecast, probabilityPercent: 69 }), false);
  assert.equal(highProbability({ ...forecast, probabilityPercent: 70 }), true);
});
test('separa futuro, vigencia y vencimiento en hora peruana', () => {
  assert.equal(forecastWindow(forecast, Date.parse('2026-11-05T17:59:00-05:00')), 'Próximo');
  assert.equal(forecastWindow(forecast, Date.parse('2026-11-05T18:00:00-05:00')), 'Dentro de su vigencia');
  assert.equal(forecastWindow(forecast, Date.parse('2026-11-06T06:00:00-05:00')), 'Vencido');
  assert.equal(forecastWindow({}), 'Sin vigencia documentada');
});
test('exige vigencia coherente y fundamento para la probabilidad', () => {
  for (const patch of [{ probabilityPercent: 101 }, { probabilityPercent: '' }, { probabilityBasis: '' }, { forecastEnd: '2026-11-05T17:00' }, { forecastOrigin: 'Red social verificada' }, { forecastIssuedAt: '2026-11-07T10:00' }]) assert.throws(() => validateForecast({ ...forecast, ...patch }));
  assert.throws(() => limaTime('2026-02-30T20:00'));
  assert.throws(() => limaTime('2026-11-05T25:00'));
  const unspecified = validateForecast({ ...forecast, probabilityKind: 'No especificada', probabilityPercent: 99, probabilityBasis: '' });
  assert.equal(unspecified.probabilityPercent, null);
});
test('actualizar un pronóstico conserva su probabilidad anterior y el CSV', () => {
  const store = { sources: [{ id: 'test' }], events: [] };
  const input = { ...forecast, title: 'Pronóstico de prueba para el piloto', category: 'Pronóstico', hazard: 'Lluvias intensas', department: 'Piura', locality: 'Punto de prueba', occurredAt: '2026-11-05', publishedAt: '2026-11-03', summary: 'Ejemplo ficticio utilizado solo en pruebas automáticas.', status: 'Pendiente de revisión', evidenceUrl: 'https://example.org/reporte', sourceIds: ['test'], note: '' };
  const event = applyEvent(store, input);
  applyEvent(store, { ...input, probabilityPercent: 90 }, event.id);
  assert.equal(event.history[0].previous.probabilityPercent, 80);
  assert.equal(event.probabilityPercent, 90);
  assert.ok(toCsv(store.events).includes('forecastStart'));
  assert.ok(toCsv(store.events).includes(forecast.forecastEnd));
});
