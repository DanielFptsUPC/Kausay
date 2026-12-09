import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMapPlan, officialWms, validBox, REGION_BOUNDS } from '../live-map-domain.mjs';

const map = { url: 'https://idesep.senamhi.gob.pe/geoserver/g_aviso/wms?', layer: 'g_aviso:view_aviso', parameters: { viewparams: 'qry:462_2_2026', cql_filter: 'cod_even <> 13', service: 'malicious override' } };
const areas = [{ id: '24', name: 'Tumbes', boundingBox: [-4.2,-81,-3.3,-80.1], provinces: [{ name: 'TUMBES', boundingBox: [-3.8,-80.6,-3.4,-80.2] }] }];
const day = date => ({ date, start: date+'T00:00:00-05:00', end: date+'T23:59:00-05:00', areas, map });
const item = { id:'29359',number:462,sourceUrl:'https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos/29359',retrievedAt:'2026-11-10T12:00:00Z',stale:false,days:[day('2026-11-10'),day('2026-11-11')] };
const snapshot = { status:'ok',stale:false,lastIndexAt:'2026-11-10T12:00:00Z',items:[item] };
const now = Date.parse('2026-11-10T13:00:00Z');

test('mapa elige un solo día y conserva la fecha elegida en periodo completo',()=>{
 const today=buildMapPlan(snapshot,{},'today','',now);
 assert.deepEqual(today.dates,['2026-11-10']);assert.equal(today.layers.length,1);
 const all=buildMapPlan(snapshot,{},'all','2026-11-11',now);
 assert.equal(all.date,'2026-11-11');assert.equal(all.layers.length,1);
 assert.equal(buildMapPlan(snapshot,{},'all','2030-01-01',now).date,'2026-11-10');
});
test('encuadre de provincia conserva orden lat/lon y no representa peligro',()=>{
 const plan=buildMapPlan(snapshot,{department:'Tumbes',province:'Tumbes'},'today','',now);
 assert.deepEqual(plan.bounds,[[-3.8,-80.6],[-3.4,-80.2]]);
 const absent=buildMapPlan(snapshot,{department:'Piura'},'today','',now);
 assert.equal(absent.layers.length,0);assert.deepEqual(absent.bounds,REGION_BOUNDS.Piura);
});
test('sin datos, vencimiento o respuesta parcial nunca se interpreta ausencia de peligro',()=>{
 const empty=buildMapPlan({status:'error',stale:true,items:[]},{},'today','',now);
 assert.equal(empty.incomplete,true);assert.equal(empty.count,0);
 assert.equal(buildMapPlan(snapshot,{},'all','',Date.parse('2026-11-12T05:00:00Z')).layers.length,0);
 assert.equal(buildMapPlan({...snapshot,status:'partial'},{},'today','',now).incomplete,true);
 assert.equal(buildMapPlan({...snapshot,items:[{...item,stale:true}]},{},'today','',now).layers[0].stale,true);
});
test('mapa solo acepta WMS oficial y parámetros seleccionados',()=>{
 assert.deepEqual(officialWms(map).parameters,{viewparams:'qry:462_2_2026',cql_filter:'cod_even <> 13'});
 for(const url of ['http://idesep.senamhi.gob.pe/wms','https://idesep.senamhi.gob.pe.evil.example/wms','javascript:alert(1)'])assert.equal(officialWms({...map,url}),null);
 assert.equal(validBox([-4,-81,-3,-80]),true);assert.equal(validBox([-4,190,-3,200]),false);
});
test('nuevo dato genera actualización de capa y una capa ausente se retira',()=>{
 const a=buildMapPlan(snapshot,{},'today','',now);
 const b=buildMapPlan({...snapshot,items:[{...item,retrievedAt:'2026-11-10T12:15:00Z'}]},{},'today','',now);
 assert.notEqual(a.layers[0].key,b.layers[0].key);
 const without=buildMapPlan({...snapshot,items:[{...item,days:[{...day('2026-11-10'),map:null}]}]},{},'today','',now);
 assert.equal(without.count,1);assert.equal(without.layers.length,0);
});
