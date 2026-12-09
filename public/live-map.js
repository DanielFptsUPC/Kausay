import { buildMapPlan } from './live-map-domain.mjs';
import { createTerrainMap } from './terrain-map.js';

const $ = id => document.getElementById(id);
const fmt = date => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(date + 'T12:00:00-05:00'));
const clock = value => value ? new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value)) : 'Sin consulta';

export function createLiveMap() {
  if (!window.L) {
    $('live-map-state').textContent = 'No se pudo iniciar el mapa. Los avisos siguen disponibles abajo.';
    return { update() {} };
  }
  const L = window.L;
  const map = L.map('territory-map', { minZoom: 5, maxZoom: 17, scrollWheelZoom: false, zoomControl: false });
  L.control.zoom({ position: 'topright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(map);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
  const base = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, keepBuffer: 1,
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
  }).addTo(map);
  map.attributionControl.addAttribution('Avisos © <a href="https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos" target="_blank" rel="noopener">SENAMHI</a>');
  let state = null, zone = {}, period = 'today', preferredDate = '', plan = null;
  let layerSignature = '', zoneSignature = null, layers = [], rainfallVisible = true, opacity = .48;
  let baseFailed = false, layerFailed = false, fitted = false, marker, accuracyCircle;
  const layerErrors = new Set();
  let mode='3d',terrain=null,terrainPromise=null,terrainMessage='',modeNotice='';
  const paintStatus = () => {
    if (!plan) return;
    if(mode==='3d'&&terrainMessage){$('live-map-state').textContent=terrainMessage;return;}
    const message = mode==='2d'&&baseFailed ? 'El mapa base no respondió. Revisa tu conexión.' :
      mode==='2d'&&layerFailed && rainfallVisible ? 'La capa oficial no respondió. Los avisos siguen disponibles abajo.' :
      !plan.count ? (plan.incomplete ? 'No podemos confirmar la cobertura: consulta pendiente.' : 'Sin capa de lluvia para esta selección; no significa ausencia de peligro.') :
      !plan.layers.length ? 'El aviso no incluye una capa cartográfica disponible.' :
      (!rainfallVisible ? 'Capa de lluvia oculta · ' : '') + (plan.incomplete ? 'Actualización incompleta · ' : '') + 'SENAMHI · ' + clock(plan.latestCheck) + ' · consulta cada 15 min';
    $('live-map-state').textContent=modeNotice ? modeNotice+' '+message : message;
  };
  base.on('loading', () => { baseFailed = false; });
  base.on('tileerror', () => { baseFailed = true; paintStatus(); });
  base.on('load', paintStatus);
  map.on('focus', () => map.scrollWheelZoom.enable());
  map.on('blur', () => map.scrollWheelZoom.disable());
  function fit() { if(mode==='3d'){terrain?.fit();return;} if (plan) map.fitBounds(plan.bounds, { padding: [24, 24], maxZoom: 12, animate: false }); }
  function setMode(next,notice=''){
    mode=next;modeNotice=notice;
    $('territory-map').hidden=mode!=='2d';$('territory-map-3d').hidden=mode!=='3d';$('map-3d-controls').hidden=mode!=='3d';
    document.querySelectorAll('[data-map-mode]').forEach(button=>{const selected=button.dataset.mapMode===mode;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));});
    if(mode==='2d'){
      terrain?.setActive(false);if(!map.hasLayer(base))base.addTo(map);
      if(rainfallVisible)layers.forEach(layer=>layer.addTo(map));map.invalidateSize();fitted=false;
    }else{
      map.removeLayer(base);layers.forEach(layer=>map.removeLayer(layer));
      if(terrain){terrain.setActive(true);terrain.resize();}
      if(!terrainPromise){
        terrainMessage='Cargando relieve 3D…';
        terrainPromise=createTerrainMap({onMessage(message){terrainMessage=message;paintStatus();},onUnavailable(message){terrain?.setActive(false);terrain?.destroy();terrain=null;terrainPromise=null;setMode('2d',message+' Vista 2D.');}}).then(view=>{
          terrain=view;terrain.setActive(mode==='3d');if(plan)terrain.update(plan,zone,{opacity,visible:rainfallVisible});
        }).catch(()=>{terrainPromise=null;terrain=null;if(mode==='3d')setMode('2d','3D no disponible en este navegador. Vista 2D.');});
      }
    }
    if(state)draw();
  }
  function draw() {
    plan = buildMapPlan(state, zone, period, preferredDate);
    preferredDate = plan.date;
    const select = $('live-map-date');
    select.replaceChildren(...(plan.dates.length ? plan.dates : ['']).map(date => {
      const option = document.createElement('option'); option.value = date; option.textContent = date ? fmt(date) : 'Sin capa para este periodo'; option.selected = date === plan.date; return option;
    }));
    select.disabled = plan.dates.length < 2;
    const signature = plan.layers.map(l => l.key).join('|');
    if (signature !== layerSignature) {
      layers.forEach(layer => map.removeLayer(layer)); layers = []; layerFailed = false; layerErrors.clear();
      layerSignature = signature;
      for (const entry of plan.layers) {
        const layer = L.tileLayer.wms(entry.url, {
          ...entry.parameters, layers: entry.layer, format: 'image/png', transparent: true,
          version: '1.1.1', crs: L.CRS.EPSG3857, opacity, maxZoom: 17, keepBuffer: 1,
          updateWhenIdle: true
        });
        layer.on('loading', () => { layerErrors.delete(entry.key); layerFailed = layerErrors.size > 0; });
        layer.on('tileerror', () => { layerErrors.add(entry.key); layerFailed = true; paintStatus(); });
        layer.on('load', paintStatus);
        if (rainfallVisible && mode==='2d') layer.addTo(map);
        layers.push(layer);
      }
    }
    const target = JSON.stringify(zone);
    if (mode==='2d'&&(!fitted || target !== zoneSignature)) { fit(); fitted = true; zoneSignature = target; }
    if(mode==='3d')terrain?.update(plan,zone,{opacity,visible:rainfallVisible});
    $('live-map-source').hidden = !plan.layers.length;
    if (plan.layers.length) $('live-map-source').href = plan.layers[0].sourceUrl;
    $('live-map-legend').hidden = !plan.layers.length || !rainfallVisible;
    paintStatus();
  }
  $('live-map-date').addEventListener('change', event => { preferredDate = event.target.value; draw(); });
  $('live-map-rain').addEventListener('change', event => {
    rainfallVisible = event.target.checked;
    if(mode==='2d')layers.forEach(layer => rainfallVisible ? layer.addTo(map) : map.removeLayer(layer));
    terrain?.setVisible(rainfallVisible);
    $('live-map-legend').hidden = !plan?.layers.length || !rainfallVisible;
    paintStatus();
  });
  $('live-map-opacity').addEventListener('input', event => { opacity = Number(event.target.value) / 100; layers.forEach(layer => layer.setOpacity(opacity));terrain?.setOpacity(opacity); });
  $('live-map-fit').addEventListener('click', fit);
  $('live-map-locate').addEventListener('click', () => {
    if(mode==='3d'){terrain?.locate();return;}
    $('live-map-state').textContent = 'Solicitando tu ubicación…';
    map.locate({ setView: true, maxZoom: 12, enableHighAccuracy: false, timeout: 10000 });
  });
  map.on('locationfound', event => {
    if (marker) map.removeLayer(marker); if (accuracyCircle) map.removeLayer(accuracyCircle);
    accuracyCircle = L.circle(event.latlng, { radius: event.accuracy, color: '#1c5ad6', weight: 1, fillOpacity: .08 }).addTo(map);
    marker = L.circleMarker(event.latlng, { radius: 7, color: '#fff', weight: 3, fillColor: '#1c5ad6', fillOpacity: 1 }).addTo(map).bindPopup('Tu ubicación aproximada').openPopup();
    paintStatus();
  });
  map.on('locationerror', () => { $('live-map-state').textContent = 'Ubicación no disponible. Puedes desplazarte por el mapa.'; });
  $('live-map-expand').addEventListener('click', async () => {
    const panel = $('live-map-panel');
    try { if (document.fullscreenElement) await document.exitFullscreen(); else if (panel.requestFullscreen) await panel.requestFullscreen(); else panel.classList.toggle('map-expanded'); }
    catch { panel.classList.toggle('map-expanded'); }
    setTimeout(() => {map.invalidateSize();terrain?.resize();}, 80);
  });
  const resize = () => { map.invalidateSize();terrain?.resize(); $('live-map-expand').textContent = document.fullscreenElement || $('live-map-panel').classList.contains('map-expanded') ? 'Reducir' : 'Ampliar'; };
  document.addEventListener('fullscreenchange', resize);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { $('live-map-panel').classList.remove('map-expanded'); resize(); } });
  new ResizeObserver(() => {map.invalidateSize();terrain?.resize();}).observe($('map-canvases'));
  document.querySelectorAll('[data-map-mode]').forEach(button=>button.addEventListener('click',()=>setMode(button.dataset.mapMode)));
  $('live-map-pitch').addEventListener('input',event=>terrain?.pitch(event.target.value));
  $('live-map-relief').addEventListener('input',event=>{terrain?.relief(event.target.value);$('live-map-relief-value').textContent='×'+event.target.value;});
  $('live-map-explore').addEventListener('click',()=>terrain?.exploreRelief());
  setMode('2d');
  return { update(snapshot, selection, selectedPeriod) { state = snapshot; zone = selection; if (period !== selectedPeriod) preferredDate = ''; period = selectedPeriod; draw(); } };
}
