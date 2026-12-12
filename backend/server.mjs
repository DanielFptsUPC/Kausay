import http from 'node:http';
import { mkdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { createSenamhiConnector, REFRESH_MS } from './senamhi.mjs';
import { createRiversConnector } from './rivers.mjs';
import { createNowcastConnector } from './nowcasting.mjs';
import { officialCsv } from '../shared/official-domain.mjs';
import { root, DISABLED, typeOf, loadDistricts, loadSources, buildPublicFiles, writeDataFiles } from './public-data.mjs';
import { createVerifyHandler } from './verifier-server.mjs';
import { createChatHandler } from './chat.mjs';
import { createExplainer } from './explain.mjs';
import { fetchCollectionPoints } from './cercaperu.mjs';
import { createDatabaseSync } from './db/sync.mjs';
import { createRegistroHandler } from './registro.mjs';
import { createSmsBatcher } from './sms-batch.mjs';

try { process.loadEnvFile(path.join(root, '.env')); } catch { /* sin .env: se usan las variables del sistema (GEMINI_API_KEY) */ }

// KAUSAY_PUBLIC=1 o --public: sin /api, con caché y compresión para tráfico masivo.
const isPublic = process.env.KAUSAY_PUBLIC === '1' || process.argv.includes('--public');
const port = Number(process.env.PORT || 4321);
const host = process.env.HOST || (isPublic ? '0.0.0.0' : '127.0.0.1');
const origin = `http://127.0.0.1:${port}`;
const dist = process.env.KAUSAY_DIST ? path.resolve(process.env.KAUSAY_DIST) : null;
const collect = process.env.KAUSAY_SENAMHI_DISABLED !== '1';
// Este servidor es solo el servicio (datos y API). La página vive en el frontend Angular (npm run dev) y aquí solo hay una HTML que confirma que el servicio está activo.

const dataDir = path.resolve(process.env.KAUSAY_DATA_DIR || path.join(root, 'data'));
await mkdir(dataDir, { recursive: true });
// --db (o KAUSAY_DB=1): levanta PostgreSQL con Docker Compose y lo mantiene al día con los datos de esta carpeta.
const database = process.env.KAUSAY_DB === '1' || process.argv.includes('--db') ? createDatabaseSync({ dataDir }) : null;
const sources = await loadSources();
const { districts, files: districtFiles } = await loadDistricts();
const official = collect ? await createSenamhiConnector({ cachePath: path.join(dataDir, 'senamhi-cache.json'), districts }) : null;
const rivers = collect ? await createRiversConnector({ cachePath: path.join(dataDir, 'rivers-cache.json') }) : null;
const nowcast = collect ? await createNowcastConnector({ cachePath: path.join(dataDir, 'nowcast-cache.json') }) : null;
const explainer = createExplainer({ cachePath: path.join(dataDir, 'explicaciones.json') });
let aid; // acopios de CercaPerú de la última consulta; sin consulta, buildPublicFiles publica la lista vacía

const COMPRESSIBLE = /^(text\/|application\/json|image\/svg)/;
const pack = (body, type) => ({ body: Buffer.from(body), gz: COMPRESSIBLE.test(type) ? gzipSync(body) : null, type });
const LIVE_CACHE = isPublic ? 'public, max-age=60, stale-while-revalidate=300, stale-if-error=86400' : 'no-cache';
const STATIC_CACHE = isPublic ? 'public, max-age=86400' : 'no-cache';
const districtData = Object.fromEntries(Object.entries(districtFiles).map(([name, body]) => [name, pack(body, typeOf(name))]));

// Los archivos públicos se arman una vez por consulta o cada 30 s, nunca por visita.
let live = null;
function liveData() {
  if (!live || Date.now() - live.at > 30000) {
    const raw = buildPublicFiles({ official: official ? explainer.apply(official.snapshot()) : DISABLED, rivers: rivers?.snapshot() ?? DISABLED, nowcast: nowcast?.snapshot() ?? null, aid, districts, sources, mode: isPublic ? 'public' : 'local', siteUrl: process.env.KAUSAY_URL || '' });
    live = { at: Date.now(), raw, packed: Object.fromEntries(Object.entries(raw).map(([name, body]) => [name, pack(body, typeOf(name))])) };
  }
  return live;
}
function send(req, res, file, cache) {
  const gzip = Boolean(file.gz) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': cache, Vary: 'Accept-Encoding', ...(gzip ? { 'Content-Encoding': 'gzip' } : {}) });
  res.end(req.method === 'HEAD' ? undefined : gzip ? file.gz : file.body);
}
const landing = pack(`<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kawsay backend</title>
<style>html{height:100%}body{margin:0;min-height:100%;display:grid;place-items:center;font:1.25rem system-ui,sans-serif;text-align:center;padding:1rem}</style></head>
<body><p>El servicio backend de Kawsay está disponible.</p></body></html>
`, 'text/html; charset=utf-8');
const json = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const CSP = "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

// El verificador local contrasta con la misma edición que sirve esta página.
const verify = createVerifyHandler({ loadEdition: async () => ({ edition: JSON.parse(liveData().raw['edicion.json']), districts }), siteUrl: process.env.KAUSAY_URL || '' });

// El asistente consulta SENAMHI al momento de la pregunta, como mucho una vez por minuto; si tarda más de 15 s responde con lo último guardado.
let lastLiveAt = 0;
async function refreshLive() {
  if (!collect || Date.now() - lastLiveAt < 60e3) return;
  lastLiveAt = Date.now();
  await Promise.race([Promise.allSettled([official.refresh(), rivers.refresh(), nowcast.refresh()]), new Promise(done => setTimeout(done, 15000))]);
  live = null;
}
const background = JSON.parse(districtFiles['antecedentes.json']);
const chat = createChatHandler({ loadEdition: async () => ({ edition: JSON.parse(liveData().raw['edicion.json']), districts, background }), refresh: refreshLive, siteUrl: process.env.KAUSAY_URL || '' });
const registro = createRegistroHandler({ dataDir, districts });

async function localApi(req, res, url) {
  if (url.pathname === '/api/verificar') return verify(req, res);
  if (url.pathname === '/api/chat') return chat(req, res);
  if (url.pathname === '/api/registro') return registro(req, res);
  if (req.method === 'GET' && url.pathname === '/api/official-archive') {
    const archive = official ? official.exportArchive() : { schema: 1, records: {} };
    let records = Object.values(archive.records);
    if (url.searchParams.has('id')) records = records.filter(item => item.id === url.searchParams.get('id'));
    if (url.searchParams.get('format') === 'csv') {
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="kawsay-avisos.csv"', 'Cache-Control': 'no-store' });
      return res.end(officialCsv(records));
    }
    res.setHeader('Content-Disposition', 'attachment; filename="kawsay-avisos.json"');
    return json(res, 200, { schema: archive.schema, records });
  }
  return json(res, 404, { error: 'No se encontró esta ruta.' });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!isPublic && ![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) return json(res, 403, { error: 'Acceso local únicamente.' });
  let url;
  try { url = new URL(req.url, origin); } catch { return json(res, 400, { error: 'Solicitud inválida.' }); } // «GET //» lanzaba fuera del try y tumbaba el proceso
  const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  res.setHeader('Content-Security-Policy', CSP);
  try {
    if (!isPublic && url.pathname.startsWith('/api/')) {
      // Otra web abierta en el navegador no puede usar la API local.
      if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403, { error: 'Acceso local únicamente.' });
      return await localApi(req, res, url);
    }
    if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'Método no permitido.' });
    if (name.startsWith('data/v1/')) {
      const file = name.slice(8), fixed = Object.hasOwn(districtData, file), packed = liveData().packed;
      if (!fixed && !Object.hasOwn(packed, file)) return json(res, 404, { error: 'No se encontró este archivo.' });
      return send(req, res, fixed ? districtData[file] : packed[file], fixed ? STATIC_CACHE : LIVE_CACHE);
    }
    if (url.pathname === '/') return send(req, res, landing, 'no-cache');
    json(res, 404, { error: 'No se encontró esta ruta.' });
  } catch (error) {
    console.error(error);
    json(res, 500, { error: 'Error interno.' });
  }
});
server.listen(port, host, () => {
  console.log(`Kawsay listo en http://${host === '0.0.0.0' ? 'localhost' : host}:${port}\n${isPublic ? 'Modo público: solo lectura.' : 'Versión local.'} Solo servicio backend; la página está en el frontend (npm run dev). Presiona Ctrl+C para detener.`);
  void database?.sync(); // copia inicial con lo que ya hay en disco; la siguiente llega al terminar la primera consulta
});
server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? `El puerto ${port} ya está ocupado. Cierra la otra instancia o cambia PORT.` : error.message); process.exitCode = 1; });

// SMS del clima de hoy: un mensaje al día por celular, solo cuando SENAMHI actualiza con éxito.
const sms = !isPublic ? createSmsBatcher({
  dataDir,
  districts,
  loadEdition: async () => ({ edition: JSON.parse(liveData().raw['edicion.json']), districts })
}).start() : null;
let lastSmsSuccessAt = null;

// Una sola consulta a SENAMHI cada 15 minutos, sin importar cuántas personas visiten la página.
async function refreshAll() {
  const [, , , found] = await Promise.allSettled([official.refresh(), rivers.refresh(), nowcast.refresh(), fetchCollectionPoints({ districts, cachePath: path.join(dataDir, 'cercaperu-cache.json') })]);
  if (found.status === 'fulfilled') aid = found.value;
  await explainer.update(official.snapshot()).catch(error => console.error('No se pudieron preparar las explicaciones: ' + error.message));
  live = null;
  if (dist) await writeDataFiles(dist, { ...liveData().raw, ...districtFiles }).catch(error => console.error('No se pudo actualizar la exportación: ' + error.message));
  void database?.sync();
  const successAt = official?.snapshot()?.lastSuccessAt;
  if (successAt && successAt !== lastSmsSuccessAt) {
    lastSmsSuccessAt = successAt;
    void sms?.onUpdate();
  }
}
if (collect) { void refreshAll(); setInterval(refreshAll, REFRESH_MS).unref(); }
