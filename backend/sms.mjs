// Envío de SMS con TextBelt (https://textbelt.com). Sin dependencias: un POST JSON.
// Clave gratuita «textbelt»: 1 SMS por día por IP. Con KAUSAY_SMS_KEY (créditos) se puede enviar más.
import { districtOutlook, levelLabel, dayName, hourRange, isOutdated } from '../shared/official-domain.mjs';

const MAX_SMS = 300;
const ENDPOINT = 'https://textbelt.com/text';

// Celulares peruanos: 9 dígitos que empiezan en 9 → +51…; si ya traen 51, se deja en E.164.
export function peruPhone(value) {
  const digits = String(value ?? '').replace(/\D+/g, '');
  if (/^9\d{8}$/.test(digits)) return '+51' + digits;
  if (/^51\d{9}$/.test(digits)) return '+' + digits;
  if (/^\d{10,15}$/.test(digits)) return '+' + digits;
  return null;
}

// Clima de hoy para el SMS: corto, con el nivel oficial de SENAMHI.
export function weatherSmsText({ district, edition, now = Date.now() }) {
  const avisos = edition?.avisos ?? { items: [] };
  const name = district?.name || 'tu distrito';
  if (!avisos.lastSuccessAt) return ('Kawsay: aún no hay datos de SENAMHI para ' + name + ' hoy. Responde STOP para salir.').slice(0, MAX_SMS);
  const old = isOutdated(avisos, now);
  const o = districtOutlook(avisos.items, district, { period: 'today', now });
  const level = levelLabel(o, old).toLowerCase();
  const rain = o.level
    ? 'lluvia ' + level + ' (aviso ' + [...new Set(o.warnings.map(w => w.number))].join(', ') + ', ' + hourRange(o.start, o.end) + ')'
    : level === 'sin aviso' ? 'sin aviso de lluvia' : level;
  const line = 'Kawsay: Hoy ' + dayName(o.date) + ' en ' + name + ': ' + rain + '. Datos SENAMHI. Responde STOP para salir.';
  return line.slice(0, MAX_SMS);
}

export async function sendSms({ phone, message, apiKey = process.env.KAUSAY_SMS_KEY || 'textbelt', fetchImpl = fetch, timeout = 15000 } = {}) {
  const to = peruPhone(phone);
  if (!to) throw Error('Celular inválido.');
  const text = String(message || '').trim().slice(0, MAX_SMS);
  if (!text) throw Error('Mensaje vacío.');
  if (!apiKey) throw Error('Falta KAUSAY_SMS_KEY.');
  const response = await fetchImpl(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: to, message: text, key: apiKey }),
    signal: AbortSignal.timeout(timeout)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success !== true) throw Error(body.error || ('TextBelt HTTP ' + response.status));
  return { id: body.textId ?? null, quota: body.quotaRemaining ?? null, phone: to };
}
