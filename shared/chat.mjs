// Respuestas del asistente a partir de la edición publicada (avisos, ríos, próximas 2 horas).
// Sin dependencias de Node y sin modelo de lenguaje: las usa el servidor para armar el contexto y como respaldo,
// y el navegador para contestar sin conexión con los últimos datos guardados.
// La conversación importa: «¿y mañana?» o «¿y los ríos?» heredan el distrito y el tema anteriores, y una respuesta
// idéntica a la anterior no se repite. Todo lo que no tenga que ver con el Fenómeno El Niño recibe el aviso de alcance.
import { districtOutlook, levelLabel, dayName, hourRange, nearestStations, riverLine, districtNowcast, isOutdated, normalizedName } from './official-domain.mjs';
import { affectedReport } from './report.mjs';

export const EMERGENCY_CONTACTS = [
  { number: '115', name: 'Defensa Civil' },
  { number: '116', name: 'Bomberos' },
  { number: '106', name: 'SAMU' },
  { number: '105', name: 'Policía' }
];
const DEFAULT_DISTRICT = '200101';
export const GREETING = 'Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?';
const GREETING_AGAIN = 'Aquí sigo. ¿Qué necesitas saber?';
export const NOT_UNDERSTOOD = 'No te entiendo tu pregunta, recuerda nosotros respondemos a preguntas relacionadas al Fenómeno del Niño. En el Norte del Perú.\n\n¿Qué necesitas saber el día de hoy?';
const ASK_WHAT = '¿Qué necesitas saber el día de hoy?';
// Botones que acompañan al saludo y al «no te entendí»; los tres últimos se contestan con los datos, sin modelo.
export const OPTIONS = ['Revisar un mensaje', 'Pronóstico de hoy', 'Estado de los ríos', 'Zona más afectada', 'Teléfonos de emergencia'];
// Lo que no se entiende y lo que no tiene que ver con el Fenómeno El Niño reciben la misma respuesta, con el menú.
export const OFF_TOPIC = NOT_UNDERSTOOD;
const oneLine = text => String(text ?? '').replace(/\s+/g, ' ').trim();
// Compara sin fijarse en saltos de línea: el modelo puede reescribir los espacios.
export const offersOptions = text => [GREETING, GREETING_AGAIN, NOT_UNDERSTOOD, ASK_WHAT].some(known => oneLine(known) === oneLine(text));
const THANKS_REPLY = 'Con gusto. ¿Qué más necesitas saber?';
const THANKS_AGAIN = 'Para eso estoy. Dime otro distrito o pregúntame por los ríos.';
const BYE_REPLY = 'Hasta luego. Cuídate y mantente informado.';
const BYE_AGAIN = 'Aquí estaré si me necesitas.';
const NO_REPLY = 'Está bien. Aquí estaré si necesitas algo más.';
const ASK_DISTRICT = 'Dime el distrito, por ejemplo Sullana, Tumbes o Castilla.';
const ABOUT_REPLY = 'Soy el asistente de Kawsay. Respondo sobre el Fenómeno El Niño en Piura y Tumbes: la lluvia de hoy o mañana, el estado de los ríos, qué recomienda SENAMHI y los teléfonos de emergencia. También reviso mensajes que circulan. Por ejemplo: «lluvia en Sullana mañana».';
const GREETINGS = /^(?: (?:HOLA|HOLI|HEY|SALUDOS|BUENAS(?: TARDES| NOCHES)?|BUENOS DIAS|BUEN DIA|QUE TAL|COMO ESTAS?|COMO TE VA|KAWSAY|KAUSAY))+ $/;
const THANKS = /^(?: (?:GRACIAS|MUCHAS|MUCHISIMAS|MUCHO|OK|OKEY|OKAY|LISTO|VALE|PERFECTO|ENTENDIDO|EXCELENTE|GENIAL|BUENO|DALE|BIEN|MUY))+ $/;
const BYE = /^(?: (?:ADIOS|CHAO|CHAU|BYE|HASTA LUEGO|HASTA PRONTO|NOS VEMOS))+ $/;
const NO = /^(?: (?:NO|NADA|MAS|GRACIAS|ASI ESTA BIEN|ESO ES TODO|YA ESTA))+ $/;
const YES = /^(?: (?:SI|CLARO|POR FAVOR|QUIERO|QUIERO SABER|DIME|CUENTAME|ADELANTE|DALE|OK|OKEY|VALE|SI POR FAVOR))+ $/;
const ABOUT = /^ (?:QUIEN ERES|QUE ERES|COMO TE LLAMAS|QUE PUEDES HACER|QUE HACES|PARA QUE SIRVES|COMO FUNCIONAS|QUE PUEDO PREGUNTAR|QUE PUEDO HACER|OPCIONES|MENU|AYUDA)(?: TU| AQUI)? $/;
const RAIN_WORDS = / (LLUVIA|LLUVIAS|LLOV|LLUEV|PRONOSTIC|CLIMA|TIEMPO|AVISO|SENAMHI|HOY|MANANA|AHORA|NIVEL|PRECIPITACION|NINO|GARUA|TORMENTA|CHUBASCO|TRUENO)/;
const ADVICE_WORDS = / (QUE HAGO|QUE DEBO|QUE DEBERIA|RECOMEND|PRECAUCION|CONSEJO|PUEDO SALIR|DEBO SALIR|PUEDO VIAJAR|ES SEGURO|PELIGRO|PELIGROSO|CUIDADO)/;
const STATUS = /^(?:Datos de SENAMHI consultados|Ojo: la última consulta|Todavía no tengo una consulta)/;

const when = value => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value));
const upper = value => value.charAt(0).toUpperCase() + value.slice(1);
const plain = value => ' ' + normalizedName(value).replace(/[^A-Z0-9]+/g, ' ').trim() + ' ';

// El distrito que nombra la pregunta; con el mismo nombre en varias provincias gana la capital provincial (ubigeo terminado en 01).
export function matchDistrict(text, districts) {
  const question = plain(text);
  const found = districts.filter(d => question.includes(plain(d.name)));
  if (!found.length) return null;
  const longest = Math.max(...found.map(d => d.name.length));
  const best = found.filter(d => d.name.length === longest);
  return best.find(d => d.id.endsWith('01')) || best[0];
}

// Un saludo solo, sin pregunta: «hola, ¿va a llover?» no cuenta.
export const isGreeting = text => GREETINGS.test(plain(text));
// Los botones de consulta: el servidor los contesta con los datos, no con el modelo.
export const isShortcut = text => OPTIONS.slice(1).some(label => plain(label) === plain(text));

// Preguntas que el asistente deja abiertas al final de una respuesta; si la persona dice «sí», se sabe a cuál.
const CLOSERS = [
  { question: '¿Quieres ver los ríos cerca?', then: 'ríos' },
  { question: '¿Te cuento cómo será mañana?', then: 'mañana' },
  { question: '¿Quieres ver hoy?', then: 'hoy' },
  { question: '¿Te digo qué recomienda SENAMHI?', then: 'qué hago' },
  { question: '¿Quieres saber la lluvia de hoy?', then: 'hoy' },
  { question: '¿Quieres consultar otro distrito?', then: null },
  { question: '¿Necesitas algo más?', then: null }
];
const CLOSER_BY_TOPIC = {
  lluvia: ['¿Quieres ver los ríos cerca?', '¿Te digo qué recomienda SENAMHI?', '¿Quieres consultar otro distrito?'],
  rios: ['¿Quieres saber la lluvia de hoy?', '¿Quieres consultar otro distrito?'],
  consejo: ['¿Quieres ver los ríos cerca?', '¿Quieres consultar otro distrito?'],
  emergencia: ['¿Necesitas algo más?']
};

const turns = history => (Array.isArray(history) ? history : []).filter(t => t && typeof t.text === 'string');
const lastBotText = history => [...turns(history)].reverse().find(t => t.role === 'bot')?.text ?? '';
const pendingCloser = history => CLOSERS.find(c => lastBotText(history).trim().endsWith(c.question)) ?? null;
// Lo que importa de una respuesta para saber si se repite: sin la hora de la consulta ni la pregunta final.
const core = text => String(text).split('\n').map(l => l.trim()).filter(l => l && !STATUS.test(l) && !CLOSERS.some(c => c.question === l)).join('\n');

// Charla que no necesita datos: saludo, gracias, despedida, quién eres. Se contesta al instante, con o sin conexión,
// y nunca con la misma frase dos veces seguidas.
export function smallTalk(text, history = []) {
  const t = plain(text), last = lastBotText(history);
  const pick = (...options) => options.find(o => o !== last) ?? options.at(-1);
  if (GREETINGS.test(t)) return pick(GREETING, GREETING_AGAIN);
  if (pendingCloser(history)) return null; // «sí», «no» y «dale» responden a la pregunta pendiente
  if (YES.test(t) && !THANKS.test(t)) return NOT_UNDERSTOOD; // un «sí» sin pregunta pendiente no dice nada
  if (THANKS.test(t)) return pick(THANKS_REPLY, THANKS_AGAIN);
  if (BYE.test(t)) return pick(BYE_REPLY, BYE_AGAIN);
  if (ABOUT.test(t)) return ABOUT_REPLY;
  return null;
}

// «Sí» o «no» a una pregunta que el asistente dejó abierta.
export function isFollowUp(text, history = []) {
  const t = plain(text);
  return Boolean(pendingCloser(history)) && (YES.test(t) || NO.test(t));
}

// «¿Cuál es el distrito más afectado?», «reporte de las lluvias», «hasta la fecha»: balance de daños de la temporada.
const REPORT = / (?:(?:MAS|MAYOR|MAYORES|PEOR|PEORES) (?:AFECTAD|AFECTACION|DANO|DANOS|GOLPEAD|CASTIGAD|DAMNIFICAD)|(?:REPORTE|RESUMEN|BALANCE|INFORME|NOTICIA|NOTICIAS|PANORAMA) |HASTA LA FECHA|HASTA AHORA|EN LO QUE VA|(?:CUANTOS|CUANTAS) (?:DAMNIFICAD|AFECTAD|FALLECID|CASOS DE DENGUE|PERSONAS)|(?:PISTAS|CARRETERAS|VIAS|CALLES) (?:MALOGRAD|DANAD|INUNDAD|DESTRUID|AFECTAD)|CASOS DE DENGUE)/;

const topicOf = text => {
  const t = plain(text);
  if (/ (ES CIERTO|ES VERDAD|ES FALSO|ES FALSA|SERA CIERTO|SERA VERDAD|ES REAL|CIRCULA|ME LLEGO|ME MANDARON|REENVI|CADENA|RUMOR|DICEN QUE|VERIFIC)/.test(t)) return 'verificar';
  if (REPORT.test(t)) return 'reporte';
  if (/ (RIO|RIOS|CAUDAL|CRECIDA|DESBORD|ESTACION|ESTACIONES|HUAICO|INUNDA)/.test(t)) return 'rios';
  if (/ (EMERGENCIA|TELEFONO|NUMERO|NUMEROS|LLAMAR|LLAMO|DEFENSA CIVIL|BOMBERO|BOMBEROS|SAMU|POLICIA)/.test(t)) return 'emergencia';
  if (ADVICE_WORDS.test(t)) return 'consejo';
  if (RAIN_WORDS.test(t)) return 'lluvia';
  return null;
};

// Qué quiere saber la persona. Cualquier duda sobre un mensaje que circula se revisa contra los datos oficiales.
export const intentOf = text => topicOf(text) ?? 'lluvia';

// «Hoy», «mañana» o los dos días.
function periodOf(text) {
  const t = plain(text);
  const tomorrow = / MANANA /.test(t), today = / (HOY|AHORA|ACTUALMENTE) /.test(t);
  return tomorrow === today ? null : tomorrow ? 'tomorrow' : 'today';
}

// El distrito y el tema de lo último que se habló, para entender «¿y mañana?» o «¿y en Sullana?».
function contextDistrict(history, districts) {
  for (const turn of [...turns(history)].reverse()) {
    const head = turn.text.split('\n')[0];
    const mentioned = turn.role === 'bot' ? (/^\S.* \(.+, .+\)$/.test(head) ? matchDistrict(head, districts) : null) : matchDistrict(turn.text, districts);
    if (mentioned) return mentioned;
  }
  return null;
}
function contextTopic(history) {
  for (const turn of [...turns(history)].reverse()) {
    if (turn.role !== 'user') continue;
    const topic = topicOf(turn.text);
    if (topic && topic !== 'verificar') return topic;
  }
  return null;
}

function statusLine(avisos, now) {
  if (!avisos?.lastSuccessAt) return 'Todavía no tengo una consulta completa a SENAMHI.';
  return isOutdated(avisos, now)
    ? 'Ojo: la última consulta a SENAMHI fue el ' + when(avisos.lastSuccessAt) + ' y puede estar desactualizada.'
    : 'Datos de SENAMHI consultados el ' + when(avisos.lastSuccessAt) + '.';
}

const PERIODS = { today: 'Hoy', tomorrow: 'Mañana' };

function rainLines({ district, edition, now, period }) {
  const avisos = edition?.avisos ?? { items: [] };
  if (!avisos.lastSuccessAt) return ['No tengo datos de lluvia de SENAMHI para ' + district.name + ' en este momento.'];
  const old = isOutdated(avisos, now);
  const lines = [], found = [];
  for (const key of period ? [period] : ['today', 'tomorrow']) {
    const o = districtOutlook(avisos.items, district, { period: key, now });
    const level = levelLabel(o, old).toLowerCase();
    lines.push(PERIODS[key] + ' ' + dayName(o.date) + ': ' + (o.level ? 'lluvia ' + level + ' (aviso ' + [...new Set(o.warnings.map(w => w.number))].join(', ') + ', ' + hourRange(o.start, o.end) + ')' : level === 'sin aviso' ? 'sin aviso de lluvia' : level) + '.');
    found.push(o);
  }
  const advice = found.find(o => o.level && o.advice)?.advice;
  if (advice) lines.push('Recomendación oficial: ' + advice);
  const soon = period === 'tomorrow' ? null : districtNowcast(edition?.ahora, district.id, now);
  if (soon) lines.push('Próximas 2 horas: lluvia ' + soon.name.toLowerCase() + (soon.advice ? '. ' + soon.advice : '') + '.');
  return lines;
}

// «¿Qué hago?»: solo la recomendación oficial del día, sin repetir todo el pronóstico.
function adviceLines({ district, edition, now, period }) {
  const avisos = edition?.avisos ?? { items: [] };
  if (!avisos.lastSuccessAt) return ['No tengo datos de lluvia de SENAMHI para ' + district.name + ' en este momento.'];
  const key = period ?? 'today', o = districtOutlook(avisos.items, district, { period: key, now });
  if (!o.level) return [isOutdated(avisos, now) ? 'No tengo datos recientes para recomendarte algo en ' + district.name + '.' : 'No hay aviso de lluvia de SENAMHI para ' + district.name + ' ' + PERIODS[key].toLowerCase() + '.'];
  return ['Recomendación oficial para ' + PERIODS[key].toLowerCase() + ' (lluvia ' + levelLabel(o).toLowerCase() + '):', o.advice || 'Sigue las indicaciones de las autoridades.'];
}

function riverLines({ district, edition, now }) {
  const near = nearestStations(edition?.rios?.stations ?? [], district, 3);
  return near.length ? ['Ríos cerca de ' + district.name + ':', ...near.map(s => '• ' + riverLine(s, now) + ' · ' + s.km + ' km')] : ['No tengo datos de ríos cerca de ' + district.name + '.'];
}

// Respuesta fija a partir de los datos: sirve de respaldo del modelo y es la única que funciona sin conexión.
// history = lo último que se habló, como [{ role: 'user' | 'bot', text }], sin el mensaje actual.
// background = antecedentes publicados (daños, dengue) para el reporte de afectación.
export function answerFromEdition({ text = '', districts, edition, districtId = null, now = Date.now(), history = [], background = null }) {
  const closer = pendingCloser(history);
  // «Sí» a una pregunta pendiente se convierte en lo que se ofreció; «no» cierra la charla.
  if (closer && isFollowUp(text, history)) {
    if (NO.test(plain(text)) && !YES.test(plain(text))) return { text: NO_REPLY, district: null, topic: 'saludo' };
    if (!closer.then) return { text: closer.question === '¿Necesitas algo más?' ? ASK_WHAT : ASK_DISTRICT, district: null, topic: 'saludo' };
    return answerFromEdition({ text: closer.then, districts, edition, districtId, now, history: history.slice(0, -1) });
  }
  const last = lastBotText(history);
  const talk = smallTalk(text, history);
  if (talk) return { text: talk, district: null, topic: 'saludo' };
  const named = matchDistrict(text, districts), explicit = topicOf(text);
  const district = named || contextDistrict(history, districts) || districts.find(d => d.id === districtId) || districts.find(d => d.id === DEFAULT_DISTRICT) || districts[0];
  if (!district) return { text: 'No tengo la lista de distritos en este momento.', district: null, topic: 'lluvia' };
  if (text && !named && !explicit) return { text: NOT_UNDERSTOOD, district: null, topic: 'otro' };
  if (explicit === 'reporte') {
    // «¿Cuál es el más afectado?» no es sobre un distrito en particular; «¿y Sullana?» sí.
    const superlative = / (MAS|MAYOR|MAYORES|PEOR|PEORES) /.test(plain(text));
    const report = affectedReport({ history: background, districts, edition, focus: superlative ? null : named, now });
    return report
      ? { text: report.text, headline: report.headline, district: named ? { id: named.id, name: named.name } : null, topic: 'reporte' }
      : { text: 'Todavía no tengo el balance de daños por lluvias. Conéctate a internet y vuelve a preguntar.', district: null, topic: 'reporte' };
  }
  const topic = explicit ?? contextTopic(history) ?? 'lluvia', period = periodOf(text);
  const head = upper(district.name) + ' (' + district.province + ', ' + district.department + ')';
  const body = topic === 'emergencia'
    ? ['En una emergencia, llama:', ...EMERGENCY_CONTACTS.map(c => '• ' + c.number + ' · ' + c.name)]
    : [head, ...(topic === 'rios' ? riverLines({ district, edition, now }) : topic === 'consejo' ? adviceLines({ district, edition, now, period }) : rainLines({ district, edition, now, period }))];
  const answer = { district: { id: district.id, name: district.name }, topic };
  // La misma información dos veces seguidas no sirve: se dice que no cambió y se ofrece otra cosa.
  if (core(last) === core(body.join('\n'))) {
    const used = CLOSERS.find(c => last.trim().endsWith(c.question))?.question;
    const offer = (CLOSER_BY_TOPIC[topic] ?? []).find(q => q !== used) ?? '¿Necesitas algo más?';
    return { ...answer, text: (topic === 'emergencia' ? 'Son los mismos teléfonos de hace un momento.' : 'Sin cambios para ' + district.name + ' desde mi última respuesta.') + '\n\n' + offer };
  }
  if (topic !== 'emergencia') body.push('', statusLine(edition?.avisos, now));
  // Una pregunta para seguir, distinta de las que ya hice.
  const asked = turns(history).filter(t => t.role === 'bot').slice(-3).map(t => t.text.trim());
  const next = (CLOSER_BY_TOPIC[topic] ?? []).find(q => !asked.some(a => a.endsWith(q)));
  if (next) body.push('', next);
  return { ...answer, text: body.join('\n') };
}
