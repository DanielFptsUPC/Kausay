import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { root } from '../public-data.mjs';

export const stateDir = path.resolve(process.env.KAUSAY_STATE_DIR || path.join(root, '.kausay'));
const digest = body => createHash('sha256').update(body).digest('hex');
const filenames = ['antecedentes.json', 'avisos.csv', 'avisos.json', 'ayuda.json', 'boletin.txt', 'distritos.json', 'edicion.json', 'estado.json', 'fuentes.json', 'limites.json', 'rios.json'];

export async function writePrivateFile(file, body) {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, body, { flag: 'wx', mode: 0o600 });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function saveCandidate(files, directory = stateDir) {
  const body = JSON.stringify({ schema: 1, files });
  const id = digest(body);
  await writePrivateFile(path.join(directory, 'candidates', id + '.json'), body);
  await writePrivateFile(path.join(directory, 'latest.json'), JSON.stringify({ id }));
  return id;
}

export async function readCandidate(id, directory = stateDir) {
  if (!/^[0-9a-f]{64}$/.test(id ?? '')) throw Error('Indica el SHA-256 que imprimió el recolector.');
  const file = path.join(directory, 'candidates', id + '.json');
  const body = await readFile(file, 'utf8');
  if (digest(body) !== id) throw Error('La edición cambió después de recolectarse.');
  const { schema, files } = JSON.parse(body);
  if (schema !== 1 || Object.keys(files ?? {}).length !== filenames.length || filenames.some(name => typeof files?.[name] !== 'string')) {
    throw Error('La edición no contiene los archivos públicos esperados.');
  }
  return { file, files, edition: JSON.parse(files['edicion.json']) };
}
