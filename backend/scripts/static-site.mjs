import { cp } from 'node:fs/promises';
import { webRoot, listPublicAssets, writeDataFiles } from '../public-data.mjs';

// Copia la página compilada (frontend/dist) y escribe los datos públicos al lado.
export async function writeStaticSite(directory, files) {
  await listPublicAssets(); // falla con una indicación clara si la página no está compilada
  await cp(webRoot, directory, { recursive: true });
  await writeDataFiles(directory, files);
}
