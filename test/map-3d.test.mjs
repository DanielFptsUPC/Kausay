import test from 'node:test';
import assert from 'node:assert/strict';
import {wmsUpstream,warningTileTemplate,mapLibreBounds,reliefCamera} from '../map-3d-domain.mjs';
import {createMapWmsProxy} from '../map-wms-proxy.mjs';
const items=[{id:'29359',days:[{date:'2026-11-10',map:{url:'https://idesep.senamhi.gob.pe/geoserver/g_aviso/wms?',layer:'g_aviso:view_aviso',parameters:{viewparams:'qry:462_2_2026',cql_filter:'cod_even <> 13'}}}]}];
const params=(bbox='-9000000,-700000,-8800000,-500000')=>new URLSearchParams({warning:'29359',date:'2026-11-10',bbox});
const png=Buffer.from([137,80,78,71,13,10,26,10,0]);
test('tesela 3D usa aviso conocido, EPSG3857 y URL oficial fija',()=>{
 const url=new URL(wmsUpstream(items,params()));
 assert.equal(url.origin,'https://idesep.senamhi.gob.pe');assert.equal(url.searchParams.get('srs'),'EPSG:3857');assert.equal(url.searchParams.get('width'),'256');
 assert.equal(url.searchParams.get('viewparams'),'qry:462_2_2026');
 assert.equal(warningTileTemplate('29359','2026-11-10'),'/api/map-wms?warning=29359&date=2026-11-10&bbox={bbox-epsg-3857}');
 assert.deepEqual(mapLibreBounds([[-4,-81],[-3,-80]]),[[-81,-4],[-80,-3]]);
 assert.ok(reliefCamera('Tumbes').pitch>0);
});
test('intermediario rechaza URL ajena, fecha desconocida y encuadres inválidos',()=>{
 for(const bbox of ['0,0,1','NaN,0,1,1','0,0,-1,1','0,0,99999999,1'])assert.throws(()=>wmsUpstream(items,params(bbox)));
 const unknown=params();unknown.set('warning','https://otro.example');assert.throws(()=>wmsUpstream(items,unknown));
 unknown.set('warning','1');assert.throws(()=>wmsUpstream(items,unknown),e=>e.status===404);
 const external=structuredClone(items);external[0].days[0].map.url='https://otro.example/wms';assert.throws(()=>wmsUpstream(external,params()));
});
test('proxy comparte descarga simultánea, conserva caché y renueva al vencer',async()=>{
 let count=0,time=0;
 const proxy=createMapWmsProxy({getItems:()=>items,now:()=>time,fetchImpl:async()=>{count++;await new Promise(r=>setTimeout(r,5));return{ok:true,arrayBuffer:async()=>png};}});
 const result=await Promise.all([proxy.get(params()),proxy.get(params())]);assert.equal(count,1);assert.deepEqual(result[0],png);
 await proxy.get(params());assert.equal(count,1);time=300001;await proxy.get(params());assert.equal(count,2);
});
test('XML de error WMS no se sirve como PNG ni se guarda en caché',async()=>{
 let count=0;const proxy=createMapWmsProxy({getItems:()=>items,fetchImpl:async()=>{count++;return{ok:true,arrayBuffer:async()=>Buffer.from('<Exception>error</Exception>')};}});
 await assert.rejects(proxy.get(params()),e=>e.status===502);await assert.rejects(proxy.get(params()));assert.equal(count,2);
});
test('concurrencia del intermediario limitada a seis solicitudes oficiales',async()=>{
 let active=0,max=0;
 const proxy=createMapWmsProxy({getItems:()=>items,fetchImpl:async()=>{active++;max=Math.max(max,active);await new Promise(r=>setTimeout(r,3));active--;return{ok:true,arrayBuffer:async()=>png};}});
 await Promise.all(Array.from({length:18},(_,i)=>proxy.get(params([i,0,i+1,1].join(',')))));assert.equal(max,6);
});
