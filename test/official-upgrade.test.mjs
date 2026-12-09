import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createSenamhiConnector,normalizeWarning,SENAMHI_API} from '../senamhi.mjs';
import {selectDays,mapImageUrl,officialCsv,limaDay} from '../official-domain.mjs';
import {summarize} from '../scripts/official-report.mjs';
const index=id=>({id,number:id,title:'LLUVIAS',startDate:'10/11/2026 00:00 horas',endDate:'11/11/2026 23:59 horas'});
const day=(date,province)=>({date,startHour:'00:00 horas',endHour:'23:59 horas',description:'Descripción del día',departments:[{id:'24',boundingBox:[-4,-81,-3,-80],provinces:[{id:province==='TUMBES'?'01':'03',name:province}]}]});
const detail=id=>({legends:[],weatherWarning:{id,title:'LLUVIAS',publicationDate:'09/11/2026 12:00 horas',description:'Aviso de prueba',level:{code:4,name:'Extrema'},maps:[day('martes, 10 de noviembre de 2026','TUMBES'),day('miércoles, 11 de noviembre de 2026','ZARUMILLA')]}});
const response=data=>({ok:true,status:200,text:async()=>JSON.stringify({status:true,data})});
async function fixture(fn){const dir=await mkdtemp(path.join(tmpdir(),'kausay-upgrade-'));try{await fn(dir);}finally{const root=path.resolve(dir);assert.ok(root.startsWith(path.resolve(tmpdir())+path.sep)&&path.basename(root).startsWith('kausay-upgrade-'));await rm(root,{recursive:true,force:true});}}
test('cobertura por provincia y día, medianoche Perú y periodo completo',()=>{
 const w=normalizeWarning(index(1),detail(1)),now='2026-11-11T04:30:00Z'; // 10 noviembre 23:30 en Perú
 assert.equal(limaDay(now),'2026-11-10');
 assert.equal(selectDays(w,{province:'Zarumilla',now}).length,0);
 assert.equal(selectDays(w,{province:'Zarumilla',period:'tomorrow',now}).length,1);
 assert.equal(selectDays(w,{province:'Tumbes',period:'tomorrow',now}).length,0);
 assert.equal(selectDays(w,{period:'all',now}).length,2);
 assert.equal(selectDays(w,{period:'all',now:'2026-11-12T05:00:00Z'}).length,0);
 assert.equal(w.days[0].areas[0].provinces[0].code,'2401');
});
test('mapa usa solo host oficial y convierte orden lat/lon a WMS 1.1.1',()=>{
 const d=normalizeWarning(index(1),detail(1)).days[0];d.map={url:'https://idesep.senamhi.gob.pe/geoserver/g_aviso/wms?',layer:'g_aviso:view_aviso',parameters:{viewparams:'qry:1_1_2026'}};
 const u=new URL(mapImageUrl(d,d.areas));assert.equal(u.searchParams.get('bbox'),'-81,-4,-80,-3');
 d.map.url='https://otro.example/wms';assert.equal(mapImageUrl(d,d.areas),null);
});
test('un detalle falla, otro se actualiza, archivo sobrevive reinicio y desaparición no cancela',async()=>fixture(async dir=>{
 let mode='good',ids=[1,2],revision=0;
 const clock=new Date('2026-11-10T12:00:00Z');
 const fetchImpl=async url=>{if(url===SENAMHI_API){if(mode==='index-fail')throw Error('Sin índice');return response(ids.map(index));}const id=+url.split('/').at(-1);if(mode==='partial'&&id===1)throw Error('Sin detalle');const d=detail(id);d.weatherWarning.description+=' '+revision;return response(d);};
 const options={cachePath:path.join(dir,'cache.json'),fetchImpl,now:()=>clock,sleepImpl:async()=>{}};
 const c=await createSenamhiConnector(options);await c.refresh();const old=c.snapshot().items[0];
 mode='partial';revision++;clock.setMinutes(clock.getMinutes()+15);await c.refresh();
 assert.equal(c.snapshot().status,'partial');assert.equal(c.snapshot().items.find(i=>i.id==='1').retrievedAt,old.retrievedAt);assert.equal(c.snapshot().items.find(i=>i.id==='1').stale,true);assert.equal(c.snapshot().items.find(i=>i.id==='2').stale,false);
 mode='index-fail';await c.refresh();assert.equal(c.exportArchive().records['1'].presence,'listed');
 mode='good';ids=[2];await c.refresh();assert.equal(c.exportArchive().records['1'].presence,'not-listed');assert.equal(c.exportArchive().records['1'].cancelled,undefined);
 const restored=await createSenamhiConnector(options);assert.equal(restored.exportArchive().records['2'].versions.length,2);
 const csv=officialCsv(Object.values(restored.exportArchive().records));assert.ok(csv.includes('2401'));assert.ok(csv.includes('not-listed'));
 const logs=(await readFile(path.join(dir,'senamhi-requests.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);assert.equal(logs.length,4);assert.ok(logs[1].requests.some(r=>r.ok===false));
}));
test('reintentos respetan Retry-After y no repiten HTTP 400',async()=>fixture(async dir=>{
 let calls=0,mode=429;const waits=[];
 const fetchImpl=async url=>{calls++;if(url===SENAMHI_API&&mode){const status=mode;mode=0;return{ok:false,status,headers:{get:()=>status===429?'2':null}};}return response(url===SENAMHI_API?[index(1)]:detail(1));};
 const c=await createSenamhiConnector({cachePath:path.join(dir,'cache.json'),fetchImpl,sleepImpl:async ms=>waits.push(ms)});
 await c.refresh();assert.equal(c.snapshot().status,'ok');assert.deepEqual(waits,[2000]);assert.equal(calls,3);
 mode=400;calls=0;await c.refresh();assert.equal(calls,1);assert.equal(c.snapshot().status,'error');assert.equal(c.snapshot().items.length,1);
}));
test('Retry-After largo persiste pausa y conserva historial',async()=>fixture(async dir=>{
 let calls=0;const clock=new Date('2026-11-10T12:00:00Z');
 const opts={cachePath:path.join(dir,'cache.json'),now:()=>clock,fetchImpl:async()=>{calls++;return{ok:false,status:429,headers:{get:()=> '3600'}};},sleepImpl:async()=>assert.fail('No bloquear una hora')};
 const c=await createSenamhiConnector(opts);await c.refresh();assert.equal(calls,1);
 const restored=await createSenamhiConnector(opts);clock.setMinutes(clock.getMinutes()+15);await restored.refresh();assert.equal(calls,1);
}));
test('archivo permanente conserva más de diez versiones y evita duplicar capturas iguales',async()=>fixture(async dir=>{
 let n=0;const fetchImpl=async url=>{const d=detail(1);d.weatherWarning.description+=' '+n;return response(url===SENAMHI_API?[index(1)]:d);};
 const c=await createSenamhiConnector({cachePath:path.join(dir,'cache.json'),fetchImpl});
 for(n=0;n<12;n++)await c.refresh();n=11;await c.refresh();assert.equal(c.exportArchive().records['1'].versions.length,12);
}));
test('informe separa observación corta de siete días y contabiliza fallos',()=>{
 const logs=[{at:'2026-11-10T12:00:00Z',status:'ok',requests:[{ok:true,durationMs:10}]},{at:'2026-11-10T12:15:00Z',status:'partial',requests:[{ok:false,status:429,durationMs:20}]}].map(JSON.stringify).join('\n');
 const report=summarize(logs+'\nno-json',Date.parse('2026-11-10T12:30:00Z'));
 assert.equal(report.sevenDaysObserved,false);assert.equal(report.partialRuns,1);assert.equal(report.http429,1);assert.equal(report.p95RequestMs,20);assert.equal(report.invalidLines,1);
});
