// Gemini extrae las afirmaciones de un mensaje con salida estructurada (no juzga: el veredicto lo decide verifier.mjs)
// y redacta explicaciones llanas que revisa validator.mjs antes de publicarlas.
export const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models/';
// Flash-Lite responde en ~2 s; si un modelo está saturado o tarda, se prueba el siguiente. KAUSAY_GEMINI_MODEL=a,b cambia la lista.
export const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];
// 404 = ese modelo no existe para esta clave: se prueba el siguiente en vez de fallar el chat entero.
const RETRY = [404, 408, 429, 500, 502, 503, 504];
export const CLAIM_TYPES = ['aviso_lluvia', 'lluvia', 'caudal', 'alerta_rio', 'otro'];
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const optional = (type, extra = {}) => ({ type, nullable: true, ...extra });
export const CLAIMS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    afirmaciones: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          tipo: { type: 'STRING', format: 'enum', enum: CLAIM_TYPES },
          texto: { type: 'STRING' },
          lugar: optional('STRING'),
          rio: optional('STRING'),
          estacion: optional('STRING'),
          cifra: optional('NUMBER'),
          unidad: optional('STRING', { format: 'enum', enum: ['mm', 'm3/s', 'm'] }),
          nivel: optional('INTEGER'),
          fecha: optional('STRING'),
          fuente: optional('STRING')
        },
        required: ['tipo', 'texto']
      }
    }
  },
  required: ['afirmaciones']
};

export const INSTRUCTIONS = `Extraes afirmaciones verificables de mensajes que circulan por WhatsApp sobre lluvias y ríos en Piura y Tumbes (Perú).
No digas si son ciertas ni opines. No inventes: si un dato no está en el mensaje, usa null.
Solo hechos: no extraigas consejos, pedidos ni órdenes como «no salgan», «comparte» o «suspendan clases».
- texto: la frase del mensaje que contiene la afirmación, resumida en menos de 120 caracteres.
- tipo: aviso_lluvia = nivel o color de alerta por lluvias en un lugar; lluvia = cantidad de lluvia en milímetros; caudal = caudal (m3/s) o nivel (m) de un río; alerta_rio = color o nivel de alerta de un río; otro = daños, evacuaciones, cortes, videos o cualquier otra cosa.
- nivel: sin alerta, normal o sin peligro = 0; amarillo o moderado = 2; naranja o fuerte = 3; rojo o extremo = 4.
- cifra: número con punto decimal y sin separador de miles (1.267 m3/s = 1267; 767,67 = 767.67).
- fecha: convierte hoy, mañana o un día de la semana a AAAA-MM-DD usando la fecha de hoy; null si no se menciona.
- lugar: distrito, provincia o región tal como aparece, sin las palabras distrito, provincia o región. Si una afirmación nombra varios lugares, crea una afirmación por lugar.
- rio y estacion: el nombre sin la palabra río ni estación.
- fuente: a quién atribuye el mensaje el dato (por ejemplo SENAMHI); null si no lo atribuye.
Ignora teléfonos, nombres de personas y enlaces.`;

const failure = (message, retry) => Object.assign(Error(message), { retry });

// Una llamada a generateContent; devuelve la respuesta JSON de Gemini o lanza un error que dice si conviene probar otro modelo.
async function post({ model, body, apiKey, fetchImpl, timeout }) {
  let response;
  try {
    response = await fetchImpl(GEMINI_API + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout)
    });
  } catch (error) { throw failure(model + ': ' + error.message, true); } // sin red o sin respuesta a tiempo
  const data = await response.json().catch(() => null);
  if (!response.ok) throw failure(model + ': Gemini respondió HTTP ' + response.status + (data?.error?.status ? ' ' + data.error.status : '') + '.', RETRY.includes(response.status));
  return data;
}
const textOf = data => (data?.candidates?.[0]?.content?.parts || []).filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('');
const noText = (model, data) => failure(model + ': Gemini no devolvió texto' + (data?.promptFeedback?.blockReason ? ' (' + data.promptFeedback.blockReason + ')' : '') + '.', false);

async function ask({ model, parts, apiKey, fetchImpl, timeout, system = INSTRUCTIONS, schema = CLAIMS_SCHEMA }) {
  const data = await post({ model, apiKey, fetchImpl, timeout, body: {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts }],
    generationConfig: schema ? { responseMimeType: 'application/json', responseSchema: schema } : {}
  } });
  const raw = textOf(data);
  if (!raw) throw noText(model, data);
  return schema ? { ...JSON.parse(raw), modelo: model } : { text: raw.trim(), modelo: model };
}

const envModels = () => (process.env.KAUSAY_GEMINI_MODEL || '').split(',').map(m => m.trim()).filter(Boolean);
async function withFallback(models, run, defaults = DEFAULT_MODELS) {
  const list = models.length ? models : defaults;
  for (const [i, model] of list.entries()) {
    try { return await run(model); }
    catch (error) { if (!error.retry || i === list.length - 1) throw error; }
  }
}

export async function extractClaims({ text = '', image = null, today, apiKey = process.env.GEMINI_API_KEY, models = envModels(), fetchImpl = fetch, timeout = 8000 }) {
  if (!apiKey) throw Error('Falta GEMINI_API_KEY.');
  if (image && (!IMAGE_TYPES.includes(image.mimeType) || typeof image.data !== 'string')) throw Error('Imagen no admitida.');
  const parts = [{ text: 'Hoy es ' + today + ' (hora de Perú).\nMensaje:\n' + (text || '(sin texto: lee la imagen)') }];
  if (image) parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });
  return withFallback(models, model => ask({ model, parts, apiKey, fetchImpl, timeout }));
}

// Asistente de la página: contesta con los datos que se le dan. Si llega audio, Gemini lo escucha y devuelve también lo que entendió.
export const AUDIO_TYPES = ['audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/ogg', 'audio/flac', 'audio/aac'];
export const CHAT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    transcripcion: { type: 'STRING' },
    respuesta: { type: 'STRING' },
    suficiente: { type: 'BOOLEAN' }, // false = los datos del portal no traen la respuesta: hay que buscarla en internet
    consulta: { type: 'STRING' }     // la pregunta completa, sin depender de la conversación, para buscarla en internet
  },
  required: ['transcripcion', 'respuesta']
};
export async function chatReply({ prompt, system, audio = null, apiKey = process.env.GEMINI_API_KEY, models = envModels(), fetchImpl = fetch, timeout = 15000 }) {
  if (!apiKey) throw Error('Falta GEMINI_API_KEY.');
  if (audio && (!AUDIO_TYPES.includes(audio.mimeType) || typeof audio.data !== 'string')) throw Error('Audio no admitido.');
  const parts = [{ text: prompt }];
  if (audio) parts.push({ inlineData: { mimeType: audio.mimeType, data: audio.data } });
  return withFallback(models, model => ask({ model, parts, apiKey, fetchImpl, timeout, system, schema: CHAT_SCHEMA }));
}

export async function writeText({ prompt, system, apiKey = process.env.GEMINI_API_KEY, models = envModels(), fetchImpl = fetch, timeout = 8000 }) {
  if (!apiKey) throw Error('Falta GEMINI_API_KEY.');
  return withFallback(models, model => ask({ model, parts: [{ text: prompt }], apiKey, fetchImpl, timeout, system, schema: null }));
}

// Búsqueda en Google con Gemini: sintetiza lo que encuentra en internet y devuelve las páginas que consultó.
// La búsqueda no admite salida estructurada, por eso es una llamada aparte de chatReply.
const MAX_SOURCES = 4;
export async function searchWeb({ prompt, system, apiKey = process.env.GEMINI_API_KEY, models = envModels(), fetchImpl = fetch, timeout = 25000 }) {
  if (!apiKey) throw Error('Falta GEMINI_API_KEY.');
  return withFallback(models, async model => {
    const data = await post({ model, apiKey, fetchImpl, timeout, body: {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }]
    } });
    const text = textOf(data).trim();
    if (!text) throw noText(model, data);
    const seen = new Set();
    const fuentes = (data.candidates?.[0]?.groundingMetadata?.groundingChunks || []).flatMap(chunk => {
      const { uri, title } = chunk.web || {};
      if (typeof uri !== 'string' || !/^https:\/\//.test(uri) || seen.has(uri)) return [];
      seen.add(uri);
      return [{ titulo: String(title || new URL(uri).hostname).slice(0, 80), url: uri }];
    }).slice(0, MAX_SOURCES);
    return { text, fuentes, modelo: model };
  });
}

// Voz del asistente: Gemini convierte el texto en audio (PCM de 16 bits, mono) y aquí se empaqueta como WAV para que cualquier navegador lo reproduzca.
export const DEFAULT_TTS_MODELS = ['gemini-2.5-flash-preview-tts'];
const envTtsModels = () => (process.env.KAUSAY_GEMINI_TTS_MODEL || '').split(',').map(m => m.trim()).filter(Boolean);
export function pcmToWav(pcm, rate = 24000) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
export async function speak({ text, apiKey = process.env.GEMINI_API_KEY, models = envTtsModels(), voice = process.env.KAUSAY_GEMINI_VOICE || 'Kore', fetchImpl = fetch, timeout = 25000 }) {
  if (!apiKey) throw Error('Falta GEMINI_API_KEY.');
  return withFallback(models, async model => {
    const data = await post({ model, apiKey, fetchImpl, timeout, body: {
      contents: [{ parts: [{ text: 'Di con voz amable, clara y tranquila, en español de Perú: ' + text }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } }
    } });
    const sound = (data?.candidates?.[0]?.content?.parts || []).find(part => typeof part.inlineData?.data === 'string')?.inlineData;
    if (!sound) throw failure(model + ': Gemini no devolvió audio' + (data?.promptFeedback?.blockReason ? ' (' + data.promptFeedback.blockReason + ')' : '') + '.', false);
    const rate = Number(/rate=(\d+)/.exec(sound.mimeType || '')?.[1]) || 24000;
    return { tipo: 'audio/wav', datos: pcmToWav(Buffer.from(sound.data, 'base64'), rate).toString('base64'), modelo: model };
  }, DEFAULT_TTS_MODELS);
}
