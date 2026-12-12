// Genera los datos de PostgreSQL (INSERT) a partir de backend/data/, los archivos que alimentan la página.
// Uso: node backend/db/generate-seed.mjs [carpeta-de-datos] [archivo-de-salida]   (npm run db:seed)
// El servidor también lo usa para sincronizar la base al arrancar (backend/db/sync.mjs).
// No necesita dependencias: PostgreSQL ejecuta el SQL.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const defaultDataDir = path.join(here, '..', 'data');
export const seedFile = path.join(here, 'init', '02-seed.sql');


// ── Literales SQL ──
const clean = s => String(s).replaceAll('\u0000', '');
const str = v => v == null ? 'NULL' : `'${clean(v).replaceAll("'", "''")}'`;
const num = v => v == null || !Number.isFinite(Number(v)) ? 'NULL' : String(Number(v));
const bool = v => v == null ? 'NULL' : v ? 'TRUE' : 'FALSE';
const json = v => v == null ? 'NULL' : `${str(JSON.stringify(v))}::jsonb`;
const list = v => v == null ? 'NULL' : `ARRAY[${v.map(str).join(', ')}]::text[]`;
// SENAMHI publica algunas horas sin zona: son hora de Lima (UTC-5).
const when = v => {
  if (v == null || v === '') return 'NULL';
  const s = String(v);
  return `${str(/T[\d:.]+$/.test(s) ? s + '-05:00' : s)}::timestamptz`;
};
const day = v => v == null || v === '' ? 'NULL' : `${str(String(v).slice(0, 10))}::date`;

const STATIC = new Set(['districts.json', 'sources.json', 'antecedentes.json']); // el servidor también los lee siempre de backend/data
export async function buildSeed(dataDir = defaultDataDir) {
  // Los cachés no existen hasta la primera consulta; los límites y catálogos, si faltan en la carpeta pedida, se toman de backend/data.
  const read = async (file, fallback) => {
    for (const dir of dataDir === defaultDataDir || !STATIC.has(file) ? [dataDir] : [dataDir, defaultDataDir]) {
      try { return JSON.parse(await readFile(path.join(dir, file), 'utf8')); }
      catch (error) { if (error.code !== 'ENOENT') throw Error(`${file}: ${error.message}`); }
    }
    if (fallback !== undefined) return fallback;
    throw Error(`${file}: no existe en ${dataDir}`);
  };
  const readLines = async file => {
    try { return (await readFile(path.join(dataDir, file), 'utf8')).split(/\r?\n/).filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }); }
    catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  };
  
  const out = [];
  const counts = {};
  const tables = [];
  function insert(table, columns, rows) {
    tables.push(table);
    counts[table] = rows.length;
    for (let i = 0; i < rows.length; i += 200) {
      out.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES\n${rows.slice(i, i + 200).map(r => '  (' + r.join(', ') + ')').join(',\n')};`);
    }
  }
  
  // ── Territorio y catálogos ──
  const districtsFile = await read('districts.json');
  const ubigeos = new Set(districtsFile.districts.map(d => d.id));
  insert('distritos', ['ubigeo', 'nombre', 'provincia', 'departamento', 'centro_lat', 'centro_lon', 'poligonos'],
    districtsFile.districts.map(d => [str(d.id), str(d.name), str(d.province), str(d.department), num(d.center[0]), num(d.center[1]), json(d.polygons)]));
  
  const sources = await read('sources.json');
  insert('fuentes_catalogo', ['id', 'nombre', 'rol', 'tipo', 'prioridad', 'cobertura', 'url', 'descripcion', 'acceso', 'integracion', 'orden'],
    sources.map((s, i) => [str(s.id), str(s.name), str(s.role), str(s.kind), str(s.priority), str(s.coverage), str(s.url), str(s.description), str(s.access), str(s.integration), num(i + 1)]));
  
  // ── Antecedentes ──
  const back = await read('antecedentes.json');
  const meta = [
    ['distritos', districtsFile.source, districtsFile.fetchedAt, { tolerancia: districtsFile.tolerance, archivo: 'districts.json' }],
    ['antecedentes', (back.fuentes || []).join(' | '), back.generadoEn, { licencia: back.licencia, fuentes: back.fuentes, corteDengue: back.dengue?.corte, archivo: 'antecedentes.json' }],
  ];
  const emergencias = [], decretos = [], dengue = [];
  for (const [ubigeo, years] of Object.entries(back.emergencias || {})) {
    if (!ubigeos.has(ubigeo)) throw Error('Ubigeo sin distrito en antecedentes: ' + ubigeo);
    for (const [year, v] of Object.entries(years)) emergencias.push([str(ubigeo), num(year), num(v.eventos), num(v.fallecidos), num(v.damnificados), num(v.afectados), num(v.viviendasDestruidas), num(v.viviendasAfectadas)]);
  }
  for (const [ubigeo, list_] of Object.entries(back.decretos || {})) for (const d of list_) decretos.push([str(ubigeo), str(d.decreto), day(d.inicio), day(d.fin), str(d.motivo)]);
  for (const [ubigeo, years] of Object.entries(back.dengue?.casos || {})) for (const [year, n] of Object.entries(years)) dengue.push([str(ubigeo), num(year), num(n)]);
  insert('emergencias_anuales', ['ubigeo', 'anio', 'eventos', 'fallecidos', 'damnificados', 'afectados', 'viviendas_destruidas', 'viviendas_afectadas'], emergencias);
  insert('decretos_emergencia', ['ubigeo', 'decreto', 'inicio', 'fin', 'motivo'], decretos);
  insert('dengue_casos', ['ubigeo', 'anio', 'casos'], dengue);
  
  // ── Avisos de SENAMHI ──
  const senamhi = await read('senamhi-cache.json', { items: [], districtLevels: {} });
  const items = senamhi.items || [];
  const avisos = [], dias = [], areas = [], coberturas = [], coberturaDias = [], leyendas = [];
  for (const a of items) {
    avisos.push([str(a.id), num(a.number), str(a.originalTitle), str(a.title), str(a.description), when(a.start), when(a.end), when(a.issuedAt), num(a.maxLevel?.code), str(a.maxLevel?.name), str(a.recommendation), str(a.danger), json(a.probability), str(a.source), str(a.sourceUrl), str(a.apiUrl), when(a.retrievedAt), when(a.lastSeenAt), json(a.error)]);
    for (const d of a.days || []) {
      dias.push([str(a.id), day(d.date), when(d.start), when(d.end), str(d.description), num(d.maxLevel?.code), str(d.maxLevel?.name), str(d.maxLevel?.colorBackground), str(d.maxLevel?.colorText), str(d.map?.url), str(d.map?.layer), json(d.map?.parameters), str(d.map?.parameters?.viewparams)]);
      for (const r of d.areas || []) areas.push([str(a.id), day(d.date), str(r.id), str(r.name), json(r.boundingBox), json(r.provinces)]);
    }
    for (const c of a.coverage || []) {
      coberturas.push([str(a.id), str(c.id), str(c.name), list(c.provinces || [])]);
      for (const d of c.days || []) coberturaDias.push([str(a.id), str(c.id), day(d.date), str(d.description)]);
    }
    for (const l of a.legends || []) leyendas.push([str(a.id), num(l.code), str(l.name), str(l.advice), str(l.danger)]);
  }
  insert('avisos', ['id', 'numero', 'titulo_original', 'titulo', 'descripcion', 'inicio', 'fin', 'emitido_en', 'nivel_max_codigo', 'nivel_max_nombre', 'recomendacion', 'peligro', 'probabilidad', 'fuente', 'fuente_url', 'api_url', 'recuperado_en', 'visto_en', 'error'], avisos);
  insert('aviso_dias', ['aviso_id', 'fecha', 'inicio', 'fin', 'descripcion', 'nivel_codigo', 'nivel_nombre', 'color_fondo', 'color_texto', 'mapa_url', 'mapa_capa', 'mapa_parametros', 'mapa_viewparams'], dias);
  insert('aviso_dia_areas', ['aviso_id', 'fecha', 'area_id', 'nombre', 'caja', 'provincias'], areas);
  insert('aviso_cobertura', ['aviso_id', 'region_id', 'nombre', 'provincias'], coberturas);
  insert('aviso_cobertura_dias', ['aviso_id', 'region_id', 'fecha', 'descripcion'], coberturaDias);
  insert('aviso_leyendas', ['aviso_id', 'codigo', 'nombre', 'consejo', 'peligro'], leyendas);
  
  const niveles = [];
  for (const [viewparams, entry] of Object.entries(senamhi.districtLevels || {})) {
    for (const [ubigeo, nivel] of Object.entries(entry.levels || {})) {
      if (!ubigeos.has(ubigeo)) throw Error('Ubigeo sin distrito en niveles: ' + ubigeo);
      niveles.push([str(viewparams), str(ubigeo), num(nivel), str(entry.digest), when(entry.at)]);
    }
  }
  insert('aviso_nivel_distrito', ['viewparams', 'ubigeo', 'nivel', 'digest', 'calculado_en'], niveles);
  
  const archive = await read('senamhi-archive.json', { records: {} });
  const archivo = [], versiones = [];
  for (const r of Object.values(archive.records || {})) {
    archivo.push([str(r.id), when(r.firstSeenAt), when(r.lastSeenAt), str(r.presence), when(r.disappearedAt)]);
    const seen = new Set();
    for (const v of r.versions || []) {
      if (seen.has(v.sha256)) continue;
      seen.add(v.sha256);
      versiones.push([str(r.id), when(v.receivedAt), str(v.sha256), json(v.item), json(v.original)]);
    }
  }
  insert('avisos_archivo', ['aviso_id', 'primera_vez', 'ultima_vez', 'presencia', 'desaparecido_en'], archivo);
  insert('aviso_versiones', ['aviso_id', 'recibido_en', 'sha256', 'aviso', 'original'], versiones);
  
  // ── Ríos ──
  const rivers = await read('rivers-cache.json', { stations: {}, warnings: [] });
  const stations = Object.values(rivers.stations || {});
  insert('estaciones_rio', ['codigo', 'nombre', 'rio', 'lat', 'lon', 'variable', 'unidad', 'umbral_amarillo', 'umbral_naranja', 'umbral_rojo'],
    stations.map(s => [str(s.code), str(s.name), str(s.river), num(s.lat), num(s.lon), str(s.variable), str(s.unit), num(s.thresholds?.yellow), num(s.thresholds?.orange), num(s.thresholds?.red)]));
  insert('lecturas_rio', ['codigo', 'medido_en', 'valor', 'nivel', 'tendencia', 'ultima_fecha', 'error'],
    stations.filter(s => s.time).map(s => [str(s.code), when(s.time), num(s.value), num(s.level), str(s.trend), when(s.lastDate), str(s.error)]));
  insert('avisos_hidrologicos', ['id', 'numero', 'titulo', 'estacion', 'estacion_nombre', 'rio', 'nivel', 'nivel_nombre', 'inicio', 'fin', 'emitido_en'],
    (rivers.warnings || []).map(w => [str(w.id), num(w.number), str(w.title), str(w.station), str(w.stationName), str(w.river), num(w.level), str(w.name), when(w.start), when(w.end), when(w.issuedAt)]));
  
  // ── Lluvia en curso ──
  const nowcast = await read('nowcast-cache.json', {});
  const report = nowcast.report;
  const nowReports = [], nowHorizons = [], nowDistricts = [], nowAdvice = [];
  if (report && nowcast.file) {
    nowReports.push([str(nowcast.file), when(report.emittedAt)]);
    for (const h of report.horizons || []) {
      nowHorizons.push([str(nowcast.file), str(h.kind), when(h.validAt)]);
      for (const [ubigeo, nivel] of Object.entries(h.districts || {})) {
        if (!ubigeos.has(ubigeo)) throw Error('Ubigeo sin distrito en nowcast: ' + ubigeo);
        nowDistricts.push([str(nowcast.file), str(h.kind), str(ubigeo), num(nivel)]);
      }
    }
    for (const [nivel, texto] of Object.entries(report.advice || {})) nowAdvice.push([str(nowcast.file), num(nivel), str(texto)]);
  }
  insert('nowcast_reportes', ['archivo', 'emitido_en'], nowReports);
  insert('nowcast_horizontes', ['archivo', 'tipo', 'valido_en'], nowHorizons);
  insert('nowcast_distritos', ['archivo', 'tipo', 'ubigeo', 'nivel'], nowDistricts);
  insert('nowcast_consejos', ['archivo', 'nivel', 'texto'], nowAdvice);
  
  // ── Ayuda y explicaciones ──
  const aid = await read('cercaperu-cache.json', { puntos: [] });
  insert('acopios', ['id', 'ubigeo', 'nombre', 'verificado', 'direccion', 'referencia', 'horario', 'recibe', 'hasta', 'actualizado_en', 'enlace'],
    (aid.puntos || []).map(p => {
      if (p.distrito && !ubigeos.has(p.distrito)) throw Error('Ubigeo sin distrito en acopios: ' + p.distrito);
      return [str(p.id), str(p.distrito), str(p.nombre), bool(Boolean(p.verificado)), str(p.direccion), str(p.referencia), str(p.horario), list(p.recibe || []), day(p.hasta), when(p.actualizado), str(p.enlace)];
    }));
  const explanations = await read('explicaciones.json', {});
  insert('explicaciones', ['clave', 'nivel', 'lugar', 'metodo', 'texto', 'rechazo', 'generado_en'],
    Object.entries(explanations).map(([key, e]) => [str(key), num(e.nivel), str(e.lugar), str(e.metodo), str(e.texto), str(e.rechazo), when(e.generadoEn)]));
  
  // ── Operación ──
  insert('conectores_estado', ['conector', 'estado', 'ultimo_intento', 'ultimo_exito', 'ultimo_indice', 'error', 'detalle'], [
    [str('senamhi'), str(senamhi.status), when(senamhi.lastAttemptAt), when(senamhi.lastSuccessAt), when(senamhi.lastIndexAt), json(senamhi.error), json({ fallas: senamhi.failures, esperas: senamhi.cooldowns, historial: senamhi.history })],
    [str('rivers'), str(rivers.status), when(rivers.lastAttemptAt), when(rivers.lastSuccessAt), 'NULL', json(rivers.error), json({ esperas: rivers.cooldowns })],
    [str('nowcast'), str(nowcast.status), when(nowcast.lastAttemptAt), when(nowcast.lastSuccessAt), 'NULL', json(nowcast.error), json({ archivo: nowcast.file, esperas: nowcast.cooldowns })],
    [str('cercaperu'), str(aid.estado), when(aid.consultadoEn), when(aid.consultadoEn), 'NULL', 'NULL', json({ fuente: aid.fuente })],
  ]);
  const requests = [
    ...(await readLines('senamhi-requests.jsonl')).map(r => ['senamhi', r]),
    ...(await readLines('rivers-requests.jsonl')).map(r => ['rivers', r]),
  ];
  insert('registro_consultas', ['conector', 'inicio', 'fin', 'estado', 'indice_cargado', 'fallas', 'solicitudes'],
    requests.map(([conector, r]) => [str(conector), when(r.at), when(r.finishedAt), str(r.status), bool(r.indexLoaded), json(r.failures), json(r.requests || [])]));
  
  const snapshots = [
    ['senamhi-cache', 'senamhi-cache.json', senamhi], ['rivers-cache', 'rivers-cache.json', rivers], ['nowcast-cache', 'nowcast-cache.json', nowcast],
    ['cercaperu-cache', 'cercaperu-cache.json', aid], ['explicaciones', 'explicaciones.json', explanations],
    ['edicion-banco', 'banco/edicion.json', await read('banco/edicion.json', null)],
  ].filter(s => s[2] !== null);
  insert('snapshots_crudos', ['nombre', 'archivo_origen', 'contenido'], snapshots.map(([name, file, body]) => [str(name), str(file), json(body)]));
  
  // ── Evaluación del verificador ──
  const bank = await read('banco/mensajes.json', []);
  insert('banco_mensajes', ['id', 'origen', 'texto', 'esperado'], bank.map(m => [num(m.id), str(m.origen), str(m.texto), str(m.esperado)]));
  const results = await read('banco/resultados-cadena-gemini.json', null);
  if (results) {
    insert('banco_corridas', ['id', 'fecha', 'modelo', 'edicion', 'resumen'], [[num(1), when(results.fecha), str(results.modelo), when(results.edicion), json(results.resumen)]]);
    insert('banco_resultados', ['corrida_id', 'mensaje_id', 'esperado', 'obtenido', 'acierto', 'ms', 'modelo', 'error', 'afirmaciones'],
      results.filas.map(f => [num(1), num(f.id), str(f.esperado), str(f.obtenido), bool(f.acierto), num(f.ms), str(f.modelo), str(f.error), json(f.afirmaciones || [])]));
  }
  
  // ── Corpus documental ──
  const documents = await read('hito1/documents.json', { documents: [] });
  insert('hito1_documentos', ['id', 'titulo', 'fuente', 'formato', 'url', 'tipo_recurso', 'esperado_id', 'marcadores'],
    documents.documents.map(d => [str(d.id), str(d.title), str(d.source), str(d.format), str(d.url), str(d.resourceType), num(d.expectedId), d.markers ? list(d.markers) : 'NULL']));
  const latest = await read('hito1/latest.json', null);
  if (latest) {
    const corpus = await read('hito1/corpus.json', { documents: [] });
    const inCorpus = new Set(corpus.documents.map(d => d.id));
    insert('hito1_corridas', ['id', 'capturado_en', 'nota', 'total', 'recuperados'], [[str(latest.runId), when(latest.capturedAt), str(latest.note), num(latest.total), num(latest.recovered)]]);
    insert('hito1_capturas', ['corrida_id', 'documento_id', 'solicitado_en', 'revisado_en', 'http_status', 'utilizable', 'en_corpus', 'estado_revision', 'url_final', 'tipo_contenido', 'bytes', 'sha256', 'ruta_cruda', 'motivo', 'intentos'],
      latest.results.map(r => [str(latest.runId), str(r.id), when(r.requestedAt), when(r.checkedAt), num(r.httpStatus), bool(Boolean(r.usable)), bool(inCorpus.has(r.id)), str(r.reviewStatus), str(r.finalUrl), str(r.contentType), num(r.bytes), str(r.sha256), str(r.rawPath), str(r.reason), json(r.attempts || [])]));
  }
  const reviews = await read('hito1/review-notes.json', []);
  insert('hito1_revisiones', ['documento_id', 'publicado_en', 'ocurrido_en', 'tipo', 'alcance', 'resumen', 'limitacion', 'corrida_evidencia', 'revisado_en', 'tipo_revision', 'importar_a_app'],
    reviews.map(r => [str(r.documentId), day(r.publishedAt), day(r.occurredAt), str(r.type), str(r.scope), str(r.summary), str(r.limitation), str(r.evidenceRun), when(r.reviewedAt), str(r.reviewType), bool(Boolean(r.importToApp))]));
  
  insert('metadatos_datos', ['conjunto', 'origen', 'obtenido_en', 'detalle'], meta.map(([name, origin, at, detail]) => [str(name), str(origin), when(at), json(detail)]));
  

  const header = `-- Generado por backend/db/generate-seed.mjs el ${new Date().toISOString()}\n-- Origen: ${dataDir}\n-- No editar a mano: se regenera con "npm run db:seed" y al arrancar con la base activa.\nBEGIN;\nTRUNCATE ${[...new Set(tables)].join(', ')} RESTART IDENTITY CASCADE;\n`;
  const sequences = "SELECT setval(pg_get_serial_sequence('banco_corridas', 'id'), COALESCE(MAX(id), 1)) FROM banco_corridas;";
  return { sql: header + out.join('\n') + '\n' + sequences + '\nCOMMIT;\n', counts };
}

export async function writeSeed(dataDir = defaultDataDir, file = seedFile) {
  const result = await buildSeed(dataDir);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, result.sql);
  return { ...result, file };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dataDir = path.resolve(process.argv[2] || process.env.KAUSAY_DATA_DIR || defaultDataDir);
  const { file, counts } = await writeSeed(dataDir, path.resolve(process.argv[3] || seedFile));
  console.log(`Semilla escrita en ${file}`);
  console.table(counts);
}
