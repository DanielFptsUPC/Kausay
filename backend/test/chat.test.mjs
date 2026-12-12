import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { answerFromEdition, intentOf, isShortcut, matchDistrict, NOT_UNDERSTOOD, offersOptions, OPTIONS } from '../../shared/chat.mjs';
import { createChatHandler, chatContext, parseChat, spokenText, webAnswer } from '../chat.mjs';
import { EDITION, DISTRICTS, NOW, CHECKED } from './fixture-edition.mjs';

async function serve(options) {
  const handle = createChatHandler({ loadEdition: async () => ({ edition: EDITION, districts: DISTRICTS }), now: () => Date.parse(CHECKED) + 60e3, log: () => {}, hasModel: () => true, ...options });
  const server = http.createServer(handle);
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/chat';
  const post = body => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { server, url, post };
}

test('reconoce el distrito y la intención de la pregunta', () => {
  assert.equal(matchDistrict('¿Cuál es el pronóstico de Castilla hoy?', DISTRICTS).id, '200104');
  assert.equal(matchDistrict('va a llover en tumbes', DISTRICTS).id, '240101');
  assert.equal(matchDistrict('va a llover mañana', DISTRICTS), null);
  assert.equal(intentOf('cual es el pronostico de piura hoy'), 'lluvia');
  assert.equal(intentOf('¿cómo está el río Chira?'), 'rios');
  assert.equal(intentOf('teléfono de defensa civil'), 'emergencia');
  assert.equal(intentOf('Me llegó un mensaje, ¿es cierto?'), 'verificar');
});

test('responde el pronóstico de hoy con los datos de la edición', () => {
  const answer = answerFromEdition({ text: 'cual es el pronostico de piura hoy', districts: DISTRICTS, edition: EDITION, now: NOW });
  assert.equal(answer.district.id, '200101');
  assert.match(answer.text, /Hoy .*10 de diciembre: lluvia extrema \(aviso 506/);
  assert.doesNotMatch(answer.text, /Mañana/); // pidió hoy: no se le suma el resto
  assert.match(answer.text, /Sea extremadamente precavido/);
  assert.match(answer.text, /Datos de SENAMHI consultados el 10 dic/);
  const tomorrow = answerFromEdition({ text: 'y mañana en piura', districts: DISTRICTS, edition: EDITION, now: NOW });
  assert.match(tomorrow.text, /Mañana .*11 de diciembre: lluvia fuerte/);
});

const ask = (text, history = [], extra = {}) => answerFromEdition({ text, districts: DISTRICTS, edition: EDITION, now: NOW, history, ...extra });
const talk = (history, text, answer) => [...history, { role: 'user', text }, { role: 'bot', text: answer.text }];

test('recuerda el distrito y el tema de la conversación', () => {
  const first = ask('lluvia en piura hoy');
  const history = talk([], 'lluvia en piura hoy', first);
  const rivers = ask('y los ríos?', history);
  assert.equal(rivers.topic, 'rios');
  assert.equal(rivers.district.id, '200101');
  const other = ask('y en castilla?', talk(history, 'y los ríos?', rivers));
  assert.equal(other.district.id, '200104');
  assert.equal(other.topic, 'rios');
});

test('un «sí» o «no» responde a la pregunta del bot y no repite la información', () => {
  const first = ask('lluvia en piura hoy');
  const history = talk([], 'lluvia en piura hoy', first);
  assert.match(first.text, /\?$/);
  const yes = ask('sí', history);
  assert.notEqual(yes.text, first.text);
  assert.doesNotMatch(yes.text, /^Piura \(Piura, Piura\)\nHoy jueves/);
  const no = ask('no', history);
  assert.doesNotMatch(no.text, /aviso 506/);
  assert.notEqual(no.text, first.text);
});

test('si repiten la misma pregunta, no repite el mismo bloque ni los mismos mensajes', () => {
  const first = ask('lluvia en piura hoy');
  const history = talk([], 'lluvia en piura hoy', first);
  const again = ask('lluvia en piura hoy', history);
  assert.match(again.text, /Sin cambios/);
  assert.ok(again.text.length < first.text.length);
  const hello = ask('hola');
  const helloAgain = ask('hola', talk([], 'hola', hello));
  assert.notEqual(hello.text, helloAgain.text);
});

test('un saludo solo responde la frase exacta y ofrece los botones', () => {
  for (const text of ['hola', 'Hola, ¿cómo estás?', 'hola como estas', 'buenas tardes', 'Buenos días']) {
    const answer = ask(text);
    assert.equal(answer.text, 'Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?', text);
    assert.equal(offersOptions(answer.text), true);
  }
  assert.deepEqual(OPTIONS, ['Revisar un mensaje', 'Pronóstico de hoy', 'Estado de los ríos', 'Zona más afectada', 'Teléfonos de emergencia']);
  // Un segundo «hola» seguido no repite la misma frase.
  const first = ask('hola');
  const second = ask('hola', talk([], 'hola', first));
  assert.notEqual(second.text, first.text);
  assert.equal(offersOptions(second.text), true);
});

test('un saludo con pregunta contesta la pregunta, sin botones', () => {
  for (const text of ['hola, ¿va a llover?', 'buenas tardes, ¿cuál es el pronóstico de piura?']) {
    const answer = ask(text);
    assert.equal(answer.topic, 'lluvia', text);
    assert.match(answer.text, /lluvia extrema \(aviso 506/, text);
    assert.equal(offersOptions(answer.text), false);
  }
});

test('lo que no se entiende responde la frase exacta y ofrece los botones', () => {
  for (const text of ['asdf qwer', 'quién ganó el partido', 'sí', 'no']) {
    const answer = ask(text);
    assert.equal(answer.text, NOT_UNDERSTOOD, text);
    assert.match(answer.text, /^No te entiendo tu pregunta, recuerda nosotros respondemos a preguntas relacionadas al Fenómeno del Niño\.\s+En el Norte del Perú\.\s+¿Qué necesitas saber el día de hoy\?$/);
    assert.equal(offersOptions(answer.text), true);
  }
  assert.equal(ask('va a llover en piura').topic, 'lluvia');
});

test('los botones de consulta se contestan con los datos y solo una vez cada uno', () => {
  const today = ask('Pronóstico de hoy');
  assert.match(today.text, /^Piura \(Piura, Piura\)\nHoy .*lluvia extrema/);
  assert.doesNotMatch(today.text, /Mañana|Ríos cerca de/);
  const rivers = ask('Estado de los ríos', talk([], 'Pronóstico de hoy', today));
  assert.match(rivers.text, /Ríos cerca de Piura:/);
  assert.doesNotMatch(rivers.text, /lluvia extrema/);
  const phones = ask('Teléfonos de emergencia', talk([], 'Estado de los ríos', rivers));
  assert.match(phones.text, /115 · Defensa Civil/);
  const again = ask('Pronóstico de hoy', talk([], 'Pronóstico de hoy', today));
  assert.match(again.text, /Sin cambios/);
  for (const label of OPTIONS.slice(1)) assert.equal(isShortcut(label), true);
});

test('POST /api/chat: saludo, botones y no entendido funcionan sin clave de IA y sin internet', async () => {
  const { server, post } = await serve({ hasModel: () => false });
  try {
    assert.equal((await (await post({ texto: 'hola' })).json()).respuesta, 'Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?');
    assert.match((await (await post({ texto: 'hola, ¿va a llover?' })).json()).respuesta, /lluvia extrema/);
    assert.match((await (await post({ texto: 'Estado de los ríos' })).json()).respuesta, /Ríos cerca de Piura/);
    assert.equal((await (await post({ texto: 'xyz abc' })).json()).respuesta, NOT_UNDERSTOOD);
  } finally { server.close(); }
});

test('POST /api/chat: con una respuesta larga en el historial, repetir la pregunta o decir «sí» sigue la conversación', async () => {
  const { server, post } = await serve({ hasModel: () => false });
  try {
    const question = 'hola, ¿va a llover?';
    const first = (await (await post({ texto: question })).json()).respuesta;
    // Las respuestas reales pasan de 300 caracteres: el historial no puede cortarles la pregunta final.
    const long = parseChat({ texto: 'sí', historial: [{ rol: 'bot', texto: 'x'.repeat(900) + ' ¿Quieres ver los ríos cerca?' }] });
    assert.ok(long.history[0].text.endsWith('¿Quieres ver los ríos cerca?'));
    const history = [{ rol: 'user', texto: question }, { rol: 'bot', texto: first }];
    assert.match((await (await post({ texto: question, historial: history })).json()).respuesta, /^Sin cambios/);
    const yes = (await (await post({ texto: 'sí', historial: history })).json()).respuesta;
    assert.match(yes, /Ríos cerca de Piura/);
  } finally { server.close(); }
});

test('por voz: el saludo responde la frase exacta con su voz; el seguimiento «¿y mañana?» usa la conversación', async () => {
  const GREETING = 'Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?';
  const heard = { value: 'hola, ¿cómo estás?' };
  const prompts = [];
  const spoken = [];
  const { server, post } = await serve({
    ask: async input => { prompts.push(input.prompt); return { transcripcion: heard.value, respuesta: 'SENAMHI avisa lluvia fuerte mañana en Piura.', suficiente: true, modelo: 'prueba' }; },
    say: async ({ text }) => { spoken.push(text); return { tipo: 'audio/wav', datos: 'UklGRg==', modelo: 'voz' }; }
  });
  const wav = { audio: { tipo: 'audio/wav', datos: 'UklGRg==' } };
  try {
    const hello = await (await post(wav)).json();
    assert.equal(hello.respuesta, GREETING, 'Gemini no puede cambiar el saludo');
    assert.equal(hello.transcripcion, 'hola, ¿cómo estás?');
    assert.deepEqual(hello.audio, { tipo: 'audio/wav', datos: 'UklGRg==', modelo: 'voz' });
    assert.deepEqual(spoken, [GREETING]);
    assert.equal(offersOptions(hello.respuesta), true);

    heard.value = 'y mañana?';
    const history = [{ rol: 'user', texto: 'pronóstico de piura hoy' }, { rol: 'bot', texto: 'Piura (Piura, Piura)\nHoy jueves, 10 de diciembre: lluvia extrema.' }];
    const follow = await (await post({ ...wav, historial: history })).json();
    assert.match(follow.respuesta, /lluvia fuerte mañana en Piura/);
    assert.equal(follow.transcripcion, 'y mañana?');
    assert.match(prompts.at(-1), /CONVERSACIÓN PREVIA:\nPersona: pronóstico de piura hoy\nAsistente: Piura/);
    assert.ok(follow.audio);
  } finally { server.close(); }
});

test('por voz: un botón dicho en voz alta se contesta con los datos fijos', async () => {
  const { server, post } = await serve({ ask: async () => ({ transcripcion: 'estado de los ríos', respuesta: 'Texto del modelo.', suficiente: true, modelo: 'prueba' }), say: async () => ({ tipo: 'audio/wav', datos: 'UklGRg==' }) });
  try {
    const body = await (await post({ audio: { tipo: 'audio/wav', datos: 'UklGRg==' } })).json();
    assert.match(body.respuesta, /Ríos cerca de Piura/);
    assert.equal(body.transcripcion, 'estado de los ríos');
  } finally { server.close(); }
});

test('con IA: saludos y botones no llegan al modelo y una respuesta repetida se reemplaza por los datos', async () => {
  let calls = 0;
  const { server, post } = await serve({ ask: async () => { calls++; return { transcripcion: '', respuesta: 'Piura tiene lluvia extrema hoy según SENAMHI.', suficiente: true, modelo: 'prueba' }; } });
  try {
    await post({ texto: 'hola' });
    await post({ texto: 'Pronóstico de hoy' });
    assert.equal(calls, 0);
    const history = [{ rol: 'user', texto: 'va a llover?' }, { rol: 'bot', texto: 'Piura tiene lluvia extrema hoy según SENAMHI.' }];
    const body = await (await post({ texto: 'y ahora?', historial: history })).json();
    assert.equal(calls, 1);
    assert.doesNotMatch(body.respuesta, /^Piura tiene lluvia extrema hoy según SENAMHI\.$/);
  } finally { server.close(); }
});

test('sin pregunta de lugar usa el distrito elegido y avisa si los datos están desactualizados', () => {
  const old = { ...EDITION, avisos: { ...EDITION.avisos, stale: true } };
  const answer = answerFromEdition({ text: 'va a llover', districts: DISTRICTS, edition: old, districtId: '240101', now: NOW });
  assert.equal(answer.district.id, '240101');
  assert.match(answer.text, /sin datos recientes/i);
  assert.match(answer.text, /puede estar desactualizada/);
  assert.doesNotMatch(answer.text, /sin aviso de lluvia/);
});

test('responde ríos cercanos, emergencias y la falta de datos', () => {
  const rivers = answerFromEdition({ text: 'caudal del río en piura', districts: DISTRICTS, edition: EDITION, now: NOW });
  assert.equal(rivers.topic, 'rios');
  assert.match(rivers.text, /Río Piura/);
  assert.match(answerFromEdition({ text: 'teléfono de emergencia', districts: DISTRICTS, edition: EDITION, now: NOW }).text, /115 · Defensa Civil/);
  const empty = answerFromEdition({ text: 'lluvia en piura', districts: DISTRICTS, edition: { avisos: { status: 'never', items: [], lastSuccessAt: null } }, now: NOW });
  assert.match(empty.text, /No tengo datos de lluvia/);
});

test('el contexto de Gemini incluye niveles por distrito, ríos y emergencias', () => {
  const context = chatContext({ edition: EDITION, districts: DISTRICTS, districtId: '200101', now: NOW });
  assert.match(context, /Extrema: Piura \[Piura\]/);
  assert.match(context, /Fuerte: Castilla/);
  assert.match(context, /Río Piura/);
  assert.match(context, /115 Defensa Civil/);
});

test('parseChat valida texto, distrito y audio', () => {
  assert.deepEqual(parseChat({ texto: ' hola ', distrito: 'x' }), { text: 'hola', audio: null, districtId: null });
  assert.equal(parseChat({ texto: 'x', verificar: true }).check, true);
  assert.equal(parseChat({ audio: { tipo: 'audio/wav', datos: 'AAAA' }, distrito: '200101' }).audio.mimeType, 'audio/wav');
  assert.throws(() => parseChat({ texto: '  ' }), /Escribe o graba/);
  assert.throws(() => parseChat({ audio: { tipo: 'video/mp4', datos: 'AAAA' } }), /audio no es válido/);
  assert.throws(() => parseChat({ audio: { tipo: 'audio/wav', datos: 'no base64!' } }), /audio no es válido/);
});

test('POST /api/chat contesta con Gemini cuando la respuesta pasa el validador', async () => {
  let prompt = '';
  const { server, post } = await serve({ ask: async input => { prompt = input.prompt; return { transcripcion: 'pronóstico de piura', respuesta: 'SENAMHI avisa lluvia extrema hoy en Piura. Consulta de las 14:50.', modelo: 'prueba' }; } });
  try {
    const response = await post({ texto: 'cual es el pronostico de piura hoy', distrito: '200101' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.match(body.respuesta, /lluvia extrema hoy en Piura/);
    assert.equal(body.modelo, 'prueba');
    assert.equal(body.origen, 'en_vivo');
    assert.match(prompt, /Extrema: Piura/);
  } finally { server.close(); }
});

test('si Gemini inventa una cifra o falla, responde con los datos fijos', async () => {
  const invented = await serve({ ask: async () => ({ transcripcion: '', respuesta: 'Caerán 300 mm en Piura según SENAMHI.', modelo: 'prueba' }) });
  const failing = await serve({ ask: async () => { throw Error('HTTP 503'); } });
  try {
    for (const { post } of [invented, failing]) {
      const body = await (await post({ texto: 'pronóstico de piura' })).json();
      assert.match(body.respuesta, /lluvia extrema \(aviso 506/);
      assert.equal(body.modelo, null);
    }
  } finally { invented.server.close(); failing.server.close(); }
});

test('el audio se entrega a Gemini; si no se entiende o no hay modelo, lo dice', async () => {
  let audio = null;
  const heard = await serve({ ask: async input => { audio = input.audio; return { transcripcion: 'pronóstico de castilla', respuesta: 'Texto con 999 inventado según SENAMHI.', modelo: 'prueba' }; } });
  const mute = await serve({ hasModel: () => false });
  const down = await serve({ ask: async () => { throw Error('HTTP 503'); } });
  const wav = { audio: { tipo: 'audio/wav', datos: 'UklGRg==' } };
  try {
    const body = await (await heard.post({ ...wav, distrito: '200101' })).json();
    assert.deepEqual(audio, { mimeType: 'audio/wav', data: 'UklGRg==' });
    assert.equal(body.transcripcion, 'pronóstico de castilla');
    assert.equal(body.distrito.id, '200104'); // respuesta fija sobre lo que Gemini escuchó
    assert.match(body.respuesta, /Castilla/);
    assert.equal((await (await mute.post(wav)).json()).sinAudio, true);
    assert.equal((await (await down.post(wav)).json()).sinAudio, true);
  } finally { heard.server.close(); mute.server.close(); down.server.close(); }
});

test('pide una consulta fresca antes de responder y valida la entrada', async () => {
  let refreshed = 0;
  const { server, url, post } = await serve({ hasModel: () => false, refresh: async () => { refreshed++; } });
  try {
    const body = await (await post({ texto: 'lluvia en tumbes' })).json();
    assert.equal(refreshed, 1);
    assert.equal(body.distrito.id, '240101');
    assert.equal(body.origen, 'en_vivo');
    assert.equal((await post('{no es json')).status, 400);
    assert.equal((await post({ texto: '   ' })).status, 400);
    assert.equal((await post({ texto: 'x', audio: { tipo: 'audio/wav', datos: 'A'.repeat(4 * 1024 * 1024) } })).status, 413);
    assert.equal((await fetch(url)).status, 405);
  } finally { server.close(); }
});

test('una consulta a SENAMHI que falla no impide responder y marca la respuesta como guardada', async () => {
  const later = Date.parse('2026-12-10T20:00:00-05:00');
  const { server, post } = await serve({ hasModel: () => false, now: () => later, refresh: async () => { throw Error('sin red'); } });
  try {
    const body = await (await post({ texto: 'lluvia en piura' })).json();
    assert.equal(body.origen, 'guardado');
    assert.ok(body.actualizado);
  } finally { server.close(); }
});

test('«Revisar un mensaje» contrasta siempre con SENAMHI; sin modelo muestra los datos oficiales', async () => {
  let asked = null;
  const checking = await serve({ verify: async input => { asked = input.text; return { verdict: 'contradice', label: 'SENAMHI dice otra cosa', claims: [], message: 'Kausay revisó este mensaje: SENAMHI dice otra cosa.', model: 'prueba' }; } });
  const mute = await serve({ hasModel: () => false });
  try {
    const body = await (await checking.post({ texto: 'lluvia en tumbes', verificar: true })).json();
    assert.equal(asked, 'lluvia en tumbes');
    assert.equal(body.veredicto, 'contradice');
    assert.match(body.respuesta, /SENAMHI dice otra cosa/);
    const fallback = await (await mute.post({ texto: 'lluvia en tumbes', verificar: true })).json();
    assert.match(fallback.respuesta, /^Ahora no puedo revisar mensajes/);
    assert.match(fallback.respuesta, /Tumbes/);
  } finally { checking.server.close(); mute.server.close(); }
});

test('entiende la conversación previa y se la pasa a Gemini', async () => {
  let prompt = '';
  const { server, post } = await serve({ ask: async input => { prompt = input.prompt; return { transcripcion: '', respuesta: 'SENAMHI avisa lluvia fuerte mañana en Piura.', modelo: 'prueba' }; } });
  try {
    await post({ texto: 'y mañana?', distrito: '200101', historial: [{ rol: 'user', texto: 'pronóstico de piura hoy' }, { rol: 'bot', texto: 'Hoy lluvia extrema en Piura.' }, { rol: 'otro', texto: 'ignorar' }] });
    assert.match(prompt, /CONVERSACIÓN PREVIA:\nPersona: pronóstico de piura hoy\nAsistente: Hoy lluvia extrema en Piura\./);
    assert.doesNotMatch(prompt, /ignorar/);
    assert.deepEqual(parseChat({ texto: 'x', historial: Array.from({ length: 9 }, (_, i) => ({ rol: 'user', texto: 'turno ' + i })) }).history.map(t => t.text), ['turno 3', 'turno 4', 'turno 5', 'turno 6', 'turno 7', 'turno 8']);
  } finally { server.close(); }
});

test('si el portal no tiene la respuesta la busca en internet y entrega las fuentes', async () => {
  let searched = null;
  const found = { text: 'Según internet: **El Niño costero** es el calentamiento del mar frente al Perú, informa el ENFEN. Más en https://enfen.example/nino', fuentes: [{ titulo: 'enfen.imarpe.gob.pe', url: 'https://enfen.imarpe.gob.pe/x' }], modelo: 'buscador' };
  const { server, post } = await serve({
    ask: async () => ({ transcripcion: '', respuesta: '', suficiente: false, consulta: '¿Qué es El Niño costero?', modelo: 'prueba' }),
    search: async input => { searched = input; return found; }
  });
  try {
    const body = await (await post({ texto: 'y eso qué es?', distrito: '200101' })).json();
    assert.equal(body.fuente, 'internet');
    assert.equal(body.respuesta, 'Según internet: El Niño costero es el calentamiento del mar frente al Perú, informa el ENFEN. Más en');
    assert.deepEqual(body.fuentes, found.fuentes);
    assert.equal(body.modelo, 'buscador');
    assert.match(searched.prompt, /DATOS DEL PORTAL:[\s\S]*Extrema: Piura[\s\S]*¿Qué es El Niño costero\?/);
    assert.match(searched.system, /prevalecen/);
  } finally { server.close(); }
});

test('la búsqueda en internet sin fuentes o caída no inventa nada', async () => {
  const ask = async () => ({ transcripcion: '', respuesta: '', suficiente: false, consulta: 'qué es un huaico', modelo: 'prueba' });
  const nothing = await serve({ ask, search: async () => ({ text: 'Un huaico es…', fuentes: [], modelo: 'b' }) });
  const down = await serve({ ask, search: async () => { throw Error('HTTP 503'); } });
  try {
    assert.match((await (await nothing.post({ texto: 'qué es un huaico' })).json()).respuesta, /No encontré información confiable/);
    const body = await (await down.post({ texto: 'qué es un huaico' })).json();
    assert.match(body.respuesta, /Ahora no puedo buscar en internet/);
    assert.deepEqual(body.fuentes, []);
  } finally { nothing.server.close(); down.server.close(); }
});

test('quien habla por audio recibe la respuesta también en audio, y «escuchar» solo devuelve la voz', async () => {
  const spoken = [];
  const say = async ({ text }) => { spoken.push(text); return { tipo: 'audio/wav', datos: 'UklGRg==', modelo: 'voz' }; };
  const { server, post } = await serve({ say, ask: async () => ({ transcripcion: 'pronóstico de piura', respuesta: 'SENAMHI avisa lluvia extrema hoy en Piura.\nConsulta de las 14:50.', modelo: 'prueba' }) });
  const silent = await serve({ say: async () => { throw Error('HTTP 503'); }, ask: async () => ({ transcripcion: 'x', respuesta: 'SENAMHI avisa lluvia extrema hoy en Piura.', modelo: 'prueba' }) });
  try {
    const heard = await (await post({ audio: { tipo: 'audio/wav', datos: 'UklGRg==' } })).json();
    assert.deepEqual(heard.audio, { tipo: 'audio/wav', datos: 'UklGRg==', modelo: 'voz' });
    assert.equal(spoken[0], 'SENAMHI avisa lluvia extrema hoy en Piura. Consulta de las 14:50.');
    const typed = await (await post({ texto: 'pronóstico de piura' })).json();
    assert.equal(typed.audio, undefined, 'por escrito no se genera voz si no se pide');
    assert.ok((await (await post({ texto: 'pronóstico de piura', voz: true })).json()).audio);
    const read = await (await post({ leer: 'Hoy lluvia extrema en Piura.' })).json();
    assert.equal(read.audio.tipo, 'audio/wav');
    assert.equal(read.respuesta, undefined);
    const failing = await (await silent.post({ audio: { tipo: 'audio/wav', datos: 'UklGRg==' } })).json();
    assert.match(failing.respuesta, /lluvia extrema/, 'si la voz falla, el texto llega igual');
    assert.equal(failing.audio, undefined);
    assert.equal((await (await silent.post({ leer: 'hola' })).json()).sinAudio, true);
  } finally { server.close(); silent.server.close(); }
});

test('spokenText y webAnswer recortan en una frase completa', () => {
  const long = 'Una frase. '.repeat(100);
  assert.ok(spokenText(long).length <= 600 && spokenText(long).endsWith('.'));
  assert.ok(webAnswer(long).length <= 900 && webAnswer(long).endsWith('.'));
  assert.equal(webAnswer('Texto [1] con *formato* y https://x.test/a'), 'Texto con formato y');
});

test('un saludo recibe saludo y lo que no se entiende no recibe el reporte de lluvia', () => {
  const ask = text => answerFromEdition({ text, districts: DISTRICTS, edition: EDITION, now: NOW });
  for (const text of ['hola', 'Hola, ¿cómo estás?', 'buenas tardes']) assert.equal(ask(text).topic, 'saludo', text);
  assert.equal(ask('hola, ¿va a llover?').topic, 'lluvia');
  assert.equal(ask('cuéntame un chiste').topic, 'otro');
  assert.equal(ask('y mañana?').topic, 'lluvia');
});

test('la charla (saludo, gracias, quién eres) se contesta al instante y siempre ofrece seguir', async () => {
  const ask = text => answerFromEdition({ text, districts: DISTRICTS, edition: EDITION, now: NOW });
  assert.equal(ask('hola cómo estás').text, 'Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?');
  assert.match(ask('gracias').text, /Con gusto\. ¿Qué más necesitas saber\?/);
  assert.match(ask('muchas gracias').text, /Con gusto/);
  assert.match(ask('quién eres').text, /asistente de Kausay/);
  assert.match(ask('chao').text, /Hasta luego/);
  assert.equal(ask('gracias, ¿y mañana en Sullana?').topic, 'lluvia');
  let calls = 0;
  const { server, post } = await serve({ ask: async () => { calls++; return { transcripcion: '', respuesta: 'x', modelo: 'p' }; } });
  try {
    for (const texto of ['hola como estas', 'gracias', 'quien eres']) {
      const body = await (await post({ texto })).json();
      assert.ok(body.respuesta.length > 10 && !/Piura \(/.test(body.respuesta), texto);
    }
    assert.equal(calls, 0, 'no gasta una consulta al modelo');
  } finally { server.close(); }
});
// Balance de daños por lluvias: antecedentes mínimos con la forma de antecedentes.json.
const BACKGROUND = {
  emergenciasCorte: '2026-06',
  emergencias: {
    200101: { 2025: { eventos: 9, fallecidos: 0, damnificados: 0, afectados: 9000, carreteraKm: 0, puentes: 0 }, 2026: { eventos: 3, fallecidos: 1, damnificados: 10, afectados: 500, carreteraKm: 12.5, puentes: 0 } },
    200104: { 2026: { eventos: 2, fallecidos: 0, damnificados: 0, afectados: 200, carreteraKm: 0.4, puentes: 0 } },
    240101: { 2026: { eventos: 2, fallecidos: 0, damnificados: 0, afectados: 300, carreteraKm: 30, puentes: 1 } }
  },
  decretos: {},
  dengue: { corte: '2026-07-02', casos: { 200101: { 2026: 100 }, 200114: { 2026: 300 } } }
};

test('el reporte de afectación nombra lo más golpeado con datos del año y la fecha de corte', () => {
  for (const text of ['¿cuál es la ciudad más afectada por las lluvias hasta la fecha?', 'reporte de las lluvias', 'cuántos casos de dengue hay', 'pistas malogradas e inundadas', 'Zona más afectada']) assert.equal(intentOf(text), 'reporte', text);
  for (const text of ['qué es el dengue', 'pronóstico de piura hoy', 'cómo está el río Chira']) assert.notEqual(intentOf(text), 'reporte', text);
  const answer = answerFromEdition({ text: '¿Cuál es el distrito más afectado hasta la fecha?', districts: DISTRICTS, edition: EDITION, now: NOW, background: BACKGROUND });
  assert.equal(answer.topic, 'reporte');
  assert.equal(answer.headline, 'Piura, lo más golpeado por las lluvias de 2026');
  assert.match(answer.text, /^Piura suma 710 personas afectadas y damnificadas por lluvias hasta junio de 2026, en 5 emergencias; Tumbes registra 300\. Entre ambas se reportan 1 fallecido\./);
  assert.match(answer.text, /Piura \(Piura\) es el más golpeado, con 510 personas; le siguen Tumbes \(Tumbes\), con 300 y Castilla \(Piura\), con 200\./);
  assert.match(answer.text, /Tumbes \(Tumbes\) reporta 30 km y Piura \(Piura\) 12\.5 km de carretera dañada o destruida/);
  assert.match(answer.text, /400 casos de dengue en 2026 hasta el 2 de julio\. Tambo Grande \(Piura\) encabeza con 300, seguido de Piura \(Piura\) con 100/);
  assert.match(answer.text, /Hoy: SENAMHI mantiene aviso de lluvia extrema en 1 distrito y fuerte en 2 distritos; hay 2 estaciones de ríos en alerta/);
  assert.match(answer.text, /Fuentes: INDECI \(SINPAD\), GORE Piura y SENAMHI\.$/);
  // Pregunta por un lugar concreto: se agrega su puesto; sin datos de ese año lo dice.
  assert.match(answerFromEdition({ text: 'reporte hasta la fecha de Castilla', districts: DISTRICTS, edition: EDITION, now: NOW, background: BACKGROUND }).text, /Castilla \(Piura\) ocupa el puesto 3 de 3 con 200 personas\./);
  assert.match(answerFromEdition({ text: 'reporte hasta la fecha de Tambo Grande', districts: DISTRICTS, edition: EDITION, now: NOW, background: BACKGROUND }).text, /En Tambo Grande \(Piura\) no hay daños por lluvias registrados hasta junio de 2026\./);
  assert.match(answerFromEdition({ text: 'zona más afectada', districts: DISTRICTS, edition: EDITION, now: NOW }).text, /Todavía no tengo el balance/);
});

test('el reporte se completa con internet y entrega titular, fuentes y modelo', async () => {
  let searched = null, asked = 0;
  const found = { text: 'Según internet: **RPP** y el COEN informan que el río Piura se desbordó en febrero y que varias pistas quedaron inundadas.', fuentes: [{ titulo: 'rpp.pe', url: 'https://rpp.pe/x' }], modelo: 'buscador' };
  const options = { loadEdition: async () => ({ edition: EDITION, districts: DISTRICTS, background: BACKGROUND }), ask: async () => { asked++; return {}; } };
  const { server, post } = await serve({ ...options, search: async input => { searched = input; return found; } });
  const alone = await serve({ ...options, hasModel: () => false });
  const nothing = await serve({ ...options, search: async () => ({ text: 'Sin información adicional', fuentes: found.fuentes, modelo: 'b' }) });
  const down = await serve({ ...options, search: async () => { throw Error('HTTP 503'); } });
  try {
    const body = await (await post({ texto: '¿Cuál es la ciudad más afectada por las lluvias hasta la fecha?' })).json();
    assert.equal(body.titular, 'Piura, lo más golpeado por las lluvias de 2026');
    assert.match(body.respuesta, /^Piura suma 710 personas[\s\S]*Fuentes: INDECI \(SINPAD\), GORE Piura y SENAMHI\.\n\nSegún internet: RPP y el COEN informan que el río Piura se desbordó/);
    assert.deepEqual(body.fuentes, found.fuentes);
    assert.equal(body.modelo, 'buscador');
    assert.match(searched.system, /desborde de ríos[\s\S]*pistas/);
    assert.match(searched.prompt, /REPORTE DEL PORTAL:\nPiura suma 710/);
    assert.equal(asked, 0, 'el reporte no pasa por el chat del modelo');
    // El botón recibe el mismo reporte.
    assert.match((await (await post({ texto: 'Zona más afectada' })).json()).respuesta, /Según internet:/);
    // Sin modelo, o si internet no aporta nada, queda solo el reporte del portal.
    for (const other of [alone, nothing, down]) {
      const solo = await (await other.post({ texto: 'zona más afectada' })).json();
      assert.match(solo.respuesta, /Fuentes: INDECI \(SINPAD\), GORE Piura y SENAMHI\.$/);
      assert.equal(solo.fuentes, undefined);
      assert.equal(solo.modelo, null);
    }
  } finally { server.close(); alone.server.close(); nothing.server.close(); down.server.close(); }
});