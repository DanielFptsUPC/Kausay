// Comprueba antes de publicar que la clave de backend/.env funciona y que los modelos que usa Kausay existen.
//   npm run gemini:check            lista los modelos y marca los que usa el chat y la voz
//   npm run gemini:check -- --probe además hace una llamada mínima a cada uno (consume un poco de cuota)
// Nunca imprime la clave. Los límites de uso (pedidos por minuto y por día) no salen por API: se ven en
// https://aistudio.google.com/usage (pestaña «Rate limit») o en Google Cloud › APIs › Generative Language API › Cuotas.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GEMINI_API, DEFAULT_MODELS, DEFAULT_TTS_MODELS } from '../gemini.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* sin .env: se usa la variable del sistema */ }

const key = process.env.GEMINI_API_KEY?.trim();
if (!key) {
  console.error('Falta GEMINI_API_KEY. Guárdala en backend/.env (una línea: GEMINI_API_KEY=...) y vuelve a ejecutar.');
  process.exit(1);
}
const list = (name, fallback) => {
  const names = (process.env[name] || '').split(',').map(m => m.trim()).filter(Boolean);
  return names.length ? names : fallback;
};
const chatModels = list('KAUSAY_GEMINI_MODEL', DEFAULT_MODELS);
const voiceModels = list('KAUSAY_GEMINI_TTS_MODEL', DEFAULT_TTS_MODELS);
const probe = process.argv.includes('--probe');

// Sin la clave en el mensaje: lo que Google responde nunca la incluye, pero se recorta por si acaso.
const safe = text => String(text ?? '').split(key).join('***').slice(0, 300);
const call = async (url, init = {}) => {
  const started = Date.now();
  const response = await fetch(url, { ...init, headers: { 'x-goog-api-key': key, ...init.headers }, signal: AbortSignal.timeout(30000) });
  return { response, data: await response.json().catch(() => null), ms: Date.now() - started };
};

console.log('Clave: ' + key.length + ' caracteres, prefijo «' + key.slice(0, 2) + '…» (no se muestra más).');
let found = new Map();
try {
  let url = GEMINI_API + '?pageSize=200';
  for (let page = 0; page < 10 && url; page++) {
    const { response, data } = await call(url);
    if (!response.ok) {
      console.error('No se pudo listar modelos: HTTP ' + response.status + ' ' + safe(data?.error?.status) + ' ' + safe(data?.error?.message));
      if (response.status === 400 || response.status === 401 || response.status === 403) console.error('La clave no fue aceptada por Gemini API. Revisa que sea una clave de Google AI Studio (API de Gemini) y que la API esté habilitada en su proyecto.');
      process.exit(2);
    }
    for (const model of data.models ?? []) found.set(model.name.replace(/^models\//, ''), model);
    url = data.nextPageToken ? GEMINI_API + '?pageSize=200&pageToken=' + encodeURIComponent(data.nextPageToken) : null;
  }
} catch (error) {
  console.error('Sin respuesta de Gemini: ' + safe(error.message));
  process.exit(2);
}
console.log('La clave funciona: ' + found.size + ' modelos visibles.\n');

let failed = false;
const report = async (label, names, body) => {
  console.log(label + ':');
  for (const [index, name] of names.entries()) {
    const model = found.get(name);
    const methods = model?.supportedGenerationMethods ?? [];
    const ok = Boolean(model) && methods.includes('generateContent');
    let line = '  ' + (index === 0 ? '[principal] ' : '[respaldo]  ') + name + ' → ' + (ok ? 'disponible' : model ? 'existe pero no admite generateContent' : 'NO existe para esta clave');
    if (ok && model.inputTokenLimit) line += ' (entrada ' + model.inputTokenLimit + ' tokens)';
    if (!ok && index === 0) failed = true;
    if (ok && probe) {
      try {
        const { response, data, ms } = await call(GEMINI_API + encodeURIComponent(name) + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        line += ' · prueba: HTTP ' + response.status + ' en ' + ms + ' ms' + (response.ok ? '' : ' ' + safe(data?.error?.status) + ' ' + safe(data?.error?.message));
        if (!response.ok && index === 0) failed = true;
      } catch (error) { line += ' · prueba sin respuesta: ' + safe(error.message); failed = true; }
    }
    console.log(line);
  }
};
await report('Modelos del chat y del audio de entrada', chatModels, { contents: [{ parts: [{ text: 'Responde solo: ok' }] }] });
await report('Modelos de la voz', voiceModels, { contents: [{ parts: [{ text: 'Hola' }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: process.env.KAUSAY_GEMINI_VOICE || 'Kore' } } } } });

console.log('\nLímites de uso: Gemini no los entrega por API. Míralos en https://aistudio.google.com/usage (pestaña Rate limit) para el proyecto de esta clave.');
console.log('En el servidor, el chat acepta 12 consultas por minuto por IP y consulta a SENAMHI como mucho una vez por minuto.');
if (failed) { console.error('\nHay modelos principales no disponibles: ajusta KAUSAY_GEMINI_MODEL / KAUSAY_GEMINI_TTS_MODEL en backend/.env con nombres de la lista.'); process.exit(3); }
