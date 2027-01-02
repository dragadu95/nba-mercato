// Pick & Scroll : hors connexion. Les données (json) passent d'abord par le réseau, la page et les icônes par le cache.
const C="pns-v6",BASE=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
/* les styles et le code appelés par la page sont gardés avec elle, pour le mode hors connexion */
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(async c=>{await c.addAll(BASE);const p=await(await c.match("./index.html")).text();
 /* sans doublon : la page précharge aussi ses scripts, et addAll refuse deux fois la même adresse */
 await c.addAll([...new Set([...p.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)].map(m=>"./"+m[1]))]);
 /* les infos dès la première visite : sans elles, le hors connexion n'aurait que la coquille. Un fichier absent ne bloque rien. */
 await Promise.all(["data-accueil.json","data.json","quarantaine.json","daily/francais.json","stats/calendrier.json","stats/classement.json","stats/leaders.json","stats/effectifs.json"].map(u=>c.add("./"+u).catch(()=>{})))}).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* alerte du matin : le relais envoie un signal vide, le texte est ici et ne dit jamais un score */
self.addEventListener("push",e=>e.waitUntil(self.registration.showNotification("Pick & Scroll",{body:"Ta nuit NBA est prête. Aucun score dans cette alerte.",icon:"icon-192.png",badge:"icon-192.png",tag:"nuit",lang:"fr"})));
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>L.length?L[0].focus():clients.openWindow("./")))});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==location.origin)return;
 /* un fichier à empreinte (?v=…) remplace ses anciennes versions : le cache ne grossit pas à chaque mise en ligne */
 const garder=async cp=>{const c=await caches.open(C),json=/\.json$/.test(u.pathname);
  if(!json&&/^\?v=/.test(u.search))for(const k of await c.keys())if(new URL(k.url).pathname===u.pathname&&k.url!==r.url)await c.delete(k);
  await c.put(json?u.origin+u.pathname:r,cp)};
 const net=()=>fetch(r).then(res=>{if(res.ok&&res.status===200){const cp=res.clone();e.waitUntil(garder(cp).catch(()=>{}))}return res});
 if(/\.json$/.test(u.pathname)||r.mode==="navigate"||/index\.html$|\/$/.test(u.pathname))e.respondWith(net().catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==="navigate"?caches.match("./index.html"):new Response('{"erreur":"hors connexion"}',{status:503,headers:{"Content-Type":"application/json"}})))));
 else e.respondWith(caches.match(r).then(x=>x||net()));
});
