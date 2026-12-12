// Puntos de acopio de CercaPerú, iniciativa ciudadana (cercaperu.com). El recolector baja su API pública y publica
// solo los acopios activos de Piura y Tumbes, con campos estructurados: sin coordinador, teléfono ni texto libre.
import { readFile } from 'node:fs/promises';
import { atomicJson } from './fetch-json.mjs';
import { limaDay, normalizedName } from '../shared/official-domain.mjs';

export const CERCAPERU_API = 'https://cercaperu.com/api/fichas';
const SOURCE = 'https://cercaperu.com';
const MAX_BYTES = 2_000_000, KEEP_MS = 24 * 3600e3;
const text = (v, max) => typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ').slice(0, max) : null;
const slug = v => normalizedName(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const open = (points, today) => (Array.isArray(points) ? points : []).filter(p => !p.hasta || p.hasta >= today);

// Cada ficha es información colaborativa externa: se valida campo por campo y se descarta lo que no cuadra.
export function collectionPoints(raw, districts, today) {
  const ours = new Map(districts.map(d => [d.id, d]));
  const points = (Array.isArray(raw?.fichas) ? raw.fichas : []).flatMap(f => {
    const where = f?.ubicacion, district = ours.get(where?.distId), point = f?.acopio;
    const id = /^[a-z0-9]{3,24}$/i.test(String(f?.id ?? '')) ? String(f.id) : null;
    const name = text(point?.nombrePunto, 80) || text(f?.titulo, 80);
    if (f?.tipo !== 'acopio' || f.estado !== 'activo' || !district || !point || !id || !name) return [];
    return [{
      id, distrito: district.id, nombre: name, verificado: f.verificadoPorCercaPeru === true,
      direccion: text(where.direccion, 140), referencia: text(where.referencia, 100), horario: text(point.horario, 60),
      recibe: (Array.isArray(point.recibe) ? point.recibe : []).map(r => text(r, 40)).filter(Boolean).slice(0, 12),
      hasta: /^\d{4}-\d{2}-\d{2}$/.test(point.hasta || '') ? point.hasta : null,
      actualizado: Number.isNaN(Date.parse(f.actualizadoEn)) ? null : new Date(f.actualizadoEn).toISOString(),
      enlace: SOURCE + '/ayuda/' + slug(district.department)
    }];
  });
  return open(points, today);
}

// Si CercaPerú no responde, se publica la consulta de las últimas 24 horas, sin los acopios vencidos; después, nada.
export async function fetchCollectionPoints({ districts, cachePath, fetchImpl = fetch, now = () => new Date() }) {
  const at = now(), today = limaDay(at);
  try {
    const response = await fetchImpl(CERCAPERU_API, { headers: { Accept: 'application/json', 'User-Agent': 'Kausay/4.1 (datos publicos)' }, signal: AbortSignal.timeout(25000) });
    if (!response.ok) throw Error('CercaPerú respondió HTTP ' + response.status + '.');
    const body = await response.text();
    if (body.length > MAX_BYTES) throw Error('Respuesta de CercaPerú demasiado grande.');
    const result = { estado: 'ok', consultadoEn: at.toISOString(), fuente: SOURCE, puntos: collectionPoints(JSON.parse(body), districts, today) };
    // La copia local solo sirve de respaldo: si no se puede guardar, la edición sale igual y lo dice.
    await atomicJson(cachePath, result).catch(error => { result.error = 'Copia local sin guardar: ' + error.message; });
    return result;
  } catch (error) {
    const saved = await readFile(cachePath, 'utf8').then(JSON.parse).catch(() => null); // copia ausente o dañada: no hay respaldo
    if (saved?.estado === 'ok' && at.getTime() - Date.parse(saved.consultadoEn) < KEEP_MS) return { ...saved, estado: 'copia', puntos: open(saved.puntos, today), error: error.message };
    return { estado: 'error', consultadoEn: null, fuente: SOURCE, puntos: [], error: error.message };
  }
}
