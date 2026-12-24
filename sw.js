// Pick & Scroll : hors connexion. Les données (json) passent d'abord par le réseau, la page et les icônes par le cache.
const C="pns-v4",BASE=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==location.origin)return;
 const net=()=>fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(/\.json$/.test(u.pathname)?u.origin+u.pathname:r,cp))}return res});
 if(/\.json$/.test(u.pathname)||r.mode==="navigate"||/index\.html$|\/$/.test(u.pathname))e.respondWith(net().catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==="navigate"?caches.match("./index.html"):new Response('{"erreur":"hors connexion"}',{status:503,headers:{"Content-Type":"application/json"}})))));
 else e.respondWith(caches.match(r).then(x=>x||net()));
});
