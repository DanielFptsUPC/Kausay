// Envío de SMS a celulares de Perú (+51).
// Proveedor por defecto: Twilio (prueba gratis, llega a Perú). TextBelt queda como respaldo (su clave gratuita no sirve en Perú).
import { districtOutlook, levelLabel, dayName, hourRange, isOutdated } from '../shared/official-domain.mjs';

const MAX_SMS = 300;
const TEXTBELT = 'https://textbelt.com/text';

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

const twilioReady = () => Boolean(
  process.env.TWILIO_ACCOUNT_SID
  && process.env.TWILIO_FROM
  && (process.env.TWILIO_AUTH_TOKEN || (process.env.TWILIO_API_KEY && process.env.TWILIO_API_SECRET))
);

export function smsProvider() {
  const named = (process.env.KAUSAY_SMS_PROVIDER || '').trim().toLowerCase();
  if (named === 'twilio' || named === 'textbelt') return named;
  return twilioReady() ? 'twilio' : 'textbelt';
}

async function sendTextbelt({ phone, message, apiKey = process.env.KAUSAY_SMS_KEY || 'textbelt', fetchImpl, timeout }) {
  if (!apiKey) throw Error('Falta KAUSAY_SMS_KEY.');
  const response = await fetchImpl(TEXTBELT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, message, key: apiKey }),
    signal: AbortSignal.timeout(timeout)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success !== true) throw Error(body.error || ('TextBelt HTTP ' + response.status));
  return { provider: 'textbelt', id: body.textId ?? null, quota: body.quotaRemaining ?? null, phone };
}

async function sendTwilio({ phone, message, fetchImpl, timeout }) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID || '';
  const from = process.env.TWILIO_FROM || '';
  const apiKey = process.env.TWILIO_API_KEY || '';
  const apiSecret = process.env.TWILIO_API_SECRET || '';
  const authToken = process.env.TWILIO_AUTH_TOKEN || '';
  // Auth: API Key (SK… + secret) o Auth Token clásico.
  const user = apiKey || accountSid;
  const pass = apiKey ? apiSecret : authToken;
  if (!accountSid || !from || !user || !pass) throw Error('Faltan credenciales Twilio (ACCOUNT_SID, FROM y Auth Token o API Key).');
  if (!accountSid.startsWith('AC')) throw Error('TWILIO_ACCOUNT_SID debe empezar con AC (está en el inicio de la consola).');
  const url = 'https://api.twilio.com/2010-04-01/Accounts/' + encodeURIComponent(accountSid) + '/Messages.json';
  // Trial: Body = nombre de plantilla (sms_account_alerts, …). Cuenta de pago: texto libre del clima.
  const template = (process.env.KAUSAY_SMS_TWILIO_TEMPLATE || '').trim();
  const body = new URLSearchParams({ To: phone, From: from, Body: template || message });
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(user + ':' + pass).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body,
    signal: AbortSignal.timeout(timeout)
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = json.message || json.error_message || ('Twilio HTTP ' + response.status);
    // Trial 2026+: Body debe ser un nombre de plantilla (sms_account_alerts, …); el texto libre exige cuenta de pago.
    if (/invalid template name|predefined sms templates/i.test(detail)) {
      throw Error('Twilio trial no permite texto libre. Mejora la cuenta en twilio.com/console o usa KAUSAY_SMS_TWILIO_TEMPLATE=sms_account_alerts (solo plantilla).');
    }
    throw Error(detail);
  }
  return { provider: 'twilio', id: json.sid ?? null, quota: null, phone };
}

export async function sendSms({ phone, message, provider = smsProvider(), fetchImpl = fetch, timeout = 15000, apiKey } = {}) {
  const to = peruPhone(phone);
  if (!to) throw Error('Celular inválido.');
  const text = String(message || '').trim().slice(0, MAX_SMS);
  if (!text) throw Error('Mensaje vacío.');
  if (provider === 'twilio') return sendTwilio({ phone: to, message: text, fetchImpl, timeout });
  return sendTextbelt({ phone: to, message: text, apiKey, fetchImpl, timeout });
}
