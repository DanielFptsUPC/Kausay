import { initOfficialForecasts } from './official-forecasts.js';
import { icon, hydrateIcons } from './icons.js';
import { initVerifier } from './verify.js';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const safeUrl = value => { try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? esc(url.href) : '#'; } catch { return '#'; } };

// Cada pestaña tiene su dirección (#avisos, #fuentes…): el botón atrás y los enlaces funcionan.
const ROUTES = { avisos: 'forecasts', verificar: 'check', fuentes: 'sources', proyecto: 'about' };
function showView(moveFocus) {
  const view = ROUTES[location.hash.slice(1)] || 'forecasts';
  document.querySelectorAll('[data-view]').forEach(link => {
    const current = link.dataset.view === view;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('.view').forEach(section => { section.hidden = section.id !== view + '-view'; });
  if (moveFocus) { document.querySelector(`#${view}-view .page-title`)?.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}

function sourceCard(source) {
  const integration = source.id === 'senamhi-avisos' ? 'Automática cada 15 minutos' : source.integration;
  return `<article class="source-card"><div class="badges"><span class="badge ${source.kind === 'Oficial' ? 'observed' : 'impact'}">${esc(source.kind)}</span><span class="meta">${esc(source.role)}</span></div><h3>${esc(source.name)}</h3><p>${esc(source.description)}</p><dl><div><dt>Cobertura</dt><dd>${esc(source.coverage)}</dd></div><div><dt>Formato</dt><dd>${esc(source.access)}</dd></div><div><dt>Conexión</dt><dd>${esc(integration)}</dd></div></dl><a class="text-link" href="${safeUrl(source.url)}" target="_blank" rel="noopener noreferrer">Abrir fuente${icon('external')}</a></article>`;
}

async function loadSources() {
  try {
    const response = await fetch('data/v1/fuentes.json');
    if (!response.ok) throw new Error();
    const sources = await response.json();
    $('#source-count').textContent = `${sources.length} fuentes`;
    $('#sources-list').innerHTML = sources.map(sourceCard).join('');
  } catch { $('#sources-list').innerHTML = '<p class="error">No pudimos cargar las fuentes.</p>'; }
}

window.addEventListener('hashchange', () => showView(true));
showView(false);
hydrateIcons();
initOfficialForecasts();
initVerifier();
loadSources();
// Sin service worker la página funciona igual; solo pierde la copia sin conexión.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
