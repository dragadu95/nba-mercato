/* Pick & Scroll · Chargement des articles et contrôles */
/* données */
function retards(){const e=$("ed");if(!e)return;const age=v=>{const t=Date.parse(String(v||"").length==16?v+":00+01:00":v);return t?(Date.now()-t)/36e5:0},L=[];
  const art=(J.articles||[]).reduce((m,a)=>a&&String(a.ajouteLe||"")>m?String(a.ajouteLe):m,"");if(age(art)>30)L.push("articles");
  const vid=QUAL&&QUAL.jeux&&QUAL.jeux.videos;if(vid&&age(vid.maj)>30)L.push("vidéos");
  e.querySelectorAll(".ret").forEach(x=>x.remove());
  const vieux=e.querySelector(".stale");if(vieux){L.unshift("scores");vieux.remove()}
  if(L.length)e.insertAdjacentHTML("beforeend",` <span class="stale ret">· en retard : ${L.join(", ")}</span>`)}
const BRUT=new Map();let GARDES={},ARCH=[];GARDES=lsObj("nba:gardes");
function gardes(){for(const id of favs){const b=BRUT.get(id);if(b)GARDES[id]=JSON.parse(b)}
  for(const id in GARDES)if(!favs.has(id))delete GARDES[id];
  try{localStorage.setItem("nba:gardes",JSON.stringify(GARDES))}catch(e){}
  const ici=new Set(items.map(o=>o.id));ARCH=Object.values(GARDES).filter(a=>a&&a.id&&!ici.has(a.id)&&!QZ.has(a.id)).map(a=>szWrap(Object.assign({},a)))}
const article=id=>items.find(x=>x.id==id)||ARCH.find(x=>x.id==id);
let CALKO=false;
/* Quarantaine : articles écartés par le contrôle automatique (quarantaine.json), ou inutilisables tels quels */
let QZ=new Set(),ATQ={};const lireQZ=()=>Promise.race([fetch("quarantaine.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(q=>{if(q&&q.articles)QZ=new Set(Object.keys(q.articles));ATQ=q&&q.attributions||{}}).catch(()=>{}),new Promise(f=>setTimeout(f,1500))]);
function sains(L){const vus=new Set(),demain=new Date(Date.now()+864e5).toLocaleDateString("en-CA",{timeZone:"Europe/Paris"});
  return (Array.isArray(L)?L:[]).filter(a=>a&&typeof a=="object"&&a.id&&a.titre&&/^\d{4}-\d\d-\d\d/.test(a.date)&&String(a.date).slice(0,10)<=demain&&!QZ.has(a.id)&&!vus.has(a.id)&&vus.add(a.id))}
function apply(j,keep){J=j||{};
  /* les scores de secours de data.json ne sont montrés que s'ils sont récents : jamais une vieille nuit présentée comme la dernière */
  if(J.scores&&String(J.scores.date||"")<new Date(Date.now()-3*864e5).toLocaleDateString("en-CA",{timeZone:"Europe/Paris"}))delete J.scores;mergeStats();(J.articles||[]).forEach(a=>{if(a&&!a._sz&&/NBA Mercato/.test(a.source||""))a.source=a.source.replace(/NBA Mercato/g,"Pick & Scroll")});
  nomsArticles(J.articles);items=sains(J.articles).map(a=>{if(!a._sz&&!J.leger)BRUT.set(a.id,JSON.stringify(a));return szWrap(a)});
  nomsUnifier();
  evCalc();
  gardes();
  vids=(Array.isArray(J.videos)?J.videos:[]).filter(x=>x&&/^[A-Za-z0-9_-]{11}$/.test(String(x.youtubeId||""))&&!SANS_LECTEUR.includes(x.chaine)).slice(0,15);
  bank=(Array.isArray(J.photos)?J.photos:[]).filter(p=>p&&okUrl(p.url));
  if(J.phototheque&&J.phototheque.joueurs&&typeof J.phototheque.joueurs=="object")PT=Object.assign({},J.phototheque.joueurs,PT);
  const now=new Date();
  const MAJ=(()=>{try{const m=CAL&&CAL.maj&&String(CAL.maj).match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/);if(!m)return{};const t=new Date(+m[1],m[2]-1,+m[3]).toLocaleDateString("fr-FR",{day:"numeric",month:"long"}).replace(J1,"1er "),age=(Date.parse(now.toLocaleString("sv-SE",{timeZone:"Europe/Paris"}).replace(" ","T"))-Date.parse(m[0]))/36e5;return{txt:"Mis à jour le "+t+" à "+m[4]+"h"+m[5],old:age>24}}catch(e){return{}}})();
  $("ed").innerHTML=`<b>${esc(now.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}).replace(J1,"1er ").replace(/^./,c=>c.toUpperCase()))}</b>${esc(MAJ.txt||(J.quand?"Mis à jour "+J.quand:""))}${MAJ.old?` <span class="stale">· données en retard</span>`:""}`;
  $("vN").textContent=vids.length||"";
  retards();
  for(const f of[()=>renderGames(),()=>revoir(),()=>home(),()=>szCfg(),()=>window.radarRefresh&&radarRefresh()])sur(f);
  sur(()=>{if(view=="list")list();if(view=="videos")vlist();if(view=="stats")stats();if(view=="search")search();if(view=="team")teamPage();if(view=="player")playerPage();if(view=="mon")monKeep()});
}
/* photos : la plus récente d'abord, et l'année dans le crédit (jamais une vieille photo présentée comme actuelle) */
const anPh=x=>{const m=/(19|20)\d\d/.exec(String(x&&x.date||""));return m?+m[0]:0};
function normPT(){for(const n in PT){const v=PT[n];if(!v||v.aucune||!v.url)continue;
  const A=Array.isArray(v.autres)?v.autres:[],main={...v};delete main.autres;delete main.portrait;
  const L=[main,...A].filter(x=>x&&x.url);
  L.forEach(x=>{const y=anPh(x);if(y&&x.credit&&!x._y){x.credit=x.credit.replace(/^Photo : /,"Photo "+y+" : ");x._y=1}});
  L.sort((a,b)=>anPh(b)-anPh(a));const[h,...r]=L;Object.assign(v,h);v.autres=r}}
async function loadPT(){try{await loadFRA();const c=await fetch("photos/choisis.json").then(r=>r.ok?r.json():null).catch(()=>null);if(c&&c.joueurs)CHOIX=c.joueurs;if(c&&c.cadrages)CADRES=c.cadrages;const r=await fetch("photos/joueurs.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;const j=await r.json();if(j&&j.joueurs&&typeof j.joueurs=="object"){PT=j.joueurs;normPT();nomsUnifier();SAL=j.salles&&j.salles.equipes&&typeof j.salles.equipes=="object"?j.salles.equipes:{};if(items.length){renderGames();home();if(view=="team")teamPage();if(view=="list")list();if(view=="stats")stats();if(view=="player")playerPage();if(view=="search")search()}if(view=="daily")dailyPage()}}catch(e){}}
