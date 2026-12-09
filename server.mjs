import http from 'node:http';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { createSenamhiConnector, REFRESH_MS } from './senamhi.mjs';
import { createRiversConnector } from './rivers.mjs';
import { applyEvent, toCsv } from './model.mjs';
import { officialCsv } from './official-domain.mjs';
import { createMapWmsProxy } from './map-wms-proxy.mjs';
import { root, PUBLIC_ASSETS, LOCAL_ASSETS, DISABLED, typeOf, loadDistricts, buildPublicFiles, writeDataFiles } from './public-data.mjs';

// KAUSAY_PUBLIC=1 o --public: solo lectura, sin /api ni mapa detallado, con caché y compresión para tráfico masivo.
const isPublic = process.env.KAUSAY_PUBLIC === '1' || process.argv.includes('--public');
const port = Number(process.env.PORT || 4321);
const host = process.env.HOST || (isPublic ? '0.0.0.0' : '127.0.0.1');
const origin = `http://127.0.0.1:${port}`;
const dist = process.env.KAUSAY_DIST ? path.resolve(process.env.KAUSAY_DIST) : null;
const collect = process.env.KAUSAY_SENAMHI_DISABLED !== '1';

const dataPath = path.resolve(process.env.KAUSAY_DATA_PATH || path.join(root, 'data', 'store.json'));
await mkdir(path.dirname(dataPath), { recursive: true });
let store;
try { store = JSON.parse(await readFile(dataPath, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; store = JSON.parse(await readFile(path.join(root, 'data', 'seed.json'), 'utf8')); await writeFile(dataPath, JSON.stringify(store, null, 2)); }
const { districts, files: districtFiles } = await loadDistricts();
const official = collect ? await createSenamhiConnector({ cachePath: path.join(path.dirname(dataPath), 'senamhi-cache.json'), districts }) : null;
const rivers = collect ? await createRiversConnector({ cachePath: path.join(path.dirname(dataPath), 'rivers-cache.json') }) : null;
const mapWms = createMapWmsProxy({ getItems: () => official?.snapshot().items || [] });
let writing = Promise.resolve();

const COMPRESSIBLE = /^(text\/|application\/json|image\/svg)/;
const pack = (body, type) => ({ body: Buffer.from(body), gz: COMPRESSIBLE.test(type) ? gzipSync(body) : null, type });
const LIVE_CACHE = isPublic ? 'public, max-age=60, stale-while-revalidate=300, stale-if-error=86400' : 'no-cache';
const STATIC_CACHE = isPublic ? 'public, max-age=86400' : 'no-cache';
const ASSET_CACHE = isPublic ? 'public, max-age=300' : 'no-cache';
const districtData = Object.fromEntries(Object.entries(districtFiles).map(([name, body]) => [name, pack(body, typeOf(name))]));
const assets = isPublic ? PUBLIC_ASSETS : { ...PUBLIC_ASSETS, ...LOCAL_ASSETS };
const assetMemory = new Map();

// Los archivos públicos se arman una vez por consulta o cada 30 s, nunca por visita.
let live = null;
function liveData() {
  if (!live || Date.now() - live.at > 30000) {
    const raw = buildPublicFiles({ official: official?.snapshot() ?? DISABLED, rivers: rivers?.snapshot() ?? DISABLED, districts, sources: store.sources, mode: isPublic ? 'public' : 'local', siteUrl: process.env.KAUSAY_URL || '' });
    live = { at: Date.now(), raw, packed: Object.fromEntries(Object.entries(raw).map(([name, body]) => [name, pack(body, typeOf(name))])) };
  }
  return live;
}
async function asset(name) {
  if (assetMemory.has(name)) return assetMemory.get(name);
  const file = pack(await readFile(path.join(root, assets[name])), typeOf(name));
  if (isPublic) assetMemory.set(name, file);
  return file;
}
function send(req, res, file, cache) {
  const gzip = Boolean(file.gz) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': cache, Vary: 'Accept-Encoding', ...(gzip ? { 'Content-Encoding': 'gzip' } : {}) });
  res.end(req.method === 'HEAD' ? undefined : gzip ? file.gz : file.body);
}
const json = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const csp = (frames, tiles) => `default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'${tiles}; img-src 'self' data: blob: https://idesep.senamhi.gob.pe${tiles}; worker-src 'self' blob:; frame-ancestors ${frames}; base-uri 'none'; form-action 'self'`;
const TILES = ' https://tile.openstreetmap.org https://elevation-tiles-prod.s3.amazonaws.com';

async function localApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/map-wms') {
    try { const image = await mapWms.get(url.searchParams); res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300' }); return res.end(image); }
    catch (error) { return json(res, error.status || 502, { error: error.message }); }
  }
  if (req.method === 'GET' && url.pathname === '/api/official-archive') {
    const archive = official ? official.exportArchive() : { schema: 1, records: {} };
    let records = Object.values(archive.records);
    if (url.searchParams.has('id')) records = records.filter(item => item.id === url.searchParams.get('id'));
    if (url.searchParams.get('format') === 'csv') {
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="kausay-avisos.csv"', 'Cache-Control': 'no-store' });
      return res.end(officialCsv(records));
    }
    res.setHeader('Content-Disposition', 'attachment; filename="kausay-avisos.json"');
    return json(res, 200, { schema: archive.schema, records });
  }
  if (req.method === 'GET' && url.pathname === '/api/data') return json(res, 200, store);
  if (req.method === 'GET' && url.pathname === '/api/export') {
    const department = url.searchParams.get('department');
    const events = store.events.filter(event => !department || event.department === department);
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="kausay-eventos.csv"', 'Cache-Control': 'no-store' });
    return res.end(toCsv(events));
  }
  if (['POST', 'PUT'].includes(req.method) && /^\/api\/events(?:\/[a-zA-Z0-9-]+)?$/.test(url.pathname)) {
    if (!['http://localhost:' + port, origin].includes(req.headers.origin) || !String(req.headers['content-type']).startsWith('application/json')) return json(res, 403, { error: 'Solicitud no permitida. Abre el formulario desde Kausay.' });
    const id = url.pathname.split('/')[3];
    if ((req.method === 'PUT') !== Boolean(id)) return json(res, 405, { error: 'Método no permitido.' });
    let body = '';
    for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > 32000) return json(res, 413, { error: 'El registro es demasiado grande.' }); }
    const input = JSON.parse(body);
    const operation = writing.then(async () => {
      const next = structuredClone(store);
      const event = applyEvent(next, input, id);
      await writeFile(dataPath + '.tmp', JSON.stringify(next, null, 2));
      await rename(dataPath + '.tmp', dataPath);
      store = next;
      return event;
    });
    writing = operation.catch(() => {});
    return json(res, req.method === 'POST' ? 201 : 200, await operation);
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
  res.setHeader('Content-Security-Policy', csp(name === 'widget.html' ? '*' : "'none'", isPublic ? '' : TILES));
  try {
    if (!isPublic && url.pathname.startsWith('/api/')) {
      // Otra web abierta en el navegador no puede usar la API local (ni el intermediario WMS contra SENAMHI).
      if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403, { error: 'Acceso local únicamente.' });
      return await localApi(req, res, url);
    }
    if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'Método no permitido.' });
    if (name.startsWith('data/v1/')) {
      const file = name.slice(8), fixed = Object.hasOwn(districtData, file), packed = liveData().packed;
      if (!fixed && !Object.hasOwn(packed, file)) return json(res, 404, { error: 'No se encontró este archivo.' });
      return send(req, res, fixed ? districtData[file] : packed[file], fixed ? STATIC_CACHE : LIVE_CACHE);
    }
    if (!Object.hasOwn(assets, name)) return json(res, 404, { error: 'No se encontró esta página.' });
    send(req, res, await asset(name), ASSET_CACHE);
  } catch (error) {
    const userError = error instanceof SyntaxError || !error.code;
    json(res, userError ? 400 : 500, { error: userError ? error.message : 'No pudimos guardar los datos. Revisa la carpeta data.' });
  }
});
server.listen(port, host, () => console.log(`Kausay listo en http://${host === '0.0.0.0' ? 'localhost' : host}:${port}\n${isPublic ? 'Modo público: solo lectura.' : 'Versión local.'} Presiona Ctrl+C para detener.`));
server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? `El puerto ${port} ya está ocupado. Cierra la otra instancia o cambia PORT.` : error.message); process.exitCode = 1; });

// Una sola consulta a SENAMHI cada 15 minutos, sin importar cuántas personas visiten la página.
async function refreshAll() {
  await Promise.allSettled([official.refresh(), rivers.refresh()]);
  live = null;
  if (dist) await writeDataFiles(dist, { ...liveData().raw, ...districtFiles }).catch(error => console.error('No se pudo actualizar la exportación: ' + error.message));
}
if (collect) { void refreshAll(); setInterval(refreshAll, REFRESH_MS).unref(); }
