const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const normalizedName = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
export const limaDay = (value=Date.now()) => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
export function officialDay(value) {
 const m=String(value).toLowerCase().replace('setiembre','septiembre').match(/(\d{1,2}) de ([a-z]+) de (\d{4})/);
 if(!m||!months.includes(m[2])) throw Error('Fecha diaria no reconocida.');
 const day=`${m[3]}-${String(months.indexOf(m[2])+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`;
 if(Number.isNaN(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day) throw Error('Fecha diaria inválida.');
 return day;
}
export function dailyWindow(day,hour) {
 const m=String(hour).match(/^(\d{2}):(\d{2}) horas$/);
 if(!m||+m[1]>23||+m[2]>59) throw Error('Horario diario inválido.');
 return `${day}T${m[1]}:${m[2]}:00-05:00`;
}
export function mapImageUrl(day,areas) {
 if(!day.map||!areas.length) return null;
 let url; try{url=new URL(day.map.url);}catch{return null;}
 if(url.origin!=='https://idesep.senamhi.gob.pe'||!url.pathname.endsWith('/wms'))return null;
 const boxes=areas.map(a=>a.boundingBox).filter(b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite));
 if(!boxes.length)return null;
 const s=Math.min(...boxes.map(b=>b[0])),w=Math.min(...boxes.map(b=>b[1])),n=Math.max(...boxes.map(b=>b[2])),e=Math.max(...boxes.map(b=>b[3]));
 if(!(s<n&&w<e&&s>=-90&&n<=90&&w>=-180&&e<=180))return null;
 for(const[k,v]of Object.entries(day.map.parameters||{}))if(['viewparams','cql_filter'].includes(k))url.searchParams.set(k,String(v));
 for(const[k,v]of Object.entries({service:'WMS',request:'GetMap',version:'1.1.1',layers:day.map.layer,styles:'',format:'image/png',transparent:'true',srs:'EPSG:4326',bbox:[w,s,e,n].join(','),width:'640',height:'480'}))url.searchParams.set(k,v);
 return url.href;
}
const csvCell=v=>{let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
export function officialCsv(records) {
 const keys=['id','number','issuedAt','date','start','end','departmentCode','department','provinceCode','province','firstSeenAt','lastSeenAt','retrievedAt','presence','sha256','sourceUrl'];
 const rows=records.flatMap(r=>{const v=r.versions.at(-1);return v?v.item.days.flatMap(d=>d.areas.flatMap(a=>a.provinces.map(p=>({...v.item,date:d.date,start:d.start,end:d.end,departmentCode:a.id,department:a.name,provinceCode:p.code,province:p.name,firstSeenAt:r.firstSeenAt,lastSeenAt:r.lastSeenAt,retrievedAt:v.receivedAt,presence:r.presence,sha256:v.sha256})))):[];});
 return '\uFEFF'+[keys,...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(csvCell).join(',')).join('\r\n');
}

export const LEVELS={0:'Sin aviso',2:'Moderada',3:'Fuerte',4:'Extrema'};
export const RIVER_ALERTS={0:'Normal',2:'Amarilla',3:'Naranja',4:'Roja'};
// Una copia vieja (dos consultas de 15 minutos sin éxito) o incompleta (un aviso listado sin ninguna copia) no permite afirmar «Sin aviso».
export const OUTDATED_MS=30*60*1000;
const tooOld=(t,now)=>!(now-Date.parse(t)<=OUTDATED_MS);
export const isOutdated=(s,now=Date.now())=>s?.stale===true||tooOld(s?.lastIndexAt||s?.lastSuccessAt,now)||(s?.failures||[]).some(f=>!(s.items||[]).some(i=>String(i.id)===String(f.id)));
export const levelLabel=(o,old=false)=>o.level?(o.exact?o.name:'Hasta '+o.name.toLowerCase()):old?'Sin datos recientes':o.name;
// «23:59» incluye ese minuto: el día sigue vigente hasta las 00:00.
export const dayOpen=(d,time)=>Date.parse(d.end)+60000>time;
// Nivel de un río: la lectura cuenta si es reciente; un aviso hidrológico oficial, mientras esté vigente.
export const riverLevel=(s,now=Date.now())=>Math.max(s.stale?0:(s.level||0),s.warning&&!(Date.parse(s.warning.end)<=now)?(s.warning.level||0):0);
const TREND={up:'subiendo',down:'bajando',flat:'estable'};
const fmt=(v,o)=>new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',...o}).format(new Date(v));
const hour=v=>fmt(v,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const dayName=date=>fmt(date+'T12:00:00-05:00',{weekday:'long',day:'numeric',month:'long'});
export const hourRange=(start,end)=>hour(start)+'–'+hour(end);
const targetDay=(now,period)=>limaDay(new Date(now).getTime()+(period==='tomorrow'?86400000:0));
const upper=v=>v.charAt(0).toUpperCase()+v.slice(1);
const SMALL=new Set(['de','del','la','las','los','el','y']);
export const titleCase=v=>String(v??'').toLowerCase().split(' ').map((w,i)=>i&&SMALL.has(w)?w:upper(w)).join(' ');

// Nivel de un día de aviso para un distrito: exacto con polígonos; sin ellos, el nivel del día si su provincia figura.
export function dayLevel(item,day,district){
 if(day.districts)return{level:day.districts[district.id]||0,exact:true};
 const listed=day.areas.some(a=>a.name===district.department&&a.provinces.some(p=>normalizedName(p.name)===normalizedName(district.province)));
 return{level:listed?(day.maxLevel?.code||item.maxLevel?.code||0):0,exact:false};
}
// El nivel del distrito es el más alto entre los avisos vigentes de ese día; la recomendación es la de ese nivel.
export function districtOutlook(items,district,{period='today',date,now=Date.now()}={}){
 date??=targetDay(now,period);const time=new Date(now).getTime();
 const hits=(items||[]).flatMap(item=>(item.days||[]).filter(d=>d.date===date&&dayOpen(d,time)).map(day=>({item,day,...dayLevel(item,day,district)}))).filter(h=>h.level>=2).sort((a,b)=>b.level-a.level||Date.parse(a.day.start)-Date.parse(b.day.start));
 const level=hits[0]?.level||0,top=hits.filter(h=>h.level===level),legend=hits[0]?.item.legends?.find(l=>l.code===level);
 return{date,level,name:LEVELS[level],exact:!hits.length||top.some(h=>h.exact),start:top.map(h=>h.day.start).sort()[0]||null,end:top.map(h=>h.day.end).sort().at(-1)||null,advice:legend?.advice||'',danger:legend?.danger||'',
  warnings:hits.map(h=>({id:h.item.id,number:h.item.number,level:h.level,start:h.day.start,end:h.day.end,sourceUrl:h.item.sourceUrl}))};
}
export function nearestStations(stations,district,count=3){
 const[lat,lon]=district.center,k=Math.cos(lat*Math.PI/180);
 return(stations||[]).map(s=>({...s,km:Math.round(111.32*Math.hypot(s.lat-lat,(s.lon-lon)*k))})).sort((a,b)=>a.km-b.km).slice(0,count);
}
const number=(v,unit)=>new Intl.NumberFormat('es-PE',{maximumFractionDigits:unit==='m3/s'&&v>=10?0:2}).format(v); // niveles en metros: dos decimales
export function riverLine(s,now=Date.now()){
 const level=riverLevel(s,now);
 return s.name+(s.river?' ('+s.river+')':'')+': '+(s.value==null||s.stale?'sin dato reciente':number(s.value,s.unit)+' '+s.unit.replace('m3/s','m³/s')+(s.trend?', '+TREND[s.trend]:''))+(level?' · alerta '+RIVER_ALERTS[level].toLowerCase():'');
}
const outlookLine=o=>upper(dayName(o.date))+': '+(o.level?(o.exact?'':'hasta ')+o.name.toLowerCase()+' (aviso '+[...new Set(o.warnings.map(w=>w.number))].join(', ')+')':'sin aviso de lluvia');
export function districtMessage({district,today,tomorrow,stations=[],url=''}){
 return['Kausay · '+district.name+' ('+district.province+', '+district.department+')','Lluvias según SENAMHI',outlookLine(today),outlookLine(tomorrow),...stations.map(s=>riverLine(s)),url].filter(Boolean).join('\n');
}
// Boletín de texto plano para radio, grupos de Facebook y WhatsApp.
export function bulletinText({items,districts,stations=[],now=Date.now(),url='',updatedAt=null,stale=false}){
 const footer=['','Emergencias: 115 Defensa Civil · 116 Bomberos · 106 SAMU · 105 Policía','Fuente: SENAMHI'+(url?' · Tu distrito: '+url:'')];
 if(!updatedAt)return['KAUSAY · Lluvias según SENAMHI · Piura y Tumbes','Todavía no hay una consulta completa a SENAMHI.',...footer].join('\n');
 const old=stale||tooOld(updatedAt,now);
 const section=period=>{
  const all=districts.map(d=>({d,o:districtOutlook(items,d,{period,now})})),lines=[];
  for(const level of[4,3,2]){
   const hit=all.filter(x=>x.o.level===level);if(!hit.length)continue;
   lines.push(LEVELS[level].toUpperCase()+' · '+hit.length+' distrito'+(hit.length===1?'':'s')+(hit.every(x=>x.o.exact)?'':' (por provincia)'));
   for(const province of[...new Set(hit.map(x=>x.d.province))])lines.push('  '+province+': '+hit.filter(x=>x.d.province===province).map(x=>x.d.name).join(', '));
  }
  return[(period==='today'?'HOY ':'MAÑANA ')+dayName(targetDay(now,period)),...(lines.length?lines:[old?'Sin datos recientes.':'Sin avisos de lluvia.'])].join('\n');
 };
 const alerts=stations.filter(s=>riverLevel(s,now)>=2);
 return['KAUSAY · Lluvias según SENAMHI · Piura y Tumbes',(old?'Sin actualizar desde ':'Consultado ')+fmt(updatedAt,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+' (hora Perú)','',section('today'),'',section('tomorrow'),
  ...(alerts.length?['','RÍOS EN ALERTA',...alerts.map(s=>'  '+riverLine(s,now))]:[]),...footer].join('\n');
}
// Datos abiertos: un registro por distrito y día con aviso vigente. Con una copia vieja o incompleta, «Sin aviso» queda en blanco.
export function districtCsv({items,districts,now=Date.now(),stale=false}){
 const time=new Date(now).getTime(),dates=[...new Set((items||[]).flatMap(i=>(i.days||[]).filter(d=>dayOpen(d,time)).map(d=>d.date)))].sort();
 const keys=['fecha','ubigeo','distrito','provincia','departamento','nivel','nombre_nivel','exacto','avisos'];
 const rows=dates.flatMap(date=>districts.map(d=>{const o=districtOutlook(items,d,{date,now}),unknown=stale&&!o.level;return[date,d.id,d.name,d.province,d.department,unknown?'':o.level,unknown?'Sin datos recientes':o.name,o.exact?'si':'no',[...new Set(o.warnings.map(w=>w.number))].join(' ')];}));
 return '\uFEFF'+[keys,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');
}
// Antecedentes de la PNDA para un distrito: emergencia declarada vigente, peor año por lluvias, último año con daños y dengue.
const count=v=>new Intl.NumberFormat('es-PE').format(v);
const longDate=d=>fmt(d+'T12:00:00-05:00',{day:'numeric',month:'long',year:'numeric'});
const many=(n,one,more)=>n&&count(n)+' '+(n===1?one:more);
const damage=y=>[many(y.damnificados,'damnificado','damnificados'),many(y.afectados,'afectado','afectados'),many(y.viviendasDestruidas,'vivienda destruida','viviendas destruidas'),many(y.fallecidos,'fallecido','fallecidos')].filter(Boolean).slice(0,3).join(' · ');
export function districtHistory(history,id,now=Date.now()){
 if(!history)return[];
 const lines=[],today=limaDay(now);
 const decree=(history.decretos?.[id]||[]).find(d=>d.inicio<=today&&d.fin>=today);
 if(decree)lines.push({alert:true,text:'En estado de emergencia hasta el '+longDate(decree.fin)+' ('+decree.decreto+')'});
 const years=Object.entries(history.emergencias?.[id]||{}).filter(([,y])=>damage(y));
 const worst=[...years].sort((a,b)=>b[1].damnificados-a[1].damnificados||b[1].afectados-a[1].afectados)[0],last=years.sort((a,b)=>b[0].localeCompare(a[0]))[0];
 if(worst)lines.push({text:'Peor año por lluvias, '+worst[0]+': '+damage(worst[1])});
 if(last&&last[0]!==worst[0])lines.push({text:'Último registro, '+last[0]+': '+damage(last[1])});
 const dengue=Object.entries(history.dengue?.casos?.[id]||{}).sort((a,b)=>b[0].localeCompare(a[0]))[0];
 if(dengue)lines.push({text:'Dengue '+dengue[0]+': '+many(dengue[1],'caso','casos')+(history.dengue.corte?' hasta el '+longDate(history.dengue.corte):'')});
 return lines;
}
// Riesgo de inundación por lluvias asociadas a El Niño (CENEPRED, publicado en Geo Perú) para el recuadro de un distrito.
export const FLOOD_WMS='https://espacialg.geoperu.gob.pe/geoserver/geoperu/wms';
export function floodMapUrl(box,width=640){
 if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite))return null;
 let[w,s,e,n]=box;if(!(w<e&&s<n&&s>=-90&&n<=90&&w>=-180&&e<=180))return null;
 const pad=Math.max(e-w,n-s)*0.08;w-=pad;e+=pad;s-=pad;n+=pad;
 const k=Math.cos((s+n)/2*Math.PI/180),height=Math.min(1280,Math.max(1,Math.round(width*(n-s)/((e-w)*k))));
 const url=new URL(FLOOD_WMS);
 for(const[key,v]of Object.entries({service:'WMS',request:'GetMap',version:'1.1.1',layers:'peru_inundacion_elnino_group_',styles:'',format:'image/png',transparent:'false',bgcolor:'0xFFFFFF',srs:'EPSG:4326',bbox:[w,s,e,n].map(x=>x.toFixed(4)).join(','),width:String(width),height:String(height)}))url.searchParams.set(key,v);
 return url.href;
}
// Lluvia de las próximas 2 horas en un distrito: solo los horizontes que aún no pasaron (10 min de margen).
export const NOWCAST_GRACE_MS=10*60*1000;
export function districtNowcast(ahora,id,now=Date.now()){
 const hits=(ahora?.horizons||[]).filter(h=>h.districts?.[id]&&Date.parse(h.validAt)+NOWCAST_GRACE_MS>now).map(h=>({kind:h.kind,at:h.validAt,level:h.districts[id]}));
 if(!hits.length)return null;
 const level=Math.max(...hits.map(h=>h.level));
 return{level,name:LEVELS[level],hits,advice:ahora.advice?.[level]||'',emittedAt:ahora.emittedAt,sourceUrl:ahora.sourceUrl};
}
