// Explicación llana de cada día de aviso. Gemini la redacta al armar la edición; validator.mjs la revisa y, si falla,
// queda la plantilla fija. Hay un texto por departamento y nivel: un resumen nunca mezcla distritos con niveles distintos.
// La página solo muestra el texto de Gemini que pasó el validador y coincide con el nivel del distrito, marcado como IA.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { atomicJson } from './fetch-json.mjs';
import { dayName, dayOpen, LEVELS, normalizedName } from '../shared/official-domain.mjs';
import { validateText } from './validator.mjs';
import { writeText } from './gemini.mjs';

export const MAX_EXPLANATION = 280;
const DEPARTMENTS = { 20: 'Piura', 24: 'Tumbes' };
export const STYLE = `Escribes para vecinos de Piura y Tumbes que leen en el celular: español sencillo, frases cortas, sin tecnicismos.
Máximo ${MAX_EXPLANATION} caracteres. Menciona a SENAMHI, el nivel, el lugar y el día tal como se te dan.
Usa solo cifras del texto oficial. Sin enlaces ni teléfonos. Nunca digas que no hay peligro. No inventes lugares ni horarios.`;

// Un grupo por departamento y nivel (2 a 4) del día. Sin polígonos, el nivel del día en cada departamento listado.
export function dayFacts(item, day) {
  const groups = new Map(), add = (place, level) => { if (place && level >= 2) groups.set(place + '|' + level, { place, level }); };
  if (day.districts) for (const [id, level] of Object.entries(day.districts)) add(DEPARTMENTS[id.slice(0, 2)], level);
  else {
    const listed = new Set((day.areas || []).map(a => normalizedName(a.name)));
    for (const place of Object.values(DEPARTMENTS)) if (listed.has(normalizedName(place))) add(place, day.maxLevel?.code || item.maxLevel?.code || 0);
  }
  return [...groups.values()].map(({ place, level }) => ({
    number: item.number, level, levelName: LEVELS[level].toLowerCase(), place,
    day: dayName(day.date), description: day.description || '', advice: item.legends?.find(l => l.code === level)?.advice || ''
  }));
}

export const templateText = f => ('SENAMHI, aviso ' + f.number + ': lluvia ' + f.levelName + ' el ' + f.day + ' en ' + f.place + '. ' + f.advice).trim();
const keyOf = (item, day, f) => createHash('sha256').update(JSON.stringify([item.id, day.date, f.level, f.place, f.description, f.advice])).digest('hex').slice(0, 16);

export async function explainDay(facts, { generate = writeText } = {}) {
  const fallback = reason => ({ metodo: 'plantilla', texto: templateText(facts), rechazo: reason });
  if (process.env.KAUSAY_IA === 'off') return fallback('apagado');
  let answer;
  try {
    answer = await generate({ system: STYLE, prompt: 'Nivel: lluvia ' + facts.levelName + '\nLugar: ' + facts.place + '\nDía: ' + facts.day + '\nTexto oficial: «' + facts.description + '»\nRecomendación oficial: «' + facts.advice + '»\nExplica qué significa para los vecinos y qué deben hacer.' });
  } catch { return fallback('sin_respuesta'); }
  const check = validateText(answer.text, { levels: facts.levelName, places: facts.place, dates: facts.day, numbers: [facts.number, facts.description], maxLength: MAX_EXPLANATION });
  return check.ok ? { metodo: 'gemini', texto: answer.text, modelo: answer.modelo } : fallback(check.reason);
}

export function createExplainer({ cachePath = null, generate } = {}) {
  let saved = null;
  const load = async () => saved ??= cachePath ? await readFile(cachePath, 'utf8').then(JSON.parse, () => ({})) : {};
  return {
    // Redacta solo los días nuevos o cambiados; un fallo de red se reintenta en la próxima edición.
    async update(official, now = Date.now()) {
      const cache = await load(), next = {};
      for (const item of official?.items || []) for (const day of (item.days || []).filter(d => dayOpen(d, now))) for (const facts of dayFacts(item, day)) {
        const key = keyOf(item, day, facts), old = cache[key];
        next[key] = old && old.rechazo !== 'sin_respuesta' ? old : { nivel: facts.level, lugar: facts.place, ...(await explainDay(facts, { generate })), generadoEn: new Date(now).toISOString() };
      }
      saved = next;
      if (cachePath) await atomicJson(cachePath, next);
    },
    // Copia del resumen de avisos con las explicaciones ya redactadas de cada día.
    apply(official) {
      if (!saved || !official?.items) return official;
      return { ...official, items: official.items.map(item => ({ ...item, days: (item.days || []).map(day => {
        const found = dayFacts(item, day).map(facts => saved[keyOf(item, day, facts)]).filter(Boolean);
        return found.length ? { ...day, explicaciones: found } : day;
      }) })) };
    }
  };
}
