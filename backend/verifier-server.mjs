// Rutas POST /api/verificar y /api/chat (esta última en chat.mjs). La usa el servidor local y corre sola en Cloud Run detrás de Firebase Hosting:
//   KAUSAY_EDITION_URL=https://<sitio>/data/v1 GEMINI_API_KEY=… node verifier-server.mjs
import http from 'node:http';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyMessage } from './verifier.mjs';
import { IMAGE_TYPES } from './gemini.mjs';

const MAX_BODY = 6 * 1024 * 1024; // una captura de ~4 MB ocupa ~5,4 MB en base64
const MAX_TEXT = 2000, PER_MINUTE = 10, CACHE_MS = 10 * 60e3, CACHE_SIZE = 500;
const fail = (message, code) => Object.assign(Error(message), { code });

export const reply = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
};

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw fail('La captura es demasiado grande.', 413);
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw fail('Solicitud inválida.', 400); }
}

// Lo que llega del navegador se valida antes de tocar a Gemini.
export function parseRequest(body) {
  const text = typeof body?.texto === 'string' ? body.texto.slice(0, MAX_TEXT) : '';
  let image = null;
  if (body?.imagen != null) {
    const { tipo, datos } = body.imagen;
    if (!IMAGE_TYPES.includes(tipo) || typeof datos !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(datos)) throw fail('La captura debe ser JPG, PNG o WebP.', 400);
    image = { mimeType: tipo, data: datos };
  }
  if (!text.trim() && !image) throw fail('Pega un mensaje o sube una captura.', 400);
  return { text, image };
}

export function createVerifyHandler({ loadEdition, verify = verifyMessage, now = () => Date.now(), siteUrl = '', log = console.error }) {
  const cache = new Map(), visits = new Map();
  return async function handleVerify(req, res) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Método no permitido.' });
    // shortcut: límite por IP en la memoria de cada instancia; con varias instancias o abuso real, usar un almacén compartido.
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const minute = Math.floor(now() / 60e3), seen = visits.get(ip), count = seen?.minute === minute ? seen.count + 1 : 1;
    if (visits.size > 10000) visits.clear();
    visits.set(ip, { minute, count });
    if (count > PER_MINUTE) return reply(res, 429, { error: 'Demasiadas consultas. Intenta en un minuto.' });
    let input;
    try { input = parseRequest(await readJson(req)); } catch (error) { return reply(res, error.code || 400, { error: error.message }); }
    try {
      const { edition, districts } = await loadEdition();
      // El mismo rumor llega miles de veces: se responde desde la caché mientras no cambie la edición.
      const id = createHash('sha256').update(String(edition?.estado?.generatedAt) + '\n' + input.text + '\n' + (input.image?.data || '')).digest('hex');
      const hit = cache.get(id);
      if (hit && now() - hit.at < CACHE_MS) return reply(res, 200, hit.body);
      const { error, ...body } = await verify({ ...input, edition, districts, now: now(), siteUrl });
      if (error) log('Verificador: ' + error); // el detalle técnico queda en el registro, no en la respuesta
      else {
        cache.set(id, { at: now(), body });
        if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value);
      }
      reply(res, 200, body);
    } catch (error) {
      log(error);
      reply(res, 503, { error: 'El verificador no está disponible.' });
    }
  };
}

// En Cloud Run la edición se lee del sitio publicado; si falla la descarga, se sigue con la última copia.
export function editionFromSite(base, { ttl = 60e3, fetchImpl = fetch } = {}) {
  let saved = null;
  return async () => {
    if (saved && Date.now() - saved.at < ttl) return saved.value;
    const get = async name => {
      const response = await fetchImpl(base.replace(/\/$/, '') + '/' + name, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw Error(name + ': HTTP ' + response.status);
      return response.json();
    };
    try {
      // Los antecedentes solo alimentan el reporte de afectación: si no llegan, el resto del asistente funciona igual.
      const [edition, districts, background] = await Promise.all([get('edicion.json'), get('distritos.json'), get('antecedentes.json').catch(() => saved?.value.background ?? null)]);
      if (!Array.isArray(edition?.avisos?.items) || !Array.isArray(edition?.rios?.stations) || !Array.isArray(districts)) throw Error('Edición inválida.');
      saved = { at: Date.now(), value: { edition, districts, background } };
    } catch (error) {
      if (!saved) throw error;
      console.error('No se pudo renovar la edición: ' + error.message);
    }
    return saved.value;
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.loadEnvFile(); } catch { /* en Cloud Run las variables vienen del servicio */ }
  const base = process.env.KAUSAY_EDITION_URL;
  if (!base) { console.error('Define KAUSAY_EDITION_URL, por ejemplo https://kausay.web.app/data/v1'); process.exit(1); }
  const siteUrl = process.env.KAUSAY_URL || '', site = editionFromSite(base);
  const handle = createVerifyHandler({ loadEdition: site, siteUrl });
  // Desde aquí no se consulta a SENAMHI: el asistente contesta con la última edición publicada.
  const { createChatHandler } = await import('./chat.mjs');
  const chat = createChatHandler({ loadEdition: site, siteUrl });
  const port = Number(process.env.PORT || 8080);
  http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/verificar') return void handle(req, res);
    if (pathname === '/api/chat') return void chat(req, res);
    if (pathname === '/healthz') return reply(res, 200, { ok: true });
    reply(res, 404, { error: 'No se encontró esta ruta.' });
  }).listen(port, () => console.log('Verificador listo en el puerto ' + port));
}
