// Verificador «¿Es cierto?». Gemini solo extrae las afirmaciones del mensaje; este código las compara con la última
// edición publicada y elige uno de cuatro veredictos fijos. Ningún modelo decide si algo es cierto.
import { normalizedName, districtOutlook, riverLevel, riverLine, isOutdated, limaDay, dayName, LEVELS } from '../shared/official-domain.mjs';
import { extractClaims, CLAIM_TYPES } from './gemini.mjs';

export const VERDICTS = { coincide: 'Coincide con SENAMHI', contradice: 'SENAMHI dice otra cosa', sin_respaldo: 'Ningún aviso de SENAMHI lo dice', no_verificable: 'No se pudo verificar' };
const UNITS = ['mm', 'm3/s', 'm'];
const WORST_FIRST = ['contradice', 'sin_respaldo', 'no_verificable'];
const MAX_TEXT = 2000, MAX_CLAIMS = 10;
const stamp = new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const result = (verdict, detail) => ({ verdict, detail });

// Claves comparables: sin tildes, mayúsculas, sin «río», «distrito»… ni espacios («Tambogrande» = «Tambo Grande»).
const key = value => normalizedName(value).replace(/\bPTE\b\.?/g, 'PUENTE')
  .replace(/^(?:(?:EL|LA) )?(?:DISTRITO|PROVINCIA|DEPARTAMENTO|REGION|CIUDAD|RIO|QUEBRADA|ESTACION)(?: DE| DEL)? /, '').replace(/[^A-Z0-9]/g, '');
const names = list => list.length > 3 ? list.slice(0, 3).join('; ') + ' y ' + (list.length - 3) + ' más' : list.join('; ');
const avisoNumbers = outlook => outlook.warnings.length ? ' (aviso ' + [...new Set(outlook.warnings.map(w => w.number))].join(', ') + ')' : '';
const attributed = claim => key(claim.fuente || '').includes('SENAMHI');
const fresh = (snapshot, now) => Boolean(snapshot?.lastSuccessAt) && !isOutdated(snapshot, now);

// Teléfonos, correos y DNI se borran antes de enviar nada a Gemini.
export const scrub = text => String(text ?? '')
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[correo]')
  .replace(/(?:\+?51[\s-]?)?\b9\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/g, '[teléfono]')
  .replace(/\b\d{8}\b/g, '[documento]');

// La salida de Gemini es una entrada externa: se valida campo por campo.
// «Castilla y Tambogrande» se separa en dos afirmaciones: un lugar que coincide no confirma al otro.
export function normalizeClaims(raw) {
  const text = (v, max = 80) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
  const perPlace = c => typeof c.lugar === 'string' && /,| y | e /.test(c.lugar) ? c.lugar.split(/,| y | e /).map(lugar => ({ ...c, lugar })) : [c];
  return (Array.isArray(raw?.afirmaciones) ? raw.afirmaciones : []).filter(c => CLAIM_TYPES.includes(c?.tipo)).flatMap(perPlace).slice(0, MAX_CLAIMS).map(c => ({
    tipo: c.tipo, texto: text(c.texto, 200) || '', lugar: text(c.lugar), rio: text(c.rio), estacion: text(c.estacion),
    cifra: Number.isFinite(c.cifra) && c.cifra >= 0 ? c.cifra : null,
    unidad: UNITS.includes(c.unidad) ? c.unidad : null,
    nivel: [0, 2, 3, 4].includes(c.nivel) ? c.nivel : null,
    fecha: /^\d{4}-\d{2}-\d{2}$/.test(c.fecha || '') && !Number.isNaN(Date.parse(c.fecha)) ? c.fecha : null,
    fuente: text(c.fuente)
  }));
}

// Distrito primero; si no, todos los distritos de la provincia o del departamento.
// «Piura por lluvias» se prueba también como «Piura por» y «Piura»: siempre coincidencia exacta.
export function resolvePlace(name, districts) {
  const words = normalizedName(name || '').split(/\s+/).filter(Boolean);
  for (let size = words.length; size > 0; size--) {
    const target = key(words.slice(0, size).join(' '));
    if (!target) continue;
    for (const [field, prefix] of [['name', ''], ['province', 'provincia de '], ['department', 'región ']]) {
      const hit = districts.filter(d => key(d[field]) === target);
      if (hit.length) return { label: prefix + hit[0][field], districts: hit };
    }
  }
  return null;
}

function rainScope(claim, { avisos, districts, now, today }) {
  const where = resolvePlace(claim.lugar, districts);
  if (!where) return { stop: result('no_verificable', 'No reconozco el lugar entre los distritos de Piura y Tumbes.') };
  const date = claim.fecha || today;
  if (date < today) return { stop: result('no_verificable', 'Kausay solo tiene los avisos vigentes, no los pasados.') };
  if (!fresh(avisos, now)) return { stop: result('no_verificable', 'No hay una consulta reciente a SENAMHI.') };
  return { where, date, day: dayName(date), looks: where.districts.map(d => ({ d, o: districtOutlook(avisos.items, d, { date, now }) })) };
}

function rainLevel(claim, ctx) {
  if (claim.nivel == null) return result('no_verificable', 'El mensaje no dice qué nivel de aviso.');
  const scope = rainScope(claim, ctx);
  if (scope.stop) return scope.stop;
  // Hay dos distritos llamados Salitral: con nombres repetidos se agrega la provincia.
  const repeated = new Set(scope.looks.map(x => x.d.name)).size < scope.looks.length;
  const show = x => x.d.name + (repeated ? ' (' + x.d.province + ')' : '') + ', ' + (x.o.exact ? '' : 'hasta ') + LEVELS[x.o.level].toLowerCase() + avisoNumbers(x.o);
  const top = Math.max(...scope.looks.map(x => x.o.level));
  // «No hay alerta» es el rumor más peligroso: coincide solo si ningún distrito del lugar tiene aviso.
  if (claim.nivel === 0) return top ? result('contradice', upper(scope.day) + ': ' + names(scope.looks.filter(x => x.o.level === top).map(show)) + '.') : result('coincide', 'Sin aviso de lluvia para ' + scope.where.label + ' el ' + scope.day + '.');
  const same = scope.looks.filter(x => x.o.exact && x.o.level === claim.nivel);
  if (same.length) return result('coincide', upper(scope.day) + ': ' + names(same.map(show)) + '.');
  if (!top) return result('sin_respaldo', 'Sin aviso de lluvia para ' + scope.where.label + ' el ' + scope.day + '.');
  const official = upper(scope.day) + ': ' + names(scope.looks.filter(x => x.o.level === top).map(show)) + '.';
  // Sin detalle por distrito solo se contradice un nivel mayor que el máximo de la provincia.
  return result(claim.nivel > top || scope.looks.every(x => x.o.exact) ? 'contradice' : 'no_verificable', official);
}

function rainAmount(claim, ctx) {
  if (claim.cifra == null || (claim.unidad && claim.unidad !== 'mm')) return result('no_verificable', 'El mensaje no dice cuánta lluvia en milímetros.');
  const scope = rainScope(claim, ctx);
  if (scope.stop) return scope.stop;
  const ids = new Set(scope.looks.flatMap(x => x.o.warnings.map(w => String(w.id))));
  const texts = ctx.avisos.items.filter(i => ids.has(String(i.id))).map(i => ({ number: i.number, text: (i.days || []).find(d => d.date === scope.date)?.description || '' }));
  if (!texts.length) return result('sin_respaldo', 'Ningún aviso de lluvia vigente para ' + scope.where.label + ' el ' + scope.day + '.');
  const max = Math.max(...texts.flatMap(t => [...t.text.matchAll(/(\d+(?:[.,]\d+)?)\s*mm/g)].map(m => Number(m[1].replace(',', '.')))));
  const quote = texts.map(t => 'Aviso ' + t.number + ': «' + t.text.slice(0, 240) + '»').join(' ');
  // El aviso da rangos por zona: una cifra dentro del rango no se puede confirmar para un distrito.
  if (Number.isFinite(max) && claim.cifra > max) return result('contradice', 'SENAMHI prevé como máximo ' + max + ' mm por día. ' + quote);
  return result('no_verificable', quote);
}

// Estaciones del río; si el mensaje nombra un punto donde SENAMHI no mide, se usan todas las del río (exact: false).
function riverStations(claim, rios) {
  const river = key(claim.rio || ''), name = key(claim.estacion || ''), all = rios?.stations || [];
  const inRiver = river ? all.filter(s => key(s.river) === river) : all;
  if (!name) return { stations: river ? inRiver : [], exact: true };
  const named = inRiver.filter(s => key(s.name).includes(name) || name.includes(key(s.name)));
  return named.length ? { stations: named, exact: true } : { stations: river ? inRiver : [], exact: false };
}

function riverScope(claim, { rios, now }) {
  if (!fresh(rios, now)) return { stop: result('no_verificable', 'No hay una consulta reciente a las estaciones de SENAMHI.') };
  const scope = riverStations(claim, rios);
  if (!scope.stations.length) return { stop: result(attributed(claim) ? 'sin_respaldo' : 'no_verificable', 'SENAMHI no tiene una estación de ese río en Piura y Tumbes.') };
  return scope;
}

function flow(claim, ctx) {
  if (claim.cifra == null) return result('no_verificable', 'El mensaje no da una cifra del río.');
  const scope = riverScope(claim, ctx);
  if (scope.stop) return scope.stop;
  const usable = scope.stations.filter(s => s.value != null && !s.stale && (!claim.unidad || s.unit === claim.unidad));
  if (!usable.length) return result('no_verificable', 'Sin medición reciente de SENAMHI en ese río.');
  if (claim.fecha && usable.every(s => limaDay(s.time) !== claim.fecha)) return result('no_verificable', 'Kausay solo tiene la última medición de SENAMHI.');
  const line = s => riverLine(s, ctx.now) + (s.time ? ' (' + stamp.format(new Date(s.time)) + ')' : '');
  // Caudal: ±5 %. Nivel: ±0,10 m. Solo se contradice una cifra fuera del rango de todas las estaciones del río.
  const margin = s => s.unit === 'm' ? 0.1 : Math.max(1, s.value * 0.05);
  const official = 'Última medición: ' + usable.map(line).join('; ') + '.';
  const hit = usable.find(s => Math.abs(claim.cifra - s.value) <= margin(s));
  if (hit && scope.exact) return result('coincide', line(hit) + '.');
  const outside = usable.every(s => claim.cifra > s.value + margin(s)) || usable.every(s => claim.cifra < s.value - margin(s));
  return result(claim.unidad && outside ? 'contradice' : 'no_verificable', (scope.exact ? '' : 'SENAMHI no mide en ese punto. ') + official);
}

function riverAlert(claim, ctx) {
  if (claim.nivel == null) return result('no_verificable', 'El mensaje no dice qué alerta.');
  const scope = riverScope(claim, ctx);
  if (scope.stop) return scope.stop;
  const level = s => riverLevel(s, ctx.now), line = s => riverLine(s, ctx.now);
  if (!scope.exact) return result('no_verificable', 'SENAMHI no mide en ese punto: ' + scope.stations.map(line).join('; ') + '.');
  const known = scope.stations.filter(s => !s.stale || level(s));
  if (!known.length) return result('no_verificable', 'Sin medición reciente de SENAMHI en ese río.');
  const top = Math.max(...known.map(level));
  if (claim.nivel === 0) return top ? result('contradice', known.filter(s => level(s) === top).map(line).join('; ') + '.') : result('coincide', known.map(line).join('; ') + '.');
  const hit = known.find(s => level(s) === claim.nivel);
  if (hit) return result('coincide', line(hit) + '.');
  if (!top) return result('sin_respaldo', 'Ninguna estación de ese río está en alerta: ' + known.map(line).join('; ') + '.');
  return result('contradice', known.filter(s => level(s) === top).map(line).join('; ') + '.');
}

const JUDGES = { aviso_lluvia: rainLevel, lluvia: rainAmount, caudal: flow, alerta_rio: riverAlert, otro: () => result('no_verificable', 'Kausay solo contrasta avisos de lluvia y ríos de SENAMHI.') };
const upper = v => v.charAt(0).toUpperCase() + v.slice(1);

// «Coincide» solo si coinciden todas las afirmaciones; si no, gana el veredicto más grave.
export function judgeClaims(claims, { edition, districts = [], now = Date.now() }) {
  const ctx = { avisos: edition?.avisos, rios: edition?.rios, districts, now, today: limaDay(now) };
  const judged = claims.map(c => { const found = JUDGES[c.tipo](c, ctx); return { ...c, ...found, label: VERDICTS[found.verdict] }; });
  const verdict = !judged.length ? 'no_verificable' : WORST_FIRST.find(v => judged.some(j => j.verdict === v)) || 'coincide';
  return { verdict, label: VERDICTS[verdict], claims: judged };
}

export function shareText({ label, claims = [], reason }, siteUrl = '') {
  return ['Kausay revisó este mensaje: ' + label + '.', ...(reason ? [reason] : []),
    ...claims.map(c => '• ' + (c.texto ? '«' + c.texto + '»: ' : '') + VERDICTS[c.verdict] + '. ' + c.detail),
    'Fuente: SENAMHI' + (siteUrl ? ' · ' + siteUrl : '')].join('\n');
}

export async function verifyMessage({ text = '', image = null, edition, districts, now = Date.now(), extract = extractClaims, siteUrl = '' }) {
  const clean = scrub(text).slice(0, MAX_TEXT).trim();
  const stop = (reason, extra = {}) => ({ verdict: 'no_verificable', label: VERDICTS.no_verificable, claims: [], reason, message: shareText({ label: VERDICTS.no_verificable, reason }, siteUrl), ...extra });
  if (!clean && !image) return stop('El mensaje está vacío.');
  if (process.env.KAUSAY_IA === 'off') return stop('El verificador está apagado.');
  let raw;
  try { raw = await extract({ text: clean, image, today: limaDay(now) }); }
  catch (error) { return stop('No pude leer el mensaje.', { error: error.message }); }
  const claims = normalizeClaims(raw), model = typeof raw?.modelo === 'string' ? raw.modelo : null;
  if (!claims.length) return stop('No encontré niveles de aviso, lluvias ni ríos para contrastar.', { model });
  const out = judgeClaims(claims, { edition, districts, now });
  return { ...out, model, message: shareText(out, siteUrl) };
}
