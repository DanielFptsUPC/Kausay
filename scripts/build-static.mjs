// Copia estática de Kausay para cualquier hosting o CDN (Cloudflare Pages, Netlify, GitHub Pages, un bucket).
// Usa las últimas consultas guardadas en data/. Uso: node scripts/build-static.mjs [carpeta=dist] [--refresh]
// --refresh consulta SENAMHI antes de exportar. KAUSAY_URL=https://… agrega el enlace del sitio al boletín.
import { cp, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createSenamhiConnector } from '../senamhi.mjs';
import { createRiversConnector } from '../rivers.mjs';
import { root, PUBLIC_ASSETS, loadDistricts, buildPublicFiles, writeDataFiles } from '../public-data.mjs';

const args = process.argv.slice(2);
const out = path.resolve(args.find(a => !a.startsWith('--')) || path.join(root, 'dist'));
const dataDir = path.join(root, 'data');
const { districts, files: districtFiles } = await loadDistricts();
const official = await createSenamhiConnector({ cachePath: path.join(dataDir, 'senamhi-cache.json'), districts });
const rivers = await createRiversConnector({ cachePath: path.join(dataDir, 'rivers-cache.json') });
if (args.includes('--refresh')) await Promise.all([official.refresh(), rivers.refresh()]);
let store;
try { store = JSON.parse(await readFile(path.join(dataDir, 'store.json'), 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; store = JSON.parse(await readFile(path.join(dataDir, 'seed.json'), 'utf8')); }

for (const [name, source] of Object.entries(PUBLIC_ASSETS)) {
  await mkdir(path.dirname(path.join(out, name)), { recursive: true });
  await cp(path.join(root, source), path.join(out, name));
}
const files = buildPublicFiles({ official: official.snapshot(), rivers: rivers.snapshot(), districts, sources: store.sources, mode: 'static', siteUrl: process.env.KAUSAY_URL || '' });
await writeDataFiles(out, { ...files, ...districtFiles });
console.log(`Copia estática en ${out}: ${Object.keys(PUBLIC_ASSETS).length} archivos de la página y ${Object.keys(files).length + 2} de datos.`);
