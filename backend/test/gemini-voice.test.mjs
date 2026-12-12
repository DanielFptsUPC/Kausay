import test from 'node:test';
import assert from 'node:assert/strict';
import { searchWeb, speak, pcmToWav, DEFAULT_TTS_MODELS } from '../gemini.mjs';

const answer = (body, status = 200) => async (url, init) => ({ ok: status < 400, status, json: async () => body, url, init });
const recorder = (...responses) => { const calls = []; const fetchImpl = async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return responses.shift()(url, init); }; return { calls, fetchImpl }; };

test('searchWeb activa la búsqueda de Google y devuelve las páginas consultadas sin repetir', async () => {
  const { calls, fetchImpl } = recorder(answer({ candidates: [{ content: { parts: [{ text: ' Según internet: algo. ' }] }, groundingMetadata: { groundingChunks: [
    { web: { uri: 'https://enfen.imarpe.gob.pe/a', title: 'enfen.imarpe.gob.pe' } },
    { web: { uri: 'https://enfen.imarpe.gob.pe/a', title: 'duplicada' } },
    { web: { uri: 'http://inseguro.example/x', title: 'sin https' } },
    { web: { uri: 'https://www.senamhi.gob.pe/b' } }
  ] } }] }));
  const found = await searchWeb({ prompt: 'p', system: 's', apiKey: 'k', models: ['m'], fetchImpl });
  assert.deepEqual(calls[0].body.tools, [{ google_search: {} }]);
  assert.equal(calls[0].body.generationConfig, undefined, 'la búsqueda no admite salida estructurada');
  assert.equal(found.text, 'Según internet: algo.');
  assert.deepEqual(found.fuentes, [{ titulo: 'enfen.imarpe.gob.pe', url: 'https://enfen.imarpe.gob.pe/a' }, { titulo: 'www.senamhi.gob.pe', url: 'https://www.senamhi.gob.pe/b' }]);
});

test('searchWeb prueba otro modelo si el primero está saturado y falla sin clave', async () => {
  const { calls, fetchImpl } = recorder(answer({ error: { status: 'UNAVAILABLE' } }, 503), answer({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }));
  const found = await searchWeb({ prompt: 'p', system: 's', apiKey: 'k', models: ['a', 'b'], fetchImpl });
  assert.equal(found.modelo, 'b');
  assert.match(calls[0].url, /models\/a:/);
  assert.deepEqual(found.fuentes, []);
  await assert.rejects(searchWeb({ prompt: 'p', system: 's', apiKey: '' }), /GEMINI_API_KEY/);
});

test('speak pide audio a Gemini y lo entrega como WAV con la frecuencia que indica', async () => {
  const pcm = Buffer.from([1, 0, 2, 0, 3, 0]);
  const { calls, fetchImpl } = recorder(answer({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: pcm.toString('base64') } }] } }] }));
  const voice = await speak({ text: 'Hola', apiKey: 'k', voice: 'Kore', fetchImpl });
  assert.deepEqual(calls[0].body.generationConfig.responseModalities, ['AUDIO']);
  assert.equal(calls[0].body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Kore');
  assert.match(calls[0].url, new RegExp('models/' + DEFAULT_TTS_MODELS[0]));
  assert.match(calls[0].body.contents[0].parts[0].text, /español de Perú: Hola$/);
  const wav = Buffer.from(voice.datos, 'base64');
  assert.equal(voice.tipo, 'audio/wav');
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt32LE(24), 24000);
  assert.deepEqual([...wav.subarray(44)], [...pcm]);
});

test('speak lanza un error claro si Gemini no devuelve audio', async () => {
  const { fetchImpl } = recorder(answer({ candidates: [{ content: { parts: [{ text: 'solo texto' }] } }] }));
  await assert.rejects(speak({ text: 'Hola', apiKey: 'k', models: ['t'], fetchImpl }), /no devolvió audio/);
});

test('pcmToWav arma una cabecera WAV válida', () => {
  const wav = pcmToWav(Buffer.alloc(10), 16000);
  assert.equal(wav.length, 54);
  assert.equal(wav.readUInt32LE(4), 46);
  assert.equal(wav.readUInt32LE(28), 32000);
  assert.equal(wav.readUInt32LE(40), 10);
});
