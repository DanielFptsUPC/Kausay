// POST /api/registro: guarda el pedido de avisos al celular (nombre, distrito, celular).
// Se escribe una línea por persona en data/registros.jsonl; no se publica ni se sirve por HTTP.
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { reply } from './verifier-server.mjs';

const MAX_BODY = 8 * 1024, PER_MINUTE = 6;
const NAME = /^[\p{L}\p{M}' .\-]{2,80}$/u;
const PHONE = /^\d{6,15}$/;
const UBIGEO = /^\d{6}$/;
const fail = (message, code = 400) => Object.assign(Error(message), { code });
const digits = value => String(value ?? '').replace(/\D+/g, '');

export function parseRegistro(body, districts) {
  const nombre = typeof body?.nombre === 'string' ? body.nombre.trim().replace(/\s+/g, ' ') : '';
  const provincia = typeof body?.provincia === 'string' ? body.provincia.trim() : '';
  const distrito = typeof body?.distrito === 'string' ? body.distrito.trim() : '';
  const ubigeo = typeof body?.ubigeo === 'string' ? body.ubigeo.trim() : '';
  const celular = digits(body?.celular);
  if (!NAME.test(nombre)) throw fail('Escribe tu nombre.');
  if (!UBIGEO.test(ubigeo)) throw fail('Elige un distrito.');
  const place = districts.find(d => d.id === ubigeo);
  if (!place) throw fail('El distrito no está en la lista.');
  if (place.province !== provincia || place.name !== distrito) throw fail('Provincia y distrito no coinciden.');
  if (!PHONE.test(celular)) throw fail('Escribe un celular válido.');
  return { nombre, provincia: place.province, distrito: place.name, departamento: place.department, ubigeo, celular };
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw fail('Solicitud demasiado grande.', 413);
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw fail('Solicitud inválida.'); }
}

export function createRegistroHandler({ dataDir, districts, now = () => Date.now(), log = console.error }) {
  const visits = new Map();
  const file = path.join(dataDir, 'registros.jsonl');
  return async function handleRegistro(req, res) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Método no permitido.' });
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const minute = Math.floor(now() / 60e3), seen = visits.get(ip), count = seen?.minute === minute ? seen.count + 1 : 1;
    if (visits.size > 10000) visits.clear();
    visits.set(ip, { minute, count });
    if (count > PER_MINUTE) return reply(res, 429, { error: 'Demasiadas consultas. Intenta en un minuto.' });
    try {
      const entry = { ...parseRegistro(await readJson(req), districts), registradoEn: new Date(now()).toISOString() };
      await mkdir(dataDir, { recursive: true });
      await appendFile(file, JSON.stringify(entry) + '\n', 'utf8');
      reply(res, 200, { ok: true });
    } catch (error) {
      if (error.code) return reply(res, error.code, { error: error.message });
      log(error);
      reply(res, 503, { error: 'No se pudo guardar el registro.' });
    }
  };
}
