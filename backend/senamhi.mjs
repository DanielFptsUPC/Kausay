import {readFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {officialDay,dailyWindow,OUTDATED_MS} from '../shared/official-domain.mjs';
import {districtLevels,regionBox} from '../shared/geo.mjs';
import {createJsonFetcher,atomicJson,appendLog} from './fetch-json.mjs';
export const SENAMHI_API='https://servicios.senamhi.gob.pe/api/risks/weather-warnings';
export const SENAMHI_PAGE='https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos';
export const REFRESH_MS=15*60*1000;
const GEOSERVER='https://idesep.senamhi.gob.pe/geoserver/g_aviso',DISTRICT_TTL=3*60*60*1000;
const regions={'20':'Piura','24':'Tumbes'},text=v=>typeof v==='string'?v.trim():'';
const requireValue=(v,m)=>{if(!v)throw Error(m);};
export function parseOfficialDate(value){
 const m=text(value).match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})\s+horas$/);
 requireValue(m,'SENAMHI cambió el formato de fecha; requiere revisión.');
 const[,d,mo,y,h,min]=m,day=y+'-'+mo+'-'+d,iso=day+'T'+h+':'+min+':00-05:00';
 requireValue(!Number.isNaN(Date.parse(iso))&&+h<24&&+min<60&&new Date(day).toISOString().slice(0,10)===day,'La fecha oficial no es válida.');return iso;
}
export function normalizeWarning(index,detail){
 requireValue(detail?.weatherWarning&&Array.isArray(detail.weatherWarning.maps)&&Array.isArray(detail.legends),'El detalle oficial cambió de formato.');
 const w=detail.weatherWarning;
 requireValue(w.id===index.id&&text(w.description)&&Number.isInteger(w.level?.code),'Identidad o nivel del aviso inválido.');
 const start=parseOfficialDate(index.startDate),end=parseOfficialDate(index.endDate);
 requireValue(Date.parse(start)<Date.parse(end),'Vigencia incoherente.');
 const year=parseOfficialDate(w.publicationDate).slice(0,4);
 const days=w.maps.filter(d=>d.cancelled!==true).map(d=>{
  requireValue(Array.isArray(d.departments)&&d.departments.every(a=>Array.isArray(a.provinces)),'Cobertura oficial cambió de formato.');
  const date=officialDay(d.date),ds=dailyWindow(date,d.startHour),de=dailyWindow(date,d.endHour);
  requireValue(Date.parse(ds)<Date.parse(de)&&Date.parse(ds)>=Date.parse(start)&&Date.parse(de)<=Date.parse(end),'Horario diario fuera de vigencia.');
  return{date,start:ds,end:de,description:text(d.description),maxLevel:d.level||w.level,areas:d.departments.filter(a=>regions[String(a.id)]).map(a=>({id:String(a.id),name:regions[String(a.id)],boundingBox:a.boundingBox||null,provinces:a.provinces.map(p=>({id:p.id==null?null:String(p.id),code:p.id==null?null:String(a.id)+String(p.id).padStart(2,'0'),name:text(p.name),boundingBox:p.boundingBox||null}))})),map:Number.isInteger(d.mapNumber)?{url:GEOSERVER+'/wms',layer:'g_aviso:view_aviso',parameters:{viewparams:'qry:'+index.number+'_'+d.mapNumber+'_'+year,cql_filter:'cod_even <> 13'}}:null};
  // SENAMHI dejó de enviar la capa WMS en dic. 2026: la capa se arma con número de aviso, mapa del día y año.
 }).filter(d=>d.areas.length);
 if(!days.length)return null;
 const coverage=Object.entries(regions).flatMap(([id,name])=>{const ds=days.filter(d=>d.areas.some(a=>a.id===id));return ds.length?[{id,name,provinces:[...new Set(ds.flatMap(d=>d.areas.filter(a=>a.id===id).flatMap(a=>a.provinces.map(p=>p.name))))],days:ds.map(d=>({date:d.date,description:d.description}))}]:[];});
 const legend=detail.legends.find(l=>l.code===w.level.code);
 return{id:String(index.id),number:index.number,originalTitle:text(w.title),title:'Lluvias previstas en zonas de '+coverage.map(a=>a.name).join(' y '),description:text(w.description),start,end,issuedAt:parseOfficialDate(w.publicationDate),maxLevel:{code:w.level.code,name:text(w.level.name)},days,coverage,recommendation:text(legend?.advice),danger:text(legend?.danger),legends:detail.legends.filter(l=>Number.isInteger(l.code)).map(l=>({code:l.code,name:text(l.name),advice:text(l.advice),danger:text(l.danger)})),probability:null,source:'SENAMHI',sourceUrl:SENAMHI_PAGE+'/'+index.id,apiUrl:SENAMHI_API+'/'+index.id};
}
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export async function createSenamhiConnector({cachePath,fetchImpl=fetch,now=()=>new Date(),sleepImpl=ms=>new Promise(r=>setTimeout(r,ms)),districts=null}){
 const archivePath=path.join(path.dirname(cachePath),'senamhi-archive.json'),logPath=path.join(path.dirname(cachePath),'senamhi-requests.jsonl');
 let state={status:'never',lastAttemptAt:null,lastSuccessAt:null,lastIndexAt:null,error:null,items:[],receipts:null,history:[],cooldowns:{},failures:[],districtLevels:{}};
 let archive={schema:1,records:{}};
 try{const saved=JSON.parse(await readFile(cachePath,'utf8'));requireValue(Array.isArray(saved.items)&&Array.isArray(saved.history),'Caché inválida');state={...state,...saved};}catch(e){if(e.code!=='ENOENT')state.error='Caché ilegible; pendiente de recuperar.';}
 try{archive=JSON.parse(await readFile(archivePath,'utf8'));requireValue(archive.schema===1&&archive.records&&!Array.isArray(archive.records),'Archivo inválido');}catch(e){if(e.code!=='ENOENT'){
  // Ilegible (por ejemplo, tras un corte de luz): se aparta sin sobrescribirlo y se empieza uno nuevo.
  const aside=archivePath+'.ilegible-'+Date.now();
  try{await rename(archivePath,aside);}catch{throw Error('Historial ilegible: conservar archivo para revisión.');}
  archive={schema:1,records:{}};state.error='Historial ilegible; se guardó aparte como '+path.basename(aside)+'.';console.error(state.error);
 }}
 if(state.receipts?.index?.data&&state.receipts?.details)state.items=state.items.map(item=>{
  if(item.days)return item;
  const index=state.receipts.index.data.find(x=>String(x.id)===item.id),detail=state.receipts.details.find(x=>String(x.data?.weatherWarning?.id)===item.id);
  try{return{...normalizeWarning(index,detail.data),retrievedAt:state.lastSuccessAt,lastSeenAt:state.lastSuccessAt};}catch{return{...item,days:[],error:'Cobertura diaria pendiente de recuperar.'};}
 }).filter(Boolean);
 state.lastIndexAt||=state.lastSuccessAt;
 // Migrar también los originales previos; nunca asignarles la fecha de hoy.
 for(const old of [...state.history].reverse().concat([{capturedAt:state.lastSuccessAt,receipts:state.receipts}])){
  if(!old.capturedAt||!Array.isArray(old.receipts?.index?.data))continue;
  for(const receipt of old.receipts.details||[]){
   const ix=old.receipts.index.data.find(i=>i.id===receipt.data?.weatherWarning?.id);if(!ix)continue;
   let item;try{item=normalizeWarning(ix,receipt.data);}catch{continue;}if(!item)continue;
   const r=archive.records[item.id]||={id:item.id,firstSeenAt:old.capturedAt,lastSeenAt:old.capturedAt,presence:'unknown',versions:[]};
   const digest=hash(receipt);
   if(!r.versions.some(v=>v.sha256===digest))r.versions.push({receivedAt:old.capturedAt,sha256:digest,item,original:receipt});
   r.versions.sort((a,b)=>Date.parse(a.receivedAt)-Date.parse(b.receivedAt));
   if(Date.parse(old.capturedAt)<Date.parse(r.firstSeenAt))r.firstSeenAt=old.capturedAt;
  }
 }
 const fetchJson=createJsonFetcher({fetchImpl,now,sleepImpl,cooldowns:state.cooldowns});
 const box=districts?regionBox(districts).map((n,i)=>(i<2?Math.floor(n*100):Math.ceil(n*100))/100):null;
 // Nivel por distrito desde los polígonos oficiales; si falla, ese día queda con la lista provincial.
 async function updateDistricts(items,digests,getJson,requests){
  const wanted=new Map();
  for(const item of items)for(const day of item.days){const vp=day.map?.parameters?.viewparams;if(vp)wanted.set(vp,digests[item.id]??state.districtLevels[vp]?.digest);}
  for(const[vp,digest]of wanted){
   const old=state.districtLevels[vp];
   if(old&&old.digest===digest&&now().getTime()-Date.parse(old.at)<DISTRICT_TTL)continue;
   const url=new URL(GEOSERVER+'/ows');
   for(const[k,v]of Object.entries({service:'WFS',version:'1.0.0',request:'GetFeature',typeName:'g_aviso:view_aviso',viewparams:vp,outputFormat:'application/json',cql_filter:"cod_even <> 13 AND nivel <> 'Nivel 1' AND BBOX(geom,"+box.join(',')+')'}))url.searchParams.set(k,v);
   try{
    const geo=await getJson(url.href,{envelope:false,timeout:45000});
    requireValue(geo?.type==='FeatureCollection'&&Array.isArray(geo.features)&&geo.features.length,'Polígonos oficiales vacíos.');
    state.districtLevels[vp]={digest,at:now().toISOString(),levels:districtLevels(districts,geo.features)};
   }catch(e){requests.push({at:now().toISOString(),url:url.href,ok:false,stage:'distritos',error:e.message});if(old&&old.digest!==digest)delete state.districtLevels[vp];}
  }
  for(const vp of Object.keys(state.districtLevels))if(!wanted.has(vp))delete state.districtLevels[vp];
 }
 let inFlight;
 async function run(){
  const runAt=now().toISOString(),requests=[];state.lastAttemptAt=runAt;state.status='updating';let indexLoaded=false;
  const getJson=(url,options)=>fetchJson(url,requests,options);
  try{
   const indexReceipt=await getJson(SENAMHI_API),index=indexReceipt.data;
   requireValue(Array.isArray(index)&&index.length<=200&&index.every(i=>Number.isInteger(i.id)&&Number.isInteger(i.number)&&typeof i.title==='string'),'Listado oficial cambió de formato.');
   // Singular o plural: «LLUVIA EN LA SELVA (EXTENSIÓN…)» también es un aviso de lluvia.
   const rainy=index.filter(i=>/PRECIPITACI|LLUVIA|TORMENTA/i.test(i.title));requireValue(rainy.length<=80,'Más avisos de los esperados.');
   indexLoaded=true;state.lastIndexAt=now().toISOString();const previous=structuredClone(state.items),next=[],details=[],failures=[],digests={};
   for(let offset=0;offset<rainy.length;offset+=3)await Promise.all(rainy.slice(offset,offset+3).map(async ix=>{
    const id=String(ix.id),old=previous.find(i=>i.id===id);
    if(archive.records[id])Object.assign(archive.records[id],{lastSeenAt:runAt,presence:'listed',disappearedAt:null});
    try{
     const receipt=await getJson(SENAMHI_API+'/'+id),item=normalizeWarning(ix,receipt.data);if(!item)return;
     const digest=hash(receipt);digests[id]=digest;const record=archive.records[id]||={id,firstSeenAt:runAt,lastSeenAt:runAt,presence:'listed',versions:[]};
     Object.assign(record,{lastSeenAt:runAt,presence:'listed',disappearedAt:null});
     if(record.versions.at(-1)?.sha256!==digest)record.versions.push({receivedAt:now().toISOString(),sha256:digest,item,original:receipt});
     next.push({...item,retrievedAt:now().toISOString(),lastSeenAt:runAt,error:null});details.push(receipt);
    }catch(e){failures.push({id,number:ix.number,error:e.message});if(old)next.push({...old,lastSeenAt:runAt,error:e.message});}
   }));
   for(const r of Object.values(archive.records))if(!rainy.some(i=>String(i.id)===r.id)&&r.presence!=='not-listed'){r.presence='not-listed';r.disappearedAt=runAt;}
   next.sort((a,b)=>Number(a.id)-Number(b.id));
   if(districts)await updateDistricts(next,digests,getJson,requests);
   if(state.receipts&&hash(previous.map(({retrievedAt,lastSeenAt,error,...i})=>i))!==hash(next.map(({retrievedAt,lastSeenAt,error,...i})=>i))){state.history.unshift({capturedAt:state.lastSuccessAt,items:previous,receipts:state.receipts});state.history=state.history.slice(0,10);}
   for(const f of failures){const old=state.receipts?.details?.find(r=>String(r.data?.weatherWarning?.id)===f.id);if(old)details.push(old);}
   state.items=next;state.receipts={index:indexReceipt,details};state.failures=failures;
   state.status=failures.length?(next.some(i=>!i.error)?'partial':'error'):'ok';state.error=failures.length?failures.length+' aviso(s) sin actualizar.':null;if(!failures.length)state.lastSuccessAt=now().toISOString();
  }catch(e){state.status='error';state.error=e.message;}
  try{await atomicJson(archivePath,archive);}catch(e){state.status='error';state.error='No se pudo guardar el archivo histórico: '+e.message;}
  try{await atomicJson(cachePath,state);}catch(e){state.status='error';state.error='No se pudo guardar la caché: '+e.message;}
  try{await appendLog(logPath,{at:runAt,finishedAt:now().toISOString(),status:state.status,indexLoaded,failures:state.failures,requests});}catch{state.status='error';state.error='No se pudo guardar el registro de consultas.';}
  return snapshot();
 }
 function snapshot(){
  const stale=!state.lastIndexAt||now().getTime()-Date.parse(state.lastIndexAt)>OUTDATED_MS||state.status==='error';
  return{status:state.status,lastAttemptAt:state.lastAttemptAt,lastSuccessAt:state.lastSuccessAt,lastIndexAt:state.lastIndexAt,stale,error:state.error,failures:state.failures,refreshMinutes:15,nextCheckAt:state.lastAttemptAt?new Date(Date.parse(state.lastAttemptAt)+REFRESH_MS).toISOString():null,items:state.items.map(i=>({...i,days:(i.days||[]).map(d=>({...d,districts:state.districtLevels[d.map?.parameters?.viewparams]?.levels||null})),stale:stale||Boolean(i.error)||!i.retrievedAt||now().getTime()-Date.parse(i.retrievedAt)>2*REFRESH_MS})),sourceUrl:SENAMHI_PAGE,scope:'Avisos meteorológicos de lluvia.'};
 }
 return{snapshot,exportArchive:()=>structuredClone(archive),refresh:()=>{if(!inFlight)inFlight=run().finally(()=>{inFlight=null;});return inFlight;}};
}

