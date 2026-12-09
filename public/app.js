import { initOfficialForecasts, enableLocalFeatures } from './official-forecasts.js';
import { renderForecasts, forecastDetails, syncForecastEditor } from './forecasts.js';
import { icon, hydrateIcons } from './icons.js';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const safeUrl = value => { try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? esc(url.href) : '#'; } catch { return '#'; } };
const date = value => value ? new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Lima' }).format(new Date(value.length === 10 ? value + 'T12:00:00-05:00' : value)) : 'Sin revisión';
let data = { sources: [], events: [] }, department = '', activeId = null, editable = false;
let lastFocus;
const openDialog = id => { lastFocus = document.activeElement; $(id).showModal(); };
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('close', () => lastFocus?.focus()));
const categoryClass = category => category === 'Observación' ? 'observed' : category === 'Pronóstico' ? 'forecast' : 'impact';
function visibleEvents() {
  const query = $('#search').value.trim().toLocaleLowerCase('es');
  return data.events.filter(event => (!department || event.department === department) && (!$('#category-filter').value || event.category === $('#category-filter').value) && (!$('#status-filter').value || event.status === $('#status-filter').value) && (!query || [event.title, event.locality, event.district, event.province, event.summary].join(' ').toLocaleLowerCase('es').includes(query))).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.updatedAt.localeCompare(a.updatedAt));
}
function render() {
  renderForecasts(data, showEvent, newForecast);
  const events = visibleEvents();
  const regional = data.events.filter(event => !department || event.department === department);
  $('#result-count').textContent = `${events.length} ${events.length === 1 ? 'registro' : 'registros'}`;
  $('#download').href = 'api/export' + (department ? '?department=' + encodeURIComponent(department) : '');
  $('#download-label').textContent = department ? `Descargar ${department} (CSV)` : 'Descargar CSV';
  $('#events-list').innerHTML = events.length ? events.map(event => `<article class="event-card"><div class="event-date"><span>${esc(event.occurredAt.slice(8))}</span><small>${esc(new Intl.DateTimeFormat('es-PE', { month: 'short', timeZone: 'America/Lima' }).format(new Date(event.occurredAt + 'T12:00:00-05:00')))} ${esc(event.occurredAt.slice(0, 4))}</small></div><div class="event-body"><div class="badges"><span class="badge ${categoryClass(event.category)}">${esc(event.category)}</span><span class="review ${event.status === 'Revisado' ? 'reviewed' : ''}">${icon(event.status === 'Revisado' ? 'reviewed' : 'pending')}${esc(event.status)}</span>${event.isSeed ? '<span class="seed-label">Archivo inicial</span>' : ''}</div><h3><button class="event-title" data-event="${esc(event.id)}">${esc(event.title)}</button></h3><p class="location">${esc([event.locality, event.district, event.department].filter(Boolean).join(' · '))}</p><p class="event-summary">${esc(event.summary)}</p><div class="event-bottom"><span>${esc(event.sourceIds.map(id => data.sources.find(source => source.id === id)?.name || id).join(', '))} · Publicado ${esc(date(event.publishedAt))}</span><button class="text-link" data-event="${esc(event.id)}">Ver ficha</button></div></div></article>`).join('') : `<div class="empty">${icon('empty')}<h3>${department === 'Piura' && !regional.length ? 'Piura todavía no tiene registros.' : 'No hay registros con estos filtros.'}</h3><button class="secondary" id="empty-add">Registrar un evento</button></div>`;
  $('#empty-add')?.addEventListener('click', () => editEvent());
  document.querySelectorAll('[data-event]').forEach(button => button.addEventListener('click', () => showEvent(button.dataset.event)));
}
function renderSources() {
  $('#source-count').textContent = `${data.sources.length} fuentes`;
  $('#sources-list').innerHTML = data.sources.map(source => {
    const integration = source.id === 'senamhi-avisos' ? 'Automática cada 15 minutos' : source.integration;
    return `<article class="source-card"><div class="badges"><span class="badge ${source.kind === 'Oficial' ? 'observed' : 'impact'}">${esc(source.kind)}</span><span class="meta">${esc(source.role)}</span></div><h3>${esc(source.name)}</h3><p>${esc(source.description)}</p><dl><div><dt>Cobertura</dt><dd>${esc(source.coverage)}</dd></div><div><dt>Formato</dt><dd>${esc(source.access)}</dd></div><div><dt>Conexión</dt><dd>${esc(integration)}</dd></div></dl><a class="text-link" href="${safeUrl(source.url)}" target="_blank" rel="noopener noreferrer">Abrir fuente${icon('external')}</a></article>`;
  }).join('');
  $('#event-form').elements.sourceId.innerHTML = data.sources.map(source => `<option value="${esc(source.id)}">${esc(source.name)}</option>`).join('');
}
function showEvent(id) {
  const event = data.events.find(item => item.id === id);
  if (!event) return;
  activeId = id;
  $('#detail-content').innerHTML = `<p class="eyebrow">${esc(event.department)} / ${esc(event.hazard)}</p><h2 id="detail-title">${esc(event.title)}</h2><div class="badges"><span class="badge ${categoryClass(event.category)}">${esc(event.category)}</span><span class="review">${esc(event.status)}</span></div><p class="detail-summary">${esc(event.summary)}</p><dl class="details"><div><dt>Lugar</dt><dd>${esc([event.locality, event.district, event.province, event.department].filter(Boolean).join(' · '))}</dd></div><div><dt>Fecha del evento</dt><dd>${esc(date(event.occurredAt))}</dd></div><div><dt>Publicación de la fuente</dt><dd>${esc(date(event.publishedAt))}</dd></div><div><dt>Última revisión editorial</dt><dd>${esc(date(event.reviewedAt))}</dd></div></dl><a class="source-link" href="${safeUrl(event.evidenceUrl)}" target="_blank" rel="noopener noreferrer">Abrir el reporte original${icon('external')}</a><div class="note-box"><strong>Nota editorial</strong><p>${esc(event.note || 'Sin nota adicional.')}</p></div><h3 class="history-heading">Historial del registro</h3><ol class="history">${event.history.map(item => `<li><span>${esc(date(item.at))} · ${esc(item.action)}</span><p>${esc(item.note)}</p>${item.previous ? `<details><summary>Consultar versión anterior</summary><p><strong>${esc(item.previous.title)}</strong></p><p>${esc(item.previous.summary)}</p><p>Estado: ${esc(item.previous.status)} · Fuente: <a href="${safeUrl(item.previous.evidenceUrl)}" target="_blank" rel="noopener noreferrer">reporte anterior${icon('external')}</a></p></details>` : ''}</li>`).join('')}</ol>`;
  $('#detail-content .source-link').insertAdjacentHTML('beforebegin', forecastDetails(event));
  openDialog('#detail-dialog');
}
function editEvent(id) {
  const form = $('#event-form');
  form.reset();
  $('#form-error').hidden = true;
  const event = data.events.find(item => item.id === id);
  form.elements.id.value = event?.id || '';
  $('#editor-title').textContent = event ? 'Actualizar el registro' : 'Registrar un evento';
  if (event) {
    for (const [key, value] of Object.entries(event)) if (form.elements.namedItem(key) && typeof value === 'string') form.elements.namedItem(key).value = value;
    form.elements.sourceId.value = event.sourceIds[0];
    form.elements.probabilityPercent.value = event.probabilityPercent ?? '';
    form.elements.note.value = '';
    // Cada cambio vuelve a revisión; la persona puede marcarlo revisado con una nueva nota.
    form.elements.status.value = 'Pendiente de revisión';
  } else if (department) form.elements.department.value = department;
  if ($('#detail-dialog').open) $('#detail-dialog').close();
  syncForecastEditor(form);
  openDialog('#editor-dialog');
}
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
// Cada pestaña tiene su dirección (#avisos, #archivo…): el botón atrás y los enlaces funcionan.
const ROUTES = { avisos: 'forecasts', archivo: 'events', fuentes: 'sources', proyecto: 'about' };
function showView(moveFocus) {
  let view = ROUTES[location.hash.slice(1)] || 'forecasts';
  if (view === 'events' && !editable) view = 'forecasts';
  document.querySelectorAll('[data-view]').forEach(link => {
    const current = link.dataset.view === view;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('.view').forEach(section => { section.hidden = section.id !== view + '-view'; });
  if (moveFocus) document.querySelector(`#${view}-view .page-title`)?.focus({ preventScroll: true });
  if (moveFocus) window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => showView(true));
showView(false);
document.querySelectorAll('[data-department]').forEach(button => button.addEventListener('click', () => {
  department = button.dataset.department;
  document.querySelectorAll('[data-department]').forEach(item => { item.classList.toggle('selected', item === button); item.setAttribute('aria-pressed', String(item === button)); });
  render();
}));
function newForecast() { editEvent(); const form = $('#event-form'); form.elements.category.value = 'Pronóstico'; syncForecastEditor(form); $('#editor-title').textContent = 'Registrar un pronóstico'; }
$('#new-forecast').addEventListener('click', newForecast);
for (const id of ['#forecast-department', '#forecast-state', '#forecast-probability']) $(id).addEventListener('change', () => renderForecasts(data, showEvent, newForecast));
$('#event-form').elements.category.addEventListener('change', () => syncForecastEditor($('#event-form')));
$('#event-form').elements.probabilityKind.addEventListener('change', () => syncForecastEditor($('#event-form')));
setInterval(() => { if (!$('#events-view').hidden) renderForecasts(data, showEvent, newForecast); }, 60000);
$('#search').addEventListener('input', render);
$('#category-filter').addEventListener('change', render);
$('#status-filter').addEventListener('change', render);
$('#reset').addEventListener('click', () => { $('#search').value = ''; $('#category-filter').value = ''; $('#status-filter').value = ''; document.querySelector('[data-department=""]').click(); });
$('#new-event').addEventListener('click', () => editEvent());
$('#edit-event').addEventListener('click', () => editEvent(activeId));
$('#event-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const payload = Object.fromEntries(new FormData(form));
  payload.sourceIds = [payload.sourceId];
  if (payload.category === 'Pronóstico') payload.occurredAt = payload.forecastStart.slice(0, 10);
  const id = payload.id;
  $('#save-event').disabled = true;
  $('#save-event').textContent = 'Guardando…';
  try {
    const response = await fetch('api/events' + (id ? '/' + encodeURIComponent(id) : ''), { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    await load();
    $('#editor-dialog').close();
    $('#toast').textContent = id ? 'Registro actualizado. La versión anterior se conserva.' : 'Evento guardado en esta computadora.';
    $('#toast').hidden = false;
    setTimeout(() => $('#toast').hidden = true, 5000);
  } catch (error) { $('#form-error').textContent = error.message; $('#form-error').hidden = false; $('#form-error').focus(); }
  finally { $('#save-event').disabled = false; $('#save-event').textContent = 'Guardar'; }
});
async function load() {
  const response = await fetch('api/data');
  if (!response.ok) throw new Error('No pudimos cargar el archivo. Comprueba que el servidor esté funcionando.');
  data = await response.json();
  render(); renderSources();
}
async function loadPublicSources() {
  try { const response = await fetch('data/v1/fuentes.json'); if (!response.ok) throw new Error(); data = { ...data, sources: await response.json() }; renderSources(); }
  catch { $('#sources-list').innerHTML = '<p class="error">No pudimos cargar las fuentes.</p>'; }
}
hydrateIcons();
initOfficialForecasts();
// Solo la versión local responde api/data: ahí se habilitan el archivo editable y el mapa detallado.
fetch('api/data').then(async response => {
  if (!response.ok) return loadPublicSources();
  editable = true;
  data = await response.json();
  document.querySelectorAll('[data-local]').forEach(element => { element.hidden = false; });
  enableLocalFeatures();
  showView(false);
  render(); renderSources();
}).catch(loadPublicSources);
// Sin service worker la página funciona igual; solo pierde la copia sin conexión.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
