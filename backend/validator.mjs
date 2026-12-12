// Validador de textos llanos antes de publicarlos o compartirlos.
// Portado de validateRewrite de AvisoAndino (MIT, © 2026 AlejandraCV01, https://github.com/adletgamer/AvisoAndino).
// Un texto pasa solo si nombra a SENAMHI, el nivel, el lugar y la fecha, y no trae cifras, enlaces ni frases
// tranquilizadoras que no estén en los datos. Si falla, quien lo llama publica la plantilla fija.
import { normalizedName } from '../shared/official-domain.mjs';

const NUMBER = /\d+(?:[.,]\d+)*/g;
const LINK = /https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|pe|info|io|ly|me)\b/i;
const FORBIDDEN = ['no hay peligro', 'sin peligro', 'fuera de peligro', 'no pasa nada', 'cancelado', 'cancelada', 'tranquilo', 'tranquila'];
const EMERGENCY = ['105', '106', '115', '116'];

const words = value => ' ' + normalizedName(value).replace(/[^A-Z0-9]+/g, ' ').trim() + ' ';
const list = value => (Array.isArray(value) ? value : [value]).filter(v => v != null && String(v).trim());
// «1.267» puede ser 1267 o 1,267 y «767,67» puede ser 767.67: se aceptan las dos lecturas.
function readings(token) {
  const digits = token.replace(/[.,]/g, ''), cut = Math.max(token.lastIndexOf('.'), token.lastIndexOf(','));
  const decimal = cut < 0 ? digits : token.slice(0, cut).replace(/[.,]/g, '') + '.' + token.slice(cut + 1);
  return [digits, decimal].map(n => n.replace(/^0+(?=\d)/, ''));
}
const numbersIn = value => String(value).match(NUMBER) || [];

// levels, places y dates aceptan un texto o una lista: basta con que aparezca una opción.
export function validateText(text, { levels, places, dates, numbers = [], urls = [], maxLength } = {}) {
  const body = String(text ?? '').trim();
  if (!body) return { ok: false, reason: 'empty' };
  if (maxLength && [...body].length > maxLength) return { ok: false, reason: 'too_long' };
  const plain = words(body);
  const mentions = need => { const options = list(need); return !options.length || options.some(o => plain.includes(words(o))); };
  if (!plain.includes(' SENAMHI ')) return { ok: false, reason: 'missing_senamhi' };
  if (!mentions(levels)) return { ok: false, reason: 'missing_level' };
  if (!mentions(places)) return { ok: false, reason: 'missing_place' };
  if (!mentions(dates)) return { ok: false, reason: 'missing_date' };
  let rest = body;
  for (const url of list(urls)) rest = rest.split(String(url)).join(' ');
  if (LINK.test(rest)) return { ok: false, reason: 'contains_url' };
  if (FORBIDDEN.some(phrase => plain.includes(words(phrase)))) return { ok: false, reason: 'forbidden_phrase' };
  const allowed = new Set([...EMERGENCY, ...[...list(levels), ...list(places), ...list(dates), ...list(numbers)].flatMap(numbersIn).flatMap(readings)]);
  if (numbersIn(rest).some(token => !readings(token).some(r => allowed.has(r)))) return { ok: false, reason: 'invented_number' };
  return { ok: true };
}

// Texto libre del asistente: sin enlaces, sin frases tranquilizadoras y sin cifras que no estén en los datos que se le dieron.
export function validateFree(text, { sources = [], maxLength } = {}) {
  const body = String(text ?? '').trim();
  if (!body) return { ok: false, reason: 'empty' };
  if (maxLength && [...body].length > maxLength) return { ok: false, reason: 'too_long' };
  if (LINK.test(body)) return { ok: false, reason: 'contains_url' };
  const plain = words(body);
  if (FORBIDDEN.some(phrase => plain.includes(words(phrase)))) return { ok: false, reason: 'forbidden_phrase' };
  const allowed = new Set([...EMERGENCY, ...sources.flatMap(numbersIn).flatMap(readings)]);
  if (numbersIn(body).some(token => !readings(token).some(r => allowed.has(r)))) return { ok: false, reason: 'invented_number' };
  return { ok: true };
}
