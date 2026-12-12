import { stat, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { isOutdated } from '../../shared/official-domain.mjs';
import { readCandidate, stateDir } from './edition-store.mjs';
import { writeStaticSite } from './static-site.mjs';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: https://idesep.senamhi.gob.pe https://espacialg.geoperu.gob.pe; media-src 'self' blob:; worker-src 'self'; base-uri 'none'; form-action 'self'";
const headers = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: ${CSP}
/
  X-Frame-Options: DENY
/index.html
  X-Frame-Options: DENY
/sw.js
  Cache-Control: no-cache
/media/*
  Cache-Control: public, max-age=31536000, immutable
/data/v1/*
  Cache-Control: public, max-age=0, must-revalidate
`;

// Firebase Hosting sirve el mismo site/ con las mismas cabeceras y envía /api/verificar y /api/chat al verificador en Cloud Run.
function firebaseConfig() {
  const serviceId = process.env.KAUSAY_RUN_SERVICE || 'kausay-verificador', region = process.env.KAUSAY_RUN_REGION || 'us-central1';
  if (![serviceId, region].every(v => /^[a-z0-9][a-z0-9-]{0,62}$/.test(v))) throw Error('Servicio o región de Cloud Run inválidos.');
  const set = (source, key, value) => ({ source, headers: [{ key, value }] });
  return { hosting: {
    public: 'site', ignore: ['_headers', '_redirects'],
    headers: [
      { source: '**', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Content-Security-Policy', value: CSP }] },
      set('/', 'X-Frame-Options', 'DENY'), set('/index.html', 'X-Frame-Options', 'DENY'),
      set('/sw.js', 'Cache-Control', 'no-cache'), set('/media/**', 'Cache-Control', 'public, max-age=31536000, immutable'),
      set('/data/v1/**', 'Cache-Control', 'public, max-age=0, must-revalidate')
    ],
    rewrites: ['/api/verificar', '/api/chat'].map(source => ({ source, run: { serviceId, region } }))
  } };
}

const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
async function exists(file) {
  try { await stat(file); return true; } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function requireCurrent(id, { avisos }) {
  const { id: latest } = await readJson(path.join(stateDir, 'latest.json'));
  if (latest !== id) throw Error('Hay una consulta más reciente. Revisa esa edición.');
  if (avisos.status !== 'ok' || isOutdated(avisos)) throw Error('SENAMHI no tiene una consulta completa y reciente de lluvias para esta edición.');
}

async function verifyRelease(directory, id, files) {
  const approval = await readJson(path.join(directory, 'review.json'));
  if (approval.id !== id || !approval.reviewer) throw Error('No existe una aprobación para esta edición.');
  for (const [name, body] of Object.entries(files)) {
    if (await readFile(path.join(directory, 'site', 'data', 'v1', name), 'utf8') !== body) throw Error('Cambió un archivo de la edición aprobada: ' + name);
  }
  return approval;
}

async function approve(id, candidate, reviewer, directory) {
  if (!reviewer) throw Error('Indica quién revisó la edición.');
  await requireCurrent(id, candidate.edition);
  if (await exists(directory)) return verifyRelease(directory, id, candidate.files);

  const worker = process.env.KAUSAY_CLOUDFLARE_NAME || 'kausay';
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(worker)) throw Error('Nombre de Worker inválido.');
  const releases = path.dirname(directory);
  await mkdir(releases, { recursive: true });
  const temporary = await mkdtemp(path.join(releases, '.preparing-'));
  const approval = { id, reviewer, approvedAt: new Date().toISOString() };
  try {
    const site = path.join(temporary, 'site');
    await writeStaticSite(site, candidate.files);
    await writeFile(path.join(site, '_headers'), headers);
    await writeFile(path.join(site, '_redirects'), '/ /index.html 200\n');
    await writeFile(path.join(site, 'data', 'v1', 'publicacion.json'), JSON.stringify({ id, approvedAt: approval.approvedAt }));
    await writeFile(path.join(temporary, 'review.json'), JSON.stringify(approval), { mode: 0o600 });
    await writeFile(path.join(temporary, 'firebase.json'), JSON.stringify(firebaseConfig(), null, 2));
    await writeFile(path.join(temporary, 'wrangler.json'), JSON.stringify({
      name: worker,
      compatibility_date: '2026-12-10',
      assets: { directory: './site', html_handling: 'none' }
    }, null, 2));
    await requireCurrent(id, candidate.edition);
    try { await rename(temporary, directory); } catch (error) {
      if (await exists(directory)) return verifyRelease(directory, id, candidate.files);
      throw error;
    }
    return approval;
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

async function main() {
  const [action, id, ...name] = process.argv.slice(2);
  if (!['review', 'approve', 'check'].includes(action)) throw Error('Uso: npm run release -- review|approve|check SHA256 [revisor]');
  const candidate = await readCandidate(id);
  if (action === 'review') {
    console.log(candidate.file);
    console.log(JSON.stringify(candidate.edition.estado, null, 2));
    console.log(candidate.files['boletin.txt']);
    const aid = JSON.parse(candidate.files['ayuda.json']);
    console.log('CercaPerú (' + aid.estado + '): ' + (aid.puntos.map(p => p.nombre + ' · ' + p.distrito + (p.verificado ? ' · verificado' : '')).join('; ') || 'sin puntos de acopio'));
    for (const item of candidate.edition.avisos.items) for (const day of item.days || []) for (const e of day.explicaciones || []) {
      console.log('Aviso ' + item.number + ' · ' + day.date + ' · ' + e.lugar + ' nivel ' + e.nivel + ' · ' + e.metodo + (e.rechazo ? ' (' + e.rechazo + ')' : '') + ': ' + e.texto);
    }
    return;
  }
  const directory = path.join(stateDir, 'releases', id);
  const result = action === 'approve'
    ? await approve(id, candidate, name.join(' ').trim(), directory)
    : await verifyRelease(directory, id, candidate.files);
  await requireCurrent(id, candidate.edition);
  console.log(JSON.stringify(result));
  console.log(path.join(directory, 'firebase.json'));
  console.log(path.join(directory, 'wrangler.json'));
}

try { await main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
