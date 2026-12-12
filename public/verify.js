// Pantalla «¿Es cierto?»: envía el mensaje o la captura a /api/verificar y muestra el veredicto que decide el código.
import { icon } from './icons.js';

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const VERDICTS = ['coincide', 'contradice', 'sin_respaldo', 'no_verificable'];
const MAX_IMAGE = 4 * 1024 * 1024;

const fail = html => { $('#check-result').innerHTML = '<p class="error">' + html + '</p>'; };
const readImage = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1]);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

function render(result) {
  const verdict = VERDICTS.includes(result.verdict) ? result.verdict : 'no_verificable';
  const claims = (result.claims || []).map(c => '<li>' + (c.texto ? '<strong>«' + esc(c.texto) + '»</strong> ' : '') + '<span class="claim-verdict">' + esc(c.label) + '.</span> ' + esc(c.detail) + '</li>').join('');
  $('#check-result').innerHTML = '<article class="official-card verdict-' + verdict + '"><div class="level-banner"><strong>' + esc(result.label) + '</strong></div><div class="official-body">' +
    (result.reason ? '<p>' + esc(result.reason) + '</p>' : '') + (claims ? '<ul class="claim-list">' + claims + '</ul>' : '') +
    '<a class="primary" href="https://wa.me/?text=' + encodeURIComponent(result.message || '') + '" target="_blank" rel="noopener noreferrer">' + icon('share') + 'WhatsApp</a></div></article>';
}

async function submit(event) {
  event.preventDefault();
  const text = $('#check-text').value.trim(), file = $('#check-image').files[0], button = $('#check-submit');
  if (!text && !file) return fail('Pega un mensaje o sube una captura.');
  if (file && file.size > MAX_IMAGE) return fail('La captura pesa más de 4 MB.');
  button.disabled = true;
  $('#check-result').innerHTML = '<p class="connection-status" role="status">Revisando…</p>';
  try {
    const body = { texto: text, imagen: file ? { tipo: file.type, datos: await readImage(file) } : null };
    const response = await fetch('api/verificar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return fail(esc(data.error || 'El verificador no respondió.'));
    render(data);
  } catch {
    fail('El verificador no respondió. <a href="#avisos">Ver avisos</a>');
  } finally {
    button.disabled = false;
  }
}

export function initVerifier() {
  $('#check-form').addEventListener('submit', submit);
}
