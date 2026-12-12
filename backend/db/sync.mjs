// Mantiene la base PostgreSQL de Docker Compose al día con los datos de backend/data/.
// Levanta el contenedor si hace falta y recarga las tablas con lo último que consultó el servidor.
// Si Docker no está disponible el servidor sigue funcionando: solo avisa y no toca la base.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeSeed, defaultDataDir } from './generate-seed.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PSQL = 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -q';

// Ejecuta un comando sin shell. Devuelve { code, stdout, stderr }; rechaza si no se puede lanzar (p. ej. ENOENT).
export function run(command, args, { input, cwd = repoRoot, timeoutMs = 300000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('close', code => { clearTimeout(timer); resolve({ code, stdout, stderr }); });
    child.stdin.on('error', () => {}); // si el proceso termina antes de leer todo, el error llega por «close»
    child.stdin.end(input ?? '');
  });
}

export function createDatabaseSync({ dataDir = defaultDataDir, exec = run, seed = writeSeed, log = console } = {}) {
  let running = null, again = false, warnedNoDocker = false, up = false;

  async function once() {
    const { counts, sql } = await seed(dataDir);
    if (!up) {
      const started = await exec('docker', ['compose', 'up', '-d', '--wait', 'db']);
      if (started.code !== 0) throw Error('No se pudo levantar la base: ' + started.stderr.trim().split('\n').pop());
      up = true;
    }
    const loaded = await exec('docker', ['compose', 'exec', '-T', 'db', 'sh', '-c', PSQL], { input: sql });
    if (loaded.code !== 0) { up = false; throw Error('No se pudieron cargar los datos: ' + loaded.stderr.trim().split('\n').slice(-2).join(' ')); }
    log.log(`[db] PostgreSQL actualizado: ${counts.distritos} distritos, ${counts.avisos} aviso(s), ${counts.estaciones_rio} estaciones, ${counts.registro_consultas} consultas.`);
  }

  async function drain() {
    do {
      again = false;
      try { await once(); }
      catch (error) {
        if (error.code === 'ENOENT') { if (!warnedNoDocker) log.warn('[db] Docker no está instalado o no está en el PATH; la base no se actualiza.'); warnedNoDocker = true; return; }
        log.warn('[db] ' + error.message);
      }
    } while (again);
  }

  // Varias llamadas seguidas se funden en una carga pendiente; nunca corren dos a la vez.
  return {
    sync() {
      if (running) { again = true; return running; }
      running = drain().finally(() => { running = null; });
      return running;
    }
  };
}
