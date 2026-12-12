// Antecedentes por distrito desde la PNDA: daños por lluvias (INDECI/SINPAD), estados de emergencia (SUNASS) y dengue (GORE Piura).
// Se ejecuta a mano antes de cada temporada: npm run datasets. Escribe data/antecedentes.json.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicJson } from '../fetch-json.mjs';

const BASE = 'https://www.datosabiertos.gob.pe/sites/default/files/';
export const FILES = {
  emergencias: ['BD_2003-2025_EMERGENCIAS.csv', 'BD_2026_Semestre_I.csv'],
  decretos: 'DSHidricos_Dataset.csv',
  dengue: 'dataset_dengue_actualizado.csv'
};
const RAIN = /LLUVIA|INUNDA|HUA[IY]CO|DESLIZ|DERRUMBE|EROSI|ALUVI|PRECIPIT|TORMENTA|MASA/;
const OURS = /^(20|24)\d{4}$/; // Piura y Tumbes

// CSV con comillas (RFC 4180); el delimitador se toma de la cabecera.
export function parseCsv(text) {
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  const keys = head.map(k => k.replace(/^﻿/, '').trim());
  return body.filter(r => r.length > 1).map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

const decode = buf => { try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('windows-1252').decode(buf); } };
const num = v => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const ymd = v => /^\d{8}$/.test(v) ? v.slice(0, 4) + '-' + v.slice(4, 6) + '-' + v.slice(6) : null;

const round1 = n => Math.round(n * 10) / 10;
const MAX_ROAD_KM = 150;

// Daños por lluvias, sumados por distrito y año. El archivo 2026 llama al distrito COD_UBIGEO, no COD. DISTRITO:
// sin leer las dos columnas, todo lo ocurrido en 2026 quedaba fuera. carreteraKm suma tramos destruidos y afectados (pistas malogradas).
export function summarizeEmergencies(rows) {
  const out = {};
  for (const r of rows) {
    const id = (r['COD. DISTRITO'] || r.COD_UBIGEO)?.padStart(6, '0'), year = r['AÑO'];
    if (!OURS.test(id || '') || !RAIN.test(r.PELIGRO || '') || !/^\d{4}$/.test(year || '')) continue;
    const y = ((out[id] ??= {})[year] ??= { eventos: 0, fallecidos: 0, damnificados: 0, afectados: 0, viviendasDestruidas: 0, viviendasAfectadas: 0, carreteraKm: 0, puentes: 0 });
    y.eventos++; y.fallecidos += num(r.FALLECIDOS); y.damnificados += num(r.DAMNIFICADOS); y.afectados += num(r.AFECTADOS);
    y.viviendasDestruidas += num(r['VIVIENDAS DESTRUIDAS']); y.viviendasAfectadas += num(r['VIVIENDAS AFECTADAS']);
    // Un solo reporte con más de 150 km de carretera en un distrito es un error de digitación (Corrales 2026: 264,9 km): no se suma.
    const road = num(r['CARRETERA DESTRUIDA KM']) + num(r['CARRETERA AFECTADA KM']);
    if (road <= MAX_ROAD_KM) y.carreteraKm = round1(y.carreteraKm + road);
    y.puentes += num(r['PUENTE DESTRUIDO']) + num(r['PUENTE AFECTADO']);
  }
  return out;
}

// Último mes con registros en los archivos de emergencias (AAAA-MM): hasta cuándo llega el balance de daños.
const MONTHS = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
export function latestMonth(rows) {
  let best = null;
  for (const r of rows) {
    const year = r['AÑO'], month = MONTHS.indexOf(String(r.MES || '').toUpperCase().replace('SEPTIEMBRE', 'SETIEMBRE')) + 1;
    if (!/^\d{4}$/.test(year || '') || !month) continue;
    const key = year + '-' + String(month).padStart(2, '0');
    if (!best || key > best) best = key;
  }
  return best;
}

// Decretos de emergencia por recursos hídricos; los 5 más recientes de cada distrito.
export function summarizeDecrees(rows) {
  const out = {};
  for (const r of rows) {
    const id = r.UBIGEO?.padStart(6, '0'), start = ymd(r.FECHA_INICIO), end = ymd(r.FECHA_FINAL);
    if (!OURS.test(id || '') || !start || !end) continue;
    (out[id] ??= []).push({ decreto: r.DS_EMERG, inicio: start, fin: end, motivo: r.DESC_BREVE });
  }
  for (const id in out) out[id] = out[id].sort((a, b) => b.inicio.localeCompare(a.inicio)).slice(0, 5);
  return out;
}

// Casos de dengue por distrito y año, con la fecha de corte del archivo.
export function summarizeDengue(rows) {
  const casos = {}; let corte = null;
  for (const r of rows) {
    const id = r.UBIGEO?.padStart(6, '0');
    // Solo Piura: el GORE Piura registra casos notificados en su región; un tumbesino atendido ahí no es el total de Tumbes.
    if (!/^20\d{4}$/.test(id || '') || !/^\d{4}$/.test(r.ANO || '')) continue;
    ((casos[id] ??= {})[r.ANO] = (casos[id][r.ANO] || 0) + 1);
    const c = ymd(r.FECHA_CORTE); if (c && (!corte || c > corte)) corte = c;
  }
  return { corte, casos };
}

async function load(name, dir) {
  if (dir) return decode(await readFile(path.join(dir, name)));
  // La PNDA corta a veces las descargas grandes: hasta 3 intentos por archivo.
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(BASE + name, { headers: { 'User-Agent': 'Kausay/4.0 (datos publicos)' }, signal: AbortSignal.timeout(300000) });
      if (!r.ok) throw Error('HTTP ' + r.status);
      return decode(new Uint8Array(await r.arrayBuffer()));
    } catch (e) {
      if (attempt === 3) throw Error(name + ': ' + [e.message, e.cause?.code].filter(Boolean).join(' | '));
      await new Promise(done => setTimeout(done, 2000 * attempt));
    }
  }
}

async function main() {
  const dir = process.argv[2]; // carpeta opcional con los CSV ya descargados
  const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const damageRows = (await Promise.all(FILES.emergencias.map(f => load(f, dir)))).flatMap(parseCsv);
  const emergencias = summarizeEmergencies(damageRows);
  const decretos = summarizeDecrees(parseCsv(await load(FILES.decretos, dir)));
  const dengue = summarizeDengue(parseCsv(await load(FILES.dengue, dir)));
  await atomicJson(path.join(root, 'data', 'antecedentes.json'), {
    generadoEn: new Date().toISOString(),
    fuentes: Object.values(FILES).flat().map(f => BASE + f),
    licencia: 'ODC-BY · Plataforma Nacional de Datos Abiertos',
    emergenciasCorte: latestMonth(damageRows), emergencias, decretos, dengue
  });
  console.log('Distritos con daños por lluvia: ' + Object.keys(emergencias).length + ' · con decretos: ' + Object.keys(decretos).length + ' · con dengue: ' + Object.keys(dengue.casos).length + ' (corte ' + dengue.corte + ')');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try { await main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}

