// Gemini extrae las afirmaciones de un mensaje con salida estructurada (no juzga: el veredicto lo decide verifier.mjs)
// y redacta explicaciones llanas que revisa validator.mjs antes de publicarlas.
export const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models/';
// Flash-Lite responde en ~2 s; si un modelo está saturado o tarda, se prueba el siguiente. KAUSAY_GEMINI_MODEL=a,b cambia la lista.
export const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
const RETRY = [408, 429, 500, 502, 503, 504];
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

async function ask({ model, parts, apiKey, fetchImpl, timeout, system = INSTRUCTIONS, schema = CLAIMS_SCHEMA }) {
  let response;
  try {
    response = await fetchImpl(GEMINI_API + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts }],
        generationConfig: schema ? { responseMimeType: 'application/json', responseSchema: schema } : {}
      }),
      signal: AbortSignal.timeout(timeout)
    });
  } catch (error) { throw failure(model + ': ' + error.message, true); } // sin red o sin respuesta a tiempo
  const data = await response.json().catch(() => null);
  if (!response.ok) throw failure(model + ': Gemini respondió HTTP ' + response.status + (data?.error?.status ? ' ' + data.error.status : '') + '.', RETRY.includes(response.status));
  const raw = (data?.candidates?.[0]?.content?.parts || []).filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('');
  if (!raw) throw failure(model + ': Gemini no devolvió texto' + (data?.promptFeedback?.blockReason ? ' (' + data.promptFeedback.blockReason + ')' : '') + '.', false);
  return schema ? { ...JSON.parse(raw), modelo: model } : { text: raw.trim(), modelo: model };
}

const envModels = () => (process.env.KAUSAY_GEMINI_MODEL || '').split(',').map(m => m.trim()).filter(Boolean);
async function withFallback(models, run) {
  const list = models.length ? models : DEFAULT_MODELS;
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

export async function writeText({ prompt, system, apiKey = process.env.GEMINI_API_KEY, models = envModels(), fetchImpl = fetch, timeout = 8000 }) {
  if (!apiKey) throw Error('Falta GEMINI_API_KEY.');
  return withFallback(models, model => ask({ model, parts: [{ text: prompt }], apiKey, fetchImpl, timeout, system, schema: null }));
}
