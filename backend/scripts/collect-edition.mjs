import { mkdir, rmdir } from 'node:fs/promises';
import path from 'node:path';
import { createSenamhiConnector } from '../senamhi.mjs';
import { createRiversConnector } from '../rivers.mjs';
import { createNowcastConnector } from '../nowcasting.mjs';
import { root, buildPublicFiles, loadDistricts, loadSources } from '../public-data.mjs';
import { createExplainer } from '../explain.mjs';
import { fetchCollectionPoints } from '../cercaperu.mjs';
import { saveCandidate, stateDir } from './edition-store.mjs';

try { process.loadEnvFile(path.join(root, '.env')); } catch { /* sin .env: se usan las variables del sistema (GEMINI_API_KEY) */ }
const dataDir = path.resolve(process.env.KAUSAY_DATA_DIR || path.join(stateDir, 'source'));
const lock = path.join(dataDir, '.collecting');

async function collect() {
  await mkdir(dataDir, { recursive: true });
  try {
    await mkdir(lock);
  } catch (error) {
    if (error.code === 'EEXIST') throw Error('Ya hay una recolección en curso.');
    throw error;
  }
  try {
    const [{ districts, files: districtFiles }, sources] = await Promise.all([loadDistricts(), loadSources()]);
    const [weather, hydrology, rain] = await Promise.all([
      createSenamhiConnector({ cachePath: path.join(dataDir, 'senamhi-cache.json'), districts }),
      createRiversConnector({ cachePath: path.join(dataDir, 'rivers-cache.json') }),
      createNowcastConnector({ cachePath: path.join(dataDir, 'nowcast-cache.json') })
    ]);
    // Los acopios de CercaPerú entran en la edición y pasan por la misma revisión humana.
    const [, , , aid] = await Promise.all([weather.refresh(), hydrology.refresh(), rain.refresh(), fetchCollectionPoints({ districts, cachePath: path.join(dataDir, 'cercaperu-cache.json') })]);
    // La explicación llana entra en la edición antes de la revisión humana.
    const explainer = createExplainer({ cachePath: path.join(dataDir, 'explicaciones.json') });
    await explainer.update(weather.snapshot());
    const official = explainer.apply(weather.snapshot()), rivers = hydrology.snapshot(), nowcast = rain.snapshot();
    const files = buildPublicFiles({ official, rivers, nowcast, aid, districts, sources, mode: 'reviewed', siteUrl: process.env.KAUSAY_URL || '' });
    const id = await saveCandidate({ ...files, ...districtFiles });
    console.log(id);
    console.log('SENAMHI: lluvias ' + official.status + ', ríos ' + rivers.status + ', próximas 2 horas ' + nowcast.status);
    console.log('CercaPerú: ' + aid.estado + ', ' + aid.puntos.length + ' punto(s) de acopio en Piura y Tumbes');
    if (official.status !== 'ok') process.exitCode = 1;
  } finally {
    await rmdir(lock);
  }
}

try { await collect(); } catch (error) { console.error(error.message); process.exitCode = 1; }
