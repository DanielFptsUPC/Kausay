// SMS del clima de hoy: se dispara cuando SENAMHI actualiza con éxito, una vez por celular y por día (hora de Perú).
// Proveedor: Twilio (Perú) o TextBelt. Se apaga con KAUSAY_SMS=off. En modo público no corre.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { limaDay } from '../shared/official-domain.mjs';
import { sendSms, weatherSmsText } from './sms.mjs';

// Último registro por celular (si la misma persona se registró otra vez, gana la línea más reciente).
export function uniqueRegistrations(lines) {
  const byPhone = new Map();
  for (const line of lines) {
    const celular = String(line?.celular ?? '').replace(/\D+/g, '');
    if (!celular || !line.ubigeo) continue;
    byPhone.set(celular, { nombre: line.nombre || '', celular, ubigeo: String(line.ubigeo), distrito: line.distrito || '' });
  }
  return [...byPhone.values()];
}

export async function readRegistrations(file) {
  let raw = '';
  try { raw = await readFile(file, 'utf8'); } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const rows = [];
  for (const line of raw.split(/\n+/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try { rows.push(JSON.parse(trimmed)); } catch { /* línea rota: se ignora */ }
  }
  return uniqueRegistrations(rows);
}

export async function readDailyLog(file) {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return {}; }
}

export async function writeDailyLog(file, log) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(log, null, 2) + '\n', 'utf8');
}

export function createSmsBatcher({
  dataDir,
  loadEdition,
  districts,
  send = sendSms,
  enabled = () => process.env.KAUSAY_SMS !== 'off',
  now = () => Date.now(),
  log = console.log,
  warn = console.error
}) {
  const file = path.join(dataDir, 'registros.jsonl');
  const dailyFile = path.join(dataDir, 'sms-diario.json');
  let running = false;

  async function onUpdate() {
    if (!enabled() || running) return;
    running = true;
    try {
      const people = await readRegistrations(file);
      if (!people.length) return;
      const day = limaDay(now());
      const sentToday = await readDailyLog(dailyFile);
      const pending = people.filter(p => sentToday[p.celular] !== day);
      if (!pending.length) {
        log('[sms] Ya se envió el clima de hoy a todos los registrados.');
        return;
      }
      const { edition } = await loadEdition();
      const time = now();
      let ok = 0, fail = 0;
      for (const person of pending) {
        const district = districts.find(d => d.id === person.ubigeo) || districts.find(d => d.name === person.distrito);
        if (!district) { fail++; warn('[sms] Sin distrito para ' + person.celular); continue; }
        const message = weatherSmsText({ district, edition, now: time });
        try {
          const sent = await send({ phone: person.celular, message });
          sentToday[person.celular] = day;
          ok++;
          log('[sms] Enviado a ' + sent.phone + ' (hoy ' + day + ')' + (sent.quota != null ? ' · cupo ' + sent.quota : ''));
        } catch (error) {
          fail++;
          warn('[sms] ' + person.celular + ': ' + error.message);
        }
      }
      await writeDailyLog(dailyFile, sentToday);
      if (ok || fail) log('[sms] Actualización SENAMHI: ' + ok + ' enviados, ' + fail + ' fallidos.');
    } catch (error) {
      warn('[sms] ' + error.message);
    } finally {
      running = false;
    }
  }

  return {
    onUpdate,
    start() {
      if (!enabled()) log('[sms] Apagado (KAUSAY_SMS=off).');
      else log('[sms] Un SMS al día por celular, cuando SENAMHI actualice (Twilio/TextBelt).');
      return this;
    }
  };
}
