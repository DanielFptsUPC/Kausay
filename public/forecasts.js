import { forecastWindow, highProbability, probabilityLabel } from './forecast-rules.mjs';
import { icon } from './icons.js';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const time = value => value ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)} · ${value.slice(11, 16)}` : 'Sin documentar';
export function forecastDetails(event) {
  if (event.category !== 'Pronóstico') return '';
  return `<section class="forecast-detail note-box"><h3>Qué se prevé</h3><dl class="details"><div><dt>Estado temporal</dt><dd>${escape(forecastWindow(event))}</dd></div><div><dt>Origen</dt><dd>${escape(event.forecastOrigin || 'Sin documentar')}</dd></div><div><dt>Emisor</dt><dd>${escape(event.forecastIssuer)}</dd></div><div><dt>Modelo / producto</dt><dd>${escape(event.forecastModel || 'No especificado')}</dd></div><div><dt>Emitido</dt><dd>${escape(time(event.forecastIssuedAt))}</dd></div><div><dt>Vigencia (hora de Perú)</dt><dd>${escape(time(event.forecastStart))}<br>hasta ${escape(time(event.forecastEnd))}</dd></div><div><dt>Intensidad</dt><dd>${escape(event.forecastIntensity)}</dd></div><div><dt>Probabilidad</dt><dd>${escape(probabilityLabel(event))}</dd></div></dl><p><strong>Fundamento publicado:</strong> ${escape(event.probabilityBasis || 'La fuente no especifica una probabilidad.')}</p><p class="muted">Un pronóstico no confirma un impacto. Su vigencia temporal no garantiza que no exista una actualización posterior de la fuente.</p></section>`;
}
export function renderForecasts(data, showEvent, newForecast) {
  const region = document.querySelector('#forecast-department').value;
  const state = document.querySelector('#forecast-state').value;
  const onlyHigh = document.querySelector('#forecast-probability').value === 'high';
  const records = data.events.filter(event => {
    if (event.category !== 'Pronóstico' || (region && event.department !== region)) return false;
    const window = forecastWindow(event);
    if (state === 'ready' && (event.status !== 'Revisado' || !['Próximo', 'Dentro de su vigencia'].includes(window))) return false;
    if (state === 'pending' && event.status !== 'Pendiente de revisión') return false;
    if (state === 'expired' && window !== 'Vencido') return false;
    return !onlyHigh || highProbability(event);
  }).sort((a, b) => (a.forecastStart || '').localeCompare(b.forecastStart || ''));
  document.querySelector('#forecast-count').textContent = `${records.length} ${records.length === 1 ? 'pronóstico' : 'pronósticos'}`;
  document.querySelector('#forecast-list').innerHTML = records.length ? records.map(event => {
    const window = forecastWindow(event);
    return `<article class="forecast-card ${window === 'Vencido' ? 'expired' : ''}"><div class="badges"><span class="badge forecast">${escape(window)}</span><span class="badge ${event.forecastOrigin === 'Oficial' ? 'observed' : 'impact'}">${escape(event.forecastOrigin || 'Origen sin documentar')}</span><span class="review">${escape(event.status)}</span></div><div class="forecast-card-heading"><div><p class="eyebrow">${escape(event.department)} · ${escape(event.hazard)}</p><h3>${escape(event.title)}</h3><p class="location">${escape(event.locality)}</p></div><div class="probability-chip"><small>PROBABILIDAD PUBLICADA</small><strong>${escape(probabilityLabel(event))}</strong></div></div><dl class="forecast-metrics"><div><dt>Desde · hora Perú</dt><dd>${escape(time(event.forecastStart))}</dd></div><div><dt>Hasta · hora Perú</dt><dd>${escape(time(event.forecastEnd))}</dd></div><div><dt>Intensidad prevista</dt><dd>${escape(event.forecastIntensity || 'No especificada')}</dd></div></dl><p class="event-summary">${escape(event.summary)}</p><div class="event-bottom"><span>${escape(event.forecastIssuer || 'Emisor sin documentar')} · Emitido ${escape(time(event.forecastIssuedAt))}</span><button class="text-link" data-forecast="${escape(event.id)}">Ver fundamento y fuente</button></div></article>`;
  }).join('') : `<div class="empty">${icon('empty')}<h3>No hay pronósticos con estos filtros.</h3><p>Los avisos oficiales de SENAMHI están en la pestaña Avisos.</p><button class="secondary" id="empty-forecast">${icon('plus')}Registrar pronóstico</button></div>`;
  document.querySelectorAll('[data-forecast]').forEach(button => button.addEventListener('click', () => showEvent(button.dataset.forecast)));
  document.querySelector('#empty-forecast')?.addEventListener('click', newForecast);
}
export function syncForecastEditor(form) {
  const enabled = form.elements.category.value === 'Pronóstico';
  const fieldset = document.querySelector('#forecast-fields');
  fieldset.hidden = !enabled;
  fieldset.disabled = !enabled;
  form.elements.occurredAt.closest('label').hidden = enabled;
  form.elements.occurredAt.required = !enabled;
  const percentage = enabled && form.elements.probabilityKind.value === 'Porcentaje publicado';
  document.querySelector('#percentage-field').hidden = !percentage;
  form.elements.probabilityPercent.disabled = !percentage;
  form.elements.probabilityPercent.required = percentage;
  form.elements.probabilityBasis.required = enabled && form.elements.probabilityKind.value !== 'No especificada';
  if (!percentage) form.elements.probabilityPercent.value = '';
}
