const version='raidlab-field-v3-';
const shell=version+'shell', sprites=version+'sprites', bundles=version+'bundles';
const pages=['/pt/semana/','/en/week/','/field.js','/pt/','/en/','/favicon.svg','/theme-init.js','/img-fallback.js','/copy-string.js','/root-redirect.js','/pwa-register.js'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(shell);
 await cache.addAll(pages);
 for(const path of ['/pt/','/en/','/pt/semana/','/en/week/']){
 const html=await (await cache.match(path)).text();
 const styles=[...html.matchAll(/href="(\/_astro\/[^"]+\.css)"/g)].map(m=>m[1]);
 await cache.addAll([...new Set(styles)]);
 }
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('raidlab-field-')&&!name.startsWith(version))await caches.delete(name);
 await self.clients.claim()
})()));
let writes=Promise.resolve();
function store(cache,request,response,max){
 const body=response.clone();
 writes=writes.then(async()=>{
 await cache.put(request,body);
 if(max){const keys=await cache.keys();for(const key of keys.slice(0,Math.max(0,keys.length-max)))await cache.delete(key)}
 }).catch(()=>{});return writes;
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url),path=url.pathname;
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 const sprite=path.startsWith('/sprites/'),bundle=path.startsWith('/_astro/');
 if(!sprite&&!bundle&&!pages.includes(path)&&req.mode!=='navigate')return;
 event.respondWith((async()=>{
 const cache=await caches.open(sprite?sprites:bundle?bundles:shell);
 const hit=await cache.match(path);
 if(sprite&&hit&&Date.now()-Date.parse(hit.headers.get('date'))<604800000)return hit;
 if(bundle){const asset=hit||await (await caches.open(shell)).match(path);if(asset)return asset}
 try{
 const res=await fetch(req);
 if(res.ok&&!res.redirected&&(sprite||bundle||pages.includes(path)))await store(cache,path,res,sprite?128:bundle?64:0);
 return res;
 }catch(error){
 if(hit)return hit;
 if(req.mode==='navigate')return await cache.match(path.startsWith('/en/')?'/en/':'/pt/')||Response.error();
 throw error;
 }
 })())
});