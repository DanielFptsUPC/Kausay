// Lluvia de las próximas 2 horas (nowcasting de SENAMHI). Cada 10 minutos SENAMHI publica la situación actual y el
// pronóstico a 1 y 2 horas, con el nivel de cada distrito. Kausay guarda solo Piura y Tumbes.
import { readFile } from 'node:fs/promises';
import { createJsonFetcher, atomicJson } from './fetch-json.mjs';
import { parseOfficialDate } from './senamhi.mjs';

export const NOWCAST_API = 'https://servicios.senamhi.gob.pe/api/risks/nowcasting';
export const NOWCAST_PAGE = 'https://www.senamhi.gob.pe/main.php?dp=piura&p=reportes-nowcasting';
const HORIZONS = [['currentConditions', 'ahora'], ['oneHourForecast', '1h'], ['twoHourForecast', '2h']];
const FILE = /^nowcasting_\d{8}-\d{4}_analysis_\d{8}-\d{4}_web$/;
const OURS = /^(20|24)\d{4}$/;
const STALE_MS = 30 * 60e3; // tres reportes seguidos sin actualizar
const requireValue = (v, m) => { if (!v) throw Error(m); };
// SENAMHI usa 1 moderada, 2 fuerte, 3 extrema; Kausay, la escala de los avisos: 2, 3, 4.
const toLevel = code => [1, 2, 3].includes(code) ? code + 1 : null;

export function parseNowcast(report) {
  requireValue(report?.emissionDate && report.currentConditions, 'Reporte de lluvia inmediata con formato inesperado.');
  const horizons = HORIZONS.map(([field, kind]) => {
    const horizon = report[field];
    requireValue(Array.isArray(horizon?.affectedZones), 'Horizonte de lluvia inmediata con formato inesperado.');
    const districts = {};
    for (const zone of horizon.affectedZones) for (const province of zone?.provinces || []) for (const d of province?.districts || []) {
      const level = toLevel(d?.level?.code);
      if (level && OURS.test(String(d.id))) districts[d.id] = level;
    }
    return { kind, validAt: parseOfficialDate(horizon.validDate), districts };
  });
  const advice = Object.fromEntries((report.legends || []).filter(l => toLevel(l?.code) && typeof l.advice === 'string').map(l => [toLevel(l.code), l.advice.trim()]));
  return { emittedAt: parseOfficialDate(report.emissionDate), horizons, advice };
}

export async function createNowcastConnector({ cachePath, fetchImpl = fetch, now = () => new Date(), sleepImpl }) {
  let state = { status: 'never', lastAttemptAt: null, lastSuccessAt: null, error: null, file: null, report: null, cooldowns: {} };
  try { state = { ...state, ...JSON.parse(await readFile(cachePath, 'utf8')) }; }
  catch (e) { if (e.code !== 'ENOENT') state.error = 'Caché de lluvia inmediata ilegible; se reconstruye en la próxima consulta.'; }
  const fetchJson = createJsonFetcher({ fetchImpl, now, sleepImpl, cooldowns: state.cooldowns });
  let inFlight;

  async function run() {
    const requests = [];
    state.lastAttemptAt = now().toISOString();
    try {
      const list = (await fetchJson(NOWCAST_API + '/downloads', requests)).data;
      const file = Array.isArray(list) ? list[0]?.file : null;
      requireValue(FILE.test(file || ''), 'Lista de reportes de lluvia inmediata con formato inesperado.');
      // El reporte solo se pide cuando SENAMHI publica uno nuevo.
      const report = file === state.file && state.report ? state.report : parseNowcast((await fetchJson(NOWCAST_API + '/report?file=' + encodeURIComponent(file), requests)).data);
      state = { ...state, file, report, status: 'ok', error: null, lastSuccessAt: now().toISOString() };
    } catch (e) { state = { ...state, status: 'error', error: e.message }; }
    try { await atomicJson(cachePath, state); } catch (e) { state = { ...state, error: 'No se pudo guardar la caché de lluvia inmediata: ' + e.message }; }
    return snapshot();
  }

  function snapshot() {
    const emitted = Date.parse(state.report?.emittedAt);
    return {
      status: state.status, lastAttemptAt: state.lastAttemptAt, lastSuccessAt: state.lastSuccessAt, error: state.error,
      stale: !(now().getTime() - emitted <= STALE_MS),
      emittedAt: state.report?.emittedAt ?? null, horizons: state.report?.horizons ?? [], advice: state.report?.advice ?? {}, sourceUrl: NOWCAST_PAGE
    };
  }

  return { snapshot, refresh: () => { if (!inFlight) inFlight = run().finally(() => { inFlight = null; }); return inFlight; } };
}
