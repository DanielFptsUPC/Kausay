// POST /api/chat: el asistente de la página. Responde por texto o audio sobre lluvias y ríos de Piura y Tumbes.
// Antes de contestar pide una consulta fresca a SENAMHI (refresh). Gemini redacta solo con los datos del contexto y
// validator.mjs descarta lo que invente; si Gemini falla o no hay clave, contesta shared/chat.mjs con los mismos datos.
// Si el portal no trae la respuesta, Gemini la busca en internet y la sintetiza, con las páginas que consultó.
// Si la pregunta llegó por audio, o se pide leer una respuesta, Gemini también la dice en voz alta.
import { answerFromEdition, intentOf, isFollowUp, isShortcut, smallTalk, NOT_UNDERSTOOD, OFF_TOPIC, EMERGENCY_CONTACTS } from '../shared/chat.mjs';
import { districtOutlook, levelLabel, dayName, hourRange, nearestStations, riverLine, districtNowcast, isOutdated, LEVELS, limaDay } from '../shared/official-domain.mjs';
import { chatReply, searchWeb, speak, AUDIO_TYPES } from './gemini.mjs';
import { scrub, verifyMessage } from './verifier.mjs';
import { validateFree } from './validator.mjs';
import { reply } from './verifier-server.mjs';

const MAX_BODY = 3.5 * 1024 * 1024; // 60 s de audio WAV 16 kHz mono ocupan ~2,6 MB en base64
const MAX_AUDIO = 2.6 * 1024 * 1024, MAX_TEXT = 500, MAX_ANSWER = 700, PER_MINUTE = 12, LIVE_MS = 5 * 60e3;
const MAX_HISTORY = 6, MAX_TURN = 1200, PROMPT_TURN = 300, MAX_WEB = 900, MAX_SPOKEN = 600;
const fail = (message, code) => Object.assign(Error(message), { code });
const when = value => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value));

export const CHAT_SYSTEM = `Eres el asistente de Kawsay, una página para vecinos de Piura y Tumbes que consultan en el celular las lluvias y los ríos.
Flujo de la conversación:
1. Si la persona solo saluda, responde exactamente «Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?», con suficiente true. No des datos todavía.
2. Si saluda y pregunta a la vez, contesta la pregunta. Si solo pregunta, contesta eso y nada más; no repitas lo que ya dijiste en la CONVERSACIÓN PREVIA.
3. Si no se entiende qué quiere, responde exactamente «${NOT_UNDERSTOOD}», con suficiente true.
Responde solo con los DATOS que se te dan. Español sencillo, frases cortas, máximo 90 palabras, sin formato ni listas con símbolos.
Usa los niveles tal como figuran (Moderada, Fuerte, Extrema) y menciona a SENAMHI y la hora de la consulta cuando des un nivel.
Si el dato no está o está desactualizado, dilo. No inventes lugares, cifras ni horarios. Nunca digas que no hay peligro.
No des enlaces ni teléfonos, salvo 115, 116, 106 y 105 si piden ayuda. Si preguntan por algo que no tenga que ver con el Fenómeno El Niño (lluvias, ríos, inundaciones, huaicos, emergencias), responde exactamente: «${OFF_TOPIC}», con suficiente true y sin buscar en internet.
Si el audio no se entiende, pide que lo repitan.
Si hay CONVERSACIÓN PREVIA, úsala para entender preguntas cortas como «¿y mañana?» o «¿y en Sullana?».
Devuelve JSON:
- transcripcion: lo que dijo o escribió la persona.
- respuesta: tu respuesta.
- suficiente: true si los DATOS bastan para contestar, o si la pregunta no es de lluvias, ríos, inundaciones, huaicos, El Niño, salud o preparación ante emergencias en el Perú (en ese caso responde el aviso de alcance indicado arriba). false si es de esos temas pero los DATOS no traen la respuesta, por ejemplo qué es El Niño costero o qué hacer ante un huaico; entonces deja respuesta vacía.
- consulta: si suficiente es false, la pregunta completa y sin depender de la conversación, lista para buscar en internet; si no, vacía.`;

// Cuando el portal no tiene la respuesta, Gemini la busca en internet. Los avisos oficiales del portal prevalecen.
export const SEARCH_SYSTEM = `Eres el asistente de Kawsay, una página para vecinos de Piura y Tumbes que consultan en el celular las lluvias y los ríos.
Busca en internet y responde en español sencillo, máximo 90 palabras, sin formato, sin listas con símbolos y sin enlaces.
Empieza con «Según internet:» y nombra las instituciones o medios de donde sale la información.
Prefiere fuentes oficiales (SENAMHI, INDECI, ENFEN, ANA, Ministerio de Salud, gobiernos regionales) y medios reconocidos. Si las fuentes no coinciden o no son confiables, dilo.
Los DATOS DEL PORTAL son los avisos oficiales de ahora: si algo de internet los contradice, prevalecen los del portal.
No inventes cifras, lugares ni horarios. No des órdenes de evacuación. Si preguntan por algo que no tenga que ver con el Fenómeno El Niño y sus efectos (lluvias, ríos, inundaciones, huaicos, salud o preparación ante emergencias en el Perú), responde exactamente: «${OFF_TOPIC}» y no busques nada.`;

// Para completar el reporte de afectación: lo que medios y fuentes oficiales cuentan de lo que los datos del portal no traen.
export const REPORT_SEARCH_SYSTEM = `Eres el asistente de Kausay, una página para vecinos de Piura y Tumbes que consultan en el celular las lluvias y los ríos.
Busca en internet lo que han publicado medios reconocidos y fuentes oficiales (INDECI, COEN, SENAMHI, ANA, Ministerio de Salud, gobiernos regionales) sobre los efectos de las lluvias en Piura y Tumbes en lo que va del año: desborde de ríos, inundaciones, huaicos, pistas o carreteras dañadas o inundadas, dengue.
Escribe un solo párrafo con estilo de noticia, en español sencillo, máximo 80 palabras, sin formato, sin listas con símbolos y sin enlaces.
Empieza con «Según internet:» y nombra las instituciones o medios. No repitas las cifras del REPORTE DEL PORTAL: agrega lo que ese reporte no dice.
Si las fuentes no coinciden o no son confiables, dilo. No inventes cifras, lugares ni fechas. No des órdenes de evacuación. Si no encuentras nada confiable, responde solo «Sin información adicional».`;

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw fail('El audio es demasiado largo.', 413);
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw fail('Solicitud inválida.', 400); }
}

export function parseChat(body) {
  const text = typeof body?.texto === 'string' ? body.texto.slice(0, MAX_TEXT).trim() : '';
  const districtId = typeof body?.distrito === 'string' && /^\d{6}$/.test(body.distrito) ? body.distrito : null;
  let audio = null;
  if (body?.audio != null) {
    const { tipo, datos } = body.audio;
    if (!AUDIO_TYPES.includes(tipo) || typeof datos !== 'string' || datos.length > MAX_AUDIO || !/^[A-Za-z0-9+/]+={0,2}$/.test(datos)) throw fail('El audio no es válido.', 400);
    audio = { mimeType: tipo, data: datos };
  }
  // Lo último que se habló, para entender preguntas como «¿y mañana?».
  const history = (Array.isArray(body?.historial) ? body.historial : []).slice(-MAX_HISTORY)
    .filter(turn => ['user', 'bot'].includes(turn?.rol) && typeof turn.texto === 'string' && turn.texto.trim())
    .map(turn => ({ role: turn.rol, text: scrub(turn.texto.slice(0, MAX_TURN).trim()) }));
  const read = typeof body?.leer === 'string' ? body.leer.slice(0, MAX_SPOKEN).trim() : '';
  if (!text && !audio && !read) throw fail('Escribe o graba tu pregunta.', 400);
  return { text, audio, districtId, ...(body?.verificar === true && { check: true }), ...(history.length && { history }), ...(body?.voz === true && { voice: true }), ...(read && { read }) };
}

// ¿Es la misma respuesta que el asistente acaba de dar? Si el modelo la repite, se contesta con los datos fijos.
const squash = text => String(text ?? '').toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, ' ').trim();
const repeats = (answer, history) => {
  const last = history?.findLast(turn => turn.role === 'bot')?.text;
  return Boolean(last) && squash(answer) === squash(last);
};

const historyText = history => history?.length ? 'CONVERSACIÓN PREVIA:\n' + history.map(turn => (turn.role === 'user' ? 'Persona: ' : 'Asistente: ') + turn.text.slice(0, PROMPT_TURN)).join('\n') + '\n\n' : '';

// Lo que Gemini dice en voz alta: sin saltos de línea y, si es largo, hasta la última frase completa.
export function spokenText(text) {
  const flat = String(text).replace(/\s+/g, ' ').trim();
  if (flat.length <= MAX_SPOKEN) return flat;
  const cut = flat.slice(0, MAX_SPOKEN), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '));
  return end > MAX_SPOKEN / 2 ? cut.slice(0, end + 1) : cut;
}

// Lo que se muestra de una búsqueda en internet: sin formato ni enlaces, y sin pasar de MAX_WEB.
export function webAnswer(text) {
  const plain = String(text).replace(/https?:\/\/\S+/g, '').replace(/[*#_`>]+/g, '').replace(/\[(\d+)\]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (plain.length <= MAX_WEB) return plain;
  const cut = plain.slice(0, MAX_WEB), end = cut.lastIndexOf('. ');
  return end > MAX_WEB / 2 ? cut.slice(0, end + 1) : cut.trimEnd() + '…';
}

// Todo lo que Gemini puede usar para contestar: el distrito elegido en detalle y el resto por niveles.
export function chatContext({ edition, districts, districtId, now }) {
  const avisos = edition?.avisos ?? { items: [] }, old = isOutdated(avisos, now);
  const picked = districts.find(d => d.id === districtId) || districts.find(d => d.id === '200101') || districts[0];
  const lines = ['Hoy es ' + dayName(limaDay(now)) + ' (hora de Perú).',
    avisos.lastSuccessAt ? 'SENAMHI consultado el ' + when(avisos.lastSuccessAt) + (old ? ' (datos desactualizados).' : '.') : 'Todavía no hay una consulta completa a SENAMHI.'];
  if (picked) lines.push('Distrito elegido en la página: ' + picked.name + ' (' + picked.province + ', ' + picked.department + ').');
  for (const [label, period] of [['Hoy', 'today'], ['Mañana', 'tomorrow']]) {
    const outlooks = districts.map(district => ({ district, o: districtOutlook(avisos.items, district, { period, now }) }));
    const date = outlooks[0]?.o.date;
    lines.push('', label + (date ? ' ' + dayName(date) : '') + ' · avisos de lluvia por distrito:');
    for (const level of [4, 3, 2]) {
      const names = outlooks.filter(x => x.o.level === level).map(x => x.district.name + (x.o.exact ? '' : ' (hasta)') + ' [' + x.district.province + ']');
      if (names.length) lines.push(LEVELS[level] + ': ' + names.join(', '));
    }
    if (!outlooks.some(x => x.o.level)) lines.push(old ? 'Sin datos recientes.' : 'Ningún distrito tiene aviso de lluvia.');
    else lines.push(old ? 'Los demás: sin datos recientes.' : 'Los demás distritos: sin aviso.');
    const sample = outlooks.find(x => x.o.level);
    if (sample) lines.push('Horario: ' + hourRange(sample.o.start, sample.o.end) + '. Recomendación oficial: ' + sample.o.advice);
  }
  if (picked) {
    const soon = districtNowcast(edition?.ahora, picked.id, now);
    if (soon) lines.push('', 'Próximas 2 horas en ' + picked.name + ': lluvia ' + soon.name.toLowerCase() + '. ' + soon.advice);
    const near = nearestStations(edition?.rios?.stations ?? [], picked, 3);
    if (near.length) lines.push('', 'Ríos cerca de ' + picked.name + ':', ...near.map(s => riverLine(s, now) + ' (' + s.km + ' km)'));
  }
  lines.push('', 'Emergencias: ' + EMERGENCY_CONTACTS.map(c => c.number + ' ' + c.name).join(', ') + '.');
  return lines.join('\n');
}

// En el navegador se muestra si la respuesta salió de una consulta reciente a SENAMHI o de la última guardada.
const originOf = (edition, now) => {
  const at = edition?.avisos?.lastSuccessAt;
  return { origen: at && now - Date.parse(at) < LIVE_MS ? 'en_vivo' : 'guardado', actualizado: at ?? null };
};

export function createChatHandler({ loadEdition, refresh = async () => {}, ask = chatReply, search = searchWeb, say = speak, verify = verifyMessage, hasModel = () => Boolean(process.env.GEMINI_API_KEY) && process.env.KAUSAY_IA !== 'off', now = () => Date.now(), siteUrl = '', log = console.error }) {
  const visits = new Map();
  return async function handleChat(req, res) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Método no permitido.' });
    // shortcut: límite por IP en la memoria de cada instancia, igual que el verificador.
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const minute = Math.floor(now() / 60e3), seen = visits.get(ip), count = seen?.minute === minute ? seen.count + 1 : 1;
    if (visits.size > 10000) visits.clear();
    visits.set(ip, { minute, count });
    if (count > PER_MINUTE) return reply(res, 429, { error: 'Demasiadas consultas. Intenta en un minuto.' });
    let input;
    try { input = parseChat(await readJson(req)); } catch (error) { return reply(res, error.code || 400, { error: error.message }); }
    // «Escuchar» una respuesta ya escrita: solo la voz, sin consultar nada.
    if (input.read) {
      if (!hasModel()) return reply(res, 200, { sinAudio: true });
      try { return reply(res, 200, { audio: await say({ text: spokenText(input.read) }) }); }
      catch (error) { log('Voz: ' + error.message); return reply(res, 200, { sinAudio: true }); }
    }
    try {
      await refresh().catch(error => log('Consulta en vivo: ' + error.message));
      const { edition, districts, background = null } = await loadEdition(), time = now();
      const text = scrub(input.text);
      const meta = originOf(edition, time);
      const fixed = (question, extra = {}) => {
        const answer = answerFromEdition({ text: question, districts, edition, districtId: input.districtId, now: time, history: input.history, background });
        return { respuesta: answer.text, distrito: answer.district, ...(answer.headline && { titular: answer.headline }), ...extra };
      };
      // Balance de daños con los datos del portal; lo que no traen (desbordes recientes, pistas inundadas) se completa con internet.
      const report = async question => {
        const out = fixed(question);
        if (!hasModel()) return out;
        const more = await searchReport({ question, context: out.respuesta, search, log });
        return more ? { ...out, respuesta: out.respuesta + '\n\n' + more.respuesta, fuentes: more.fuentes, modelo: more.modelo } : out;
      };
      if (input.audio && !hasModel()) return reply(res, 200, { respuesta: 'Ahora no puedo escuchar audios. Escribe tu pregunta.', ...meta, sinAudio: true });
      let out;
      // «Revisar un mensaje» en la página: se contrasta siempre, sin adivinar la intención.
      if (input.check && !input.audio) {
        if (hasModel()) {
          const checked = await verify({ text, edition, districts, now: time, siteUrl });
          out = { respuesta: checked.message, veredicto: checked.verdict, modelo: checked.model ?? null };
        } else out = fixed(text, { respuesta: 'Ahora no puedo revisar mensajes. Estos son los datos oficiales:\n\n' + fixed(text).respuesta });
      }
      if (!out && !input.audio && intentOf(text) === 'verificar' && text.length >= 25 && hasModel()) {
        const checked = await verify({ text, edition, districts, now: time, siteUrl });
        if (checked.claims?.length) out = { respuesta: checked.message, veredicto: checked.verdict, modelo: checked.model ?? null };
      }
      // Saludo, gracias o despedida: se contesta al instante, sin consultar al modelo.
      if (!out && !input.audio && !input.check && background && intentOf(text) === 'reporte') out = await report(text);
      if (!out && !input.audio && !input.check && (smallTalk(text, input.history) || isFollowUp(text, input.history) || isShortcut(text))) out = fixed(text);
      if (!out && hasModel()) {
        const context = chatContext({ edition, districts, districtId: input.districtId, now: time });
        try {
          const previous = historyText(input.history);
          const model = await ask({ system: CHAT_SYSTEM, prompt: 'DATOS:\n' + context + '\n\n' + previous + 'Pregunta de la persona: ' + (input.audio ? '(está en el audio)' : '«' + text + '»'), audio: input.audio });
          const transcripcion = scrub(String(model.transcripcion ?? '')).slice(0, MAX_TEXT) || null;
          const heard = input.audio ? transcripcion ?? '' : text;
          const check = validateFree(model.respuesta, { sources: [context], maxLength: MAX_ANSWER });
          // Saludo, «sí/no» o un botón dicho por voz: se contesta con el mismo texto fijo que por escrito (saludo exacto y opciones).
          if (input.audio && transcripcion && (smallTalk(transcripcion, input.history) || isFollowUp(transcripcion, input.history) || isShortcut(transcripcion))) {
            out = { ...fixed(transcripcion), transcripcion, modelo: model.modelo };
          } else if (input.audio && transcripcion && background && intentOf(transcripcion) === 'reporte') {
            out = { ...await report(transcripcion), transcripcion };
            out.modelo ??= model.modelo;
          } else if (model.suficiente === false && heard) {
            // El portal no trae la respuesta: se busca en internet y se sintetiza.
            out = await searchInternet({ query: scrub(String(model.consulta || heard)).slice(0, MAX_TEXT), context, previous, search, log });
            out.transcripcion = input.audio ? transcripcion : null;
          } else if (check.ok && !repeats(model.respuesta, input.history)) out = { respuesta: String(model.respuesta).trim(), transcripcion: input.audio ? transcripcion : null, modelo: model.modelo, ...fixed(input.audio ? transcripcion ?? '' : text, { respuesta: String(model.respuesta).trim() }) };
          else {
            log('Asistente: respuesta descartada (' + (check.ok ? 'repite la anterior' : check.reason) + ').');
            // Con audio se contesta lo que Gemini entendió, pero con la respuesta fija.
            if (input.audio && transcripcion) out = { ...fixed(transcripcion), transcripcion };
          }
        } catch (error) { log('Asistente: ' + error.message); }
      }
      if (!out && input.audio) return reply(res, 200, { respuesta: 'No pude escuchar el audio. Intenta de nuevo o escribe tu pregunta.', ...meta, sinAudio: true });
      out ??= fixed(text);
      // Conversación por voz: quien habló por audio, o lo pidió, recibe también la respuesta en audio.
      if ((input.audio || input.voice) && hasModel() && out.respuesta) {
        try { out.audio = await say({ text: spokenText((out.titular ? out.titular + '. ' : '') + out.respuesta) }); } catch (error) { log('Voz: ' + error.message); }
      }
      reply(res, 200, { transcripcion: null, modelo: null, ...out, ...meta });
    } catch (error) {
      log(error);
      reply(res, 503, { error: 'El asistente no está disponible.' });
    }
  };
}

// El párrafo de internet que acompaña al reporte. Sin fuentes o sin nada nuevo no se agrega: el reporte del portal ya se sostiene solo.
async function searchReport({ question, context, search, log }) {
  try {
    const found = await search({ system: REPORT_SEARCH_SYSTEM, prompt: 'REPORTE DEL PORTAL:\n' + context + '\n\nPregunta de la persona: ' + question });
    const answer = webAnswer(found.text);
    if (!answer || !found.fuentes?.length || /^sin informaci[oó]n adicional/i.test(answer)) return null;
    return { respuesta: answer, fuentes: found.fuentes, modelo: found.modelo };
  } catch (error) {
    log('Asistente (reporte en internet): ' + error.message);
    return null;
  }
}

// Respuesta sintetizada de internet. Si la búsqueda falla o no encuentra fuentes, lo dice en vez de inventar.
async function searchInternet({ query, context, previous, search, log }) {
  const none = respuesta => ({ respuesta, distrito: null, modelo: null, fuente: 'internet', fuentes: [] });
  try {
    const found = await search({ system: SEARCH_SYSTEM, prompt: 'DATOS DEL PORTAL:\n' + context + '\n\n' + previous + 'Pregunta de la persona: ' + query });
    const answer = webAnswer(found.text);
    if (!answer || !found.fuentes?.length) return none('No encontré información confiable en internet sobre eso.');
    return { respuesta: answer, distrito: null, modelo: found.modelo, fuente: 'internet', fuentes: found.fuentes };
  } catch (error) {
    log('Asistente (internet): ' + error.message);
    return none('Ahora no puedo buscar en internet. Intenta de nuevo en unos minutos.');
  }
}
