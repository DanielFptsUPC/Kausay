import { ELEVATION_TILES, ELEVATION_ATTRIBUTION, mapLibreBounds, reliefCamera, warningTileTemplate } from '/map-3d-domain.mjs';

let library;
function loadLibrary() {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (!library) library = new Promise((resolve,reject) => {
    const script=document.createElement('script');script.src='/vendor/maplibre/maplibre-gl.js';
    script.onload=()=>window.maplibregl?resolve(window.maplibregl):reject(Error('MapLibre no inició.'));
    script.onerror=()=>reject(Error('No se pudo cargar el motor 3D.'));document.head.append(script);
  }).catch(error=>{library=null;throw error;});
  return library;
}

export async function createTerrainMap({onMessage,onUnavailable}) {
  const gl=await loadLibrary();
  const map=new gl.Map({
    container:'territory-map-3d',center:[-80.3,-4.8],zoom:7,pitch:60,bearing:-20,minZoom:5,maxZoom:17,maxPitch:75,
    renderWorldCopies:false,attributionControl:true,
    locale:{'NavigationControl.ZoomIn':'Acercar','NavigationControl.ZoomOut':'Alejar','NavigationControl.ResetBearing':'Orientar al norte'},
    style:{version:8,sources:{
      osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'},
      elevation:{type:'raster-dem',tiles:[ELEVATION_TILES],tileSize:256,encoding:'terrarium',maxzoom:15,attribution:ELEVATION_ATTRIBUTION},
      elevationShade:{type:'raster-dem',tiles:[ELEVATION_TILES],tileSize:256,encoding:'terrarium',maxzoom:15}
    },layers:[
      {id:'background',type:'background',paint:{'background-color':'#dce8ed'}},
      {id:'osm',type:'raster',source:'osm'},
      {id:'hillshade',type:'hillshade',source:'elevationShade',paint:{'hillshade-exaggeration':.35,'hillshade-shadow-color':'#514b39'}}
    ],terrain:{source:'elevation',exaggeration:1.5}}
  });
  map.addControl(new gl.NavigationControl({visualizePitch:true}),'top-right');
  map.addControl(new gl.ScaleControl({unit:'metric'}),'bottom-left');
  map.getCanvas().setAttribute('aria-label','Mapa 3D: arrastra para desplazarte; clic derecho para girar e inclinar');
  let ready=false,active=true,plan=null,zone={},signature='',target='',ids=[],opacity=.48,visible=true,exaggeration=1.5,marker;
  const report=message=>{if(active)onMessage(message);};
  map.on('error',event=>{
    if(event.sourceId==='elevation')report('El relieve no respondió. Puedes volver a 2D.');
    else if(event.sourceId?.startsWith('warning-'))report('La capa de lluvia 3D no respondió. Consulta el aviso original.');
    else if(event.sourceId==='osm')report('El mapa base 3D no respondió. Revisa tu conexión.');
  });
  map.getCanvas().addEventListener('webglcontextlost',()=>{if(active)onUnavailable('Se perdió el contexto gráfico 3D.');});
  function fit(){if(plan&&ready)map.fitBounds(mapLibreBounds(plan.bounds),{padding:35,maxZoom:11,pitch:map.getPitch(),bearing:map.getBearing(),duration:0});}
  function sync(){
    if(!ready||!active||!plan)return;
    const next=plan.layers.map(l=>l.key).join('|');
    if(next!==signature){
      for(const id of ids){if(map.getLayer(id))map.removeLayer(id);if(map.getSource(id))map.removeSource(id);}
      ids=[];signature=next;
      plan.layers.forEach((entry,i)=>{
        const id='warning-'+i;ids.push(id);
        map.addSource(id,{type:'raster',tiles:[warningTileTemplate(entry.id,plan.date)],tileSize:256,maxzoom:15,attribution:'Avisos © <a href="https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos" target="_blank" rel="noopener">SENAMHI</a>'});
        map.addLayer({id,type:'raster',source:id,paint:{'raster-opacity':opacity,'raster-fade-duration':0},layout:{visibility:visible?'visible':'none'}});
      });
      report('');
    }
    const nextTarget=JSON.stringify(zone);
    if(target!==nextTarget){target=nextTarget;fit();}
  }
  map.on('load',()=>{ready=true;map.setTerrain({source:'elevation',exaggeration});report('');sync();});
  map.on('pitch',()=>{if(active){const input=document.getElementById('live-map-pitch');input.value=String(Math.round(map.getPitch()));document.getElementById('live-map-pitch-value').textContent=Math.round(map.getPitch())+'°';}});
  return {
    destroy(){active=false;map.remove();},
    update(next,selection,options){plan=next;zone=selection;opacity=options.opacity;visible=options.visible;sync();},
    setActive(value){active=value;if(active){map.resize();sync();}},
    resize(){map.resize();},fit,
    setOpacity(value){opacity=value;if(ready)ids.forEach(id=>{if(map.getLayer(id))map.setPaintProperty(id,'raster-opacity',opacity);});},
    setVisible(value){visible=value;if(ready)ids.forEach(id=>{if(map.getLayer(id))map.setLayoutProperty(id,'visibility',visible?'visible':'none');});},
    pitch(value){map.easeTo({pitch:Number(value),duration:150});},
    relief(value){exaggeration=Number(value);if(ready)map.setTerrain({source:'elevation',exaggeration});},
    exploreRelief(){map.flyTo({...reliefCamera(zone.department),duration:1200,essential:false});},
    locate(){
      if(!navigator.geolocation){report('Ubicación no disponible.');return;}
      navigator.geolocation.getCurrentPosition(position=>{
        const point=[position.coords.longitude,position.coords.latitude];
        if(marker)marker.remove();marker=new gl.Marker({color:'#1c5ad6'}).setLngLat(point).setPopup(new gl.Popup().setText('Tu ubicación aproximada')).addTo(map);
        map.flyTo({center:point,zoom:12,pitch:55,duration:700});report('');
      },()=>report('Ubicación no disponible. Puedes desplazarte por el mapa.'),{enableHighAccuracy:false,timeout:10000});
    }
  };
}
