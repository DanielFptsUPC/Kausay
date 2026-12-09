import { wmsUpstream } from './map-3d-domain.mjs';

// Intermediario exclusivo para imágenes de avisos conocidos; no acepta URL externas.
export function createMapWmsProxy({getItems,fetchImpl=fetch,now=Date.now}) {
  const cache=new Map(),pending=new Map();
  let active=0;const queue=[];
  async function limited(fn) {
    if(active>=6)await new Promise(resolve=>queue.push(resolve));
    else active++;
    try{return await fn();}finally{if(queue.length)queue.shift()();else active--;}
  }
  async function get(params) {
    const url=wmsUpstream(getItems(),params),cached=cache.get(url);
    if(cached&&now()-cached.at<300000)return cached.body;
    if(pending.has(url))return pending.get(url);
    const work=limited(async()=>{
      const response=await fetchImpl(url,{signal:AbortSignal.timeout(15000),redirect:'error',headers:{Accept:'image/png','User-Agent':'Kausay-local/0.6 (official warning map)'}});
      if(!response.ok)throw Object.assign(Error('La capa oficial no respondió.'),{status:502});
      const body=Buffer.from(await response.arrayBuffer());
      if(body.length>2000000||!body.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Object.assign(Error('La fuente no devolvió una imagen PNG válida.'),{status:502});
      if(cache.size>=128)cache.delete(cache.keys().next().value);
      cache.set(url,{body,at:now()});return body;
    }).finally(()=>pending.delete(url));
    pending.set(url,work);return work;
  }
  return {get};
}
