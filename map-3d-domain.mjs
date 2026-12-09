import { officialWms } from './live-map-domain.mjs';

export const ELEVATION_TILES = 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png';
export const ELEVATION_ATTRIBUTION = 'Relieve: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen Terrain Tiles</a> · USGS SRTM/GMTED2010 · NOAA ETOPO1';
export const reliefCamera = department => department === 'Tumbes' ? { center: [-80.55,-4.05], zoom: 11, pitch: 65, bearing: -25 } : { center: [-79.65,-5.33], zoom: 10.5, pitch: 65, bearing: -25 };
export const mapLibreBounds = bounds => [[bounds[0][1],bounds[0][0]],[bounds[1][1],bounds[1][0]]];
export function warningTileTemplate(id,date) {
  if(!/^\d+$/.test(String(id))||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Identidad de capa inválida.');
  return '/api/map-wms?warning='+encodeURIComponent(id)+'&date='+date+'&bbox={bbox-epsg-3857}';
}
export function wmsUpstream(items,params) {
  const id=params.get('warning'),date=params.get('date');
  if(!/^\d+$/.test(id||'')||!/^\d{4}-\d{2}-\d{2}$/.test(date||''))throw Object.assign(Error('Aviso o fecha inválidos.'),{status:400});
  const box=(params.get('bbox')||'').split(',').map(Number);
  if(box.length!==4||!box.every(Number.isFinite)||box.some(n=>Math.abs(n)>20037509)||box[0]>=box[2]||box[1]>=box[3])throw Object.assign(Error('Encuadre inválido.'),{status:400});
  const day=items.find(i=>i.id===id)?.days?.find(d=>d.date===date),source=officialWms(day?.map);
  if(!source)throw Object.assign(Error('La capa no está en los avisos disponibles.'),{status:404});
  const url=new URL(source.url);
  for(const[k,v]of Object.entries({...source.parameters,service:'WMS',request:'GetMap',version:'1.1.1',layers:source.layer,styles:'',format:'image/png',transparent:'true',srs:'EPSG:3857',width:'256',height:'256',bbox:box.join(',')}))url.searchParams.set(k,v);
  return url.href;
}
