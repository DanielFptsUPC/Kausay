// Widget para medios y municipios: <iframe src="widget.html?d=UBIGEO">.
import { districtOutlook, isOutdated, levelLabel } from './official-domain.mjs';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const id = new URLSearchParams(location.search).get('d') || '200101';
const getJson = async url => { const r = await fetch(url); if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); };
const banner = (o, label, old) => `<article class="official-card outlook-card level-${old && !o.level ? 'unknown' : o.level}"><div class="level-banner"><strong>${label}</strong><span>${esc(levelLabel(o, old))}</span></div></article>`;

async function render() {
  try {
    const [index, { avisos }] = await Promise.all([getJson('data/v1/distritos.json'), getJson('data/v1/edicion.json')]);
    const district = index.find(d => d.id === id) || index[0];
    if (!avisos.lastSuccessAt) throw Error('Sin consulta completa a SENAMHI');
    const old = isOutdated(avisos);
    $('widget-title').textContent = district.name + ' · ' + district.province;
    $('widget-link').href = './?d=' + encodeURIComponent(district.id);
    $('widget-outlook').innerHTML = banner(districtOutlook(avisos.items, district), 'Hoy', old) + banner(districtOutlook(avisos.items, district, { period: 'tomorrow' }), 'Mañana', old);
  } catch { $('widget-outlook').innerHTML = '<p class="error">Sin conexión con Kausay.</p>'; }
}
render();
setInterval(render, 5 * 60 * 1000);
