// Banco de evaluación del verificador: corre los mensajes contra la edición congelada del 10/12/2026 y mide
// aciertos y «coincide» falsos. Uso: npm run eval [-- --modelo gemma-4-26b-a4b-it]. Escribe data/banco/resultados-<modelo>.json.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { root } from '../public-data.mjs';
import { verifyMessage } from '../verifier.mjs';
import { extractClaims } from '../gemini.mjs';

try { process.loadEnvFile(path.join(root, '.env')); } catch { /* sin .env: se usan las variables del sistema */ }
const PAUSE_MS = 1500; // margen para el límite de consultas por minuto de la API
const option = name => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const model = option('--modelo');
const folder = path.join(root, 'data', 'banco');
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const [edition, { districts }, bank] = await Promise.all([readJson(path.join(folder, 'edicion.json')), readJson(path.join(root, 'data', 'districts.json')), readJson(path.join(folder, 'mensajes.json'))]);
const now = Date.parse(edition.avisos.lastSuccessAt) + 60e3;
const extract = input => extractClaims({ ...input, ...(model ? { models: [model] } : {}) });

const rows = [];
for (const item of bank) {
  const started = Date.now();
  const out = await verifyMessage({ text: item.texto, edition, districts, now, extract });
  const row = { id: item.id, esperado: item.esperado, obtenido: out.verdict, acierto: out.verdict === item.esperado, ms: Date.now() - started, modelo: out.model || null, error: out.error || null,
    afirmaciones: out.claims.map(({ label, ...claim }) => claim) };
  rows.push(row);
  console.log((row.acierto ? '✔' : '✘') + ' ' + String(item.id).padStart(2) + ' ' + row.obtenido.padEnd(15) + (row.acierto ? '' : '(esperado ' + item.esperado + ') ') + row.ms + ' ms · ' + item.texto.slice(0, 70) + (row.error ? ' · ' + row.error : ''));
  await new Promise(done => setTimeout(done, PAUSE_MS));
}

const hits = rows.filter(r => r.acierto).length, times = rows.map(r => r.ms).sort((a, b) => a - b);
const summary = { mensajes: rows.length, aciertos: hits, porcentaje: Math.round(hits / rows.length * 100), coincide_falsos: rows.filter(r => r.obtenido === 'coincide' && r.esperado !== 'coincide').length, errores: rows.filter(r => r.error).length, mediana_ms: times[Math.floor(times.length / 2)] };
const name = model || 'cadena-gemini';
await writeFile(path.join(folder, 'resultados-' + name + '.json'), JSON.stringify({ fecha: new Date().toISOString(), modelo: name, edicion: edition.avisos.lastSuccessAt, resumen: summary, filas: rows }, null, 2));
console.log('\n' + summary.aciertos + '/' + summary.mensajes + ' aciertos (' + summary.porcentaje + ' %) · coincide falsos: ' + summary.coincide_falsos + ' · errores: ' + summary.errores + ' · mediana ' + summary.mediana_ms + ' ms');
if (summary.coincide_falsos) process.exitCode = 1;
