import { icon } from './icons.js';
import { districtOutlook, dayLevel, mapImageUrl, nearestStations, districtMessage, riverLine, hourRange, dayName, normalizedName, LEVELS, isOutdated, levelLabel, dayOpen, riverLevel, districtHistory, floodMapUrl, districtNowcast } from './official-domain.mjs';
import { prepare, districtAt } from './geo.mjs';
import { createDistrictMap } from './district-map.js';

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stamp = v => v ? new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(v)) : '';
const upper = v => v.charAt(0).toUpperCase() + v.slice(1);
const unique = list => [...new Set(list)];
const DEFAULT = '200101', KEY = 'kausay.district';
const PENDING = '<div class="skeleton-card" aria-hidden="true"><div class="skeleton-bar"></div><div class="skeleton-line wide"></div><div class="skeleton-line short"></div></div>';
let index = [], avisos = { items: [], status: 'never' }, rios = { stations: [] }, district = null, mapPeriod = 'today', districtMap = null, shapes = null, past = null, ahora = null, aid = null;

// Sin tiempo máximo, una red colgada dejaba la página en «Consultando SENAMHI…» para siempre.
async function getJson(url, ms = 15000) { const r = await fetch(url, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }
function toast(text) { const t = $('#toast'); t.textContent = text; t.hidden = false; setTimeout(() => { t.hidden = true; }, 4000); }
const limits = () => shapes ??= getJson('data/v1/limites.json', 60000).then(list => list.map(s => ({ ...s, shape: prepare(s.polygons) })));
const shareUrl = () => location.origin + location.pathname + '?d=' + district.id;

function pick(id, remember = true) {
  district = index.find(d => d.id === id) || index.find(d => d.id === DEFAULT) || index[0];
  $('#district').value = district.id;
  if (remember) { try { localStorage.setItem(KEY, district.id); } catch { /* sin almacenamiento: solo no se recuerda */ } history.replaceState(null, '', '?d=' + district.id + location.hash); }
  render();
}

function renderPicker() {
  const group = d => d.department + ' · ' + d.province;
  $('#district').innerHTML = unique(index.map(group)).map(g => '<optgroup label="' + esc(g) + '">' + index.filter(d => group(d) === g).sort((a, b) => a.name.localeCompare(b.name, 'es')).map(d => '<option value="' + d.id + '">' + esc(d.name) + '</option>').join('') + '</optgroup>').join('');
}

function outlookCard(o, label, old) {
  const numbers = unique(o.warnings.map(w => w.number)).join(', ');
  return '<article class="official-card outlook-card level-' + (old && !o.level ? 'unknown' : o.level) + '"><div class="level-banner"><strong>' + label + '</strong><span>' + esc(levelLabel(o, old)) + '</span></div><div class="official-body"><p class="official-when">' + esc(upper(dayName(o.date))) + (o.level ? ' · ' + esc(hourRange(o.start, o.end)) : '') + '</p>' +
    (o.level ? '<p>' + esc(o.advice) + '</p><a class="text-link" href="' + esc(o.warnings[0].sourceUrl) + '" target="_blank" rel="noopener noreferrer">Aviso ' + esc(numbers) + icon('external') + '</a>' : '') + '</div></article>';
}

// Acopio de CercaPerú: información ciudadana, marcada como verificada o no; el contacto queda en su sitio.
const shortDay = d => new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(d + 'T12:00:00Z'));
function aidItem(p) {
  const when = [p.hasta ? 'Hasta el ' + shortDay(p.hasta) : '', p.horario || ''].filter(Boolean).join(' · ');
  return '<li><p class="aid-name"><strong>' + esc(p.nombre) + '</strong><span class="badge ' + (p.verificado ? 'observed' : 'impact') + '">' + (p.verificado ? 'Verificado por CercaPerú' : 'Sin verificar') + '</span></p>' +
    (p.direccion ? '<p>' + esc(p.direccion) + (p.referencia ? ' · ' + esc(p.referencia) : '') + '</p>' : '') +
    (when ? '<p>' + esc(when) + '</p>' : '') + (p.recibe?.length ? '<p>Recibe: ' + esc(p.recibe.join(', ')) + '</p>' : '') + '</li>';
}

function riverItem(s) {
  const level = riverLevel(s);
  return '<li class="river level-' + level + (s.stale ? ' stale' : '') + '"><span class="river-dot" aria-hidden="true"></span><span>' + esc(riverLine(s)) + (s.km == null ? '' : ' · ' + s.km + ' km') + '</span></li>';
}

function dayHtml(item, day, level, exact) {
  const areas = day.areas.filter(a => a.name === district.department).map(a => { const provinces = a.provinces.filter(p => normalizedName(p.name) === normalizedName(district.province)); return { ...a, boundingBox: provinces[0]?.boundingBox || a.boundingBox }; });
  const image = mapImageUrl(day, areas);
  return '<section class="warning-day"><h4>' + esc(upper(dayName(day.date))) + ' · ' + esc(hourRange(day.start, day.end)) + '</h4><p class="day-level level-' + level + '">' + esc(district.name) + ': ' + esc((exact ? '' : 'hasta ') + LEVELS[level].toLowerCase()) + '</p>' +
    plainText(day, level) + '<p>' + esc(day.description) + '</p>' +
    (image ? '<details class="daily-map"><summary>Mapa oficial del día</summary><img data-map-src="' + esc(image) + '" alt="Mapa de peligro de SENAMHI, ' + esc(dayName(day.date)) + '" loading="lazy"><p class="map-error" role="status" hidden>El mapa no respondió.</p></details>' : '') + '</section>';
}

// Explicación de IA solo si es del mismo departamento y nivel que el distrito y pasó el validador.
function plainText(day, level) {
  const e = (day.explicaciones || []).find(x => x.metodo === 'gemini' && x.nivel === level && x.lugar === district.department);
  return e ? '<p class="plain-text"><span class="ai-tag">IA</span>' + esc(e.texto) + '</p>' : '';
}

const clock = v => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(v));
// Lluvia de las próximas 2 horas: solo aparece si SENAMHI prevé lluvia moderada o más en el distrito.
function nowcastCard(n) {
  if (!n) return '';
  return '<article class="official-card outlook-card nowcast-card level-' + n.level + '"><div class="level-banner"><strong>Próximas 2 horas</strong><span>' + esc(n.name) + '</span></div><div class="official-body"><p class="official-when">' +
    n.hits.map(h => esc(h.kind === 'ahora' ? 'Ahora' : clock(h.at)) + ': ' + esc(LEVELS[h.level].toLowerCase())).join(' · ') + '</p>' + (n.advice ? '<p>' + esc(n.advice) + '</p>' : '') +
    '<a class="text-link" href="' + esc(n.sourceUrl) + '" target="_blank" rel="noopener noreferrer">SENAMHI · ' + esc(clock(n.emittedAt)) + icon('external') + '</a></div></article>';
}

function card(item, days) {
  return '<article class="official-card"><div class="official-body"><div class="warning-heading"><h3>Lluvias · Aviso ' + esc(item.number) + '</h3>' + (item.stale ? '<span class="warning-stale">Copia sin actualizar</span>' : '') + '</div>' +
    days.map(x => dayHtml(item, x.day, x.level, x.exact)).join('') +
    '<a href="' + esc(item.sourceUrl) + '" target="_blank" rel="noopener noreferrer" class="map-link">' + icon('map') + 'Abrir aviso en SENAMHI</a>' +
    '<details class="official-original"><summary>Texto de SENAMHI</summary><p>' + esc(item.description) + '</p></details>' +
    '<p class="official-meta">Emitido ' + esc(stamp(item.issuedAt)) + ' · Consultado ' + esc(stamp(item.retrievedAt)) + '</p></div></article>';
}

function renderStatus() {
  // Una copia guardada sin conexión dice stale:false aunque tenga días: se mide su edad.
  const uncertain = (avisos.status !== 'never' && isOutdated(avisos)) || ['error', 'partial', 'disabled'].includes(avisos.status);
  const status = $('#official-status');
  status.className = 'connection-status' + (uncertain ? ' connection-stale' : '');
  status.textContent = avisos.status === 'partial' ? 'Actualización incompleta · ' + (avisos.failures?.length || 0) + ' aviso(s) pendientes' :
    uncertain ? (avisos.lastSuccessAt ? 'Sin actualizar desde ' + stamp(avisos.lastSuccessAt) : 'Sin conexión con SENAMHI') :
      avisos.lastSuccessAt ? 'Consultado ' + stamp(avisos.lastSuccessAt) : 'Consultando SENAMHI…';
}

function renderMap() {
  if (!districtMap || !avisos.lastSuccessAt) return;
  const levels = {}, labels = {};
  for (const d of index) { const o = districtOutlook(avisos.items, d, { period: mapPeriod }); levels[d.id] = o.level; labels[d.id] = d.name + ' · ' + (o.level && !o.exact ? 'hasta ' : '') + o.name.toLowerCase(); }
  districtMap.update(levels, labels, district.id);
}

function render() {
  if (!district) return;
  renderStatus();
  const today = districtOutlook(avisos.items, district), tomorrow = districtOutlook(avisos.items, district, { period: 'tomorrow' });
  const near = nearestStations(rios.stations, district);
  // Sin una consulta completa o reciente no se afirma «Sin aviso».
  const ready = Boolean(avisos.lastSuccessAt), old = isOutdated(avisos);
  $('#nowcast').innerHTML = nowcastCard(districtNowcast(ahora, district.id));
  $('#outlook').innerHTML = ready ? outlookCard(today, 'Hoy', old) + outlookCard(tomorrow, 'Mañana', old) :
    avisos.status === 'never' ? PENDING : '<p class="error">Sin datos recientes.</p>';
  $('#share-whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(ready && !old ? districtMessage({ district, today, tomorrow, stations: near.slice(0, 2), url: shareUrl() }) : shareUrl());
  $('#rivers-near').innerHTML = near.length ? near.map(riverItem).join('') : '<li class="river stale">Sin datos de ríos</li>';
  $('#rivers-all').innerHTML = (rios.stations || []).map(riverItem).join('');
  const lines = districtHistory(past, district.id);
  $('#background-section').hidden = !lines.length;
  $('#background').innerHTML = lines.map(l => '<li' + (l.alert ? ' class="alert"' : '') + '>' + esc(l.text) + '</li>').join('');
  const points = (aid?.puntos || []).filter(p => p.distrito === district.id);
  $('#aid-section').hidden = !points.length;
  $('#aid-list').innerHTML = points.map(aidItem).join('');
  if (points[0]?.enlace?.startsWith('https://cercaperu.com/')) $('#aid-link').href = points[0].enlace;
  showFlood();
  const time = Date.now();
  const cards = avisos.items.map(item => ({ item, days: (item.days || []).filter(day => dayOpen(day, time)).map(day => ({ day, ...dayLevel(item, day, district) })).filter(x => x.level >= 2) })).filter(x => x.days.length);
  $('#official-list').setAttribute('aria-busy', 'false');
  $('#official-list').innerHTML = cards.map(x => card(x.item, x.days)).join('');
  renderMap();
}

async function update() {
  try {
    const edition = await getJson('data/v1/edicion.json');
    if (!Array.isArray(edition.avisos?.items) || !Array.isArray(edition.rios?.stations)) throw Error('Edición inválida');
    avisos = edition.avisos;
    ahora = edition.ahora || null;
    rios = isOutdated(edition.rios) ? markRiversStale(edition.rios) : edition.rios;
  } catch {
    avisos = { ...avisos, status: 'error', stale: true, items: avisos.items.map(i => ({ ...i, stale: true })) };
    rios = markRiversStale(rios);
  }
  render();
}

// La imagen de Geo Perú se pide solo con el panel abierto y se cambia con el distrito.
function showFlood() {
  const img = $('#flood-map'), url = floodMapUrl(district?.box);
  if (!$('#flood-panel').open || !url || img.getAttribute('src') === url) return;
  $('#flood-error').hidden = true;
  $('#flood-outline').innerHTML = '';
  img.alt = 'Riesgo de inundación con El Niño en ' + district.name;
  img.src = url;
  $('#flood-wrap').hidden = false;
  // Contorno del distrito sobre la imagen, con el mismo recuadro que se pidió a Geo Perú.
  const [w, s, e, n] = new URL(url).searchParams.get('bbox').split(',').map(Number), id = district.id;
  const xy = ([x, y]) => ((x - w) / (e - w) * 100).toFixed(2) + ' ' + ((n - y) / (n - s) * 100).toFixed(2);
  limits().then(list => {
    const shape = list.find(item => item.id === id);
    if (shape && img.getAttribute('src') === url) $('#flood-outline').innerHTML = '<path d="' + shape.polygons.map(p => p.map(r => 'M' + r.map(xy).join('L') + 'Z').join('')).join('') + '"/>';
  }, () => {});
}

function markRiversStale(snapshot) {
  return { ...snapshot, stations: snapshot.stations.map(station => ({ ...station, stale: true })) };
}

function bindDetails() {
  document.getElementById('official-list').addEventListener('toggle', event => {
    const details = event.target;
    if (!details.open) return;
    if (details.classList.contains('daily-map')) {
      const img = details.querySelector('img');
      if (img.src) return;
      img.addEventListener('error', () => { img.hidden = true; details.querySelector('.map-error').hidden = false; }, { once: true });
      img.src = img.dataset.mapSrc;
    }
  }, true);
}

export async function initOfficialForecasts() {
  try { index = await getJson('data/v1/distritos.json'); }
  catch { $('#outlook').innerHTML = '<p class="error">No pudimos cargar los distritos. Revisa tu conexión.</p>'; return; }
  renderPicker();
  let saved = null; try { saved = localStorage.getItem(KEY); } catch { /* sin almacenamiento */ }
  pick(new URLSearchParams(location.search).get('d') || saved || DEFAULT, false);
  $('#district').addEventListener('change', e => pick(e.target.value));
  $('#copy-link').addEventListener('click', () => navigator.clipboard.writeText(shareUrl()).then(() => toast('Enlace copiado'), () => toast(shareUrl())));
  $('#locate').addEventListener('click', () => {
    if (!navigator.geolocation) return toast('Tu navegador no comparte la ubicación.');
    navigator.geolocation.getCurrentPosition(async position => {
      try { const hit = districtAt(await limits(), [position.coords.longitude, position.coords.latitude]); if (hit) pick(hit.id); else toast('Tu ubicación está fuera de Piura y Tumbes.'); }
      catch { toast('No pudimos cargar los límites distritales.'); }
    }, () => toast('No pudimos obtener tu ubicación.'), { timeout: 10000, maximumAge: 600000 });
  });
  $('#district-map-panel').addEventListener('toggle', async event => {
    if (!event.target.open || districtMap) return;
    try { districtMap = createDistrictMap($('#district-map'), await limits(), id => pick(id)); renderMap(); }
    catch { $('#district-map').innerHTML = '<p class="error">No pudimos cargar el mapa.</p>'; }
  });
  document.querySelectorAll('[data-map-period]').forEach(button => button.addEventListener('click', () => {
    mapPeriod = button.dataset.mapPeriod;
    document.querySelectorAll('[data-map-period]').forEach(b => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); });
    renderMap();
  }));
  bindDetails();
  $('#flood-map').addEventListener('error', () => { $('#flood-wrap').hidden = true; $('#flood-error').hidden = false; });
  $('#flood-panel').addEventListener('toggle', showFlood);
  // Sin antecedentes la página funciona igual: solo no muestra esa sección.
  getJson('data/v1/antecedentes.json').then(data => { past = data; render(); }, () => {});
  getJson('data/v1/ayuda.json').then(data => { aid = data; render(); }, () => {});
  await update();
  setInterval(update, 60000);
}
