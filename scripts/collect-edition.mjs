import { mkdir, rmdir } from 'node:fs/promises';
import path from 'node:path';
import { createSenamhiConnector } from '../senamhi.mjs';
import { createRiversConnector } from '../rivers.mjs';
import { buildPublicFiles, loadDistricts, loadSources } from '../public-data.mjs';
import { saveCandidate, stateDir } from './edition-store.mjs';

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
    const [weather, hydrology] = await Promise.all([
      createSenamhiConnector({ cachePath: path.join(dataDir, 'senamhi-cache.json'), districts }),
      createRiversConnector({ cachePath: path.join(dataDir, 'rivers-cache.json') })
    ]);
    await Promise.all([weather.refresh(), hydrology.refresh()]);
    const official = weather.snapshot(), rivers = hydrology.snapshot();
    const files = buildPublicFiles({ official, rivers, districts, sources, mode: 'reviewed', siteUrl: process.env.KAUSAY_URL || '' });
    const id = await saveCandidate({ ...files, ...districtFiles });
    console.log(id);
    console.log('SENAMHI: lluvias ' + official.status + ', ríos ' + rivers.status);
    if (official.status !== 'ok') process.exitCode = 1;
  } finally {
    await rmdir(lock);
  }
}

try { await collect(); } catch (error) { console.error(error.message); process.exitCode = 1; }
