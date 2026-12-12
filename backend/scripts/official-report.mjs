import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export function summarize(lines,now=Date.now()){
 let invalidLines=0;
 const runs=lines.split('\n').filter(Boolean).flatMap(line=>{try{return[JSON.parse(line)];}catch{invalidLines++;return[];}}).filter(r=>Date.parse(r.at)>=now-7*86400000&&Date.parse(r.at)<=now).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 const requests=runs.flatMap(r=>r.requests||[]),durations=requests.map(r=>r.durationMs).filter(Number.isFinite).sort((a,b)=>a-b);
 const elapsed=runs.length?Date.parse(runs.at(-1).at)-Date.parse(runs[0].at):0;
 const expected=runs.length?Math.floor(elapsed/900000)+1:0;
 return{windowDays:7,observedFrom:runs[0]?.at||null,observedUntil:runs.at(-1)?.at||null,observedHours:Number((elapsed/3600000).toFixed(2)),sevenDaysObserved:elapsed>=7*86400000-900000,runs:runs.length,completeRuns:runs.filter(r=>r.status==='ok').length,partialRuns:runs.filter(r=>r.status==='partial').length,failedRuns:runs.filter(r=>r.status==='error').length,expectedRunsAt15Min:expected,requestAttempts:requests.length,successfulRequests:requests.filter(r=>r.ok).length,http429:requests.filter(r=>r.status===429).length,p95RequestMs:durations.length?durations[Math.ceil(durations.length*.95)-1]:null,invalidLines,note:'Disponibilidad observada con Kausay encendido; los huecos no prueban caída de SENAMHI. La demora desde publicación no equivale al retraso real del conector.'};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const log=process.argv[2]||path.join(path.dirname(fileURLToPath(import.meta.url)),'../data/senamhi-requests.jsonl');
 let lines='';try{lines=await readFile(log,'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}
 console.log(JSON.stringify(summarize(lines),null,2));
}
