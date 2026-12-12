import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createJsonFetcher, atomicJson, appendLog } from './fetch-json.mjs';
import { parseOfficialDate } from './senamhi.mjs';
import { titleCase, OUTDATED_MS, riverLevel } from '../shared/official-domain.mjs';

export const HYDRO_API = 'https://servicios.senamhi.gob.pe/api/hydrology';
const ALERTS = { NORMAL: 0, YELLOW: 2, ORANGE: 3, RED: 4 };
const REGION = ['PIURA', 'TUMBES'], ZONE = '01';
const STALE_MS = 6 * 3600e3, TREND_MS = 6 * 3600e3, LEVEL_BAND = 0.1;
const LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;
const requireValue = (v, m) => { if (!v) throw Error(m); };
const text = v => typeof v === 'string' ? v.trim() : '';
const limaTime = local => local + '-05:00'; // PHISIS publica hora de Perú sin zona horaria
const thresholds = t => t && ['yellow', 'orange', 'red'].every(k => Number.isFinite(t[k])) ? { yellow: t.yellow, orange: t.orange, red: t.red } : null;

// Último dato válido y tendencia de 6 horas; null y -999 son datos faltantes, nunca ceros.
export function summarizeHydrogram(data, variable = 'FLOW') {
  requireValue(data && Array.isArray(data.hourly) && typeof data.unit === 'string', 'Hidrograma con formato inesperado.');
  const points = data.hourly.filter(p => typeof p?.time === 'string' && LOCAL_TIME.test(p.time) && Number.isFinite(p.value) && p.value > -900)
    .map(p => ({ t: Date.parse(limaTime(p.time)), v: p.value })).sort((a, b) => a.t - b.t);
  // Dato de hace 6 h, con 1 h de margen: tras un hueco más largo no se afirma tendencia.
  const last = points.at(-1), before = last && points.findLast(p => p.t <= last.t - TREND_MS && p.t >= last.t - TREND_MS - 3600e3);
  // Caudal: ±5 %. Nivel: ±0,10 m, porque en m.s.n.m. un porcentaje no dice nada.
  const delta = before ? last.v - before.v : null, band = variable === 'LEVEL' ? LEVEL_BAND : Math.abs(before?.v || 0) * 0.05;
  return {
    river: titleCase(text(data.station?.river)), unit: data.unit, thresholds: thresholds(data.thresholds),
    value: last ? Math.round(last.v * 100) / 100 : null, time: last ? new Date(last.t).toISOString() : null,
    trend: delta == null ? null : delta > band ? 'up' : delta < -band ? 'down' : 'flat'
  };
}

export async function createRiversConnector({ cachePath, fetchImpl = fetch, now = () => new Date(), sleepImpl }) {
  const logPath = path.join(path.dirname(cachePath), 'rivers-requests.jsonl');
  let state = { status: 'never', lastAttemptAt: null, lastSuccessAt: null, error: null, stations: {}, warnings: [], cooldowns: {} };
  try {
    const saved = JSON.parse(await readFile(cachePath, 'utf8'));
    requireValue(saved?.stations && typeof saved.stations === 'object' && Array.isArray(saved.warnings), 'Caché inválida');
    state = { ...state, ...saved };
  } catch (e) { if (e.code !== 'ENOENT') state.error = 'Caché de ríos ilegible; se reconstruye en la próxima consulta.'; }
  const fetchJson = createJsonFetcher({ fetchImpl, now, sleepImpl, cooldowns: state.cooldowns });
  let inFlight;

  async function station(s, requests) {
    requireValue(typeof s.code === 'string' && /^[\w-]+$/.test(s.code) && typeof s.name === 'string' && Number.isFinite(s.latitude) && Number.isFinite(s.longitude) && s.alertLevel in ALERTS && ['FLOW', 'LEVEL'].includes(s.variableOption), 'Estación con formato inesperado.');
    const old = state.stations[s.code], lastDate = LOCAL_TIME.test(s.lastDate || '') ? s.lastDate : null;
    const base = { code: s.code, name: titleCase(text(s.name)), lat: s.latitude, lon: s.longitude, variable: s.variableOption, level: ALERTS[s.alertLevel], lastDate };
    // El hidrograma solo se pide cuando la estación publica un dato nuevo.
    if (!lastDate || (old?.lastDate === lastDate && !old.error)) return { ...old, ...base };
    try {
      const url = `${HYDRO_API}/stations/${encodeURIComponent(s.code)}/hydrogram?type=HOURLY&variable=${s.variableOption}&date=${lastDate.slice(0, 13)}:00`;
      return { ...base, ...summarizeHydrogram((await fetchJson(url, requests)).data, s.variableOption), error: null };
    } catch (e) { return { ...old, ...base, error: e.message }; }
  }

  async function run() {
    const requests = [], runAt = now().toISOString();
    state.lastAttemptAt = runAt;
    try {
      const catalog = (await fetchJson(HYDRO_API + '/stations?product=MONITORING', requests)).data;
      requireValue(Array.isArray(catalog) && catalog.length < 3000, 'Catálogo de estaciones con formato inesperado.');
      const ours = catalog.filter(s => s?.zoneCode === ZONE);
      requireValue(ours.length, 'El catálogo no trae estaciones de Piura y Tumbes.');
      const next = {};
      for (const s of ours) next[s.code] = await station(s, requests);
      // Si fallan los avisos hidrológicos, se conservan los anteriores y las lecturas nuevas no se pierden.
      let warnings = state.warnings, warningError = null;
      try {
        const listed = (await fetchJson(HYDRO_API + '/warnings', requests)).data;
        requireValue(Array.isArray(listed), 'Avisos hidrológicos con formato inesperado.');
        warnings = listed.filter(w => REGION.includes(w?.department) && w.status === 'Vigente').map(w => {
          requireValue(Number.isInteger(w.id) && Number.isInteger(w.level?.code) && typeof w.stationCode === 'string', 'Aviso hidrológico con formato inesperado.');
          return { id: String(w.id), number: w.number, title: text(w.title), station: w.stationCode, stationName: titleCase(text(w.stationName)), river: titleCase(text(w.waterBody)), level: w.level.code, name: text(w.level.name), start: parseOfficialDate(w.startDate), end: parseOfficialDate(w.endDate), issuedAt: parseOfficialDate(w.emissionDate) };
        });
      } catch (e) { warningError = 'Avisos hidrológicos sin actualizar: ' + e.message; }
      const failed = Object.values(next).filter(s => s.error).length;
      const error = [failed ? failed + ' estación(es) sin actualizar.' : '', warningError || ''].filter(Boolean).join(' ') || null;
      state = { ...state, stations: next, warnings, status: error ? 'partial' : 'ok', error, lastSuccessAt: now().toISOString() };
    } catch (e) { state = { ...state, status: 'error', error: e.message }; }
    try { await atomicJson(cachePath, state); } catch (e) { state = { ...state, status: 'error', error: 'No se pudo guardar la caché de ríos: ' + e.message }; }
    try { await appendLog(logPath, { at: runAt, finishedAt: now().toISOString(), status: state.status, requests }); }
    catch { state = { ...state, error: 'No se pudo guardar el registro de consultas de ríos.' }; }
    return snapshot();
  }

  function snapshot() {
    const t = now().getTime(), stale = !state.lastSuccessAt || t - Date.parse(state.lastSuccessAt) > OUTDATED_MS || state.status === 'error';
    const severity = s => riverLevel(s, t);
    const stations = Object.values(state.stations).map(s => ({ ...s, stale: stale || !s.time || t - Date.parse(s.time) > STALE_MS, warning: state.warnings.find(w => w.station === s.code) || null }))
      .sort((a, b) => severity(b) - severity(a) || a.name.localeCompare(b.name, 'es'));
    return { status: state.status, lastAttemptAt: state.lastAttemptAt, lastSuccessAt: state.lastSuccessAt, stale, error: state.error, stations, warnings: state.warnings, sourceUrl: HYDRO_API };
  }

  return { snapshot, refresh: () => { if (!inFlight) inFlight = run().finally(() => { inFlight = null; }); return inFlight; } };
}
