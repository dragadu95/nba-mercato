// Pick & Scroll : hors connexion. Les données (json) passent d'abord par le réseau, la page et les icônes par le cache.
const C="pns-v9",BASE=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-badge.png"];
/* les styles et le code appelés par la page sont gardés avec elle, pour le mode hors connexion */
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(async c=>{await c.addAll(BASE);const p=await(await c.match("./index.html")).text();
 /* sans doublon : la page précharge aussi ses scripts, et addAll refuse deux fois la même adresse */
 await c.addAll([...new Set([...p.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)].map(m=>"./"+m[1]))]);
 /* les infos dès la première visite : sans elles, le hors connexion n'aurait que la coquille. Un fichier absent ne bloque rien. */
 await Promise.all(["data-accueil.json","data.json","quarantaine.json","daily/francais.json","stats/calendrier.json","stats/classement.json","stats/leaders.json","stats/effectifs.json"].map(u=>c.add("./"+u).catch(()=>{})))}).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* alertes : le relais envoie un message chiffré, jamais un score. Seules les adresses du site sont ouvertes. */
self.addEventListener("push",e=>{let m={};try{m=e.data.json()}catch(x){}
 const url=/^\.\//.test(m.url||"")?m.url:"./";
 e.waitUntil(self.registration.showNotification(String(m.titre||"Pick & Scroll"),{body:String(m.corps||"Du nouveau sur Pick & Scroll."),icon:"icon-192.png",badge:"icon-badge.png",tag:String(m.tag||"pns"),lang:"fr",data:{url}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const url=new URL((e.notification.data||{}).url||"./",self.registration.scope).href;
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>{const neuve=()=>{const u=new URL(url);u.searchParams.set("de","alerte");return clients.openWindow(u.href)};
  if(!L.length)return neuve();L[0].postMessage("alerte-ouverte");return L[0].focus().then(c=>c.navigate?c.navigate(url):c).catch(neuve)}))});
/* jamais servis depuis le cache : un état périmé de la nuit ou de la version tromperait */
const VIFS=/\/(nuit|version)\.json$/,DELAI=5000,PAGES=30;
const deLaPage=t=>[...new Set([...t.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)].map(m=>new URL(m[1],self.registration.scope).href))];
/* une page d'accueil neuve : ses fichiers sont gardés avec elle, sinon le hors connexion mêlerait deux versions */
async function completer(c,page){for(const u of deLaPage(await page.text()))if(!await c.match(u)){
  const r=await fetch(u);if(!r.ok)continue;for(const k of await c.keys())if(new URL(k.url).pathname===new URL(u).pathname)await c.delete(k);await c.put(u,r)}}
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==location.origin||VIFS.test(u.pathname))return;
 const json=/\.json$/.test(u.pathname),accueil=u.href.split(/[?#]/)[0]===self.registration.scope||u.pathname.endsWith("/index.html");
 const garder=async(cp,page)=>{const c=await caches.open(C);
  /* un fichier à empreinte (?v=…) remplace ses anciennes versions : le cache ne grossit pas à chaque mise en ligne */
  if(!json&&/^\?v=/.test(u.search))for(const k of await c.keys())if(new URL(k.url).pathname===u.pathname&&k.url!==r.url)await c.delete(k);
  await c.put(json?u.origin+u.pathname:r,cp);
  if(page)await completer(c,page);
  /* les pages d'articles, de joueurs et d'équipes consultées : les plus anciennes sortent */
  if(r.mode==="navigate"){const L=(await c.keys()).filter(k=>/\/(a|article|joueur|equipe|fil|radar)\//.test(new URL(k.url).pathname));
   for(const k of L.slice(0,Math.max(0,L.length-PAGES)))await c.delete(k)}};
 const net=()=>fetch(r).then(res=>{if(res.ok&&res.status===200){const cp=res.clone(),page=accueil&&r.mode==="navigate"?res.clone():null;e.waitUntil(garder(cp,page).catch(()=>{}))}return res});
 if(json||r.mode==="navigate"||/index\.html$|\/$/.test(u.pathname)){
  const secours=()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==="navigate"?caches.match("./index.html"):null));
  const reseau=net();e.waitUntil(reseau.catch(()=>{}));
  /* réseau très lent : au bout de quelques secondes, la dernière version connue plutôt qu'une page blanche */
  e.respondWith(new Promise((ok,ko)=>{let fait=false;const rendre=x=>{if(!fait&&x){fait=true;ok(x)}};
   const t=setTimeout(()=>secours().then(rendre),DELAI);
   reseau.then(x=>{clearTimeout(t);rendre(x)},()=>{clearTimeout(t);secours().then(x=>rendre(x||new Response('{"erreur":"hors connexion"}',{status:503,headers:{"Content-Type":"application/json"}})))})}))}
 else e.respondWith(caches.match(r).then(x=>x||net()));
});
