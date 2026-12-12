// Copia estática de Kausay para cualquier hosting o CDN (Cloudflare Pages, Netlify, GitHub Pages, un bucket).
// Usa las últimas consultas guardadas en data/. Uso: node scripts/build-static.mjs [carpeta=dist] [--refresh]
// --refresh consulta SENAMHI antes de exportar. KAUSAY_URL=https://… agrega el enlace del sitio al boletín.
import path from 'node:path';
import { createSenamhiConnector } from '../senamhi.mjs';
import { createRiversConnector } from '../rivers.mjs';
import { createNowcastConnector } from '../nowcasting.mjs';
import { root, listPublicAssets, loadDistricts, loadSources, buildPublicFiles } from '../public-data.mjs';
import { writeStaticSite } from './static-site.mjs';

const args = process.argv.slice(2);
const out = path.resolve(args.find(a => !a.startsWith('--')) || path.join(root, 'dist'));
const dataDir = path.resolve(process.env.KAUSAY_DATA_DIR || path.join(root, 'data'));
const { districts, files: districtFiles } = await loadDistricts();
const official = await createSenamhiConnector({ cachePath: path.join(dataDir, 'senamhi-cache.json'), districts });
const rivers = await createRiversConnector({ cachePath: path.join(dataDir, 'rivers-cache.json') });
const nowcast = await createNowcastConnector({ cachePath: path.join(dataDir, 'nowcast-cache.json') });
if (args.includes('--refresh')) await Promise.all([official.refresh(), rivers.refresh(), nowcast.refresh()]);
const sources = await loadSources();

const files = buildPublicFiles({ official: official.snapshot(), rivers: rivers.snapshot(), nowcast: nowcast.snapshot(), districts, sources, mode: 'static', siteUrl: process.env.KAUSAY_URL || '' });
await writeStaticSite(out, { ...files, ...districtFiles });
console.log(`Copia estática en ${out}: ${(await listPublicAssets()).length} archivos de la página y ${Object.keys(files).length + 2} de datos.`);
