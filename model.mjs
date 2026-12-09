import { validateForecast } from './forecast-rules.mjs';
import { randomUUID } from 'node:crypto';

export const departments = ['Tumbes', 'Piura'];
export const categories = ['Impacto reportado', 'Observación', 'Pronóstico'];
export const hazards = ['Lluvias intensas', 'Inundación', 'Activación de quebrada', 'Crecida de río'];
export const statuses = ['Pendiente de revisión', 'Revisado'];
const clean = (value, limit = 4000) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
export function validateEvent(input, sourceIds) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('El registro debe ser un objeto.');
  const event = Object.fromEntries(['title', 'department', 'province', 'district', 'locality', 'category', 'hazard', 'occurredAt', 'summary', 'status', 'note'].map(key => [key, clean(input[key])]));
  if (event.title.length < 8 || event.title.length > 160) throw new Error('El título debe tener entre 8 y 160 caracteres.');
  if (!departments.includes(event.department)) throw new Error('Elige Tumbes o Piura.');
  if (!categories.includes(event.category) || !hazards.includes(event.hazard)) throw new Error('El tipo de información o fenómeno no es válido.');
  if (!statuses.includes(event.status)) throw new Error('El estado de revisión no es válido.');
  if (!event.locality || event.summary.length < 20) throw new Error('Indica el lugar y una descripción de al menos 20 caracteres.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.occurredAt) || Number.isNaN(Date.parse(event.occurredAt)) || new Date(event.occurredAt).toISOString().slice(0, 10) !== event.occurredAt) throw new Error('La fecha del evento no es válida.');
  event.sourceIds = [...new Set(Array.isArray(input.sourceIds) ? input.sourceIds.filter(id => sourceIds.includes(id)) : [])];
  if (!event.sourceIds.length) throw new Error('Selecciona al menos una fuente.');
  event.evidenceUrl = clean(input.evidenceUrl, 2000);
  try { const url = new URL(event.evidenceUrl); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw 0; } catch { throw new Error('Añade un enlace http o https al reporte original.'); }
  event.publishedAt = clean(input.publishedAt, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.publishedAt) || Number.isNaN(Date.parse(event.publishedAt)) || new Date(event.publishedAt).toISOString().slice(0, 10) !== event.publishedAt) throw new Error('Indica una fecha de publicación válida.');
  if (event.status === 'Revisado' && event.note.length < 10) throw new Error('Explica qué verificaste antes de marcar el registro como revisado.');
  if (event.category === 'Pronóstico') Object.assign(event, validateForecast(input));
  return event;
}
export function applyEvent(store, input, id = null) {
  const data = validateEvent(input, store.sources.map(source => source.id));
  const now = new Date().toISOString();
  if (id) {
    const event = store.events.find(item => item.id === id);
    if (!event) throw new Error('El evento no existe.');
    const { history, ...previous } = structuredClone(event);
    event.history.unshift({ at: now, action: 'Actualización manual', note: data.note || 'Se actualizó el registro.', previous });
    if (data.category !== 'Pronóstico') for (const key of Object.keys(event)) if (key.startsWith('forecast') || key.startsWith('probability')) delete event[key];
    Object.assign(event, data, { updatedAt: now, reviewedAt: data.status === 'Revisado' ? now : null });
    return event;
  }
  const duplicate = store.events.find(event => event.department === data.department && event.locality.toLowerCase() === data.locality.toLowerCase() && event.hazard === data.hazard && event.occurredAt === data.occurredAt && event.category === data.category && (data.category !== 'Pronóstico' || event.forecastStart === data.forecastStart));
  if (duplicate) throw new Error('Ya existe un evento de este fenómeno, lugar y fecha. Actualiza su ficha.');
  const event = { ...data, id: randomUUID(), isSeed: false, createdAt: now, updatedAt: now, reviewedAt: data.status === 'Revisado' ? now : null, history: [{ at: now, action: 'Registro manual', note: data.note || 'Se añadió el registro.' }] };
  store.events.unshift(event);
  return event;
}
export function toCsv(events) {
  const keys = ['id', 'title', 'department', 'province', 'district', 'locality', 'category', 'hazard', 'occurredAt', 'publishedAt', 'status', 'summary', 'evidenceUrl', 'updatedAt', 'forecastIssuer', 'forecastOrigin', 'forecastModel', 'forecastIssuedAt', 'forecastStart', 'forecastEnd', 'forecastIntensity', 'probabilityKind', 'probabilityPercent', 'probabilityBasis'];
  const escape = value => { let str = String(value ?? ''); if (/^\s*[=+@-]/.test(str)) str = "'" + str; return '"' + str.replaceAll('"', '""') + '"'; };
  return '\uFEFF' + [keys, ...events.map(event => keys.map(key => event[key]))].map(row => row.map(escape).join(',')).join('\r\n');
}
