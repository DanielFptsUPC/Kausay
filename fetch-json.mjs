import { appendFile, mkdir, open, rename, stat } from 'node:fs/promises';
import path from 'node:path';

const requireValue = (v, m) => { if (!v) throw Error(m); };
const LOG_LIMIT = 5 * 1024 * 1024;

// Descarga JSON oficial con reintentos, respeta la pausa que pide la fuente y registra cada intento en `requests`.
export function createJsonFetcher({ fetchImpl = fetch, now = () => new Date(), sleepImpl = ms => new Promise(r => setTimeout(r, ms)), cooldowns }) {
  return async function getJson(url, requests, { envelope = true, timeout = 15000 } = {}) {
    if (Date.parse(cooldowns[url] || '') > now().getTime()) throw Error('La fuente solicita esperar hasta ' + cooldowns[url]);
    for (let attempt = 1; attempt <= 3; attempt++) {
      const started = Date.now(), log = { at: now().toISOString(), url, attempt }; let retry = false, delay = 500 * 2 ** (attempt - 1);
      try {
        let response; try { response = await fetchImpl(url, { signal: AbortSignal.timeout(timeout), headers: { Accept: 'application/json', 'User-Agent': 'Kausay/4.0 (datos publicos)' }, redirect: 'error' }); } catch (e) { retry = true; throw e; }
        log.status = response.status ?? 200;
        if (!response.ok) {
          retry = [408, 429, 500, 502, 503, 504].includes(response.status);
          const after = response.headers?.get?.('retry-after');
          if (after) { const ms = /^\d+$/.test(after) ? Number(after) * 1000 : Date.parse(after) - now().getTime(); if (ms > 0) delay = Math.max(delay, ms); }
          if (delay > 30000) { cooldowns[url] = new Date(now().getTime() + delay).toISOString(); retry = false; }
          throw Error('SENAMHI respondió HTTP ' + response.status + '.');
        }
        let raw; try { raw = await response.text(); } catch (e) { retry = true; throw e; } // cuerpo cortado a mitad: se reintenta
        log.bytes = Buffer.byteLength(raw); requireValue(log.bytes <= 4000000, 'Documento demasiado grande.');
        const payload = JSON.parse(raw);
        if (envelope) requireValue(payload?.status === true && payload.data !== undefined, 'Respuesta oficial inválida.');
        delete cooldowns[url]; log.ok = true; return payload;
      } catch (e) { log.ok = false; log.error = [e.message, e.cause?.code].filter(Boolean).join(' | '); if (!retry || attempt === 3) throw Error(log.error); }
      finally { log.durationMs = Date.now() - started; requests.push(log); }
      await sleepImpl(delay);
    }
  };
}

// Escribe en .tmp, fuerza el disco y renombra: un corte de luz no deja el archivo a medias.
export async function atomicJson(file, value) {
  await mkdir(path.dirname(file), { recursive: true });
  const handle = await open(file + '.tmp', 'w');
  try { await handle.writeFile(JSON.stringify(value, null, 2)); await handle.sync(); } finally { await handle.close(); }
  await rename(file + '.tmp', file);
}

// Registro de consultas con rotación: al pasar 5 MB se guarda como .1 y empieza uno nuevo.
export async function appendLog(file, entry) {
  await mkdir(path.dirname(file), { recursive: true });
  try { if ((await stat(file)).size > LOG_LIMIT) await rename(file, file + '.1'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  await appendFile(file, JSON.stringify(entry) + '\n');
}
