const V='breathe-v23';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','keep.mp4','silence.mp3',
 ...['f','m'].flatMap(g=>['in','hold','out','top'].map(k=>`voice/${g}_${k}.mp3`)),'voice/m_done.mp3'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))));self.clients.claim()});
/* Safari asks for media in byte ranges: answer those from the cache as a 206 slice when offline */
async function ranged(req){
  const hit=await caches.match(req.url,{ignoreSearch:true});if(!hit)return Response.error();
  const buf=await hit.arrayBuffer(),m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');
  const a=m&&m[1]?+m[1]:0,b=m&&m[2]?Math.min(+m[2],buf.byteLength-1):buf.byteLength-1;
  return new Response(buf.slice(a,b+1),{status:206,headers:{'Content-Type':hit.headers.get('Content-Type')||'application/octet-stream','Content-Range':`bytes ${a}-${b}/${buf.byteLength}`,'Content-Length':String(b-a+1)}});
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const same=new URL(req.url).origin===location.origin,range=req.headers.has('range');
  e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{
    if(same&&!range&&r.status===200){const c=r.clone();caches.open(V).then(x=>x.put(req,c)).catch(()=>{})}
    return r}).catch(()=>range?ranged(req):caches.match(req,{ignoreSearch:true})));
});
