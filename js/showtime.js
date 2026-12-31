/* Pick & Scroll · NBA Showtime : la bonne vidéo, au bon endroit. Le catalogue est videos/archive.json (scripts/videos.py).
   Aucun lecteur n'est chargé avant un toucher. Sans vidéo pertinente, rien ne s'affiche. */
const ST_LIB={top10:"Top 10",dunks:"Dunks",actions:"Actions",perf:"Performance",resume:"Résumé",interview:"Interview",debat:"Analyse",emission:"Émission",docu:"Reportage"},
  ST_POIDS={top10:9,dunks:7,perf:7,actions:6,resume:6,debat:5,interview:4,docu:3,emission:2},
  ST_GROUPE={top10:"Highlights",actions:"Highlights",perf:"Highlights",resume:"Highlights",dunks:"Dunks",interview:"Interviews",debat:"Analyses",emission:"Émissions",docu:"Reportages"},
  ST_PROFIL={dunker:"Dunker",shooter:"Shooter",passeur:"Passeur",defenseur:"Défenseur",cercle:"Défenseur",inter:"Défenseur",dribbleur:"Dribbleur",role:"Rookie",rookie:"Rookie",souscote:"Sous les radars",explosion:"En explosion"};
let SHW={periode:"nuit",filtre:""},STA=[];
const stCat=v=>v.match?"resume":v.cat;
async function stListe(){const A=await loadARC(),vu=new Set();return A.filter(v=>{if(!v||!(v.cat||v.match)||v.lecture!==true||VBAD[v.youtubeId]||!SOURCES.includes(v.chaine)||SANS_LECTEUR.includes(v.chaine)||vu.has(v.youtubeId))return false;vu.add(v.youtubeId);return true})}
const stPrep=()=>stListe().then(L=>{STA=L}).catch(()=>{});
/* l'écran NBA Showtime de My Catch Up : 1 vidéo en 5 min, 3 en 15 min, 5 en 25 min ; rien en 2 min. Toujours en option. */
function stSelection(m,noms){if(m<5)return[];const sport=["top10","dunks","actions","perf"],L=STA.filter(v=>v.cat&&!v.ancien&&!VBAD[v.youtubeId]&&stAge(v)<=4&&(m>=30||sport.includes(v.cat)));
  return stTri(L,{joueurs:noms||[]}).slice(0,m>=30?5:m>=15?3:1)}
const stEcran=(m,noms)=>`<h2>NBA Showtime</h2><p class="cu-s">En option, hors durée du programme.</p>${stSelection(m,noms).map((v,n)=>stCarte(v,!n)).join("")}`;
const stAge=v=>(Date.now()-new Date(v.evenement?v.evenement+"T23:00:00Z":v.publie).getTime())/864e5;
const stA=(v,n)=>(v.joueurs||[]).some(j=>kn(j)==kn(n));
function stScore(v,c){let s=ST_POIDS[stCat(v)]||0;
  if((c.joueurs||[]).some(n=>stA(v,n)))s+=50;
  if(c.match&&v.match==c.match)s+=60;
  s+=(v.equipes||[]).filter(t=>(c.equipes||[]).includes(t)).length*12;
  if(c.profil&&(v.profils||[]).includes(c.profil))s+=25;
  if(typeof MON!="undefined"&&((v.joueurs||[]).some(n=>MON.players.includes(n))||(v.equipes||[]).some(t=>MON.teams.includes(t))))s+=8;
  return s+(v.langue=="fr"?3:0)+Math.max(0,20-stAge(v)*3)}
const stTri=(L,c)=>[...L].sort((a,b)=>stScore(b,c)-stScore(a,c)||String(b.publie).localeCompare(String(a.publie)));
/* titre écrit par le site, jamais celui de YouTube (il peut donner le résultat). Sous Safe Zone : ni joueur, ni équipe. */
function stTitre(v){const c=stCat(v);if(szProt(v.publie))return imm()?"Vidéo NBA":c=="resume"?"Résumé d'un match":c=="top10"?"Le Top 10 NBA":ST_LIB[c]+" NBA";
  const j=(v.joueurs||[]).slice(0,2).join(" et "),de=j&&(/^[aeiouyéè]/i.test(j)?"d'":"de ")+j,m=(v.equipes||[]).length==2?v.equipes.map(shortT).join(" – "):"",d=v.evenement?" du "+longDate(v.evenement):"";
  if(c=="top10")return"Le Top 10"+(j?" "+de:(v.profils||[]).includes("dunker")?" des dunks":(v.profils||[]).includes("dribbleur")?" des dribbles":" des actions")+d;
  if(c=="dunks")return j?"Les dunks "+de:"Les dunks à voir";
  if(c=="actions")return j?"Les actions "+de:m?"Les actions de "+m:"Les meilleures actions"+d;
  if(c=="perf")return j?"La performance "+de:"Une performance à voir"+d;
  if(c=="resume")return m?"Le résumé de "+m:"Le résumé du match";
  if(c=="interview")return j?j+" en interview":"Interview NBA"+d;
  if(c=="debat")return j?"Analyse autour "+de:m?"Analyse : "+m:"Débat et analyse NBA"+d;
  if(c=="emission")return j?"Émission avec "+j:"L'émission NBA"+d;
  return j?"Reportage : "+j:"Reportage NBA"}
const stDuree=s=>s?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):"";
function stSource(v){const q=dkey(v.publie);return esc(v.chaine)+(q?" · "+(v.ancien?"moment d'archive, mis en ligne le ":"")+esc(longDate(q)):"")+(v.langue=="en"?" · en anglais":"")}
function stCarte(v,principal,pourquoi){const cache=szProt(v.publie),t=stTitre(v),c=stCat(v),d=stDuree(v.duree||VDUR[v.youtubeId]);
  return`<article class="st-c${principal?" st-1":""}"><div class="st-v"><button type="button" class="st-img" data-rpe="${esc(v.youtubeId)}" data-t="${esc(t)}" aria-label="Lire : ${esc(t)}"${cache?"":` style="background-image:url(https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg)"`}><i aria-hidden="true">▶</i>${d?`<span>${d}</span>`:""}</button></div><div class="st-t"><b>${esc(t)}</b><small>${cache&&imm()?"":`<em>${esc(ST_LIB[c])}</em> · `}${stSource(v)} · <a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a></small>${pourquoi&&!cache?`<small class="st-why">${esc(pourquoi)}</small>`:""}${cache?'<small class="st-why">Safe Zone : miniature masquée</small>':""}</div></article>`}
const stTete='<h3 class="st-h">NBA Showtime</h3>';
const stBloc=(L,why,max)=>L.slice(0,max||3).map((v,n)=>stCarte(v,!n,why&&why(v))).join("");
const stListeAttr=v=>String(v||"").split("|").filter(Boolean);
/* ---- chaque emplacement : un <div data-shw="..."> que ce fichier remplit, ou laisse caché ---- */
const ST_VUES={
  joueur(el,A){const n=el.dataset.n,L=stTri(A.filter(v=>stA(v,n)),{joueurs:[n]});if(!L.length)return"";
    const G=[...new Set(L.map(v=>ST_GROUPE[stCat(v)]))],g=G.includes(el.dataset.g)?el.dataset.g:"",V=g?L.filter(v=>ST_GROUPE[stCat(v)]==g):L;
    return stTete+(G.length>1?`<div class="mchips">${["",...G].map(x=>`<button type="button" class="mchip${x==g?" on":""}" data-stg="${x}" aria-pressed="${x==g}">${x||"Pour toi"}</button>`).join("")}</div>`:"")+stBloc(V,null,4)},
  profil(el,A){const n=el.dataset.n,p=el.dataset.p,q=p=="cercle"||p=="inter"?"defenseur":p=="role"?"rookie":p,L=stTri(A.filter(v=>stA(v,n)),{joueurs:[n],profil:q});
    return L.length?stTete+stBloc(L,v=>(v.profils||[]).includes(q)?"Illustre son profil "+(ST_PROFIL[p]||""):"Pour mieux le connaître",2):""},
  liste(el,A){const J=stListeAttr(el.dataset.n),E=stListeAttr(el.dataset.e),k=el.dataset.k||"",strict=el.dataset.strict=="1";
    const L=stTri(A.filter(v=>(k&&v.match==k)||J.some(n=>stA(v,n))||(strict?E.length==2&&!J.length&&(v.equipes||[]).length==2&&E.every(t=>v.equipes.includes(t))&&stAge(v)<=3:(v.equipes||[]).some(t=>E.includes(t)))),{joueurs:J,equipes:E,match:k});
    return L.length?stTete+stBloc(L,v=>{const n=J.find(n=>stA(v,n));return k&&v.match==k?"Le match dont il est question":n?"À propos de "+n:""},+el.dataset.max||2):""},
  /* My Catch Up : toujours en complément, hors durée du programme. 2 min : rien. 5 : une action. 15 : actions et résumés. 30 : aussi analyses et interviews. */
  opt(el,A){const m=+el.dataset.m,J=stListeAttr(el.dataset.n),k=el.dataset.k||"",sport=["top10","dunks","actions","perf","resume"];if(m<5)return"";
    let L=A.filter(v=>stAge(v)<=4&&!v.ancien&&(m>=30||sport.includes(stCat(v)))&&((k&&v.match==k)||J.some(n=>stA(v,n))));let top=false;
    if(!L.length&&el.dataset.top=="1"){L=A.filter(v=>v.cat=="top10"&&stAge(v)<=2);top=true}
    L=stTri(L,{joueurs:J,match:k});return L.length?`<h3 class="st-h">NBA Showtime · en option, hors durée</h3>`+stCarte(L[0],true,top?"L'incontournable de la nuit":k&&L[0].match==k?"Le match que tu viens de voir":"En lien avec cette info"):""},
  page(el,A){const recent=A.length?Math.min(...A.map(stAge)):0,lim=SHW.periode=="nuit"?Math.max(1.6,recent+1):7,P=A.filter(v=>stAge(v)<=lim&&!v.ancien),vu=new Set();
    const prendre=(L,n,c)=>stTri(L.filter(v=>!vu.has(v.youtubeId)),c||{}).slice(0,n).map(v=>(vu.add(v.youtubeId),v));
    const best=prendre(P.filter(v=>["top10","dunks","actions","perf","resume"].includes(stCat(v))),4),actu=prendre(P.filter(v=>["debat","interview","emission","docu"].includes(stCat(v))),3),
      fav=typeof MON!="undefined"&&(MON.players.length||MON.teams.length)?prendre(P.filter(v=>MON.players.some(n=>stA(v,n))||(v.equipes||[]).some(t=>MON.teams.includes(t))),3,{joueurs:MON.players,equipes:MON.teams}):[];
    const sec=(t,L,grand)=>L.length?`<h3 class="tsec">${t}</h3>`+L.map((v,n)=>stCarte(v,grand&&!n)).join(""):"";
    return`<div class="mchips">${[["nuit","Dernière nuit"],["semaine","Cette semaine"]].map(([k,l])=>`<button type="button" class="mchip${SHW.periode==k?" on":""}" data-stp="${k}" aria-pressed="${SHW.periode==k}">${l}</button>`).join("")}</div>`
      +(sec("Le meilleur de la NBA",best,true)+sec("Comprendre l'actualité",actu)+sec("Tes joueurs et équipes",fav)||'<p class="empty">Pas de vidéo sur cette période.</p>')}};
async function stRemplir(el){const f=ST_VUES[el.dataset.shw];if(!f)return;let A=await stListe();if(!el.isConnected)return;
  /* jamais deux fois la même vidéo sur un même écran */
  const ecran=el.closest("#cu,#fmd,#rd,.view")||document.body,pris=new Set([...ecran.querySelectorAll('[data-rpe],[data-cu="video"],a[href*="watch?v="],iframe[src*="/embed/"]')].filter(x=>!el.contains(x)&&!x.closest("#stPage")).map(x=>x.dataset.rpe||x.dataset.v||((x.getAttribute("href")||x.getAttribute("src")||"").match(/(?:v=|embed\/)([\w-]{11})/)||[])[1]));
  A=A.filter(v=>!pris.has(v.youtubeId));const h=f(el,A);el.innerHTML=h;el.hidden=!h&&!el.closest("#stPage")}
const stTout=()=>document.querySelectorAll("[data-shw]").forEach(stRemplir);
new MutationObserver(M=>M.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!=1)return;(n.matches("[data-shw]")?[n]:[...n.querySelectorAll("[data-shw]")]).forEach(stRemplir)}))).observe(document.body,{childList:true,subtree:true});
/* emplacement vide à glisser dans une page */
const stZone=(vue,o)=>`<div class="st" data-shw="${vue}" ${Object.entries(o).map(([k,v])=>`data-${k}="${esc(Array.isArray(v)?v.join("|"):v==null?"":v)}"`).join(" ")} hidden></div>`;
/* la carte « Top 10 de la nuit » n'est proposée qu'une fois, sur le premier écran du programme */
/* sous une info : seuls les joueurs que son titre nomme (nom complet, nom de famille ou surnom courant) */
const ST_SURNOMS={lebron:"LeBron James",giannis:"Giannis Antetokounmpo"};
function stNommes(o){const brut=String(o&&(o._t||o.titre)||"");let t=[brut,brut.replace(/['’]/g," ")].map(x=>" "+nomCle(x)+" ").join("|");
  const L=(o&&o.joueurs)||[],oui=new Set(L.filter(n=>t.includes(" "+nomCle(n)+" ")));
  oui.forEach(n=>t=t.split(" "+nomCle(n)+" ").join(" | "));
  const S=Object.entries(Object.assign({},ALIAS,ST_SURNOMS)).filter(([k])=>k.length>2);
  L.forEach(n=>{const fam=nomCle(n).split(" ").slice(1).join(" ");if((fam&&t.includes(" "+fam+" "))||S.some(([k,v])=>kn(v)==kn(n)&&t.includes(" "+nomCle(k)+" ")))oui.add(n)});
  return L.filter(n=>oui.has(n))}
function stCu(i,min,prem){if(min<5)return"";const x=i.x,o=i.o,d=x&&(i.nuit||String(x.k).split("|")[0]),k=d?d+"|"+x.dom:"";
  return stZone("opt",{m:min,k,n:stNommes(o),top:prem?1:0})}
function stOnglet(s){SHW.filtre=s?"st":"";const v=$("vVideos");if(!v)return;v.classList.toggle("st-on",s);v.querySelectorAll("[data-sto]").forEach(b=>{const on=(b.dataset.sto=="st")==s;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});if(s)stRemplir($("stPage").firstElementChild)}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-sto],[data-stp],[data-stg]");if(!t)return;
  if(t.dataset.sto!=null)return stOnglet(t.dataset.sto=="st");
  const z=t.closest("[data-shw]");if(t.dataset.stp){SHW.periode=t.dataset.stp}else z.dataset.g=t.dataset.stg;stRemplir(z)});
/* compteur anonyme de lectures (Umami, sans cookie) : « cu/showtime-lecture » */
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest(".st-img")&&window.cuPing)cuPing("showtime-lecture")});
$("nsp")&&$("nsp").addEventListener("click",()=>setTimeout(stTout,0));
