import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { root, PUBLIC_ASSETS, writeDataFiles } from '../public-data.mjs';

export async function writeStaticSite(directory, files) {
  for (const [name, source] of Object.entries(PUBLIC_ASSETS)) {
    await mkdir(path.dirname(path.join(directory, name)), { recursive: true });
    await cp(path.join(root, source), path.join(directory, name));
  }
  await writeDataFiles(directory, files);
}
