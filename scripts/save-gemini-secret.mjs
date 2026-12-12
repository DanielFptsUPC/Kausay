// Guarda GEMINI_API_KEY de .env en Secret Manager para el verificador de Cloud Run, sin mostrarla en pantalla.
// Uso: node scripts/save-gemini-secret.mjs [proyecto=kausay-piura]
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const project = process.argv[2] || 'kausay-piura', secret = 'gemini-api-key';
if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project)) throw Error('ID de proyecto inválido.');
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* sin .env: se usa la variable del sistema */ }
const key = process.env.GEMINI_API_KEY?.trim();
if (!key) throw Error('Falta GEMINI_API_KEY en .env.');

const local = path.join(os.homedir(), 'google-cloud-sdk', 'bin', 'gcloud.cmd');
const gcloud = existsSync(local) ? `"${local}"` : 'gcloud';
// La clave viaja por la entrada estándar: no queda en el historial ni en la lista de procesos.
const run = (args, input) => spawnSync(`${gcloud} ${args} --project ${project} --quiet`, { shell: true, input, encoding: 'utf8' });
const must = (args, input) => { const r = run(args, input); if (r.status !== 0) throw Error(r.stderr.trim()); return r.stdout.trim(); };

if (run(`secrets describe ${secret}`).status !== 0) must(`secrets create ${secret} --replication-policy=automatic`);
must(`secrets versions add ${secret} --data-file=-`, key);
const number = must(`projects describe ${project} --format="value(projectNumber)"`);
must(`secrets add-iam-policy-binding ${secret} --member=serviceAccount:${number}-compute@developer.gserviceaccount.com --role=roles/secretmanager.secretAccessor`);
console.log('Listo: la clave quedó guardada en ' + project + ' y el verificador ya puede leerla.');
