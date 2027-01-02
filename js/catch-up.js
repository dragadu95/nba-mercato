/* Pick & Scroll · My Catch Up (et mesure d'audience sans cookie) */
/* ---- My Catch Up ---- */
(function(){
const KEY="nba:catchup",box=$("cu"),VID=180; /* résumé : 3 min tant que la durée réelle n'est pas connue, pour que le programme ne repose pas sur une vidéo */
/* minutes promises par format. Immersion s'est appelée « 30 » jusqu'au 31 décembre 2026 : réglage et programme en cours sont repris sous 25. */
const mnt=k=>+k==30?25:+k;
const MODES={2:["Express","Tout ce qu’il faut savoir, rien d’autre"],5:["L’essentiel","De quoi parler NBA aujourd’hui"],15:["Highlights","Revivre les moments forts et les comprendre"],25:["Immersion","Une émission complète, en profondeur"]};
let S={min:5,boost:true,used:false,run:null,seen:{},stats:{},last:""};
Object.assign(S,lsObj(KEY));
if(!S.seen||typeof S.seen!="object")S.seen={};if(!S.stats||typeof S.stats!="object")S.stats={};if(S.min==30)S.min=25;if(S.run&&S.run.min==30)S.run.min=25;if(![2,5,15,25].includes(S.min))S.min=5;
if(S.run&&!(Array.isArray(S.run.ids)&&S.run.done&&typeof S.run.done=="object"))S.run=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let VDISPO=null; /* des résumés vidéo existent-ils pour cette nuit ? (inconnu tant que le programme n'est pas ouvert) */
const modeTxt=k=>k==15&&VDISPO===false?"Comprendre les moments forts, sans vidéo pour l’instant":MODES[k][1];
/* sans résumé vidéo sur la période, le format de 15 minutes s'appelle Décryptage, partout */
const modeNom=(k,sansVideo)=>+k==15&&(sansVideo===undefined?VDISPO===false:sansVideo)?"Décryptage":MODES[k][0];
let REVOIR=false,screen="setup",prog=[],AR=[],timer=null,note="";const shown=RV;
/* Audience : Umami, sans cookie. Rien n'est envoyé hors de pickandscroll.fr ni si le navigateur demande à ne pas être suivi. */
const UMAMI="76a8a5ec-e60d-43a8-a8fa-112a1db46d59";
const MESURE=/pickandscroll\.fr$/.test(location.hostname)&&!navigator.doNotTrack&&!navigator.globalPrivacyControl,FILE=[];
const compter=n=>{if(!MESURE)return;try{if(window.umami)window.umami.track(n);else FILE.push(n)}catch(e){}};
if(MESURE){const s=document.createElement("script");s.async=true;s.dataset.websiteId=UMAMI;s.src="https://cloud.umami.is/script.js";s.onload=()=>FILE.splice(0).forEach(compter);document.head.append(s)}
window.cuPing=n=>{S.stats[n]=(S.stats[n]||0)+1;save();compter("cu/"+n)};
/* usage des rubriques (aucun contenu, aucun identifiant) et durée réelle d'un programme My Catch Up */
(function(){const simple=window.cuPing;let t0=0,prevu=0;
  window.cuPing=n=>{simple(n);const m=/^duree-(\d+)$/.exec(n);if(m){prevu=+m[1];t0=Date.now()}
    if(n=="termine"&&t0&&prevu){const r=(Date.now()-t0)/6e4/mnt(prevu);t0=0;if(r<6)simple("temps-"+prevu+"min-"+(r<.6?"plus-court":r<=1.3?"conforme":"plus-long"))}};
  const suivis={rd:"article-lu",sv:"story-vue",vMon:"mon-nba-vu",vVideos:"a-revoir-vu"},vu={};
  const regarder=()=>{for(const id in suivis){const e=document.getElementById(id),o=!!e&&!e.hidden;if(o&&!vu[id])cuPing(suivis[id]);vu[id]=o}};
  new MutationObserver(M=>{regarder();for(const m of M)for(const x of m.addedNodes){if(x.nodeType!=1)continue;const f=x.matches("iframe")?x:x.querySelector("iframe");if(f&&/youtube/.test(f.src))cuPing("video-lue")}})
    .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden"]});
  regarder();
  document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#prog button")&&!vu.prog){vu.prog=1;cuPing("progression-vue")}},true);
})();
const today=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"});
function visit(){const t=today();if(!S.vue&&S.last){S.vue=new Date(Date.parse(S.last)-864e5).toISOString().slice(0,10)}if(S.last==t)return;const k=S.last?nDays(t,S.last):0;if(k==1)cuPing("programme-j1");if(S.first&&nDays(t,S.first)==7)cuPing("programme-j7");S.first=S.first||t;S.last=t;save()}
const night=()=>dkey((J.scores||{}).date||"");
/* fréquentation du site : retour à J+1, J+7 et J+30 après la première visite, Safe Zone, installation. Dates gardées dans ce navigateur seulement. */
(function(){const t=today();let v=null;try{v=JSON.parse(localStorage.getItem("nba:visite"))}catch(e){}
  /* quelles rubriques font revenir : on note dans ce navigateur celles utilisées le jour de visite, et au retour on compte « revient-apres-… ».
     Des noms d'événements seuls : aucun identifiant, aucun contenu consulté. */
  const RUBRIQUES={demarre:"catchup","radar-vu":"radar","radar-suivre":"dossier-suivi","mon-nba-vu":"mon-nba","article-lu":"article","video-lue":"video","story-vue":"story","a-revoir-vu":"a-revoir","onair-ecoute":"podcast"};
  const base=window.cuPing;window.cuPing=n=>{base(n);const f=RUBRIQUES[n];if(!f)return;try{const x=JSON.parse(localStorage.getItem("nba:visite"));if(x&&!(x.u||[]).includes(f)){x.u=[...(x.u||[]),f];localStorage.setItem("nba:visite",JSON.stringify(x))}}catch(e){}};
  if(v&&v.dernier==t)return;
  if(!v||!v.premier){v={premier:t};cuPing("visite-nouvelle")}else{const n=Math.round((Date.parse(t)-Date.parse(v.premier))/864e5);if(n==1||n==7||n==30)cuPing("site-j"+n);
    (v.u||[]).forEach(f=>cuPing("revient-apres-"+f))}
  /* fidélité : nombre de jours de visite sur les sept derniers */
  v.j=[...(v.j||[]).filter(d=>d!=t&&(Date.parse(t)-Date.parse(d))/864e5<7),t];if(v.j.length>1)cuPing("jours-sur-7-"+v.j.length);
  v.u=[];v.dernier=t;try{localStorage.setItem("nba:visite",JSON.stringify(v))}catch(e){}
  cuPing(document.body.classList.contains("nospoil")?"safezone-active":"safezone-coupee");
  if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)cuPing("pwa-ouverte")})();
addEventListener("appinstalled",()=>cuPing("pwa-installee"));
/* ouverture depuis une alerte : le service worker le signale (fenêtre déjà ouverte) ou l'ajoute à l'adresse */
if(new URLSearchParams(location.search).get("de")=="alerte"){cuPing("alerte-ouverte");try{history.replaceState(history.state,"",location.pathname+location.hash)}catch(e){}}
if(navigator.serviceWorker&&navigator.serviceWorker.addEventListener)navigator.serviceWorker.addEventListener("message",e=>{if(e.data=="alerte-ouverte")cuPing("alerte-ouverte")});
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#nsp,#szPill"))cuPing("safezone-bascule")});
const sec=t=>Math.max(10,Math.round(String(t||"").split(/\s+/).filter(Boolean).length/200*60));
/* Durées annoncées : ce que l'écran affiche, à 200 mots par minute. Aucune durée gonflée ni plafonnée. */
const lectureActu=(o,m)=>{const f=o.fiche||{};return sec([o._t,o._r,m>=5?f.quoi:"",m>=15?f.contexte:"",m>=25?[].concat(f.chiffres||[]).filter(x=>typeof x=="string").slice(0,4).join(" "):"",m>=25?f.analyse:"",m>=25?f.suite:""].join(" "))};
const ECRAN={pick:20,match:15,stats:20,perfs:n=>8+5*n,radar:n=>6+5*n,avenir:n=>8+5*n,scout:n=>8+6*n};
const dur=s=>s<60?s+" s":Math.floor(s/60)+" min"+(s%60?" "+String(s%60).padStart(2,"0"):"");
const nDays=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/864e5);
/* sans spoil : un texte qui annonce un score, un vainqueur ou un bilan reste masqué */
const REC=/\b\d{1,2}-\d{1,2}\b/,leak=t=>spT(t)||REC.test(t||"")||/\b\d+ points\b|victoires?|défaites?|succès|revers\b|s'incline|l'a emporté/i.test(t||""),hide=t=>nsOn()&&leak(t);
const RUB={rumeur:"Rumeur",blessures:"Blessure",mercato:"Mercato",coulisses:"Coulisses",francais:"Français",draft:"Rookies",matchs:"Match"};
const rub=o=>o._rub||GENRES[isGrand(o)?o.genre:""]||RUB[catsOf(o).filter(c=>c!="grands")[0]]||"Actu";
const titre=o=>o.titre_sr&&nsOn()?o.titre_sr:hide(o.titre)&&!shown.has(o.id)?rub(o)+((o.equipes||[])[0]?" · "+shortT(o.equipes[0]):"")+" (titre masqué)":o.titre;

function matches(){const d=night(),L=((INT&&INT.nuits)||{})[d]||[],G=((J.scores||{}).matchs)||[],P=habits();
  return L.map(x=>{const v=videoFor(x,d),r=v>=0&&!VBAD[vids[v].youtubeId]?{youtubeId:vids[v].youtubeId,lecture:true}:recapOf(d,x,AR);
    const a=r&&AR.find(e=>e.youtubeId==r.youtubeId),rc=r&&r.lecture!==false&&!VBAD[r.youtubeId]?Object.assign({},a,r):null;
    const top=(G.find(m=>m.dom==x.dom&&m.ext==x.ext)||{}).top||"",pts=Math.max(0,...[...top.matchAll(/(\d+) pts/g)].map(q=>+q[1]));
    const fav=!!S.boost&&([x.ext,x.dom].some(t=>MON.teams.includes(t))||MON.players.some(p=>top.includes(p.split(" ").pop())));
    const n=RECO.noterMatch(x,{pts,fav,P,theme:"matchs"}),y={type:"match",x,rc,top,pts,fav,score:n.score,parts:n.parts,theme:n.theme};
    y.raison=RECO.raison(y,fav);return y}).sort((a,b)=>b.score-a.score||String(a.x.dom).localeCompare(String(b.x.dom)))}
/* les habitudes ne comptent que si la priorité aux favoris est active : sinon, programme généraliste */
const habits=()=>S.boost?RECO.habitudes():{};

const MAJEUR=RECO.MAJEUR,EXCEPT=RECO.EXCEPT;
let POP={};
const mots=t=>new Set(String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").match(/[a-z]{4,}/g)||[]);
/* même événement : titres très proches ; ou même joueur, même rubrique, à un jour près, et textes proches (ou même piste de rumeur) */
const jac=(x,y)=>{const A=mots(x),B=mots(y),n=[...A].filter(w=>B.has(w)).length;return n/Math.max(1,A.size+B.size-n)};
const pisteR=o=>[].concat(o.rumeur||[]).map(r=>(r.joueurs||[]).join()+">"+(r.equipes||[]).join()).join(";");
function doublon(a,b){const x=a.o,y=b.o;if(EV.has(x.id)&&EV.get(x.id)===EV.get(y.id))return true;if(jac(x._t,y._t)>=.34)return true;const p=(x.joueurs||[])[0];
  if(!p||p!=(y.joueurs||[])[0]||rub(x)!=rub(y)||Math.abs(nDays(dkey(x.date),dkey(y.date)))>1)return false;
  return!!(x.rumeur&&y.rumeur&&pisteR(x)==pisteR(y))||jac(x._t+" "+x._r,y._t+" "+y._r)>=.18}

/* ce que la nouvelle apporte et que l'ancienne n'avait pas : annonce officielle, décision ou blessure grave */
const evolution=(a,b)=>{const deg=o=>[].concat(o.rumeur||[]).map(r=>r.degre);return deg(b).includes("officiel")&&!deg(a).includes("officiel")||RECO.essentiel(b)&&!RECO.essentiel(a)};
/* « Dernière nuit » : ce qui est daté d'après la nuit (heure de Paris), ou arrivé sur le site depuis la veille à 18 h : la soirée fait partie de la nuit.
   Un compte rendu de match n'y entre jamais par sa date d'arrivée : il raconte la nuit précédente.
   Rien d'antérieur. Ce qui a déjà été lu est écarté ailleurs (connuCu), ce qui a déjà été proposé passe derrière (RECO). */
const depuisNuit=(o,d)=>!!d&&(dkey(o.date)>d||String(o.ajouteLe||"")>=d+"T18:00"&&!catsOf(o).includes("matchs"));
/* un compte rendu qui ne dit rien d'autre que le match fait doublon avec la carte du match ; une blessure ou une annonce qu'il contient, non */
const pureMatch=o=>catsOf(o).includes("matchs")&&!["blessures","mercato"].some(c=>catsOf(o).includes(c))&&!RECO.essentiel(o);
/* d'une nuit à l'autre : une histoire déjà suivie n'est pas resservie sous un autre titre, sauf si elle a évolué */
const redite=o=>{const d=night();if(PG.etat("a:"+o.id)=="maj"||catsOf(o).includes("officiel"))return false;
  return items.some(v=>v.id!=o.id&&d&&nDays(d,dkey(v.date))<=5&&dkey(v.date)<dkey(o.date)&&PG.connu("a:"+v.id,1)&&!evolution(v,o)&&doublon({o:v},{o}))};
/* une info prête à entrer dans une carte */
const info=(o,m,{jour,P,fav})=>{const c=catsOf(o),n=RECO.noterActu(o,{jour,fav,P,pop:POP,propose:REVOIR?null:S.seen[o.id]}),x={id:o.id,type:"news",o,fav,cat:c.includes("blessures")?"Blessures":c.includes("mercato")?"Mercato":c.includes("francais")?"Français":"Actus",score:n.score,parts:n.parts,theme:n.theme,sec:lectureActu(o,m)};
  x.raison=RECO.raison(x,fav);return x};
/* tout ce qui peut entrer dans un programme de m minutes, avec sa durée de lecture dans ce format */
function candidats(m){
  const d=night(),M=matches(),P=habits();POP={};
  const recent=items.filter(o=>!isGrand(o)&&depuisNuit(o,d));
  recent.forEach(o=>(o.joueurs||[]).forEach(p=>POP[p]=(POP[p]||0)+1));
  const fav=o=>!!S.boost&&((o.equipes||[]).some(t=>MON.teams.includes(t))||(o.joueurs||[]).some(favP));
  const news=recent.filter(o=>!redite(o)&&!perime(o)&&(!pureMatch(o)||fav(o)&&!M.some(y=>(o.equipes||[]).includes(y.x.dom)&&(o.equipes||[]).includes(y.x.ext)))).map(o=>{const x=info(o,m,{jour:d,P,fav:fav(o)});
    return x}).sort((a,b)=>b.score-a.score||byDate(a.o,b.o)).filter((c,i,L)=>!EV.has(c.id)||L.findIndex(z=>EV.get(z.id)===EV.get(c.id))==i);
  const match=M.map(y=>Object.assign({},y,{id:"m-"+y.x.k,type:"match",grp:"Les matchs",sec:ECRAN.match}));
  const video=M.filter(y=>y.rc).map(y=>Object.assign({},y,{id:"v-"+y.x.k,type:"video",grp:"Résumés vidéo",sec:VDUR[y.rc.youtubeId]||y.rc.duree||VID}));
  /* sans feuille de match, on retombe sur les meilleurs marqueurs annoncés avec les scores */
  const varies=d&&!imm()?vedettes([d],nbPerfs(m)):[],tops=varies.length?varies:M.filter(y=>y.top).sort((a,b)=>b.fav-a.fav||(imm()?0:b.pts-a.pts)).slice(0,nbPerfs(m)),perfs=tops.length?{id:"perfs",type:"perfs",grp:"Performances",L:tops,sec:ECRAN.perfs(tops.length)}:null;
  const chiffres=M.map(y=>({y,f:FEU[feuilleKey(d,y.x)]})).filter(z=>z.f&&z.f.equipes&&z.f.equipes.length==2).map(z=>Object.assign({},z.y,{id:"s-"+z.y.x.k,type:"stats",f:z.f,grp:"Les chiffres des matchs",sec:ECRAN.stats}));
  const grands=items.filter(o=>isGrand(o)&&depuisNuit(o,d)&&o.genre!="recap").sort(byDate)
    .map(o=>{const h=RECO.habitude(P,RECO.themesDe(o)),x={id:o.id,type:"grand",o,fav:fav(o),grp:"Grands formats",sec:mins(o)*60,score:h.v,theme:h.t};x.raison=RECO.raison(x,x.fav);return x}).sort((a,b)=>b.fav-a.fav||(!!S.seen[a.id])-(!!S.seen[b.id])||b.score-a.score);
  return{news,match,video,perfs,mods:d?modules(m,[d]):[],scout:d?carteScout([d]):null,chiffres,grands,P}}
/* les modules (js/modules.js) : sans spoiler total, seuls ceux qui ne révèlent rien sont proposés */
function modules(m,N){const L=window.CUM?sur(()=>CUM.candidats(m,N,favT))||[]:[];return imm()?L.filter(i=>!CUM.sensible(i)):L}
const nomsModules=L=>new Set(L.flatMap(i=>i.mod=="spotlight"?[i.d.n]:i.mod=="mvp"?i.d.map(p=>p.n):[]));

/* My Progress : ce qui est déjà connu n'est pas reproposé ; une évolution le rend de nouveau proposable */
const sait=id=>PG.connu(id,1);
/* une carte groupée contient des infos ou des matchs : c'est chacun d'eux qui est connu, masqué ou retenu, jamais la carte en bloc */
const articlesDe=i=>i.type=="journal"?i.L:i.o?[i]:[],matchsDe=i=>i.type=="recapm"?i.M.map(y=>y.x.k):i.x?[i.x.k]:[];
const contient=(i,e)=>e.type=="match"?matchsDe(i).includes(e.x.k):articlesDe(i).some(y=>y.id==e.id);
function connuCu(x,m){if(!x||REVOIR)return false;
  if(x.type=="mod")return!!(S.modVus||{})[x.id];
  if(x.type=="news")return PG.connuArticle(x.o,m>=25?3:1);
  if(x.type=="grand")return PG.connu("a:"+x.o.id,1);
  if(x.type=="match"){const k=x.x.k;return PG.etat("sc:"+k)!="maj"&&(sait("mc:"+k)||sait("sc:"+k)||sait("fm:"+k))}
  if(x.type=="video")return sait("v:"+x.rc.youtubeId)||sait("vm:"+x.x.k);
  if(x.type=="stats")return sait("fm:"+x.x.k);
  return false}
const evolue=x=>x.o?PG.etat("a:"+x.o.id)=="maj":x.type=="match"?PG.etat("sc:"+x.x.k)=="maj":x.type=="stats"?PG.etat("fm:"+x.x.k)=="maj":false;
/* ce que « Vu, suivant » ou « Passer » apprend au site ; un score resté masqué n'est pas compté comme connu */
/* ce que « suivant » veut vraiment dire : une vidéo non lancée n'est pas regardée, un contenu resté masqué n'est pas lu */
const lancee=i=>shown.has("v"+i.rc.youtubeId),cachee=o=>!shown.has(o.id)&&(szSens(o)||isGrand(o)&&szCorps(o));
const masque=i=>{if(!nsOn())return false;if(i.type=="mod")return CUM.sensible(i)&&!shown.has(i.id);
  if(i.type=="journal")return i.L.some(y=>cachee(y.o));if(i.type=="recapm")return i.M.some(y=>!shown.has(y.x.k));
  if(i.o)return cachee(i.o);
  if(i.type=="match"||i.type=="stats")return!shown.has(i.x.k);if(i.type=="perfs")return!i.L.some(y=>shown.has(y.x.k));return false};
const etatApres=(i,st)=>st!="ok"?st:i.type=="video"?lancee(i)?"ok":"nv":masque(i)?"mq":"ok";
const ETAT={ok:"✓ vu",skip:"passé",nv:"non regardée",mq:"masqué"};
function retient(i,st,m){
  /* la carte vidéo affiche aussi le score et le décryptage : le résultat est connu même sans regarder le résumé */
  if(i.type=="video"&&st=="nv"&&m>=15&&(!nsOn()||shown.has(i.x.k)))PG.note("sc:"+i.x.k,"f",3);
if(st=="nv"||st=="mq"&&!["match","journal","recapm"].includes(i.type))return;
  if(i.type=="mod"){cuPing("module-"+i.mod+(st=="ok"?"":"-passe"));const V=S.modVus=S.modVus||{};V[i.id]=1;if(st=="ok"&&window.CUM)CUM.vu(i);const K=Object.keys(V);while(K.length>60)delete V[K.shift()];return}
  const e=st=="skip"?"i":"f",vu=k=>!nsOn()||shown.has(k);
  /* carte groupée : ce qui est resté masqué n'est pas acquis, le reste l'est */
  if(i.type=="journal"){i.L.forEach(y=>{if(st=="skip"||!nsOn()||!cachee(y.o))PG.note("a:"+y.id,e,1)});return}
  if(i.type=="recapm"){i.M.forEach(y=>{PG.note("mc:"+y.x.k,e,1);if(st!="skip"&&vu(y.x.k))PG.note("sc:"+y.x.k,"f",3)});return}
  if(st=="ok"&&i.prof&&i.x&&vu(i.x.k)&&lienRecit(i,i.x.k))PG.note("a:"+i.recits[i.x.k],"f",2);
  if(enSynthese(i))return; /* la synthèse vue, l'article reste à lire */
  if(i.o)PG.note("a:"+i.o.id,e,i.type=="grand"||m<15?1:m<25?2:3);
  else if(i.type=="match"){PG.note("mc:"+i.x.k,e,1);if(st=="ok"&&vu(i.x.k))PG.note("sc:"+i.x.k,"f",3)}
  else if(i.type=="video"){PG.note("v:"+i.rc.youtubeId,e,3,null);PG.note("vm:"+i.x.k,e,3,null)} /* « J’ai regardé » : le lecteur le déclare ; « Suivant sans regarder » n'arrive pas ici */
  else if(i.type=="stats"){if(st!="ok"||vu(i.x.k))PG.note("fm:"+i.x.k,e,3)}}
const SEUIL=RECO.REGLES.seuil,INC=RECO.incontournable;
const pris=(L,x)=>L.some(y=>y.id==x.id),sansDoublon=(L,x)=>!L.some(y=>y.id==x.id||doublon(y,x));
/* personnalisé : mis en avant par un favori ou une habitude, sans être un fait majeur */
const perso=x=>(x.fav||!!x.theme)&&!INC(x);
/* ---- Rattrapage depuis la dernière visite (prototype) ---- */
const manquees=()=>{const d=night(),v=S.vue;if(!v||!d||!INT)return[];return Object.keys(INT.nuits||{}).filter(k=>k>v&&k<=d).sort().slice(-10)};
const absent=()=>manquees().length>=2;
const PERIODES={nuit:"Dernière nuit",3:"3 jours",7:"7 jours",visite:"Depuis ma visite"};
const historique=()=>{const n=manquees().length;return n>=2||n==1&&!!S.used};
const per=()=>{const p=String(S.per||"");if(p=="nuit"||p=="3"||p=="7")return p;if(p=="visite"&&historique())return p;return!p&&absent()&&S.ratt!==false?"visite":"nuit"};
const soirs=()=>{const d=night();return!d||!INT?[]:Object.keys(INT.nuits||{}).filter(k=>k<=d).sort()};
const nuits=p=>{const d=night();if(!d)return[];if(p=="visite")return manquees();if(p=="nuit")return[d];return soirs().filter(k=>nDays(d,k)<+p)};
const multi=()=>per()!="nuit"&&nuits(per()).length>0;
const jSem=d=>new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"long"});
/* « Priorité à mes favoris » coupée : aucun favori, aucun joueur observé, aucune habitude ne joue */
const favP=p=>!!S.boost&&(MON.players.includes(p)||scObserve(p)),favT=t=>!!S.boost&&MON.teams.includes(t);
window.cuBoost=()=>!!S.boost;window.cuTitre=titre;
/* un compte rendu n'entre que s'il cite un joueur favori : sinon la carte du match suffit */
const perime=o=>["depassee","devenue"].includes(statutDe(o)); /* une info remplacée n'ouvre pas un programme : son successeur y est */
const utile=o=>!isGrand(o)&&!perime(o)&&(!pureMatch(o)||(o.joueurs||[]).some(favP));
/* tout ce qui s'est passé pendant les nuits N ; tout=true garde aussi le déjà vu (reprise d'un programme) */
function bassin(m,N,tout){
  const M=[],V=[];N.forEach((d,i)=>(INT.nuits[d]||[]).forEach(x=>{if(!tout&&(sait("mc:"+x.k)||sait("sc:"+x.k)||sait("vm:"+x.k)))return;const f=[x.ext,x.dom].find(favT),j=S.boost?MON.players.find(p=>[x.ext,x.dom].includes(teamOfPlayer(p))):null;
    const why=(f?"Ton équipe : "+shortT(f):j?"L’équipe de "+j:imm()?"Match de ton absence":x.niveau>=5?"Parmi les plus intenses":"Bien noté")+" · "+jSem(d);
    const base={x,nuit:d,top:"",fav:!!(f||j),why,score:(imm()?0:x.niveau*14+x.note)+(f||j?45:0)-(N.length-1-i)*3};
    M.push(Object.assign({},base,{id:"m-"+x.k,type:"match",sec:ECRAN.match}));
    const r=recapOf(d,x,AR);if(r&&r.lecture!==false&&!VBAD[r.youtubeId])V.push(Object.assign({},base,{id:"v-"+x.k,type:"video",rc:r,sec:VDUR[r.youtubeId]||r.duree||VID}))}));
  const P=habits();
  const A=items.filter(o=>utile(o)&&(tout||!PG.connuArticle(o,m>=25?3:1)&&!redite(o))&&(dans(o,N)||N[N.length-1]==night()&&depuisNuit(o,N[0]))).map(o=>{
    const p=(o.joueurs||[]).find(favP),t=(o.equipes||[]).find(favT),c=catsOf(o),maj=RECO.essentiel(o);
    const why=p?"Ton joueur : "+p:t?"Ton équipe : "+shortT(t):o.rumeur&&o.rumeur.degre=="officiel"?"Annonce officielle":maj?"Fait marquant":c.includes("francais")?"Un Français concerné":o.une?"À la une":"Actu récente";
    return{id:o.id,type:"news",o,fav:!!(p||t),cat:rub(o),why,maj,score:RECO.noterActu(o,{jour:night(),fav:!!(p||t),P,pop:POP,propose:REVOIR?null:S.seen[o.id]}).score+(p?20:0)+Math.max(0,nDays(night(),dkey(o.date)))*9,
      sec:lectureActu(o,m)}}).sort((a,b)=>b.score-a.score).filter((c,i,L)=>!EV.has(c.id)||L.findIndex(z=>EV.get(z.id)===EV.get(c.id))==i);
  M.sort((a,b)=>b.score-a.score);V.sort((a,b)=>b.score-a.score);
  return{M,V,A}}
/* ---- L'essentiel d'une période : court, déterministe, et le seul critère pour dire « rattrapé ».
   Il repose sur RECO.importance, exactement comme le choix des infos du programme : ce qui est jugé majeur ici l'est aussi là-bas. ---- */
const actuEss=o=>!isGrand(o)&&RECO.essentiel(o);
/* les articles d'une nuit (date américaine) paraissent le lendemain à Paris : on les rattache à la nuit qu'ils racontent */
const nuitDe=o=>new Date(Date.parse(dkey(o.date))-864e5).toISOString().slice(0,10);
const dansNuit=(o,d)=>nuitDe(o)==d&&!(d!=night()&&depuisNuit(o,night()))||d==night()&&depuisNuit(o,d),dans=(o,N)=>N.some(d=>dansNuit(o,d));
function essentiels(N){const M=[],A=[],n=N.length;N.forEach(d=>{
    /* le match de la nuit : le mieux noté, s'il est au moins « bon ». Une soirée sans grand match n'en invente pas. */
    const L=((INT&&INT.nuits&&INT.nuits[d])||[]).filter(x=>!imm()&&x.niveau>=3).sort((a,b)=>b.niveau-a.niveau||b.note-a.note);
    if(L[0])M.push({id:"m-"+L[0].k,type:"match",x:L[0],nuit:d,p:L[0].niveau*10+L[0].note/20});
    items.filter(o=>!isGrand(o)&&dansNuit(o,d)&&actuEss(o)).forEach(o=>A.push({id:o.id,type:"news",o,nuit:d,p:RECO.importance(o)}))});
  /* même événement raconté plusieurs fois : une seule entrée, la plus importante, puis la plus récente */
  const infos_=A.sort((a,b)=>b.p-a.p||byDate(a.o,b.o)).filter((y,i,L)=>!L.slice(0,i).some(z=>doublon(z,y))).slice(0,n==1?3:n<=3?5:6),
    matchs_=M.sort((a,b)=>b.p-a.p||String(b.nuit).localeCompare(a.nuit)).slice(0,n==1?1:n<=3?2:3);
  return matchs_.concat(infos_).sort((a,b)=>String(a.nuit).localeCompare(b.nuit)||(a.type=="news")-(b.type=="news")||b.p-a.p)}
/* couvert : consulté pour de bon. Ni passé, ni resté masqué, ni seulement proposé. */
function couvert(e){const d=(R()&&R().done)||{},lu=(id,n)=>PG.connu(id,n)&&PG.etat(id)!="ignore";
  if(e.type=="match"){const k=e.x.k;return d["m-"+k]=="ok"||d["v-"+k]=="ok"||lu("sc:"+k,1)||lu("fm:"+k,1)||lu("vm:"+k,1)}
  return d[e.id]=="ok"||PG.etat("a:"+e.o.id)!="ignore"&&PG.connuArticle(e.o,1)||PG.etat("a:"+e.o.id)!="ignore"&&redite(e.o)||prog.some(i=>d[i.id]=="ok"&&!masque(i)&&articlesDe(i).some(y=>y.id==e.id||doublon(y,e)))}
const periodeRun=r=>r&&r.ratt?r.ratt:[(r&&r.night)||night()];
/* les données encore attendues sur les nuits N : tant qu'il en manque, on ne dit pas « à jour » */
function attendues(N){const out=[],pl=(n,un,des)=>n+" "+(n>1?des:un);N.forEach(d=>{const c=couverture(d),m=[];if(!c.A.length)return;
  const sc=c.A.length-c.S.length,fe=c.S.length-c.feuilles;if(sc>0)m.push(pl(sc,"score","scores"));if(c.conflits.length)m.push(pl(c.conflits.length,"score à confirmer","scores à confirmer"));
  if(fe>0)m.push(pl(fe,"feuille de match","feuilles de match"));if(!(INT&&INT.nuits&&INT.nuits[d]))m.push("classement des matchs");
  if(m.length)out.push({d,txt:m.join(", ")})});return out}
/* une nuit plus récente, déjà jouée en partie mais pas encore prête */
function enPreparation(){const n=night();if(!CAL||!n)return null;const d=Object.keys(CAL.jours).filter(k=>k>n&&joues(k).some(x=>debutMatch(x)<=maintenantParis())).sort()[0];if(!d)return null;const c=couverture(d);return{d,total:c.A.length,dispo:c.S.length}}
const manquants=()=>R()&&INT?essentiels(periodeRun(R())).filter(e=>!couvert(e)):[];
const NB=v=>v==null||v===""?NaN:+v;
const RANGS_PERF=["Triple-double","Scoring","Rebonds","Passes","Défense","Adresse","En progression","Temps de jeu","Rookie","Français"];
function vedettes(N,max){const C={},ajoute=(c,v,y)=>(C[c]=C[c]||[]).push(Object.assign({v,cat:c},y));
  N.forEach(d=>((INT&&INT.nuits&&INT.nuits[d])||[]).forEach(x=>{const f=FEU[feuilleKey(d,x)];((f&&f.equipes)||[]).forEach(E=>(E.joueurs||[]).forEach(j=>{if(!j.mp||j.mp=="0:00")return;
    const t=String(j.mp).split(":"),mn=+t[0]+(+t[1]||0)/60,pts=NB(j.pts),trb=NB(j.trb),ast=NB(j.ast),def=NB(j.stl)+NB(j.blk),tirs=NB(j.fga)+.44*NB(j.fta),n=canon(j.joueur),v=x=>isNaN(x)?"–":x;
    const y={x,nuit:d,n,pts,fav:favP(n),top:n+" · "+v(pts)+" pts, "+v(trb)+" reb, "+v(ast)+" pd"};
    if([pts,trb,ast,NB(j.stl),NB(j.blk)].filter(z=>z>=10).length>=3)ajoute("Triple-double",pts+trb+ast,y);
    if(pts>=20)ajoute("Scoring",pts,y);if(trb>=10)ajoute("Rebonds",trb,y);if(ast>=8)ajoute("Passes",ast,y);
    if(def>=4)ajoute("Défense",def,Object.assign({},y,{top:y.top+" · "+NB(j.stl)+" int, "+NB(j.blk)+" ctr"}));
    if(pts>=15&&tirs>=10&&pts/(2*tirs)>=.7)ajoute("Adresse",pts/(2*tirs),Object.assign({},y,{top:y.top+" · "+Math.round(50*pts/tirs)+" % d’efficacité"}));
    const av=scMatchs(n).filter(z=>z.d<d);if(av.length>=5){const hp=scMoy(av,"pts"),hm=scMoy(av,"min");
      if(hp!=null&&pts-hp>=10)ajoute("En progression",pts-hp,Object.assign({},y,{top:y.top+" · "+dpN(hp)+" pts d’habitude"}));
      if(hm!=null&&mn-hm>=10)ajoute("Temps de jeu",mn-hm,Object.assign({},y,{top:y.top+" · "+Math.round(mn)+" min contre "+Math.round(hm)}))}
    const fiche=DPD&&DPD.joueurs.find(z=>z.nom==n);if(pts>=12&&fiche&&fiche.draft&&fiche.draft.annee==2026)ajoute("Rookie",pts,y);if(pts>=12&&typeof FRA!="undefined"&&FRA.some(z=>canon(z)==n))ajoute("Français",pts,y)}))}));
  const out=[],pris_=new Set(),prend=y=>{if(out.length<max&&!pris_.has(y.n)){pris_.add(y.n);out.push(y)}};
  for(const c in C)C[c].sort((a,b)=>b.v-a.v||a.n.localeCompare(b.n));
  RANGS_PERF.forEach(c=>(C[c]||[]).filter(y=>y.fav).forEach(prend));
  for(let tour=0;tour<3&&out.length<max;tour++)RANGS_PERF.forEach(c=>{const y=(C[c]||[]).find(z=>!pris_.has(z.n));if(y)prend(y)});
  return out}
const nbPerfs=m=>m==5?3:m==15?5:8;
/* NBA Scout : une carte seulement quand un joueur observé a un signal nouveau sur la période */
function carteScout(N){if(!S.boost||nsOn()||!FEUok)return null;sur(()=>scSuivre());const jours=new Set(N),L=(sur(()=>scEvolutions())||[]).filter(x=>jours.has(x.d));
  Object.entries(scEtat().obs).forEach(([n,o])=>{const fin=o.matchs[o.matchs.length-1];if(o.matchs.length<o.duree||!fin||!jours.has(fin.d))return;const st=scStatut(o);
    if(st[0]=="ok"||st[0]=="non")L.unshift({n,d:fin.d,t:st[1]+" après "+o.matchs.length+" matchs"})});
  return L.length?{id:"scout-"+N[N.length-1],type:"scout",grp:"NBA Scout",L:L.slice(0,3),sec:ECRAN.scout(Math.min(3,L.length))}:null}
/* point de départ : la dernière nuit rattrapée (au premier passage, la dernière visite connue) */
/* une simple visite ne vaut rattrapage que pour qui n'a jamais lancé de programme */
/* rien avant le calendrier : sans lui, la « dernière nuit » connue est périmée.
   Un repère antérieur à la première visite est forcément faux : on le remet à la nuit en cours */
function suivi(){const n=CAL?night():"";if(!n||!INT)return;let p="";try{p=(JSON.parse(localStorage.getItem("nba:visite"))||{}).premier||""}catch(e){}
  const faux=!!(S.vue&&p)&&S.vue<new Date(Date.parse(p)-3*864e5).toISOString().slice(0,10);
  if((!S.vue||faux||!S.used&&manquees().length<2)&&S.vue!=n){S.vue=n;save()}}
/* fin d'un programme : le repère avance nuit par nuit, tant que les données sont là et les essentiels réellement couverts */
function rattrape(r){if(!night())return;const N=[...periodeRun(r)].sort();
  if(S.vue&&soirs().some(k=>k>S.vue&&k<N[0]))return;
  const T=essentiels(N);for(const d of N){const e=etatSoiree(d);if(e&&e[0]!="ok"||attendues([d]).length)break;const E=T.filter(x=>x.nuit==d);
    if(E.some(x=>!couvert(x)))break;
    /* une nuit sans incontournable n'est pas rattrapée d'office : il faut avoir réellement parcouru l'essentiel du programme */
    if(!E.length&&prog.filter(x=>r.done[x.id]=="ok").length<.6*prog.length)break;
    if(!S.vue||S.vue<d)S.vue=d}}
const dateDe=i=>i.nuit||(i.o?dkey(i.o.date):"")||(i.x?String(i.x.k||"").split("|")[0]:"")||night();
const quand=d=>new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"}).replace(J1,"1er ");
const dates=N=>!N.length?"":N.length==1?nightLabel(N[0]):N.length+" nuits, du "+quand(N[0])+" au "+quand(N[N.length-1]);
const resumeAbs=()=>{const N=manquees(),k=items.filter(o=>!isGrand(o)&&!PG.connuArticle(o,1)&&utile(o)&&((o.equipes||[]).some(t=>MON.teams.includes(t))||(o.joueurs||[]).some(favP))&&dkey(o.date)>=N[0]).length;
  return{n:N.length,k,txt:"Tu as raté "+N.length+" nuits NBA"}};
/* ==== Le conducteur : chaque format est une émission, avec ses chapitres dans un ordre fixe ====
   [clé, titre, durée indicative en secondes]. Les durées guident le choix ; elles ne sont jamais à remplir. */
const CH={
  2:[["une","Les faits incontournables",40],["matchs","Les matchs marquants",35],["joueurs","Le joueur ou le chiffre",25],["retenir","La conséquence majeure",20],["suite","Le prochain rendez-vous",0]],
  5:[["une","Le journal NBA",60],["matchs","Les matchs importants",60],["joueurs","La performance à retenir",35],["change","Ce que ça change",45],["mvp","My MVP",60],["suite","À surveiller",40]],
  15:[["une","Le journal NBA",110],["matchs","Les matchs à ne pas manquer",220],["joueurs","Les joueurs marquants",100],["mvp","My MVP",80],["ligue","Comprendre la ligue",120],["debat","NBA Debate",90],["pause","La pause interactive",110],["suite","La prochaine nuit",70]],
  25:[["une","Le journal NBA",160],["matchs","Le débrief des matchs",260],["joueurs","Les joueurs qui ont marqué la période",140],["mvp","Le débat My MVP",110],["ligue","Les grandes dynamiques",190],["debat","NBA Debate",150],["dossier","Le dossier approfondi",220],["cinq","My Starting Five",150],["culture","Culture NBA et découverte",70],["suite","La suite du programme NBA",50]]};
/* nombre d'écrans visé, puis plafond ; nombre maximal de cartes par chapitre */
const ECRANS={2:[4,5],5:[6,9],15:[10,16],25:[16,24]},
  MAXI={2:{une:1,matchs:1,joueurs:1,retenir:1,suite:1},5:{une:1,matchs:1,joueurs:1,change:1,mvp:1,suite:3},15:{une:3,matchs:4,joueurs:4,mvp:1,ligue:4,debat:1,pause:2,suite:3},25:{une:4,matchs:5,joueurs:5,mvp:1,ligue:4,debat:1,dossier:1,cinq:1,culture:4,suite:3}};
const EXTRA=[["ext","Extension facultative"],["neuf","Nouveautés"],["moi","Mon actualité NBA"]],chapNom=(k,m)=>((CH[m]||[]).concat(EXTRA).find(c=>c[0]==k)||["","Au programme"])[1];
/* le rôle d'une carte : ce qui part en premier quand le temps manque est à la fin */
const ROLES={indispensable:"Indispensable",utile:"Complément",approfondi:"Approfondissement",jeu:"Interaction",facultatif:"Facultatif"},RANG_ROLE=Object.keys(ROLES);
const cleListe=L=>{let h=2166136261;for(const c of L.join("~"))h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0).toString(36)};
/* la première phrase d'un résumé, sans couper après « Jr. » ou une initiale */
const phrase=t=>{t=String(t||"");const re=/[.!?](?=\s+[A-ZÀ-Ý«"0-9])/g;let m;while(m=re.exec(t)){if(m.index<45||/\b(Jr|Sr|St|M|Mr|vs|[A-Z])$/.test(t.slice(0,m.index)))continue;return t.slice(0,m.index+1)}return t};
/* cartes groupées : leur contenu est gardé avec le programme (compo), pour une reprise à l'identique */
const journal=(L,fin,court)=>L.length?{id:"jr-"+fin+"-"+cleListe(L.map(x=>x.id)),type:"journal",nuit:fin,L,court:!!court,compo:L.map(x=>x.id),sec:sec(L.map(x=>x.o._t+" "+(court?phrase(x.o._r):x.o._r)).join(" "))+2*L.length}:null;
const affiche=(M,fin,autres)=>M.length?{id:"mm-"+fin+"-"+cleListe(M.map(y=>y.x.k)),type:"recapm",nuit:fin,M,autres:!!autres,compo:M.map(y=>y.x.k),sec:3+sum(M.map(y=>({sec:6+Math.round(String(y.x.accroche||"").split(/\s+/).length*.3)})))}:null;
/* ce que la feuille et les quarts-temps ajoutent à la carte d'un match : Turning Point, chiffres explicatifs, performances clés. Une carte enrichie au lieu de trois écrans. */
const nuitK=k=>String(k).split("|")[0];
function renfort(i,m){if(m<15||!i.x)return{};const d=nuitK(i.x.k),f=FEU[feuilleKey(d,i.x)];
  return{t:window.CUM&&CAL?sur(()=>CUM.bascule(d,i.x))||null:null,f:f&&f.equipes&&f.equipes.length==2?f:null}}
const secRenfort=(i,m)=>{const r=renfort(i,m);return(r.t?22:0)+(r.f?m>=25?14:11:0)};
const enrichi=(i,m)=>i?Object.assign({},i,{sec:i.sec+secRenfort(i,m)}):i;
function carteAvenir(m,N){const S0=sur(()=>soiree());if(!S0||!S0.L.length)return null;const favori=x=>[x.ext,x.dom].some(favT),B=sur(()=>bilans())||{},pc=t=>B[t]?B[t].v/(B[t].v+B[t].d):0;
  const L=S0.L.slice().sort((a,b)=>favori(b)-favori(a)||pc(b.ext)+pc(b.dom)-pc(a.ext)-pc(a.dom)||a.t-b.t).slice(0,{2:1,5:2,15:3,25:4}[m]);
  return{id:"avenir-"+S0.d,type:"avenir",d:S0.d,nuit:N[N.length-1],N,L,riche:m>=15,sec:ECRAN.avenir(L.length)+(m>=15?18:0)}}
/* le match de NBA Call n'est pas annoncé une seconde fois */
const sansAppel=(av,ca)=>{const L=av&&ca?av.L.filter(x=>x.ext!=ca.d.x.ext||x.dom!=ca.d.x.dom):av?av.L:[];return L.length?Object.assign({},av,{L,sec:ECRAN.avenir(L.length)}):null};
/* les performances variées : scoring, rebonds, création, défense, rookies… sans reprendre un joueur déjà raconté */
function cartePerfs(m,N,C,hors,max){let L=imm()?[]:vedettes(N,max+hors.size).filter(y=>!hors.has(y.n)).slice(0,max);
  if(!L.length&&C&&C.perfs)L=C.perfs.L.filter(y=>!y.n||!hors.has(y.n)).slice(0,max);
  return L.length?{id:"perfs",type:"perfs",per:N.length>1,L,compo:L.every(y=>y.n)?L.map(y=>y.n):null,sec:ECRAN.perfs(L.length)}:null}
/* ---- La profondeur : quand il reste du temps, on approfondit les cartes déjà choisies au lieu d'en ajouter.
   Tout vient des articles et des feuilles du site : contexte, analyse, récit du match, meilleurs joueurs. Rien n'est généré, rien n'est répété. ---- */
const mots_=t=>String(t||"").split(/\s+/).filter(Boolean).length/200*60;
const PARTIES=o=>{const f=o.fiche||{};return[["Ce qui s’est passé",f.quoi],["Le contexte",f.contexte],["Pourquoi c’est important",f.analyse],["Ce qu’il faut surveiller",f.suite]].filter(x=>x[1])};
/* nombre de parties affichées d'office par une info seule, avant approfondissement */
const PARTS_BASE={2:0,5:1,15:2,25:4};
/* la partie qui éclaire une info du journal : l'analyse, sinon le contexte */
const eclairage=o=>{const f=o.fiche||{};return f.analyse?["Pourquoi c’est important",f.analyse]:f.contexte?["Le contexte",f.contexte]:null};
/* le compte rendu d'un match : l'article de cette nuit-là qui cite les deux équipes */
const recitDe=x=>{const d=nuitK(x.k),L=items.filter(o=>!isGrand(o)&&catsOf(o).includes("matchs")&&(o.equipes||[]).length==2&&o.equipes.includes(x.ext)&&o.equipes.includes(x.dom)&&nuitDe(o)==d&&(o.fiche||{}).quoi);
  return L.sort((a,b)=>mots_(b.fiche.quoi)-mots_(a.fiche.quoi))[0]||null};
const meilleurs=x=>{const f=FEU[feuilleKey(nuitK(x.k),x)];return((f&&f.equipes)||[]).map(E=>[E.equipe,(E.joueurs||[]).filter(j=>!isNaN(NB(j.pts))).sort((a,b)=>b.pts-a.pts)[0]]).filter(z=>z[1])};
const lienRecit=(i,k)=>(i.recits||{})[k]&&items.find(o=>o.id==i.recits[k]);
const PROF_MAX={news:2,journal:3,match:4,video:4,recapm:2};
/* secondes ajoutées par le niveau p d'une carte : le texte réellement affiché en plus */
function secProf(i,m,p){if(!p)return 0;
  if(i.type=="news"){const P=PARTIES(i.o),b=PARTS_BASE[m];return Math.round(P.slice(b,b+p).reduce((a,x)=>a+mots_(x[1]),0))}
  if(i.type=="journal"){const E=i.L.map(y=>mots_((eclairage(y.o)||[])[1]));return Math.round((i.court?i.L.reduce((a,y)=>a+mots_(y.o._r)-mots_(phrase(y.o._r)),0):0)+(p>1?E[0]:0)+(p>2?E.slice(1).reduce((a,b)=>a+b,0):0))}
  if(i.type=="recapm")return i.M.reduce((a,y)=>a+(meilleurs(y.x).length?6:0)+(p>1&&lienRecit(i,y.x.k)?Math.round(mots_(lienRecit(i,y.x.k)._r)):0),0);
  if(i.x){const o=lienRecit(i,i.x.k);if(!o)return p<2||!renfort(i,m).f?0:14;return o?Math.round(PARTIES(o).slice(0,p).reduce((a,x)=>a+mots_(x[1]),0)):0}
  return 0}
/* dans quel ordre on approfondit, format par format : d'abord ce qui informe le plus par seconde */
const PROFONDEUR={2:["journal1","recapm1","recapm2","journal2"],5:["journal1","recapm1","journal2","news1","recapm2","journal3","news2"],
  15:["journal1","match1","video1","news1","journal2","recapm1","match2","video2","news2","recapm2","journal3","match3","video3"],25:["journal1","match1","video1","match2","video2","recapm1","journal2","match3","video3","recapm2","journal3","match4","video4"]};
function approfondir(L,m){const lus=new Set(L.flatMap(articlesDe).map(y=>y.id)),total=()=>sum(L);
  /* un compte rendu déjà au journal, ou déjà lu, n'est pas raconté une seconde fois dans la carte du match */
  L.forEach(i=>{if(!["match","video","recapm"].includes(i.type))return;const T={};matchsDe(i).forEach(k=>{const y=i.type=="recapm"?i.M.find(z=>z.x.k==k).x:i.x,o=recitDe(y);if(o&&!lus.has(o.id)&&(REVOIR||!PG.connuArticle(o,2))){T[k]=o.id;lus.add(o.id)}});if(Object.keys(T).length)i.recits=T});
  /* d'abord dans la durée de chaque chapitre ; ensuite, s'il reste du temps, un peu au-delà */
  const duree=Object.fromEntries(CH[m].map(c=>[c[0],c[2]])),occupe=i=>sum(L.filter(y=>y.chap==i.chap));
  for(const marge of[1.1,1.5,2.2,4]){/* dernier passage seulement si le programme reste nettement sous la durée choisie */if(marge==4&&(m==2||total()>=mnt(m)*60*.8))break;for(const pas of PROFONDEUR[m]){const t=pas.slice(0,-1),p=+pas.slice(-1);for(const i of L){if(i.type!=t||(i.prof||0)!=p-1)continue;const plus=secProf(i,m,p)-secProf(i,m,p-1);
      if(t=="journal"&&p==1&&!i.court||!plus){i.prof=p;continue}if(total()+plus>mnt(m)*60||occupe(i)+plus>duree[i.chap]*marge)continue;i.prof=p;i.sec+=plus}}}
  return L}
/* ---- Les faits que les chiffres établissent, même sans article : performance hors norme, longue série. Lus dans les feuilles et le calendrier, jamais estimés.
   Rien en Safe Zone (ils disent le résultat), rien si un article du même programme en parle déjà. ---- */
const estStat=o=>!!(o&&o._stat);
function faitsStats(N){if(nsOn()||!INT)return[];const out=[],vus=new Set(),fin=N[N.length-1],met=(cle,p,t,r,e,j,d,k)=>out.push({id:"stat-"+cle,_stat:1,_rub:"Le fait statistique",_t:t,_r:r,titre:t,resume:r,categories:["matchs"],equipes:e,joueurs:j,source:"Feuilles de match",date:new Date(Date.parse(d)+864e5).toISOString().slice(0,10),_imp:p,_k:k||"",fiche:{quoi:r}});
  for(const d of N)for(const x of INT.nuits[d]||[]){const fk=feuilleKey(d,x),f=FEU[fk];((f&&f.equipes)||[]).forEach(E=>(E.joueurs||[]).forEach(j=>{const v=k=>NB(j[k])||0,pts=v("pts"),D=[["points",pts],["rebonds",v("trb")],["passes",v("ast")],["interceptions",v("stl")],["contres",v("blk")]],dix=D.filter(z=>z[1]>=10),n=canon(j.joueur),adv=[x.ext,x.dom].find(t=>t!=E.equipe);
      let p=0,t="";if(pts>=40){p=pts>=50?58:pts>=45?48:38;t=pts+" points"}if(dix.length>=3){p=Math.max(p,pts>=30?44:34);t="triple-double à "+pts+" points"}
      if(!p)for(const[l,s]of[["rebonds",22],["passes",18],["contres",8],["interceptions",7]]){const z=D.find(y=>y[0]==l);if(z[1]>=s){p=36;t=z[1]+" "+l}}
      if(!p||vus.has(n))return;vus.add(n);const av=scMatchs(n).filter(z=>z.d<d),hp=av.length>=5?scMoy(av,"pts"):null;
      met(d+"-"+slugD(n),p+(RECO.cite(n)>=12?6:0),n+" : "+t+" contre les "+shortT(adv),n+" termine avec "+pts+" points, "+v("trb")+" rebonds et "+v("ast")+" passes face aux "+shortT(adv)+"."+(hp!=null?" Il tournait à "+dpN(hp)+" points par match avant cette rencontre.":""),[E.equipe,adv],[n],d,fk)}))}
  const T=window.CUM&&sur(()=>CUM.saison(fin))||{};for(const t in T){const L=T[t],der=L[L.length-1];if(!der||!N.includes(der.d))continue;const b=CUM.serie(L),avant=CUM.serie(L.filter(m=>m.d<N[0])),S_=shortT(t);
    if(Math.abs(b)>=10)met(fin+"-serie-"+slugD(t),Math.min(46,24+Math.abs(b)),"Les "+S_+" en sont à "+Math.abs(b)+(b>0?" victoires":" défaites")+" de suite","Dernier match en date : "+(der.v?"victoire":"défaite")+" de "+Math.abs(der.ecart)+" point"+(Math.abs(der.ecart)>1?"s":"")+(der.dom?" à domicile contre les ":" chez les ")+shortT(der.adv)+". "+(b>0?"La série":"La série de revers")+" compte désormais "+Math.abs(b)+" matchs.",[t],[],der.d);
    else if(Math.abs(avant)>=8&&avant*b<0)met(fin+"-fin-"+slugD(t),30+Math.min(12,Math.abs(avant)),"La série des "+S_+" s’arrête à "+Math.abs(avant)+(avant>0?" victoires":" défaites"),"Les "+S_+" restaient sur "+Math.abs(avant)+(avant>0?" victoires":" défaites")+" de suite avant "+(der.v?"de battre":"de perdre contre")+" les "+shortT(der.adv)+".",[t],[],der.d)}
  return out.sort((a,b)=>b._imp-a._imp||a.id.localeCompare(b.id))}
/* tout ce qui peut entrer dans l'émission, sur la période N */
function vivier(m,N){const fin=N[N.length-1],seul=N.length==1&&fin==night(),C=seul?candidats(m):null,B=seul?null:bassin(m,N,REVOIR),neuf=x=>!connuCu(x,m);
  const mods=(seul?C.mods:modules(m,N)).filter(neuf);
  const grands=seul?C.grands:items.filter(o=>isGrand(o)&&dans(o,N)&&(o.genre!="recap"||N.length>=5)).sort(byDate).map(o=>({id:o.id,type:"grand",o,fav:(o.equipes||[]).some(favT)||(o.joueurs||[]).some(favP),sec:mins(o)*60,score:0,why:GENRES[o.genre]||"Grand format"})).sort((a,b)=>b.fav-a.fav);
  /* au plus deux faits statistiques (un seul en format court quand les articles suffisent), et seulement s'aucun article retenu n'a ce joueur ou cette série pour sujet */
  const news=(seul?C.news:B.A).filter(neuf),F_=faitsStats(N).filter(o=>!PG.connu("a:"+o.id,1)||REVOIR).filter(o=>!news.some(y=>o.joueurs.length?stNommes(y.o).includes(o.joueurs[0]):(y.o.equipes||[]).includes(o.equipes[0])&&/série|de suite|d'affilée/i.test(y.o._t))).slice(0,m<15&&news.length>=3?1:2),
    stats_=F_.map(o=>({id:o.id,type:"news",o,fav:o.equipes.some(favT)||o.joueurs.some(favP),cat:"Statistiques",score:o._imp,parts:{},raison:"Établi par les chiffres",sec:lectureActu(o,m)}));
  return{N,fin,seul,C,mods,news:news.concat(stats_),matchs:(seul?C.match:B.M).filter(neuf),videos:new Map((seul?C.video:B.V).filter(neuf).map(v=>[v.x.k,v])),grands:grands.filter(neuf),
    perfs:hors=>cartePerfs(m,N,C,hors,nbPerfs(m)),scout:seul?C.scout:carteScout(N),avenir:carteAvenir(m,N),E:essentiels(N).concat(stats_.map(y=>({id:y.id,type:"news",o:y.o,nuit:fin,p:y.o._imp})))}}
/* les infos du journal : d'abord l'essentiel, puis les plus utiles. Une rubrique ne prend pas toute la place, une rumeur ne passe jamais devant un fait en express. */
function infos(V,m,max){const out=[],libre=x=>sansDoublon(out,x),legere=x=>{const r=[].concat(x.o.rumeur||[])[0];return r&&!["officiel","attendu"].includes(r.degre)};
  /* l'importance d'abord ; à importance proche, une autre rubrique plutôt que trois blessures d'affilée */
  {const L=V.E.filter(e=>e.type=="news").map(e=>({p:e.p,x:V.news.find(n=>n.id==e.id)})).filter(z=>z.x);
    while(L.length&&out.length<max){L.sort((a,b)=>note(b)-note(a));const x=L.shift().x;if(libre(x))out.push(x)}
    function note(z){return z.p-8*out.filter(y=>y.cat==z.x.cat).length}}
  while(out.length<max){let L=V.news.filter(x=>libre(x)&&(INC(x)||x.score>=SEUIL[m]||out.length<(m==2?3:4)&&x.score>=(m==2?SEUIL.fait:SEUIL[25])&&x.cat!="Actus")&&!(m==2&&legere(x)&&!(x.parts||{})["suite d'un fait majeur"]));
    /* pas de bulle : après deux infos personnalisées pour une générale, la suivante est générale */
    const p=out.filter(perso).length;if(p>=RECO.REGLES.bulle*(out.length-p+1)){const G=L.filter(x=>!perso(x));if(G.length)L=G}
    let best=null,bs=-1e9;for(const x of L){const s=x.score+(INC(x)?60:0)-13*out.filter(y=>y.cat==x.cat).length;if(s>bs){bs=s;best=x}}
    if(!best)break;out.push(best)}
  /* un journal d'une seule info : la suivante de la même période entre aussi, si c'est une blessure ou du mercato */
  if(m>=5&&out.length==1){const x=V.news.filter(x=>libre(x)&&x.cat!="Actus"&&x.score>0)[0];if(x)out.push(x)}
  return out}
/* en 15 minutes, un grand format n'est jamais imposé : son chapô et ses étapes, l'article complet reste en option */
const enSynthese=i=>i.type=="grand"&&i.chap=="ligue",pointsDe=o=>((o.papier||{}).sections||[]).map(x=>x.intertitre).filter(x=>typeof x=="string"&&x).slice(0,4);
const secSynthese=o=>Math.round(5+mots_([o._t,(o.papier||{}).chapo||o.resume,...pointsDe(o)].join(" ")));
const pourquoi=x=>RECO.essentiel(x.o)?"fait majeur (importance "+RECO.importance(x.o)+")":x.fav?"favori":x.raison||x.why||"actualité utile";
function conducteur(m,N){
  const V=vivier(m,N),{fin}=V,budget=mnt(m)*60,out=[],tard=[],bornes={};let cumul=0;CH[m].forEach(([k,,s])=>bornes[k]=cumul+=s);
  const nb=k=>out.filter(y=>y.chap==k).length,mod=n=>V.mods.find(x=>x.mod==n);
  const admis=it=>!!it&&!pris(out,it)&&!connuCu(it,m)&&!articlesDe(it).some(a=>out.some(y=>articlesDe(y).some(b=>a.id==b.id||doublon(a,b))))&&!matchsDe(it).some(k=>out.some(y=>matchsDe(y).includes(k)));
  /* pas de débat ou de cinq possible : le chapitre n'existe pas, sa place revient aux autres */
  const clos=new Set(["debat","cinq"].filter(k=>!mod(k)));
  /* aucun chapitre n'est sacrifié : sa place est gardée (deux écrans pour la pause et pour la clôture) */
  const places=k=>CH[m].reduce((a,[c])=>a+Math.max(0,(clos.has(c)?0:c=="suite"&&m>=15||c=="pause"&&clos.has("debat")?2:1)-nb(c)-(c==k?9:0)),0);
  /* une carte entre si elle est nouvelle et si le temps le permet ; la première d'un chapitre peut dépasser sa durée indicative */
  /* ni en temps : la moitié de la durée des chapitres encore vides reste réservée */
  const reserve=k=>CH[m].reduce((a,[c,,s],n)=>a+(c!=k&&!nb(c)&&!clos.has(c)?s*.5:0),0);
  const poser=(k,it,role,just,o={})=>{if(!admis(it)||nb(k)>=MAXI[m][k]||out.length>=ECRANS[m][1])return false;
    if(sum(out)+it.sec>budget)return false;
    if(!o.fin&&nb(k)&&(sum(out)+it.sec+reserve(k)>budget||!o.force&&sum(out)+it.sec>bornes[k]*1.08||out.length+places(k)>=ECRANS[m][1])){tard.push([k,it,role,just]);return false}
    out.push(Object.assign({},it,{chap:k,role,just,chapN:o.nom||"",grp:o.nom||chapNom(k,m)}));return true};
  /* 1. Le journal */
  const appel=mod("callr"),I=infos(V,m,{2:3,5:4,15:6,25:8}[m]);
  if(m<15){let L=I;const max={2:46,5:80}[m];while(L.length>3&&journal(L,fin,m==2).sec>max)L=L.slice(0,-1);while(L.length>1&&journal(L,fin,m==2).sec>max*1.4)L=L.slice(0,-1);
    poser("une",journal(L,fin,m==2),"indispensable",L.map(pourquoi).join(" ; "),{force:true})}
  else{const nE=V.E.filter(e=>e.type=="news"&&!estStat(e.o)).length,seules=I.filter(x=>!estStat(x.o)).slice(0,m==15?Math.min(2,Math.max(1,nE)):Math.min(3,Math.max(2,nE)));
    seules.forEach(x=>poser("une",x,INC(x)?"indispensable":"utile",pourquoi(x),{force:INC(x)}));
    const reste=I.filter(x=>admis(x)).slice(0,5);if(reste.length>1)poser("une",journal(reste,fin),"utile",reste.map(pourquoi).join(" ; "),{force:true});else if(reste[0])poser("une",reste[0],"utile",pourquoi(reste[0]))}
  /* 2. Les matchs : l'essentiel, puis les mieux notés. « Peut attendre » et « Résumé suffisant » n'entrent jamais pour remplir. */
  const EM=new Set(V.E.filter(e=>e.type=="match").map(e=>e.x.k)),bon=(y,n)=>EM.has(y.x.k)||y.fav||imm()||y.x.niveau>=n;
  const auJournal=o=>out.some(i=>articlesDe(i).some(a=>a.id==o.id)),racontable=y=>{const o=recitDe(y.x);return!!o&&!auJournal(o)};
  /* à intérêt comparable, un match que l'on peut revoir ou raconter passe devant un match dont on n'a que le score */
  const rang=y=>(EM.has(y.x.k)?1000:0)+y.score+(m>=15&&V.videos.has(y.x.k)?14:0)+(m>=15&&racontable(y)?14:0),parRang=L=>L.slice().sort((a,b)=>rang(b)-rang(a));
  const ditM=y=>EM.has(y.x.k)?"match de la nuit":y.fav?"favori":imm()?"ordre neutre":"intérêt "+y.x.niveau+"/5";
  let decrypt=false;
  if(m<15){const L=parRang(V.matchs.filter(y=>bon(y,4))),top=L.length?L:parRang(V.matchs.filter(y=>bon(y,3))).slice(0,1);if(L.length&&L.length<(m==5?3:2))top.push(...parRang(V.matchs.filter(y=>!L.includes(y)&&bon(y,3))).slice(0,m==5?3-L.length:1));
    const G=top.slice(0,m==2?2:3);poser("matchs",affiche(G,fin,m==5&&V.seul),"indispensable",G.map(ditM).join(" ; "),{force:true})}
  else{/* « Peut attendre » n'entre jamais ; « Résumé suffisant » seulement s'il a un vrai compte rendu à lire */
    const L=parRang(V.matchs.filter(y=>bon(y,3)||y.x.niveau==2&&racontable(y))).map(y=>({y,r:renfort(y,m)})),excep=!imm()&&V.matchs.filter(y=>y.x.niveau>=5).length>=3;
    /* le match au basculement le plus fort passe juste après le match de la nuit */
    const tp=L.filter(z=>z.r.t).sort((a,b)=>b.r.t.p-a.r.t.p)[0];if(tp&&!nsOn()){const n=L.indexOf(tp);if(n>1){L.splice(n,1);L.splice(1,0,tp)}}
    const avecVideo=L.filter(z=>V.videos.has(z.y.x.k)).length;decrypt=!avecVideo;
    let max=m==15?3+(excep&&!decrypt?1:0):(decrypt&&L.filter(z=>racontable(z.y)).length>=3?5:4)+(excep?1:0)-(decrypt?1:0),nv=0,n=0;const mv=m==15?2:3;
    /* un résumé trop long mangerait les autres chapitres : la carte du match prend sa place et propose la vidéo en option, hors durée */
    const maxV=m==15?360:660;
    for(const{y,r}of L){if(n>=max)break;/* une vidéo qui s'ouvre sur YouTube ne compte pas non plus : le match garde son récit, la vidéo reste proposée */
      const v0=V.videos.get(y.x.k),v=v0&&v0.rc.lecture!="lien"&&v0.sec<=maxV?v0:null,j=ditM(y)+(r.t&&!nsOn()?", basculement expliqué":""),role=EM.has(y.x.k)?"indispensable":n<2?"utile":"approfondi",q=tard.length;
      if(v&&nv<mv&&poser("matchs",enrichi(v,m),role,j+", résumé vidéo")){nv++;n++;continue}
      tard.length=q;if(poser("matchs",enrichi(y,m),role,j,{force:EM.has(y.x.k)}))n++}
    decrypt=!nv;
    const reste=m==15?[]:L.map(z=>z.y).filter(y=>admis(y)&&bon(y,4)).slice(0,3);if(reste.length)poser("matchs",affiche(reste,fin),"utile","autres matchs bien notés, regroupés : "+reste.map(ditM).join(" ; "),{force:true})}
  /* 3. Les joueurs : la singularité avant le volume, jamais deux fois le même nom */
  const hors=new Set(nomsModules(V.mods.filter(i=>["mvp","spotlight","anomaly"].includes(i.mod)&&(m>2||i.mod!="mvp"))));V.mods.forEach(i=>{if(i.mod=="anomaly")hors.add(i.d.n)});
  const raconte=new Set(out.flatMap(articlesDe).filter(y=>estStat(y.o)).flatMap(y=>y.o.joueurs.length?y.o.joueurs:y.o.equipes));raconte.forEach(n=>hors.add(n));
  const dits=new Set(m>=15?out.filter(i=>i.x).flatMap(i=>meilleurs(i.x).map(z=>canon(z[1].joueur))):[]);
  const sp0=mod("spotlight"),an0=mod("anomaly"),sp=sp0&&!raconte.has(sp0.d.n)?sp0:null,an=an0&&!raconte.has(an0.d.n)?an0:null,pf=()=>{const L=dits.size&&V.perfs(new Set([...hors,...dits]));return L&&L.L.length>=4?L:V.perfs(hors)};
  if(m==2){const c=mod("chiffre");poser("joueurs",c&&(!sp||c.d.s>=1||sp.d.gain<20)?c:sp||c,"utile","la performance la plus singulière de la période",{force:true})}
  else if(m==5)poser("joueurs",sp||an||pf(),"utile",sp||an?"très au-dessus de ses habitudes":"performances variées");
  else{poser("joueurs",sp,"utile","très au-dessus de ses habitudes");poser("joueurs",an,"utile","chiffre inhabituel pour ce joueur");poser("joueurs",V.scout,"utile","tes joueurs observés ont un signal nouveau");
    poser("joueurs",pf(),"approfondi","profils variés : défense, création, rookies")}
  /* 4. Le débat */
  if(m>2)poser("mvp",mod("mvp"),"jeu","trois candidats, le vote avant le verdict");
  /* 5. Ce qui change */
  const lus=()=>out.flatMap(articlesDe),me0=mod("mercato"),mL=me0?me0.d.filter(e=>{const o=items.find(x=>x.id==e.aid);return o&&sansDoublon(lus(),{id:o.id,o})}):[],
    me=()=>mL.length?Object.assign({},me0,{d:mL,compo:mL.map(e=>e.aid),sec:Math.max(12,6+6*mL.length)}):null;
  const ri0=mod("ripple"),ri=ri0&&raconte.size?CUM.rippleSans(ri0,favT,raconte):ri0; /* une série déjà au journal n'est pas redite */
  if(m==5)poser("change",ri,"utile","conséquences constatées");
  if(m==15||m==25){poser("ligue",ri,"utile","conséquences constatées");poser("ligue",mod("pulse"),"utile","forme sur 10 matchs, autres équipes que Ripple");
    if(m==15){poser("ligue",me(),"utile","dossiers dont l’état a changé");const g=V.grands[0];if(g)poser("ligue",Object.assign({},g,{sec:secSynthese(g.o)}),"approfondi","synthèse du grand format, article complet en option")}
    else{poser("ligue",mod("stock"),"approfondi","5 derniers matchs contre les 10 précédents");poser("ligue",mod("story"),"approfondi","l’histoire d’une équipe qui a évolué")}}
  /* le débat, puis le cinq : une prise de position et une composition, jamais obligatoires */
  if(m>=15)poser("debat",mod("debat"),"jeu","sujet du moment, arguments chiffrés des deux côtés");
  if(m==25)poser("cinq",mod("cinq"),"jeu","compose ton cinq avant de voir celui de Pick & Scroll");
  /* 6. Le dossier, puis les jeux : un autre que la dernière fois */
  if(m==25){V.grands.some(g=>poser("dossier",g,"approfondi","un seul sujet, lecture complète comptée"));poser("dossier",me(),"utile","dossiers dont l’état a changé")}
  if(m>=15){const k=m==15?"pause":"culture",jour=sur(()=>scEdition()),pick=jour?{id:"pick-"+jour,type:"pick",jour,mod:"",sec:ECRAN.pick}:null,J_=["mystery","iq"].concat(m==25?["time"]:[],pick?["pick"]:[]);
    const dep=nDays(fin,"2026-01-01")%J_.length,tour=J_.slice(dep).concat(J_.slice(0,dep)).sort((a,b)=>REVOIR?0:(a==S.jeu)-(b==S.jeu));let n=0;
    for(const j of tour){if(n>=(m==25?3:nb("debat")?1:2))break;if(poser(k,j=="pick"?pick:mod(j),j=="time"?"approfondi":"jeu","un jeu ou une découverte, en alternance"))n++}}
  /* 7. La suite : le résultat d'une prédiction, l'actualité personnelle si elle existe, puis le prochain match */
  const ca=mod("call"),av=V.avenir;
  if(m==2){poser("retenir",ri,"utile","la conséquence la plus forte",{force:true});poser("suite",av,"facultatif","prochain rendez-vous, s’il reste du temps",{fin:true})}
  else{if(appel)poser("suite",appel,"jeu","résultat attendu de ta prédiction",{fin:true});
    if(m==5){const f=V.news.find(x=>x.fav&&admis(x)),sc=V.scout;
      if(!(sc&&poser("suite",sc,"utile","tes joueurs observés ont un signal nouveau",{fin:true}))&&!(f&&poser("suite",f,"utile",pourquoi(f),{fin:true}))&&S.boost&&MON.teams.length+MON.players.length)poser("suite",me(),"utile","dossiers dont l’état a changé",{fin:true});
      const pose=poser("suite",ca,"jeu","le prochain match à surveiller, avec ta prédiction",{fin:true});poser("suite",pose?sansAppel(av,ca):av,"facultatif","prochains matchs",{fin:true})}
    else{poser("suite",av,"utile","prochains matchs, joueurs et histoires à suivre",{fin:true});poser("suite",ca,"jeu","une prédiction avant le coup d’envoi",{fin:true})}}
  /* s'il reste du temps : seulement ce qui avait été retenu puis écarté faute de place, le plus important d'abord. Rien d'autre. */
  tard.sort((a,b)=>RANG_ROLE.indexOf(a[2])-RANG_ROLE.indexOf(b[2])).forEach(([k,it,role,just])=>poser(k,it,role,just,{fin:true}));
  const ordre=CH[m].map(c=>c[0]),place=i=>i.mod=="call"?1:i.mod=="callr"?-1:0;
  return approfondir(out.map((i,n)=>({i,n})).sort((a,b)=>ordre.indexOf(a.i.chap)-ordre.indexOf(b.i.chap)||place(a.i)-place(b.i)||a.n-b.n).map(z=>z.i),m)}
const nuitsVoulues=()=>multi()?nuits(per()):night()?[night()]:[];
function build(){const N=nuitsVoulues();return N.length?conducteur(S.min,N):[]}
/* ce qui date d'avant la période ne complète jamais un programme : c'est une extension, demandée par le lecteur et signalée comme telle */
const proposeAvant=id=>{const d=(S.prop||{})[id];return!!d&&d<night()};
function extension(m,N){if(!N.length||m<5)return[];const dep=N[0],L=[],recent=o=>!dans(o,N)&&!depuisNuit(o,N[N.length-1])&&nDays(dep,dkey(o.date))>=0&&nDays(dep,dkey(o.date))<=6;
  const A=items.filter(recent),j=o=>"du "+quand(dkey(o.date));
  A.filter(actuEss).sort((a,b)=>RECO.importance(b)-RECO.importance(a)||byDate(a,b)).slice(0,m==5?2:4).forEach(o=>L.push({id:o.id,type:"news",o,fav:false,sec:lectureActu(o,m),just:"fait majeur "+j(o)}));
  if(m>=15)A.filter(o=>isGrand(o)&&o.genre!="recap").sort(byDate).slice(0,m==15?2:5).forEach(o=>L.push({id:o.id,type:"grand",o,fav:false,sec:mins(o)*60,just:"grand format "+j(o)}));
  if(!imm())soirs().filter(k=>k<dep&&nDays(dep,k)<=3).reverse().forEach(k=>(INT.nuits[k]||[]).filter(x=>x.niveau>=4).slice(0,1).forEach(x=>L.push(enrichi({id:"m-"+x.k,type:"match",x,nuit:k,top:"",fav:[x.ext,x.dom].some(favT),sec:ECRAN.match,just:"grand match du "+quand(k)},m))));
  /* elle vise la durée choisie : ce qui manque au programme, ou un petit complément s'il est déjà à l'heure */
  const manque=mnt(m)*60-sum(prog.filter(i=>i.grp!=DEJA)),but=manque>=60?manque:m==5?60:300,remplir_=L=>{const out=[];L.forEach(x=>{if(out.length<8&&sum(out)+x.sec<=but*1.03&&!connuCu(x,m)&&!proposeAvant(x.id)&&!prog.some(i=>i.id==x.id||x.x&&matchsDe(i).includes(x.x.k)||x.o&&articlesDe(i).some(y=>doublon(y,x)))&&(!x.o||sansDoublon(out.filter(y=>y.o),x)))out.push(Object.assign(x,{chap:"ext",role:"facultatif",grp:chapNom("ext")}))});return out},A1=remplir_(L),A2=remplir_(L.slice().sort((a,b)=>b.sec-a.sec));
  /* les faits majeurs d'abord, sauf si commencer par un grand format approche nettement mieux la durée */
  return sum(A2)>sum(A1)+60?A2:A1}
const boutonExtension=()=>{const L=R()&&!prog.some(i=>i.chap=="ext")?sur(()=>extension(R().min,periodeRun(R())))||[]:[];return L.length?`<p><button type="button" class="cu-gh cu-tout" data-cu="extension">${mnt(R().min)*60-sum(neufs())>=60&&sum(neufs())+sum(L)>=mnt(R().min)*60*.85?`＋ Compléter jusqu’à ${mnt(R().min)} min · extension facultative`:"＋ Extension facultative"} : ${L.length} contenu${L.length>1?"s":""} des jours précédents, ${dur(sum(L))}</button></p>`:""};
function etendre(){const L=extension(R().min,periodeRun(R()));if(!L.length)return;prog=prog.concat(L);L.forEach(i=>{(S.prop=S.prop||{})[i.id]=night()});Object.assign(R(),empreinteProg(prog));const k=prog.findIndex(x=>!R().done[x.id]);if(k>=0){if(screen=="end"){R().idx=k;screen="play"}else screen="plan"}cuPing("extension")}
/* ce qu'un programme enregistré garde : l'ordre, les durées, le contenu des cartes groupées, le chapitre, le rôle et la raison de chaque choix */
const empreinteProg=L=>({ids:L.map(i=>i.id),secs:Object.fromEntries(L.map(x=>[x.id,x.sec])),compo:Object.fromEntries(L.filter(x=>x.compo).map(x=>[x.id,[x.type,x.compo,x.nuit||"",x.court?1:x.autres?2:0]])),plan:Object.fromEntries(L.map(x=>[x.id,[x.chap||"",x.role||"",x.just||"",x.chapN||"",x.prof||0,x.recits||0]]))});
/* pour les contrôles : la liste ordonnée, le chapitre, la durée, le rôle et la raison de chaque carte */
window.cuFaits=N=>faitsStats(N);
window.cuConducteur=(m,p)=>{const a=S.min,b=S.per;S.min=m;if(p)S.per=p;try{return build().map(i=>({id:i.id,carte:i.type=="mod"?i.mod:i.type,chapitre:i.grp,sec:i.sec,role:ROLES[i.role],raison:i.just,n:(i.compo||[]).length,prof:i.prof||0,articles:articlesDe(i).map(y=>y.id),matchs:matchsDe(i)}))}finally{S.min=a;S.per=b}};
window.cuExtension=(m,p)=>{const a=S.min,b=S.per,c=prog;S.min=m;if(p)S.per=p;try{prog=build();return[sum(prog),sum(extension(m,nuitsVoulues()))]}finally{S.min=a;S.per=b;prog=c}};
window.cuEssentiels=p=>{const b=S.per;if(p)S.per=p;try{const N=nuitsVoulues();return essentiels(N).map(e=>({id:e.id,type:e.type,nuit:e.nuit,p:e.p}))}finally{S.per=b}};
/* ce qui entre dans un programme est retenu : une extension ne le repropose pas, et le prochain jeu sera différent */
function noterProposes(){const d=night();S.prop=S.prop||{};prog.forEach(i=>[i.id,...(i.type=="journal"?i.compo:i.type=="recapm"?i.compo.map(k=>"m-"+k):[])].forEach(id=>{if(!S.prop[id])S.prop[id]=d}));for(const k in S.prop)if(nDays(d,S.prop[k])>14)delete S.prop[k];
  const j=prog.find(i=>i.chap=="pause"||i.chap=="culture");if(j)S.jeu=j.type=="pick"?"pick":j.mod}
/* un résumé se révèle bloqué : la carte du match, avec son décryptage, prend sa place ; rien n'est ajouté pour combler */
window.cuVideoFail=id=>{if(!R())return;const k=prog.findIndex(i=>i.type=="video"&&i.rc.youtubeId==id);if(k<0)return;
  const o=prog[k],autre=recapOf(nuitK(o.x.k),o.x,AR);
  /* une autre source autorisée a le même résumé : on la propose avant de renoncer à la vidéo */
  if(autre&&autre.lecture===true){prog[k]=Object.assign({},o,{rc:autre});note="Cette vidéo est refusée ici : en voici une autre.";save();render();return}
  const c=Object.assign({},o,{id:"m-"+o.x.k,type:"match",sec:ECRAN.match+secRenfort(o,R().min)+secProf(o,R().min,o.prof)});delete c.rc;(R().bad=R().bad||{})[c.id]=id;delete R().done[o.id];
  if(prog.some(i=>i.id==c.id))prog.splice(k,1);else prog[k]=c;Object.assign(R(),empreinteProg(prog));R().idx=Math.min(k,prog.length-1);
  note="Résumé indisponible ici : voici la fiche du match.";save();render()};

const gardes=()=>Array.isArray(S.aRevoir)?S.aRevoir:[];
const garde=id=>gardes().some(g=>g.id==id);
function garder(id){if(garde(id)){S.aRevoir=gardes().filter(g=>g.id!=id);cuGardes();return}const i=prog.find(x=>x.id==id)||prog.flatMap(x=>x.L&&x.type=="journal"?x.L:x.type=="recapm"?x.M:[]).find(x=>x.id==id);if(!i)return;
  S.aRevoir=[{id,type:i.type,o:i.o?i.o.id:"",k:i.x?i.x.k:"",nom:i.x?name(i.x):"",yt:i.rc?i.rc.youtubeId:"",d:dateDe(i)}].concat(gardes()).slice(0,40);cuPing("garde");cuGardes()}
const boutonGarde=i=>["news","grand","match","video"].includes(i.type)?`<p><button type="button" class="cu-gh cu-garde" data-cu="garde" data-v="${esc(i.id)}" aria-pressed="${garde(i.id)}">${garde(i.id)?"✓ Gardé dans À revoir":"🔖 Garder pour À revoir"}</button></p>`:"";
/* la liste gardée, dans la rubrique À revoir : les titres suivent la Safe Zone */
window.cuGardesN=()=>gardes().length;
window.cuGardes=()=>{const z=$("cuG");if(!z)return;const L=gardes().map(g=>{const o=g.o&&items.find(x=>x.id==g.o);if(g.o&&!o)return"";
    const t=o?titre(o):(g.type=="video"?"Résumé vidéo : ":g.type=="stats"?"Les chiffres : ":"Match : ")+g.nom,fk=g.k&&sur(()=>feuilleKey(g.d,{dom:g.k.split("|")[1],ext:""}));
    const lien=o?`data-o="${esc(o.id)}"`:g.yt?`data-yt="${esc(g.yt)}"`:`data-fm="${esc(g.d+"|"+g.k.split("|")[1])}"`;
    return`<li><button type="button" class="cu-gl" ${lien}><b>${esc(t)}</b><small>${esc(quand(g.d))}${!o&&!g.yt&&nsOn()?" · la feuille affiche le score":""}</small></button><button type="button" class="cu-gx" data-cuot="${esc(g.id)}" aria-label="Retirer">✕</button></li>`}).join("");
  z.hidden=!L;z.innerHTML=L?`<h3>Gardés depuis My Catch Up</h3><ul>${L}</ul>`:""};
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-cuot],[data-yt]");if(!t)return;
  if(t.dataset.yt){window.open("https://www.youtube.com/watch?v="+encodeURIComponent(t.dataset.yt),"_blank","noopener");return}
  S.aRevoir=gardes().filter(g=>g.id!=t.dataset.cuot);save();cuGardes()});
const col=t=>COL[t]||["#33363c","#17181b"];
const duel=(x,tag,score)=>`<div class="cu-duel" style="--a:${col(x.ext)[0]};--b:${col(x.dom)[0]}"><em>${esc(tag)}</em><div>${ecu(x.ext,82)}${esc(shortT(x.ext))}</div><span${score?' class="sc"':""}>${score?esc(x.sExt)+" – "+esc(x.sDom):"VS"}</span><div>${ecu(x.dom,82)}${esc(shortT(x.dom))}</div></div>`;
const tint=i=>i.x?col(i.x.dom)[0]:i.o&&(i.o.equipes||[])[0]?col(i.o.equipes[0])[0]:"#ff5a1f";
/* Morning Ready : des nombres et des états, jamais un résultat (rien à masquer en Safe Zone) */
const ETATS={prete:["Prête","Ta nuit est prête"],actu:["Se complète","Ta nuit se complète"],encours:["En cours","Matchs en cours"],retard:["Retardée","Mise à jour retardée"],sans:["Sans match","Pas de match cette nuit"]};
const resultats=e=>e.dispo+"/"+e.total+" résultat"+(e.total>1?"s disponibles":" disponible");
/* la nuit en court, pour tenir sur une ligne du bloc */
const nuitCourte=d=>nightLabel(d).replace(/janvier|février|juillet|septembre|octobre|novembre|décembre/g,m=>({janvier:"janv.",février:"févr.",juillet:"juil.",septembre:"sept.",octobre:"oct.",novembre:"nov.",décembre:"déc."})[m]);
const incomplete=()=>{const e=matinee();return e&&e.etat!="prete"&&e.etat!="sans"?e:null};
const avisNuit=()=>{const e=incomplete();return e?`<p class="cu-warn">${e.total&&e.dispo<e.total?"Nuit incomplète : "+resultats(e)+".":"Données de la nuit en cours de vérification."} Tu peux lancer ton programme maintenant.</p>`:""};
const heureMaj=v=>{const m=/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)/.exec(String(v||""));if(!m)return"";const auj=new Date(maintenantParis()).toISOString().slice(0,10);return"maj "+(m[1]==auj?"":+m[1].slice(8)+"/"+m[1].slice(5,7)+" ")+m[2]+"h"+m[3]};
window.cuRun=()=>S.run;window.cuNuits=()=>[...(screen!="setup"&&S.run?periodeRun(S.run):nuitsVoulues())].filter(Boolean).sort();window.cuSauve=()=>save();window.cuProg=()=>prog; /* NBA On Air y range ses propositions */
const R=()=>S.run,sum=L=>L.reduce((a,i)=>a+i.sec,0),left=()=>sum(prog.filter(i=>!R().done[i.id]));
const name=x=>shortT(x.ext)+" – "+shortT(x.dom);
function line(i){
  if(i.type=="mod")return CUM.ligne(i,masque(i));
  if(i.type=="journal"){const n=i.L.length,q=[...new Set([...i.L].sort((a,b)=>(estStat(a.o)?1:0)-(estStat(b.o)?1:0)).map(y=>y.why||y.raison).filter(Boolean))].slice(0,2).join(" · ");return["🗞",n>1?n+(i.court?" infos à connaître":" infos en bref"):titre(i.L[0].o),q||(n>1?i.L.slice(0,2).map(y=>rub(y.o)).join(" · "):rub(i.L[0].o))]}
  if(i.type=="recapm"){const q=[...new Set(i.M.map(y=>y.raison||y.why).filter(Boolean))][0];return["🏀",i.M.length>1?i.M.length+" matchs en une carte":name(i.M[0].x),i.M.map(y=>AB[y.x.ext]+"–"+AB[y.x.dom]).join(" · ")+(q&&!imm()?" · "+q:"")]}
  if(i.why&&i.type=="match")return[ecu(i.x.dom,30),name(i.x),imm()?i.why.replace(/^(Parmi les plus intenses|Bien noté)/,"Match"):i.why];
  if(i.why&&i.type=="video")return["▶","Résumé vidéo : "+name(i.x),i.why+" · YouTube"];
  if(i.why&&i.type=="news")return[ecu((i.o.equipes||[])[0],28)||"📰",titre(i.o),i.why+(dateDe(i)!=night()?" · "+quand(dateDe(i)):"")];
  if(i.type=="scout")return["🔭","NBA Scout : tes joueurs observés",i.L.length+" signal"+(i.L.length>1?"s":"")+" nouveau"+(i.L.length>1?"x":"")];
  if(i.type=="pick"){const x=dpEtat().jours[i.jour];return["🎴","Daily Pick du jour",x?"Ta carte : "+x.nom:"Un joueur à découvrir"]}
  if(i.type=="avenir")return["📅",i.riche?"La suite : matchs, joueurs, histoires":"Prochains matchs à suivre",i.L.map(x=>AB[x.ext]+"–"+AB[x.dom]).join(" · ")];
  if(i.type=="radar")return["📡","Ce qui a bougé au Radar",i.L.length+" rumeurs et annonces"];
  if(i.type=="perfs")return["📊",i.per?"Performances de la période":"Performances de la nuit",nsOn()?"Masquées, à révéler":i.L.length+" joueur"+(i.L.length>1?"s":"")];
  if(i.type=="stats")return["📈","Les chiffres : "+name(i.x),nsOn()&&!shown.has(i.x.k)?"Masqués, à révéler":"Comparatif des deux équipes"];
  if(i.type=="match")return[ecu(i.x.dom,30),name(i.x),(imm()?"Match de la nuit":(NIV[i.x.niveau]||"")+" · "+"🔥".repeat(i.x.niveau))+(i.raison?" · "+i.raison:"")];
  if(i.type=="video")return["▶","Résumé vidéo : "+name(i.x),(i.rc.verifie?"YouTube":"YouTube · lecture non garantie")+(i.raison?" · "+i.raison:"")];
  return[ecu((i.o.equipes||[])[0],28)||"📰",titre(i.o),(enSynthese(i)?"Synthèse, article complet en option":i.type=="grand"?"Grand format, lecture complète":rub(i.o))+(i.raison?" · "+i.raison:"")+(dateDe(i)!=night()?" · "+quand(dateDe(i)):"")]}
const row=(i,k)=>{const [ic,t,s]=line(i),st=R().done[i.id];return`<button type="button" class="cu-row${st?" done":""}" style="--a:${tint(i)}" data-cu="jump" data-k="${k}"><span class="cu-ic">${ic}</span><span><b>${esc(t)}</b><span class="cu-s">${esc(s)}${i.fav&&!i.raison?" · ★ Favori":""}${st?" · "+ETAT[st]:R().revoir&&connuCu(i,R().min)?" · déjà vu":k==R().idx&&Object.keys(R().done).length?" · en cours":""}</span></span><time>${dur(i.sec)}</time></button>`};
const top=r=>`<div class="cu-top"><button type="button" class="cu-t" data-cu="close">✕ Accueil</button>${r||""}<button type="button" class="cu-t${nsOn()?" on":""}" data-cu="spoil" aria-pressed="${nsOn()}">${imm()?"🙈 Immersion":nsOn()?"🙈 Sans spoiler":"👁 Scores visibles"}</button></div>`;

const choixPeriode=cl=>`<span class="${cl}" role="group" aria-label="Période à rattraper">${Object.entries(PERIODES).filter(([k])=>k!="visite"||historique()).sort(([a],[b])=>["nuit","3","7","visite"].indexOf(a)-["nuit","3","7","visite"].indexOf(b)).map(([k,t])=>`<button type="button" data-cu="per" data-v="${k}" class="${per()==k?"on":""}" aria-pressed="${per()==k}">${t}</button>`).join("")}</span>`;
/* les chapitres d'une liste de cartes, dans l'ordre où ils sont joués */
const chapDe=i=>i.grp==DEJA?DEJA:i.chapN&&i.chap!="une"?i.chapN:i.chap?chapNom(i.chap,R()&&prog.includes(i)?R().min:S.min):"Au programme";
const chapitres=L=>{const C=[];L.forEach(i=>{const t=chapDe(i),c=C[C.length-1];if(c&&c.t==t)c.L.push(i);else C.push({t,L:[i]})});return C};
/* le nom de chaque contenu, pour l'aperçu : jamais un résultat, jamais un nom protégé */
const nomCarte=i=>i.type=="mod"?CUM.NOMS[i.mod]:i.type=="journal"?i.L.length+" info"+(i.L.length>1?"s":""):i.type=="recapm"?i.M.length+" match"+(i.M.length>1?"s regroupés":""):i.type=="match"?"match décrypté":i.type=="video"?"résumé vidéo":i.type=="news"?"actu":enSynthese(i)?"synthèse de grand format":i.type=="grand"?"grand format":i.type=="perfs"?"performances":i.type=="scout"?"NBA Scout":i.type=="pick"?"Daily Pick":i.type=="avenir"?"prochains matchs":"";
const contenus=L=>{const n=new Map();L.forEach(i=>{const k=nomCarte(i);if(k)n.set(k,(n.get(k)||0)+1);if(!nsOn()&&["match","video"].includes(i.type)&&renfort(i,R()&&prog.includes(i)?R().min:S.min).t)n.set("NBA Turning Point",1)});const pl2=k=>/s$/.test(k)?k:k=="résumé vidéo"?"résumés vidéo":k.split(" ").map(w=>w+"s").join(" ");return[...n].map(([k,c])=>c>1?c+" "+pl2(k):k).join(" · ")};
/* le programme avant de le lancer : chapitres, durées et modules */
function apercu(){const L=sur(build)||[],N=nuitsVoulues(),att=sur(()=>attendues(N))||[];
  if(!L.length)return`<p class="cu-apercu">Rien de nouveau sur cette période : elle reste à revoir.</p>`;
  return`<div class="cu-apercu" role="status"><b>≈ ${dur(sum(L))} · ${L.length} écrans</b><ol class="cu-chs">${chapitres(L).map(c=>`<li><span><strong>${esc(c.t)}</strong><small>${esc(contenus(c.L))}</small></span><time>${dur(sum(c.L))}</time></li>`).join("")}</ol>${sum(L)<mnt(S.min)*60*(S.min==2?.6:.9)?`<p class="cu-s">Plus court que ${mnt(S.min)} min : on ne complète pas avec du secondaire.</p>`:""}${att.length?`<p class="cu-s">Encore attendu : ${att.map(a=>esc(quand(a.d)+" ("+a.txt+")")).join(", ")}.</p>`:""}</div>`}
function setup(){sur(voirVideos);
  return top()+`<div class="cu-sc"><h2 style="font-size:52px;font-style:italic">My Catch <span style="color:#ff5a1f">Up</span></h2><p><b>Ta nuit NBA, à ton rythme.</b></p>${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}${avisNuit()}
  <h3 class="cu-h">Depuis quand ?</h3>${choixPeriode("cu-per")}<p class="cu-s">${(N=>{if(!N.length)return"";const e=essentiels(N).length;return dates(N)+(N.length>1?" · "+N.length+" nuits avec matchs":"")+" · "+(e?e+" incontournable"+(e>1?"s":""):"aucun incontournable identifié pour l’instant")})(nuits(per()))}</p>${(p=>p?`<p class="cu-s cu-prep">${esc(nightLabel(p.d))} : en préparation (${p.dispo}/${p.total} résultats). La dernière nuit prête reste affichée.</p>`:"")(enPreparation())}
  <h3 class="cu-h">Combien de temps ?</h3>
  <div class="cu-times">${Object.entries(MODES).map(([k])=>`<button type="button" class="cu-time${S.min==k?" on":""}" data-cu="min" data-v="${k}" aria-pressed="${S.min==k}"><b>${mnt(k)}<small style="font-size:18px"> min</small></b><strong>${modeNom(k)}${k==5&&!S.used?' <i class="cu-cat">Recommandé</i>':""}</strong><span>${modeTxt(k)}</span></button>`).join("")}</div>
  ${apercu()}
  <p><button type="button" class="cu-t${S.boost?" on":""}" data-cu="boost" aria-pressed="${S.boost}">${S.boost?"✓ ":""}Priorité à mes favoris</button></p>
  ${S.boost?`<details class="cu-fav"${MON.teams.length?"":" open"}><summary>Mes favoris (${MON.teams.length+MON.players.length})</summary><p>${MON.teams.map(t=>`<button type="button" class="cu-t" data-cu="unteam" data-v="${esc(t)}" aria-label="Retirer ${esc(t)}">${esc(shortT(t))} ✕</button>`).join(" ")} ${MON.players.map(p=>`<span class="cu-t" style="display:inline-block">${esc(p)}</span>`).join(" ")}</p>
  <p><select class="cu-t" id="cuTeam" aria-label="Ajouter une équipe favorite" style="background:#1a1c1f"><option value="">+ Ajouter une équipe</option>${TEAMS.filter(t=>!MON.teams.includes(t)).map(t=>`<option>${esc(t)}</option>`).join("")}</select> <button type="button" class="cu-t" data-cu="mon">Mes joueurs →</button></p><p class="cu-s">Les mêmes favoris que dans « Mon NBA ».</p>${(L=>L.length?`<p class="cu-s">Ton programme tient aussi compte de ce que tu consultes souvent : ${L.join(", ")}.</p>`:"")(Object.entries(habits()).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t])=>RECO.THEMES[t]))}</details>`:`<p class="cu-s">Programme généraliste : ni favoris, ni habitudes.</p>`}
  </div><div class="cu-ft"><button type="button" class="cu-cta" data-cu="go">Préparer mon programme</button>${R()||S.used?`<button type="button" class="cu-gh cu-tout" data-cu="revoir">↺ Tout revoir</button>`:""}</div>`}
function plan(){const C=chapitres(prog);let k=0,n=0;const h=C.map(c=>{const ext=c.L[0].chap=="ext"||c.t==DEJA,t=`<h3>${ext?"":`<em class="cu-no">${++n}</em>`}${esc(c.t)}<span>${dur(sum(c.L))}</span></h3>${c.L[0].chap=="ext"?'<p class="cu-s">Contenus d’avant la période choisie. À lire seulement si tu veux.</p>':""}`;return t+c.L.map(i=>row(i,k++)).join("")}).join("");
  const N=neufs().filter(i=>i.chap!="ext"),t=sum(N),vu=prog.filter(i=>R().done[i.id]=="ok").length,pa=prog.filter(i=>R().done[i.id]&&R().done[i.id]!="ok").length,court=t<mnt(R().min)*60*(R().min==2?.6:.75),decrypt=R().min==15&&!prog.some(i=>i.type=="video");
  return top()+`<div class="cu-sc">${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}${avisNuit()}<div class="cu-hero">${(R().ratt||[]).length>1?"Ton rattrapage · ":"Ton programme "}${esc(modeNom(R().min,decrypt))}<b>${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}</b>sur ${mnt(R().min)} min choisies · ${N.length} écran${N.length>1?"s":""}<br><small>${esc(dates(periodeRun(R())))}</small><div class="cu-mix" aria-hidden="true">${chapitres(N).map((c,n)=>`<i style="flex:${sum(c.L)};opacity:${n%2?.55:1}"></i>`).join("")}</div></div>
  ${court?`<p class="cu-warn" style="margin-top:10px">Ce qui compte sur cette période tient en ${Math.max(1,Math.round(t/60))} min : on ne remplit pas avec du secondaire.</p>`:""}${vu+pa?`<p class="cu-s">✓ Vus : ${vu} · ↷ Laissés de côté : ${pa} · À voir : ${prog.length-vu-pa} (${dur(left())})</p>`:""}${consulte()?`<p><button type="button" class="cu-gh cu-tout" data-cu="revoir">↺ Tout revoir depuis le début</button></p>`:""}${voiles().length>1?toutVoir(voiles().length):""}${h}${R().min>=15&&sur(()=>stTop())?`<p class="cu-s"><b>▶ NBA Showtime</b> · le Top 10 NBA, en option, hors durée</p>`:""}${boutonExtension()}</div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="setup">Modifier</button><button type="button" class="cu-cta" data-cu="start">C’est parti ▶</button></div>`}
function card(x){x=voile(x);const v=!nsOn()||shown.has(x.k),t=(n,p)=>`<div class="cu-team">${ecu(n,38)}<span>${esc(shortT(n))}</span><em style="${v?"":"color:#55595f"}">${v?esc(p):"••"}</em></div>`;
  return`<div class="cu-card">${t(x.ext,x.sExt)}${t(x.dom,x.sDom)}<p style="margin:8px 0 2px">${"🔥".repeat(x.niveau)} <b>${esc(v?x.accroche||"":NIV[x.niveau]||"")}</b></p><p class="cu-s">${x.tags.map(g=>esc(g[0])).join(" · ")}</p>${v?"":`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Voir le score</button>`}</div>`}
const par=(h,t)=>{const L=String(t||"").split(/\n+/).filter(Boolean),ok=L.filter(x=>!hide(x));return ok.length?`<p class="cu-k">${h}</p>${ok.map(x=>`<p>${esc(x)}</p>`).join("")}`:""};
const voiles=()=>prog.filter(i=>i.type=="mod"&&masque(i)&&!R().done[i.id]);
const toutVoir=n=>`<p><button type="button" class="cu-gh" data-cu="devoile" style="width:100%">Afficher les ${n} cartes masquées</button></p>`;
/* Turning Point, performances clés et chiffres vraiment explicatifs, dans la carte du match. Rien n'est annoncé tant que le score est masqué. */
const EXPLIQUE=[["Adresse aux tirs",(p)=>p("fg","fga"),"%",5],["Adresse à 3 points",(p)=>p("fg3","fg3a"),"%",8],["Rebonds",(p,t)=>t("trb"),"",7],["Passes décisives",(p,t)=>t("ast"),"",7],["Balles perdues",(p,t)=>t("tov"),"",5]];
function blocRenfort(i){const m=R()?R().min:S.min,v=!nsOn()||shown.has(i.x.k);if(!v)return"";const{t,f}=renfort(i,m);let h="";
  if(t)h+=`<p class="cu-k">NBA Turning Point</p>${CUM.dessinBascule(t)}`;
  if(f){const E=f.equipes,best=e=>(e.joueurs||[]).filter(j=>!isNaN(NB(j.pts))).sort((a,b)=>b.pts-a.pts)[0],n=x=>isNaN(NB(x))?"–":x;
    {const V=EXPLIQUE.map(([n,g,u,min])=>{const val=E.map(e=>{const tot=k=>{const L=(e.joueurs||[]).map(j=>NB(j[k])).filter(x=>!isNaN(x));return L.length?L.reduce((a,b)=>a+b,0):NaN};return g((a,b)=>tot(b)?Math.round(100*tot(a)/tot(b)):NaN,tot)});return{n,u,val,e:Math.abs(val[0]-val[1])/min}}).filter(x=>x.e>=1).sort((a,b)=>b.e-a.e).slice(0,m>=25?3:2);
      if(V.length)h+=`<p class="cu-k">Les chiffres qui expliquent</p><div class="cu-card"><div class="cu-st cu-st0"><small>${esc(shortT(E[0].equipe))}</small><span></span><small>${esc(shortT(E[1].equipe))}</small></div>${V.map(x=>`<div class="cu-st"><b>${x.val[0]}${x.u}</b><span>${x.n}</span><b>${x.val[1]}${x.u}</b></div>`).join("")}</div>`}
    const P=E.map(e=>[e,best(e)]).filter(x=>x[1]);if(P.length)h+=`<p class="cu-k">Meilleurs marqueurs</p><ul>${P.map(([e,j])=>`<li><b>${esc(canon(j.joueur))}</b> (${esc(shortT(e.equipe))}) : ${esc(n(j.pts))} pts, ${esc(n(j.trb))} reb, ${esc(n(j.ast))} pd</li>`).join("")}</ul>`}
  return h}
/* ce qui a changé sur un sujet suivi par plusieurs articles : les étapes, dans l'ordre */
const etapes=o=>{const g=EV.get(o.id);if(!g||g.length<2)return"";const L=[...g].reverse().slice(-4);return`<p class="cu-k">Ce qui a changé</p><ul class="cu-etapes">${L.map((x,n)=>`<li><small>${esc(quand(dkey(x.date)))}${n?" · "+esc(APPORT[(x.fait||{}).apport]||"Suite"):" · Au départ"}</small>${esc(titre(x))}</li>`).join("")}</ul>`};
const nbSources=o=>{const g=EV.get(o.id);return g&&g.length>1?g.length+" articles · "+sourcesDe(g).length+" source"+(sourcesDe(g).length>1?"s":""):"Source : "+(o.source||"Pick & Scroll")};
const petitGarde=id=>`<button type="button" class="cu-fiche cu-pg" data-cu="garde" data-v="${esc(id)}" aria-pressed="${garde(id)}">${garde(id)?"✓ Gardé dans À revoir":"🔖 Garder"}</button>`;
const blocInfo=(y,i,n)=>{const o=y.o,c=nsOn()&&cachee(o),court=i.court&&!i.prof,e=!c&&((i.prof||0)>2||(i.prof||0)>1&&!n)?eclairage(o):null;return`<article class="cu-bref${n?"":" un"}" style="--a:${tint(y)}"><p class="cu-k">${esc(rub(o))} ${etiq(o)}${y.why||y.raison?` <span>${esc(y.why||y.raison)}</span>`:""}</p><h3>${esc(titre(o))}</h3><p>${esc(court&&!c?phrase(o.resume):o.resume)}</p>${e?par(e[0],e[1]):""}${c?`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(o.id)}">Afficher ce texte (peut révéler un résultat)</button>`:""}${estStat(o)?`<p class="cu-s">Calculé sur les feuilles de match et le calendrier${o.joueurs[0]?` · <button type="button" class="cu-fiche" data-cu="fiche" data-v="${esc(o.joueurs[0])}">Fiche joueur →</button>`:""}</p>`:`<button type="button" class="cu-fiche" data-cu="read" data-v="${esc(o.id)}">${esc(nbSources(o))} · Lire l’article →</button>${petitGarde(o.id)}`}</article>`};
/* aucun compte rendu publié : les trois meilleurs marqueurs de chaque équipe et le score par période, lus dans la feuille */
const blocRotation=x=>{const f=FEU[feuilleKey(nuitK(x.k),x)],E=(f&&f.equipes)||[];if(E.length!=2)return"";const Q=f.quarts&&f.quarts.equipes;
  return(Q&&Array.isArray(Q[x.ext])&&Array.isArray(Q[x.dom])?`<p class="cu-k">Période par période</p><ul>${[x.ext,x.dom].map(t=>`<li><b>${esc(shortT(t))}</b> : ${Q[t].map(esc).join(" · ")}</li>`).join("")}</ul>`:"")+`<p class="cu-k">Derrière eux</p>${E.map(e=>`<p><b>${esc(shortT(e.equipe))}</b> : ${(e.joueurs||[]).filter(j=>!isNaN(NB(j.pts))).sort((a,b)=>b.pts-a.pts).slice(1,4).map(j=>esc(canon(j.joueur))+" "+esc(j.pts)+" pts").join(", ")||"–"}</p>`).join("")}`};
/* le récit du match, une fois le score visible : il en donne le résultat */
const paras=t=>String(t||"").split(/\n+/).filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join("");
const blocRecit=i=>{const vis=!nsOn()||shown.has(i.x.k),o=i.prof&&vis&&lienRecit(i,i.x.k);if(!o)return i.prof>1&&vis?blocRotation(i.x):"";const T={"Ce qui s’est passé":"Le récit du match"};
  return PARTIES(o).slice(0,i.prof).map(([h,t])=>`<p class="cu-k">${T[h]||h}</p>${paras(t)}`).join("")+`<button type="button" class="cu-fiche" data-cu="read" data-v="${esc(o.id)}">${esc(nbSources(o))} · Lire l’article →</button>`};
const blocMatch=(y,n,i)=>{const x=voile(y.x),v=!nsOn()||shown.has(x.k),fk=feuilleKey(nuitK(x.k),x),e=(t,p,g)=>`<div class="${v&&g?"g":""}">${ecu(t,40)}<b>${esc(shortT(t))}</b><em>${v?esc(p):"••"}</em></div>`;
  return`<article class="cu-aff${n?"":" un"}" style="--a:${col(x.ext)[0]};--b:${col(x.dom)[0]}">${e(x.ext,x.sExt,+x.sExt>+x.sDom)}${e(x.dom,x.sDom,+x.sDom>+x.sExt)}${v&&x.accroche?`<p>${esc(x.accroche)}</p>`:""}${v&&i.prof?(M=>M.length?`<p class="cu-tops">${M.map(([t,j])=>`<b>${esc(canon(j.joueur))}</b> ${esc(j.pts)} pts, ${esc(j.trb??"–")} reb, ${esc(j.ast??"–")} pd`).join("<br>")}</p>`:"")(meilleurs(y.x)):""}${v&&i.prof>1&&lienRecit(i,x.k)?`<p>${esc(lienRecit(i,x.k)._r)}</p>`:""}<p class="cu-s">${[imm()&&!v?"":(NIV[x.niveau]||""),y.nuit||nuitK(x.k)!=night()?quand(nuitK(x.k)):"",y.fav?"★ Favori":""].filter(Boolean).map(esc).join(" · ")}</p>${v?"":`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Voir le score</button>`}${fk&&v?`<button type="button" class="cu-fiche" data-fm="${esc(fk)}">Feuille de match →</button>`:""}${petitGarde("m-"+x.k)}</article>`};
/* la carte qui ouvre un chapitre a déjà son titre */
const enTete=i=>!prog.some(x=>x.chap==i.chap&&prog.indexOf(x)<prog.indexOf(i));
/* carte d'un match dont le résumé existe mais n'est pas au programme : un lien, sans compter sa durée */
const videoEnPlus=i=>{const v=recapOf(nuitK(i.x.k),i.x,AR);return v&&(v.lecture===true||v.lecture=="lien")&&!VBAD[v.youtubeId]?`<p class="cu-k">Résumé vidéo en option · hors durée${v.duree?" · "+Math.max(1,Math.round(v.duree/60))+" min":""}</p>${nsOn()?`<p class="cu-s">⚠ YouTube peut afficher le résultat.</p>`:""}${sourceVideo(v)}`:""};
/* la dernière carte d'Immersion : joueurs à suivre, séries remises en jeu, lectures gardées pour plus tard */
function blocSuite(i){const D=window.CUM&&!nsOn()?sur(()=>CUM.aSuivre(i.L,i.N,favP)):null,G=items.filter(o=>isGrand(o)&&nDays(night(),dkey(o.date))<=6&&!prog.some(x=>x.id==o.id)&&!PG.connu("a:"+o.id,1)).sort(byDate).slice(0,2);
  return(D&&D.series.length?`<p class="cu-k">Les histoires à suivre</p><ul>${D.series.map(s=>`<li>Les <b>${esc(shortT(s.t))}</b> ${s.n>0?"remettent en jeu leur série de "+s.n+" victoires":"cherchent à stopper une série de "+-s.n+" défaites"}.</li>`).join("")}</ul>`:"")+
  (D&&D.joueurs.length?`<p class="cu-k">Les joueurs à surveiller</p><ul>${D.joueurs.map(p=>`<li><b>${esc(p.n)}</b>, ${esc(shortT(p.eq))}${favP(p.n)?" · ★ Tu le suis":""}</li>`).join("")}</ul>`:nsOn()?`<p class="cu-s">Séries et joueurs en forme : masqués par ta Safe Zone.</p>`:"")+
  (G.length?`<p class="cu-k">À approfondir plus tard</p>${G.map(o=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(o.id)}"><span class="cu-ic">📖</span><span><b>${esc(titre(o))}</b><span class="cu-s">${esc(quand(dkey(o.date)))} · ${mins(o)} min</span></span></button>`).join("")}`:"")}
/* l'écusson d'une performance est celui du joueur, lu dans la feuille du match ; à défaut, celui du match à domicile */
const eqPerf=y=>{const f=y.n&&FEU[feuilleKey(nuitK(y.x.k),y.x)],e=f&&(f.equipes||[]).find(e=>(e.joueurs||[]).some(j=>canon(j.joueur)==y.n));return e?e.equipe:y.x.dom};
function body(i){
  if(i.type=="journal")return`${enTete(i)?"":`<h2>En bref</h2>`}${i.L.map((y,n)=>blocInfo(y,i,n)).join("")}`;
  if(i.type=="recapm"){const dedans=new Set(i.M.map(y=>y.x.k)),A=i.autres?((INT&&INT.nuits&&INT.nuits[i.nuit])||[]).filter(x=>!dedans.has(x.k)):[],sc=x=>!nsOn()||shown.has(x.k)?esc(x.sExt)+" – "+esc(x.sDom):"•• – ••";
    return`${enTete(i)?"":`<h2>Aussi à retenir</h2>`}${i.M.map((y,n)=>blocMatch(y,n,i)).join("")}${A.length?`<details class="cu-autres"><summary>Les autres résultats (${A.length})</summary><ul>${A.map(x=>`<li><button type="button" class="cu-fiche" data-fm="${esc(feuilleKey(i.nuit,x))}"><b>${esc(name(x))}</b> <span>${sc(x)}</span></button></li>`).join("")}</ul></details>`:""}<p class="cu-s">Intérêt estimé par Pick &amp; Scroll. Scores : BALLDONTLIE (non officiels).</p>`}
  if(i.type=="mod"){const c=masque(i),n=c?voiles().length:0;return CUM.corps(i,c)+(n>1?toutVoir(n)+`<p><button type="button" class="cu-gh" data-cu="sautevoiles" style="width:100%">Passer les ${n} cartes masquées</button></p>`:"")}
  if(i.type=="pick"){const x=dpEtat().jours[i.jour];return`<p class="cu-k">Daily Pick</p><h2>${x?esc(x.nom):"Ta carte du jour"}</h2><p>${x?"Tu as tiré ce joueur aujourd’hui.":"Un joueur à découvrir : choisis une catégorie et tire ta carte."}</p><p><button type="button" class="cu-gh" data-cu="dpick" style="width:100%">${x?"Voir ma carte":"Tirer ma carte"} →</button></p>`}
  if(i.type=="avenir")return`<p class="cu-k">À ne pas manquer</p><h2>${esc(nightLabel(i.d))}</h2>${i.L.map(x=>`<div class="cu-perf" style="--a:${col(x.dom)[0]}">${ecu(x.ext,34)}${ecu(x.dom,34)}<div style="flex:1"><b>${esc(name(x))}</b><p class="cu-s" style="margin:2px 0 0">${esc(x.h)} · heure de Paris${[x.ext,x.dom].some(favT)?" · ★ Ton équipe":""}</p></div></div>`).join("")}${i.riche?blocSuite(i):""}`;
  if(i.type=="radar")return`<p class="cu-k">Radar</p><h2>Ce qui a bougé</h2>${i.L.map(y=>{const d=y.o.rumeur&&y.o.rumeur.degre;return`<button type="button" class="cu-row" data-cu="read" data-v="${esc(y.id)}" style="--a:${tint(y)}"><span class="cu-ic">${ecu((y.o.equipes||[])[0],28)||"📡"}</span><span><b>${esc(titre(y.o))}</b><span class="cu-s">${d=="officiel"?"Officiel":d=="attendu"?"Attendu":"Rumeur"} · ${esc(y.o.source||"")}</span></span></button>`}).join("")}`;
  if(i.type=="match"){const x=voile(i.x),v=!nsOn()||shown.has(x.k),fk=feuilleKey(i.nuit||night(),x);
    return`${duel(x,(NIV[x.niveau]||"Match")+(i.fav?" · ★ Favori":""),v)}${v&&x.accroche?`<p class="cu-lead">${esc(x.accroche)}</p>`:""}<div class="cu-chips"><span>${"🔥".repeat(x.niveau)}</span>${x.tags.map(g=>`<span>${esc(g[0])}</span>`).join("")}</div>${v?"":`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Voir le score</button>`}${v&&i.top&&!(R().min>=15&&renfort(i,R().min).f)?`<ul><li>${esc(i.top)}</li></ul>`:""}${blocRenfort(i)}${blocRecit(i)}${videoEnPlus(i)}${fk?`<p><button type="button" class="cu-gh" data-fm="${esc(fk)}" style="width:100%">Feuille de match${nsOn()?" (affiche le score)":""} →</button></p>`:""}${(R().bad||{})[i.id]?`<p class="cu-warn">Le résumé vidéo est bloqué ici. <a style="color:#ff7a3d" href="https://www.youtube.com/watch?v=${esc(R().bad[i.id])}" target="_blank" rel="noopener noreferrer">Essayer sur YouTube ↗</a></p>`:""}<p class="cu-s">Intérêt estimé par Pick &amp; Scroll. Scores et chiffres : BALLDONTLIE (non officiels).</p>`}
  if(i.type=="stats"){const x=i.x,v=!nsOn()||shown.has(x.k),E=i.f.equipes,tot=(e,k)=>(e.joueurs||[]).reduce((a,j)=>a+(+j[k]||0),0),pc=(e,a,b)=>tot(e,b)?Math.round(100*tot(e,a)/tot(e,b)):0;
    const L=[["Adresse aux tirs",e=>pc(e,"fg","fga"),"%"],["Adresse à 3 points",e=>pc(e,"fg3","fg3a"),"%"],["Rebonds",e=>tot(e,"trb"),""],["Passes décisives",e=>tot(e,"ast"),""],["Balles perdues",e=>tot(e,"tov"),""]];
    return`${duel(x,"Les chiffres du match")}${v?`<div class="cu-card">${L.map(([n,f,u])=>`<div class="cu-st"><b>${f(E[0])}${u}</b><span>${n}</span><b>${f(E[1])}${u}</b></div>`).join("")}</div><p class="cu-s">${esc(shortT(E[0].equipe))} à gauche, ${esc(shortT(E[1].equipe))} à droite. Source : BALLDONTLIE (non officiel).</p>`:`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Révéler les chiffres de ce match</button>`}`}
  if(i.type=="video"){const id=i.rc.youtubeId,play=shown.has("v"+id),warn=nsOn()?'<div class="cu-warn">⚠ Le titre affiché par YouTube peut révéler le résultat.</div>':"";
    const x=voile(i.x),v_=!nsOn()||shown.has(x.k),btn=(t,sub)=>`<i>▶</i><span><b>${t}</b><small>${sub}</small></span>`;
    return`${i.rc.lecture===true&&play?`<iframe class="cu-vid" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Résumé ${esc(name(x))}" src="https://www.youtube-nocookie.com/embed/${esc(id)}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"></iframe>`:duel(x,"Résumé vidéo · env. "+Math.max(1,Math.round(i.sec/60))+" min")}${i.rc.lecture!==true?`<a class="cu-play" style="text-decoration:none;color:#111" href="https://www.youtube.com/watch?v=${esc(id)}" data-cu="yt" data-v="${esc(id)}" target="_blank" rel="noopener noreferrer">${btn("Regarder le résumé","Ouvre YouTube ↗")}</a>`:play?"":`<button type="button" class="cu-play" data-cu="video" data-v="${esc(id)}">${btn("Lancer le résumé","Sans quitter Pick &amp; Scroll")}</button>`}
    ${sourceVideo(i.rc)}<p class="cu-lead">${esc(!nsOn()||shown.has(x.k)?x.accroche||"":NIV[x.niveau]||"")}</p><div class="cu-chips"><span>${"🔥".repeat(x.niveau)}</span>${x.tags.map(g=>`<span>${esc(g[0])}</span>`).join("")}</div>${i.rc.verifie?"":`<p class="cu-s">Disponibilité non confirmée : si le diffuseur la bloque, elle est remplacée automatiquement.</p>`}${warn}${!v_?`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Voir le score et le décryptage</button>`:(R().min>=15?`<p class="cu-lead">${esc(shortT(x.ext))} ${esc(x.sExt)} – ${esc(x.sDom)} ${esc(shortT(x.dom))}</p>`:"")+blocRenfort(i)+blocRecit(i)}`}
  if(i.type=="perfs")return`<p class="cu-k">Performances individuelles</p><h2>${prog.some(x=>x.x&&x.chap=="matchs")&&!i.L.some(y=>prog.some(x=>x.x&&meilleurs(x.x).some(z=>canon(z[1].joueur)==y.n)))?"Qui d’autre a brillé ?":"Qui a brillé ?"}</h2>${i.L.map(y=>{const v=!nsOn()||shown.has(y.x.k);return`<div class="cu-perf" style="--a:${col(eqPerf(y))[0]}">${ecu(eqPerf(y),40)}<div style="flex:1"><p class="cu-s" style="margin:0 0 3px">${esc(name(y.x))}${y.nuit?" · "+esc(jSem(y.nuit)):""}</p>${v?`${y.cat?`<i class="cu-cat">${esc(y.cat)}</i>`:""}<b>${esc(y.top)}</b>${y.n?`<button type="button" class="cu-fiche" data-cu="fiche" data-v="${esc(y.n)}">Fiche joueur →</button>`:""}`:`<button type="button" class="cu-rev" style="margin:0;padding:8px" data-cu="reveal" data-v="${esc(y.x.k)}">Révéler</button>`}</div></div>`}).join("")}`;
  if(i.type=="scout")return`<p class="cu-k">NBA Scout Update</p><h2>Du nouveau chez tes joueurs observés</h2>${nsOn()?`<p class="cu-s">Masqué par la Safe Zone.</p>`:`<div class="sc">${scListeEv(i.L)}</div><p>${[...new Set(i.L.map(x=>x.n))].map(n=>`<button type="button" class="cu-fiche" data-cu="scout" data-v="${esc(n)}">Suivre ${esc(n)} →</button>`).join(" ")}</p>`}`;
  const o=i.o,f=o.fiche||{},pj=(o.joueurs||[])[0],ph=pj&&sur(()=>portraitOf(pj)),masked=nsOn()&&!shown.has(o.id)&&szSens(o),ch=(f.chiffres&&Array.isArray(f.chiffres)?f.chiffres:[]).filter(x=>typeof x=="string"&&!hide(x)).slice(0,4);
  const t0=(o.equipes||[])[0];
  return`<div class="cu-news" style="--a:${t0?col(t0)[0]:"#ff5a1f"};--b:${t0?col(t0)[1]:"#3a1608"}" data-ab="${esc(t0?AB[t0]||"":"NBA")}">${ph?`<img class="cu-photo" src="${esc(vign(ph.url,500))}" alt="${esc(pj)}" loading="lazy" onerror="this.remove()">`:""}<span class="cu-k">${esc(rub(o))} · ${esc(quand(dkey(o.date)))} ${etiq(o)}</span>${i.why||i.raison||i.fav?`<span class="cu-why">${esc(i.why||i.raison||"★ Favori")}</span>`:""}<h2>${esc(titre(o))}</h2></div>${ph&&ph.credit?`<p class="cu-cred"><a href="${esc(okUrl(ph.lien))}" target="_blank" rel="noopener">${esc(ph.credit)}</a></p>`:""}<p>${esc(enSynthese(i)&&!masked&&!hide((o.papier||{}).chapo||"")&&(o.papier||{}).chapo||o.resume)}</p>${enSynthese(i)&&!masked&&pointsDe(o).some(x=>!hide(x))?`<p class="cu-k">Dans l’article</p><ul>${pointsDe(o).filter(x=>!hide(x)).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}${masked?`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(o.id)}">Afficher ce texte (peut révéler un résultat)</button>`:""}
  ${i.type=="news"&&(R().min==5||R().min==15)&&!masked?par("Ce qui s’est passé",f.quoi)+(PARTIES(o).slice(1,PARTS_BASE[R().min]+(i.prof||0)).map(x=>par(x[0],x[1])).join("")):""}
  ${i.type=="news"&&R().min==25&&!masked?par("Ce qui s’est passé",f.quoi)+(ch.length?`<ul>${ch.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"")+par("Pourquoi c’est important",f.analyse)+etapes(o)+par("Le contexte",f.contexte)+par("Ce qu’il faut surveiller",f.suite):""}
  <p><button type="button" class="cu-gh" data-cu="read" data-v="${esc(o.id)}">${i.type=="grand"?"Lire le grand format ("+mins(o)+" min)":"Lire la fiche complète"}${nsOn()?" · résultats possibles":""} →</button></p><p class="cu-s">${esc(nbSources(o))}</p>`}
/* une phrase au début de chaque chapitre, tirée du programme lui-même : ce qu'on quitte, ce qui vient. Aucun résultat, aucun nom sous Safe Zone. Rien en 2 minutes. */
function liaison(i){const m=R().min,c=i.chap;if(m<5||!c||!enTete(i)||i.grp==DEJA)return"";const N=periodeRun(R()),pl=(n,un,des)=>n+" "+(n>1?des:un),de=k=>prog.filter(x=>x.chap==k),
    vus=[...new Set(de("matchs").flatMap(matchsDe))],nM=vus.length,nI=prog.filter(x=>x.chap=="une").flatMap(articlesDe).length,vu=k=>!nsOn()||shown.has(k);
  if(c=="une")return nM?`Au sommaire : ${pl(nI,"info","infos")}, ${pl(nM,"match","matchs")}${de("joueurs").length?", les joueurs à retenir":""}${de("debat").length?", un débat":""} et la suite.`:"";
  if(c=="matchs"){const t=N.reduce((a,d)=>a+((INT&&INT.nuits&&INT.nuits[d])||[]).length,0);return!t?"":(prog[0]==i?"":"Place au terrain. ")+(t>nM?`Sur ${pl(t,"match joué","matchs joués")}, ${nM>1?"en voici "+nM:"en voici un"}.`:t>1?`Les ${t} matchs de la période.`:"Un seul match au programme.")}
  if(c=="joueurs"){const s=de("joueurs").find(x=>x.mod=="spotlight"),d=de("matchs").filter(x=>x.x).pop(),k=s&&d&&prog.indexOf(s)==prog.indexOf(d)+1&&vu(d.x.k)&&!masque(s)&&[d.x.ext,d.x.dom].includes(s.d.eq);return nM?k?"On reste sur ce match : un joueur y a fait bien mieux que d’habitude.":"Derrière les scores, ceux qui sont sortis de l’ordinaire.":""}
  if(c=="mvp")return de("joueurs").length?"Tu as vu les matchs et les performances. À toi de trancher.":"Tu as vu les matchs. À toi de trancher.";
  if(c=="change"||c=="ligue")return N.length>1?"Et à l’échelle de la ligue, voici ce que ces nuits déplacent.":"Et à l’échelle de la ligue, voici ce que cette nuit déplace.";
  if(c=="debat")return"Les faits sont posés. Reste la question qui divise.";
  if(c=="dossier")return"On ralentit : une seule histoire, en profondeur.";
  if(c=="cinq")return"Même période, autre exercice : compose ton équipe.";
  if(c=="pause"||c=="culture")return"Une pause avant la suite.";
  if(c=="suite"){const a=prog.find(x=>x.type=="avenir"),L=a?a.L:[],h=L.length&&L.slice().sort((x,y)=>x.t-y.t)[0].h;return h?`On se projette : premier rendez-vous de la sélection à ${h}, heure de Paris.`:"On se projette vers la suite."}
  return""}
function play(){const i=prog[R().idx],C=chapitres(prog),nc=C.findIndex(c=>c.L.includes(i)),ch=C[nc],
  segs=C.map((c,n)=>`<b class="${n==nc?"ici":""}" style="flex:${c.L.length}">${c.L.map(x=>`<i class="${x==i?"cur":R().done[x.id]=="ok"?"ok":R().done[x.id]?"skip":""}"></i>`).join("")}</b>`).join(""),sansVoir=i.type=="video"&&!lancee(i),cache=i.type!="video"&&masque(i);
  /* l'ouverture d'un chapitre se voit sur sa première carte, sans écran de séparation */
  return top(`<span class="cu-s"><b>${R().idx+1}/${prog.length}</b> · reste ${left()>=600?Math.round(left()/60)+" min":dur(left())}</span>`)+`<div class="cu-segs" aria-hidden="true">${segs}</div><div class="cu-sc">${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}<div class="cu-chap${ch.L[0]==i?" neuf":""}"><p><small>${ch.L[0].chap=="ext"||ch.t==DEJA?"En plus":"Chapitre "+(nc+1)}</small><b>${esc(ch.t)}</b></p><button type="button" class="cu-t" data-cu="plan">☰ Mon programme</button></div>${(t=>t?`<p class="cu-lien">${esc(t)}</p>`:"")(sur(()=>liaison(i))||"")}${body(i)}${stCu(i,R().min)}${oaCu(i,R().min)}${boutonGarde(i)}</div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="prev" aria-label="Précédent"${R().idx?"":" disabled"}>←</button><button type="button" class="cu-gh" data-cu="skip">Passer</button><button type="button" class="cu-cta" data-cu="next">${sansVoir?"Suivant sans regarder":cache?"Suivant sans dévoiler":i.type=="video"?"J’ai regardé":"Vu, suivant"}</button></div>`}
function completerEssentiel(){const M=manquants();if(!M.length)return;const Q=bassin(R().min,periodeRun(R()),true),P=new Map([...Q.M,...Q.A].map(x=>[x.id,x]));
  M.forEach(e=>{const i=prog.findIndex(x=>contient(x,e));if(i>=0){delete R().done[prog[i].id];return}
    const it=P.get(e.id)||(e.type=="news"?{id:e.id,type:"news",o:e.o,sec:lectureActu(e.o,R().min),why:"Incontournable"}:null);if(it)prog.push(Object.assign({},it,{chap:"neuf",role:"indispensable",just:"essentiel resté à voir",grp:chapNom("neuf")}))});
  Object.assign(R(),empreinteProg(prog));const k=prog.findIndex(x=>!R().done[x.id]);if(k>=0){R().idx=k;screen="play"}}
const libelle=e=>e.type=="match"?name(e.x):titre(e.o);
/* où en est vraiment le lecteur : cinq états distincts, jamais confondus.
   « Rattrapé » demande des incontournables identifiés ET tous consultés ; aucun incontournable identifié ne vaut pas couverture complète. */
function situation(N){const E=essentiels(N),non=E.filter(e=>!couvert(e)),d=R().done,L=neufs().filter(i=>i.chap!="ext"),proteges=non.filter(e=>prog.some(i=>(d[i.id]=="mq"||d[i.id]=="nv"&&nsOn()&&!shown.has(i.x.k))&&contient(i,e))),att=attendues(N),prep=enPreparation(),
    fini=L.every(i=>d[i.id]),laisses=L.filter(i=>d[i.id]=="skip"||d[i.id]=="nv").length,masques=L.filter(i=>d[i.id]=="mq").length,attente=!!(att.length||prep||incomplete());
  const code=attente?"attente":!E.length?"vide":non.length?proteges.length==non.length?"protege":"reste":"rattrape";
  return{E,non,proteges,att,prep,fini,laisses,masques,attente,code,ajour:code=="rattrape"}}
const TITRE_SIT={rattrape:["Tu es à jour !","L’essentiel est réellement rattrapé"],protege:["Programme terminé !","L’essentiel est protégé par ta Safe Zone"],reste:["Il reste de l’essentiel","Tous les incontournables ne sont pas vus"],vide:["Programme terminé !","Aucun incontournable identifié sur cette période : ce n’est pas une couverture complète"],attente:["Programme terminé !","Des données sont encore attendues"]};
function blocSituation(s){const l=(ok,t,v)=>`<li class="${ok}"><b>${t}</b><span>${v}</span></li>`,n=(k,un,des)=>k+" "+(k>1?des:un);
  return`<ul class="cu-etats" aria-label="Où tu en es">${l(s.fini?"ok":"","Programme",s.fini?"terminé":"en cours")}${l(s.ajour||s.E.length&&!s.non.length?"ok":"non","Essentiel",s.E.length?s.E.length-s.non.length+"/"+s.E.length+" rattrapé"+(s.E.length-s.non.length>1?"s":""):"aucun identifié")}${s.laisses?l("non","Laissés de côté",n(s.laisses,"contenu","contenus")):""}${s.masques?l("sz","Protégés par la Safe Zone",n(s.masques,"carte","cartes")):""}${s.attente?l("att","Données en attente",s.att.length?s.att.map(a=>esc(a.txt)).join(" ; "):"nuit en préparation"):""}</ul>`}
function bilan(N){const E=essentiels(N),nb=new Set(prog.filter(i=>R().done[i.id]=="ok").flatMap(matchsDe)).size,att=attendues(N),prep=enPreparation();
  const soir=N.map(d=>{const L=E.filter(e=>e.nuit==d),ok=L.filter(couvert).length;return`<li class="${ok==L.length?"ok":""}"><b>${esc(nightLabel(d))}</b><span>${L.length?ok+"/"+L.length+" essentiel"+(L.length>1?"s":""):"Aucun incontournable"}</span></li>`}).join("");
  const vus=E.filter(couvert),non=E.filter(e=>!couvert(e));
  const jours=new Set(N),suivis=S.boost?items.filter(o=>!isGrand(o)&&dans(o,N)&&(o.joueurs||[]).some(favP)&&!PG.connuArticle(o,1)).slice(0,3):[],ev=S.boost&&!nsOn()?(sur(()=>scEvolutions())||[]).filter(x=>jours.has(x.d)).slice(0,3):[];
  return`<h3>Essentiels couverts : ${vus.length}/${E.length}</h3>${N.length>1?`<ul class="cu-nuits">${soir}</ul>`:""}
  ${vus.length?`<h3>L’essentiel consulté</h3><ul class="cu-ess">${vus.slice(-6).map(e=>`<li>${esc(libelle(e))}</li>`).join("")}</ul>`:""}
  ${non.length?`<h3>Encore à voir</h3><ul class="cu-ess non">${non.slice(-6).map(e=>`<li>${esc(libelle(e))}</li>`).join("")}</ul><p><button type="button" class="cu-cta" data-cu="essentiels" style="width:100%">Voir ${non.length>1?"les "+non.length+" essentiels restants":"l’essentiel restant"}</button></p>`:""}
  ${att.length||prep?`<h3>Données encore attendues</h3><ul class="cu-ess non">${att.map(a=>`<li>${esc(nightLabel(a.d))} : ${esc(a.txt)}</li>`).join("")}${prep?`<li>${esc(nightLabel(prep.d))} : en préparation</li>`:""}</ul>`:""}
  ${suivis.length||ev.length?`<h3>Du côté de tes joueurs</h3>${ev.length?`<div class="sc">${scListeEv(ev)}</div>`:""}${suivis.map(o=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(o.id)}"><span class="cu-ic">📰</span><span><b>${esc(titre(o))}</b><span class="cu-s">${esc(quand(dkey(o.date)))}</span></span></button>`).join("")}`:""}
  ${window.CUM?CUM.bilan(prog):""}
  <p class="cu-s">${nb} match${nb>1?"s":""} parcouru${nb>1?"s":""}</p>`}
const FIN=pc=>pc>=25?"Encore quelques infos à découvrir.":"Reprends ta nuit NBA quand tu veux.";
function end(){const r=R(),L=neufs(),ok=L.filter(i=>r.done[i.id]=="ok"),pa=L.filter(i=>r.done[i.id]=="skip").length,nv=L.filter(i=>r.done[i.id]=="nv").length,mq=L.filter(i=>r.done[i.id]=="mq").length,rst=L.length-ok.length-pa-nv-mq,pc=L.length?Math.floor(100*ok.length/L.length):0;
  /* suggestions : jamais un contenu déjà au programme ou déjà vu ; les favoris d'abord, les sujets passés en dernier */
  const C=candidats(Math.max(5,r.min)),sautes=new Set(prog.filter(i=>r.done[i.id]=="skip").flatMap(i=>i.o?(i.o.joueurs||[]).concat(i.o.equipes||[]):[])),
  poids=x=>(x.fav?2:0)-((x.o.joueurs||[]).concat(x.o.equipes||[]).some(n=>sautes.has(n))?1:0),
  plus=[...C.grands,...C.news].filter(x=>!prog.some(i=>articlesDe(i).some(y=>y.id==x.id))&&!connuCu(x,1)).sort((a,b)=>poids(b)-poids(a)).slice(0,3),tps=Math.max(0,Math.round(r.t||0)),partiel=incomplete(),N=periodeRun(r),sit=situation(N),ajour=ok.length&&sit.ajour,[t1,t2]=TITRE_SIT[sit.code];
  const ligne=x=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(x.id)}" style="--a:${tint(x)}"><span class="cu-ic">${ecu((x.o.equipes||[])[0],28)||"📰"}</span><span><b>${esc(titre(x.o))}</b><span class="cu-s">${x.fav?"★ Favori · ":""}${esc(x.type=="grand"?"Grand format":rub(x.o))}</span></span><time>${dur(x.sec)}</time></button>`;
  return top()+`<div class="cu-sc"><div style="text-align:center;padding-top:6vh">${ajour?'<div class="cu-done" aria-hidden="true">🏀</div>':""}<h2 style="font-size:${ajour?54:34}px;text-transform:uppercase">${rst?FIN(Math.min(pc,74)):ok.length||sit.code!="rattrape"?t1:"Programme terminé !"}</h2>${rst?"":`<p><b>${t2}.</b></p>`}<p class="cu-s">${esc(dates(N))}</p>${partiel?`<p class="cu-warn" role="status">La nuit n’est pas complète${partiel.total&&partiel.dispo<partiel.total?" : "+resultats(partiel):""}. Un complément te sera proposé à l’arrivée des nouveautés.</p>`:""}</div>
  <div class="cu-kpi cu-kpi3"><p><b>${ok.length}</b><span>vus</span></p><p><b>${pa}</b><span>ignorés</span></p><p><b>${rst}</b><span>restants</span></p></div>${nv?`<p class="cu-s">${nv} vidéo${nv>1?"s":""} non regardée${nv>1?"s":""}</p>`:""}
  <div class="cu-bar" role="img" aria-label="${pc} % du programme vu"><i style="width:${pc}%"></i></div><p class="cu-s">${pc} % du programme vu · temps passé : ${dur(tps)}</p>${blocSituation(sit)}
  ${L.length-ok.length?`<p><button type="button" class="cu-gh" data-cu="passes" style="width:100%">Voir ce que j’ai laissé de côté (${L.length-ok.length})</button></p>`:""}
  ${bilan(N)}
  ${plus.length&&(rst||r.min<15)?`<h3>Pour approfondir</h3>${plus.map(ligne).join("")}`:""}
  ${rst?"":r.min>=15?`<section class="cu-loin"><h3>Pour aller plus loin</h3><p class="cu-s">En option, hors durée du programme.</p>${stZone("fin",{m:r.min,n:oaNoms(prog)})}${oaCuFin(r.min,prog)}${plus.slice(0,1).map(ligne).join("")}</section>`:oaCuFin(r.min,prog)}${boutonExtension()}<p style="text-align:center;margin-top:22px"><b>Reviens demain matin.</b><br><span class="cu-s">La NBA ne dort jamais. Toi, si.</span></p></div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="revoir">↺ Tout revoir</button><button type="button" class="cu-cta" data-cu="close">Retour à l’accueil</button></div>`}
let last="";
function render(){const p_=R();if(p_&&screen=="play"&&!p_.moitie&&p_.ids.filter(i=>p_.done[i]).length*2>=p_.ids.length){p_.moitie=1;save();cuPing("moitie")}
  const zr=screen!="setup"&&R()&&R().ratt?R().ratt:screen=="setup"&&multi()?nuits(per()):null;SZCU=zr&&zr[0]||"";const sc=box.querySelector(".cu-sc"),y=sc?sc.scrollTop:0,k=screen+(R()?R().idx:"");
  box.classList.toggle("cu-anim",k!=last);box.innerHTML=({setup,plan,play,end,maj,show:showEcran})[screen]();if(k==last){const n=box.querySelector(".cu-sc");if(n)n.scrollTop=y}last=k}

const stop=()=>{};
function retour(on){let z=$("cuRetour");if(on===false){if(z)z.remove();return}if(z||!R())return;
  z=document.createElement("div");z.id="cuRetour";z.innerHTML=`<button type="button" data-cu="retour">← Revenir à My Catch Up</button><button type="button" data-cu="sansretour" aria-label="Masquer ce bouton">✕</button>`;document.body.append(z)}
const unfinished=()=>{const r=R();return!!(r&&r.night&&night()&&nDays(night(),r.night)<=1&&r.ids.some(id=>!r.done[id]))};
/* ---- Reprise après une actualisation ---- */
const tous=C=>[C.perfs,C.scout,...C.mods,...C.news,...C.match,...C.video,...C.grands].filter(Boolean);
const majeur=x=>imm()&&x.type!="news"?false:x.type=="news"?MAJEUR.test(x.o._t+" "+x.o._r)||EXCEPT.test(x.o._t+" "+x.o._r):x.type=="match"||x.type=="video"?x.pts>=45||x.x.niveau>=5:false;
const jamaisVu=x=>evolue(x)||!R().done[x.id]&&!connuCu(x,R().min);
/* ce qui est apparu depuis la préparation du programme et qui mérite d'y entrer */
function nouveautes(){const r=R(),C=candidats(r.min),connus=new Set(r.connus||[]),nuit=r.night!=night();
  if(r.ratt)return tardifs(r);
  if(!r.connus&&!nuit)return[];
  const neuf=x=>!connus.has(x.id)||evolue(x);
  const L=C.news.filter(n=>neuf(n)&&jamaisVu(n)&&(n.score>=SEUIL[r.min]||majeur(n)));
  const M=C.match.filter(y=>neuf(y)&&jamaisVu(y)&&(imm()||y.x.niveau>=3||y.fav));
  const G=C.grands.filter(g=>neuf(g)&&jamaisVu(g)&&r.min>=15);
  const sc=C.scout&&neuf(C.scout)&&!r.done[C.scout.id]&&r.min>=5?[C.scout]:[];
  return[...M,...L].sort((a,b)=>majeur(b)-majeur(a)||b.score-a.score).concat(sc,G)}
/* période de plusieurs nuits : un essentiel arrivé après la préparation, ou un contenu consulté puis actualisé */
const dedansRun=(r,e)=>Object.values(r.compo||{}).some(c=>c[1].includes(e.type=="match"?e.x.k:e.id));
function tardifs(r){if(!INT||!r.ess)return[];const su=new Set(r.ess),ids=new Set(r.ids),Q=bassin(r.min,r.ratt,true),P=new Map([...Q.M,...Q.A].map(x=>[x.id,x]));
  const neufs_=essentiels(r.ratt).filter(e=>!su.has(e.id)&&!ids.has(e.id)&&!ids.has("v-"+(e.x&&e.x.k))&&!dedansRun(r,e)&&!couvert(e)).map(e=>P.get(e.id)).filter(Boolean);
  const maj_=r.ids.filter(id=>r.done[id]=="ok").map(id=>P.get(id)).filter(x=>x&&evolue(x));
  return neufs_.concat(maj_)}
function actualiserPeriode(){const r=R(),N=nouveautes();if(!N.length)return resume();prog=retrouve(r);
  const ajout=N.filter(x=>!r.ids.includes(x.id)).map(x=>Object.assign({},x,{chap:"neuf",role:"indispensable",just:"arrivé après la préparation",grp:chapNom("neuf")}));N.forEach(x=>delete r.done[x.id]);
  let k=prog.findIndex(x=>!r.done[x.id]);if(k<0)k=prog.length;prog.splice(k,0,...ajout);
  Object.assign(r,empreinteProg(prog));r.ess=essentiels(r.ratt).map(e=>e.id);r.idx=Math.max(0,prog.findIndex(x=>!r.done[x.id]));
  note=ajout.length?ajout.length+(ajout.length>1?" nouveautés ajoutées":" nouveauté ajoutée")+" à ton programme.":"";screen="plan";cuPing("actualise")}
/* les nouveautés qui tiennent dans le temps choisi : le nombre et la durée annoncés sont ceux du programme */
function choisir(nouv,F,m,base,total,max){const budget=mnt(m)*60;let n=0;
  for(const x of nouv){if(n>=max)break;if(base.some(y=>y.id==x.id||y.type=="news"&&x.type=="news"&&doublon(y,x)))continue;if(total+x.sec>budget*1.03)continue;
    base.push(x);total+=x.sec;n++}
  return total}
const rattrapable=()=>{const L=[],C=nouveautes();if(C.length)choisir(C,{},R().min,L,0,12);return L};
/* nouveau programme : les contenus consultés restent, les nouveautés importantes passent devant, le temps restant est recalculé */
function actualiser(complement){if(R().ratt)return actualiserPeriode();const r=R(),m=r.min,nouv=nouveautes(),memeNuit=r.night==night();
  /* une autre nuit : une nouvelle émission, pas un programme rafistolé */
  if(!memeNuit){S.min=m;S.per="nuit";nouveau();note="";screen=prog.length?"plan":"setup";cuPing("actualise");return}
  /* un contenu consulté puis actualisé redevient à voir */
  nouv.filter(evolue).forEach(x=>delete r.done[x.id]);
  const avant=retrouve(r),faits=avant.filter(x=>r.done[x.id]),fait=x=>r.done[x.id]=="ok",consomme=complement?0:sum(avant.filter(fait)),base=[{id:"-deja",type:"jalon",sec:consomme}];
  choisir(nouv,{},m,base,consomme,complement?12:m==2?2:m==5?4:6);
  const ajout=base.slice(1).map(x=>Object.assign({},x,{chap:"neuf",role:"utile",just:"arrivé après la préparation",grp:chapNom("neuf")})),dejaLa=x=>ajout.some(y=>y.id==x.id);
  /* ce qui restait à voir garde son ordre ; si le temps manque, le facultatif part en premier */
  let reste=complement?[]:avant.filter(x=>!r.done[x.id]&&!dejaLa(x));
  for(const role of RANG_ROLE.slice(1).reverse())while(consomme+sum(ajout)+sum(reste)>mnt(m)*60&&reste.some(x=>x.role==role)){const k=reste.map(x=>x.role).lastIndexOf(role);reste=reste.filter((x,n)=>n!=k)}
  const vus=complement?faits.map(x=>Object.assign({},x,{grp:DEJA})):faits;prog=complement?ajout.concat(vus):vus.concat(ajout,reste);
  const done=Object.fromEntries(faits.map(x=>[x.id,r.done[x.id]])),deja=complement?faits.map(x=>x.id):(r.deja||[]).filter(id=>done[id]);
  S.run=Object.assign({per:"nuit",ess:essentiels([night()]).map(e=>e.id),night:night(),min:m,deja,done,idx:0,t:r.t,connus:tous(candidats(m)).map(x=>x.id)},empreinteProg(prog));
  S.min=m;S.used=true;const k=prog.findIndex(x=>!done[x.id]);S.run.idx=Math.max(0,k);
  note=k<0?"Ton temps est écoulé : choisis un format plus long pour voir les nouveautés.":"";
  screen=prog.length?"plan":"setup";cuPing("actualise")}
function maj(){const N=nouveautes(),reste=R().ids.filter(id=>!R().done[id]).length;
  return top()+`<div class="cu-sc"><h2 style="font-size:34px">De nouvelles informations sont disponibles</h2><p><b>Actualiser mon programme ?</b></p><p class="cu-s">Tes contenus déjà consultés sont conservés. ${N.length} nouveauté${N.length>1?"s":""} · ${reste} contenu${reste>1?"s":""} restant${reste>1?"s":""} dans ton programme actuel.</p>
  ${N.slice(0,5).map(x=>{const [ic,t,u]=line(x);return`<div class="cu-row" style="--a:${tint(x)}"><span class="cu-ic">${ic}</span><span><b>${esc(t)}</b><span class="cu-s">${esc(u)}</span></span></div>`}).join("")}</div>
  <div class="cu-ft"><button type="button" class="cu-gh" data-cu="garder">Reprendre tel quel</button><button type="button" class="cu-cta" data-cu="actualiser">Actualiser</button></div>`}
/* le programme de 15 minutes contient-il un résumé vidéo ? Une vidéo d'un match non retenu ne compte pas. */
function voirVideos(){const N=nuitsVoulues(),av=REVOIR;REVOIR=true;try{VDISPO=N.length?conducteur(15,N).some(i=>i.type=="video"):null}finally{REVOIR=av}}
async function open(how){stPrep();
  if(!items.length||!night())return;
  if(how!="retour"&&attente()){cuAccueil();return}
  await loadINT();AR=await loadARC()||[];await ensureRec();await Promise.race([Promise.all([ensureFeu(),dpTout()]),new Promise(r=>setTimeout(r,3000))]);note="";visit();cuPing("ouvert");
  voirVideos();
  retour(false);const first=box.hidden;box.hidden=false;document.body.style.overflow="hidden";
  if(first)try{history.pushState({cu:1},"")}catch(e){}
  if(how=="complement"){actualiser(true);save();render()}else if(how=="quick")start();else if(how=="resume"){if(nouveautes().length){screen="maj";render()}else resume()}else if(how=="revoir"){revoir();save();render()}else if(how=="retour"&&R())resume();else{screen="setup";render()}}
/* jusqu'à la prochaine nuit, rien de consulté ne disparaît : « deja » reste listé, hors temps et hors compte */
const estDeja=id=>!!R()&&(R().deja||[]).includes(id);
const neufs=()=>{const L=prog.filter(i=>!estDeja(i.id));return L.length?L:prog};
/* les contenus d'un programme enregistré, retrouvés par leur identifiant ; les cartes groupées sont refaites avec leur contenu d'origine */
function objets(r){const avant_=REVOIR;REVOIR=true;try{const N=periodeRun(r),m=r.min,seul=!r.ratt,C=candidats(m),P={},Q=seul||!INT?null:bassin(m,N,true),met=x=>{if(x)P[x.id]=P[x.id]||x};
  if(Q)Q.A.concat(Q.M.map(y=>enrichi(y,m)),Q.V.map(y=>enrichi(y,m)),modules(m,N),carteScout(N)||[]).forEach(met);
  else C.news.concat(C.match.map(y=>enrichi(y,m)),C.video.map(y=>enrichi(y,m)),C.mods,C.scout||[]).forEach(met);
  C.chiffres.forEach(met);const hors=new Set(nomsModules((Q?modules(m,N):C.mods).filter(i=>["mvp","spotlight","anomaly"].includes(i.mod)&&(m>2||i.mod!="mvp"))));(Q?modules(m,N):C.mods).forEach(i=>{if(i.mod=="anomaly")hors.add(i.d.n)});
  met(cartePerfs(m,N,seul?C:null,hors,nbPerfs(m)));{const av=carteAvenir(m,N),ca=m==5&&(r.ids||[]).some(i=>i.startsWith("mod-call-"))&&(Q?modules(m,N):C.mods).find(i=>i.mod=="call");met(ca?sansAppel(av,ca):av)}
  const article=id=>{if(P[id]&&P[id].o)return P[id];const o=items.find(x=>x.id==id)||/^stat-/.test(id)&&faitsStats(N).find(x=>x.id==id);return o?estStat(o)?{id,type:"news",o,fav:false,cat:"Statistiques",raison:"Établi par les chiffres",sec:lectureActu(o,m)}:isGrand(o)?{id,type:"grand",o,fav:false,sec:mins(o)*60,why:GENRES[o.genre]||"Grand format"}:info(o,m,{jour:night(),P:{},fav:(o.equipes||[]).some(favT)||(o.joueurs||[]).some(favP)}):null},
    match=k=>{if(P["m-"+k])return P["m-"+k];const d=nuitK(k),x=((INT&&INT.nuits&&INT.nuits[d])||[]).find(x=>x.k==k);return x?enrichi({id:"m-"+k,type:"match",x,nuit:d,top:"",fav:[x.ext,x.dom].some(favT),sec:ECRAN.match},m):null};
  for(const id of r.ids||[]){const c=(r.compo||{})[id];
    if(c&&c[0]=="journal"){const L=c[1].map(article).filter(Boolean);if(L.length)P[id]={id,type:"journal",nuit:c[2],L,court:c[3]==1,compo:L.map(x=>x.id),sec:0}}
    else if(c&&c[0]=="recapm"){const M=c[1].map(match).filter(Boolean);if(M.length)P[id]={id,type:"recapm",nuit:c[2],M,autres:c[3]==2,compo:M.map(y=>y.x.k),sec:0}}
    else if(c&&c[0]=="perfs"){const V_=imm()?[]:vedettes(N,40),L=c[1].map(n=>V_.find(y=>y.n==n)).filter(Boolean);if(L.length)P[id]={id,type:"perfs",per:N.length>1,L,compo:L.map(y=>y.n),sec:0}}
    else if(c&&P[id]&&P[id].mod=="ripple")P[id]=CUM.rippleSans(P[id],favT,null,c[1])||P[id];
    else if(c&&P[id])P[id]=Object.assign({},P[id],{d:P[id].d.filter(e=>c[1].includes(e.aid)),compo:c[1]});
    else if(!P[id]){const p=/^pick-(.+)$/.exec(id),g=/^m-(.+)$/.exec(id),x=p?{id,type:"pick",jour:p[1],sec:ECRAN.pick}:g?match(g[1]):article(id);if(x)P[id]=x}}
  return{P,C}}finally{REVOIR=avant_}}
/* le programme tel qu'il a été préparé : mêmes cartes, même ordre, mêmes durées, mêmes chapitres */
const retrouve=r=>{const{P}=objets(r);return r.ids.map(id=>{const x=P[id];if(!x)return null;const p=(r.plan||{})[id]||[];return Object.assign({},x,{sec:(r.secs||{})[id]||x.sec,chap:p[0]||"",role:p[1]||"",just:p[2]||"",chapN:p[3]||"",prof:p[4]||0,recits:p[5]||null,grp:(r.deja||[]).includes(id)?DEJA:p[3]||(p[0]?chapNom(p[0],r.min):"")})}).filter(Boolean)};
/* tout revoir : le programme complet de la période et du format choisis, comme si rien n'avait été vu.
   L'historique n'est pas effacé : ce qui a déjà été consulté reste signalé « déjà vu ». */
function revoir(){const N=multi()?nuits(per()):null;REVOIR=true;let connus;try{prog=build();connus=tous(candidats(S.min)).map(x=>x.id)}finally{REVOIR=false}
  if(!prog.length){note=RIEN;screen="setup";return}
  S.used=true;noterProposes();S.run=Object.assign({revoir:true,ratt:N||undefined,per:per(),night:night(),min:S.min,deja:[],done:{},idx:0,t:0,connus},empreinteProg(prog),{ess:essentiels(N||[night()]).map(e=>e.id)});
  note="";cuPing("revoir");lancer()}
const consulte=()=>!!R()&&Object.keys(R().done).length>0;
const DEJA="Déjà vu";
function nouveau(){const old=R()&&R().night==night()?R():null,avant=old?retrouve(old).filter(x=>old.done[x.id]):[];
  let N=multi()?nuits(per()):null;prog=build();
  let deja=avant.filter(x=>!prog.some(y=>y.id==x.id));
  /* plus rien de neuf (brief, flash et performances mis à part) : la nuit reste à revoir */
  if(!prog.some(i=>!["perfs","radar","avenir","pick","scout"].includes(i.type)&&!(i.type=="mod"&&["mystery","iq","call"].includes(i.mod)))){REVOIR=true;try{const tout=build();deja=tout.concat(deja.filter(x=>!tout.some(y=>y.id==x.id)))}finally{REVOIR=false}prog=[]}
  deja=deja.map(x=>Object.assign({},x,{grp:DEJA}));prog=prog.concat(deja);S.used=true;
  S.run=Object.assign({ratt:N||undefined,per:per(),night:night(),min:S.min,deja:deja.map(i=>i.id),done:Object.fromEntries(deja.map(x=>[x.id,old&&old.done[x.id]||"ok"])),idx:0,t:0,connus:tous(candidats(S.min)).map(x=>x.id),ess:essentiels(N||[night()]).map(e=>e.id)},empreinteProg(prog));noterProposes()}
const toutVu=()=>prog.length&&prog.every(i=>R().done[i.id]);
const REVU="Tu as tout vu pour l’instant : la nuit reste à revoir jusqu’à la prochaine mise à jour.";
function lancer(){stPrep();cuPing("demarre");cuPing("duree-"+R().min);screen="play"}
const RIEN="Rien à afficher pour l’instant. Les nouveautés apparaîtront ici dès leur arrivée.";
function start(){nouveau();if(!prog.length){note=RIEN;screen="setup";return render()}if(toutVu()){note=REVU;screen="plan"}else lancer();save();render()}
/* reprise : exactement les mêmes contenus, dans le même ordre */
function resume(){S.min=R().min;
  /* programme d'une nuit précédente repris « tel quel » : ce qui n'existe plus n'est pas inventé, il sort de la liste */
  /* un article retiré depuis le programme est annoncé, jamais compté comme consulté */
  const otes=R().ids.filter(id=>!/^([mvs]-|radar-|avenir-|brief$|perfs$|flash$|pick-|mod-|scout-|jr-|mm-|stat-)/.test(id)&&!items.some(o=>o.id==id)).length+Object.values(R().compo||{}).filter(c=>c[0]=="journal").flatMap(c=>c[1]).filter(id=>!/^stat-/.test(id)&&!items.some(o=>o.id==id)).length;
  if(otes)note=otes+(otes>1?" contenus de ton programme ont été retirés ou corrigés : ils en sortent.":" contenu de ton programme a été retiré ou corrigé : il en sort.");
  const cur=R().ids[R().idx];prog=retrouve(R()).filter(x=>!(x.type=="video"&&VBAD[x.rc.youtubeId]));if(!prog.length)nouveau();else Object.assign(R(),empreinteProg(prog));
  let k=prog.findIndex(x=>x.id==cur&&!R().done[x.id]);if(k<0)k=prog.findIndex(x=>!R().done[x.id]);R().idx=Math.max(0,k);screen=k<0?"end":"play";save();render()}
setInterval(()=>{if(!box.hidden&&screen=="play"&&!document.hidden&&R()){R().t=(R().t||0)+1;if(R().t%10==0)save()}},1000);
function hideCu(){stop();SZCU="";if(screen=="play"&&R()){const i=prog[R().idx];if(i)cuPing("abandon-"+i.type)}box.hidden=true;box.innerHTML="";document.body.style.overflow="";cuAccueil()}
const close=()=>{if(history.state&&history.state.cu)history.back();else hideCu()};
window.cuFermer=()=>{if(box.hidden)return false;hideCu();return true};
function fin(r){screen="end";rattrape(r);save();const vus=prog.filter(x=>r.done[x.id]=="ok").length;cuPing("termine");if(vus==prog.length)cuPing("complet");else if(vus>=.75*prog.length)cuPing("essentiel")}
/* toutes les cartes masquées passées d'un geste : elles restent « masquées », rien n'est compté comme lu */
function sauterVoiles(){const r=R();voiles().forEach(x=>r.done[x.id]="mq");note="";let n=prog.findIndex((x,k)=>k>r.idx&&!r.done[x.id]);if(n<0)n=prog.findIndex(x=>!r.done[x.id]);if(n<0)fin(r);else r.idx=n}
function move(voulu){const r=R(),it=prog[r.idx],id=it.id,st=etatApres(it,voulu);if(st=="ok"||r.done[id]!="ok")r.done[id]=st;stop();note="";if(!estDeja(id)||st=="ok")retient(it,r.done[id],r.min);
  if(st=="ok"){[id,...(it.type=="journal"?it.compo:[])].forEach(k=>S.seen[k]=S.seen[k]||night());for(const k in S.seen)if(nDays(night(),S.seen[k])>10)delete S.seen[k]}else if(st=="skip")cuPing("passe-"+it.type);
  let n=prog.findIndex((x,k)=>k>r.idx&&!r.done[x.id]);if(n<0)n=prog.findIndex(x=>!r.done[x.id]);if(n<0)fin(r);else r.idx=n}
addEventListener("popstate",e=>{if(!box.hidden&&!(e.state&&(e.state.cu||e.state.rd)))hideCu()});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!box.hidden&&$("rd").hidden&&$("fmd").hidden)close()});
box.addEventListener("change",e=>{if(e.target.id=="cuTeam"&&e.target.value){monToggle("teams",e.target.value);render()}});
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-cu]");if(!b)return;const a=b.dataset.cu,v=b.dataset.v;
  if(a=="open"){const p=e.target.closest("[data-min]");if(p){S.min=+p.dataset.min;save()}return open()}
  if(a=="per"&&box.hidden){S.per=v;save();cuAccueil();const n=document.querySelector(`.mcu [data-cu="per"][data-v="${v}"]`);if(n)n.focus({preventScroll:true});return}
  if(a=="per"){S.per=v;note=""}
  if(a=="pick"){S.min=+b.dataset.min;save();cuAccueil();if(!FEUok||!DPD)Promise.all([ensureFeu(),dpTout()]).then(()=>{if(PRET&&box.hidden){const f=document.activeElement&&document.activeElement.closest&&document.activeElement.closest(".mcu [data-min]");cuAccueil();if(f){const n=document.querySelector(`.mcu [data-min="${S.min}"]`);if(n)n.focus({preventScroll:true})}}}).catch(()=>{});const n=document.querySelector(`.mcu [data-min="${S.min}"]`);if(n)n.focus({preventScroll:true});return}
  if(a=="quick"||a=="resume"||a=="complement"||a=="revoir"&&box.hidden)return open(a);
  if(a=="close")return close();
  if(a=="retour")return open(a);
  if(a=="sansretour")return retour(false);
  if(a=="equipe"){hideCu();try{history.replaceState(null,"")}catch(x){}prevView="home";curTeam=v;teamPick=false;go("team");scrollTo(0,0);retour();return}
  if(a=="fiche"){hideCu();try{history.replaceState(null,"")}catch(x){}prevView="home";curPlayer=v;FJ={onglet:"actu",cat:"",n:v};go("player");scrollTo(0,0);retour();return}
  if(a=="scout"){hideCu();try{history.replaceState(null,"")}catch(x){}scOuvrir(v);retour();return}
  if(a=="dpick"){hideCu();try{history.replaceState(null,"")}catch(x){}go("daily");scAller("choisir");retour();return}
  if(a=="mon"){const enCours=screen=="play";hideCu();try{history.replaceState(null,"")}catch(x){}go("mon");if(enCours)retour();return}
  if(a=="read")return openRd(v);
  /* le lien YouTube s'ouvre : on redessine juste après, sans gêner l'ouverture */
  if(a=="yt"){shown.add("v"+v);setTimeout(()=>{if(!box.hidden)render()},60);return}
  if(a=="garde"){garder(v);render();return}
  if(a=="spoil")$("nsp").click();
  else if(a=="actualiser")actualiser();else if(a=="revoir")revoir();
  else if(a=="passes"){const k=prog.findIndex(i=>R().done[i.id]!="ok");if(k>=0){prog.forEach(i=>{if(R().done[i.id]&&R().done[i.id]!="ok")delete R().done[i.id]});R().idx=k;screen="play"}}
  else if(a=="garder"){R().connus=tous(candidats(R().min)).map(x=>x.id);resume();return}
  else if(a=="min")S.min=+v;else if(a=="boost")S.boost=!S.boost;else if(a=="essentiels")completerEssentiel();else if(a=="extension")etendre();else if(a=="unteam")monToggle("teams",v);
  else if(a=="go"){nouveau();if(prog.length){note=toutVu()?REVU:"";screen="plan"}else{note=RIEN;screen="setup"}}
  else if(a=="setup")screen="setup";else if(a=="start"){if(Object.keys(R().done).length)screen="play";else lancer()}else if(a=="plan"){stop();screen="plan"}
  else if(a=="jump"){stop();R().idx=+b.dataset.k;screen="play"}
  else if(a=="reveal"){shown.add(v);rerender();renderGames()}else if(a=="video")shown.add("v"+v);
  else if(a=="devoile")voiles().forEach(x=>shown.add(x.id));else if(a=="sautevoiles"){sauterVoiles();showtime()}
  else if(a=="next"){move("ok");showtime()}else if(a=="skip"){move("skip");showtime()}else if(a=="prev"){stop();R().idx--}else if(a=="showfin")screen=prog.every(i=>R().done[i.id])?"end":"play";
  save();render()});
/* une seule fois par programme, vers le milieu, et seulement s'il y a une vidéo à montrer */
function showtime(){if(R()&&!R().shw&&screen=="end"&&R().min>=15&&sur(()=>stTop())){R().shw=1;screen="show";return} /* programme fini sans l'avoir croisé : le Top 10 passe avant le bilan */
  if(screen!="play"||R().shw||R().idx<Math.floor(prog.length/2)||prog[R().idx-1]&&chapDe(prog[R().idx-1])==chapDe(prog[R().idx])&&R().idx<Math.floor(prog.length*.8)||!stSelection(R().min,[]).length)return;R().shw=1;screen="show";cuPing("showtime-ecran")}
const showEcran=()=>`${top("")}<div class="cu-sc">${stEcran(R().min,[...new Set(prog.flatMap(i=>(i.o&&i.o.joueurs)||[]))])}</div><div class="cu-ft"><button type="button" class="cu-cta" data-cu="showfin">Continuer</button></div>`;
/* une main : glisser vers la gauche = suivant, vers la droite = précédent */
let tx=0,ty=0;
box.addEventListener("touchstart",e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
box.addEventListener("touchend",e=>{if(screen!="play"||e.target.closest("iframe,.cu-ft,.cu-top,select"))return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
  if(Math.abs(dx)<80||Math.abs(dy)>50||tx<30||tx>innerWidth-30)return;if(dx<0)move("ok");else if(R().idx){stop();R().idx--}else return;save();render()},{passive:true});
/* après un rechargement, l'entrée d'historique de l'ancien écran ne doit pas bloquer « retour » */
if(history.state&&history.state.cu)try{history.replaceState(null,"")}catch(e){}
/* le format choisi est un maximum : quand la matière manque, l'accueil le dit avant le lancement */
/* jamais d'estimation avant les feuilles de match et les fiches : sans elles, plusieurs cartes manquent au calcul */
const reel=()=>{if(!PRET||!FEUok||!DPD)return"";const L=sur(build)||[],t=sum(L);return L.length&&t<mnt(S.min)*60*(S.min==2?.6:.9)?`<span class="mcu-neuf">≈ ${dur(t)} de contenu réel pour l’instant</span>`:""};
let PRET=false;
/* la Safe Zone suit la période choisie, partout : tant que les infos ne sont pas là, on garde la dernière connue */
function szPeriode(){if(!night()||!INT)return;/* seules les nuits pas encore rattrapées : une fois le programme terminé, la protection habituelle reprend */
  const v=multi()?nuits(per()).find(k=>!S.vue||k>S.vue)||"":"";
  const note=$("szCu");if(note){note.hidden=!v;note.textContent=v?"My Catch Up : « "+PERIODES[per()]+" » est choisi, les résultats depuis la nuit du "+quand(v)+" restent aussi protégés.":""}
  if(v==SZPER)return;SZPER=v;try{localStorage.setItem("nba:szper",v)}catch(e){}if(nsOn())setTimeout(()=>sur(rerender))}
window.catchUpBanner=()=>{suivi();sur(szPeriode);
  const L=((J.scores||{}).matchs)||[],teams=L.slice(0,3).flatMap(m=>[m.ext,m.dom]),n=night();
  const short={2:"Express",5:"Essentiel",15:PRET?(sur(voirVideos),modeNom(15)):"Highlights",25:"Immersion"};
  const e=matinee(),r=R(),meme=!r||!r.per||r.per==per(),fini=!!(r&&n&&r.night===n&&meme&&r.min==S.min&&r.ids.every(id=>r.done[id])),R2=fini&&!absent()?sur(rattrapable)||[]:[],plus=R2.length,duree=Math.max(1,Math.round(sum(R2)/60));
  const titreE=e&&(e.etat=="sans"?ETATS.sans[1]:e.etat=="retard"?ETATS.retard[1]+" · Dernières données fiables disponibles":ETATS[e.etat][1]+" · "+resultats(e));
  const detail=e&&[n?(e.d&&e.d!=n?nuitCourte(n).replace("Nuit du","Dernière nuit :"):nuitCourte(n)):"",heureMaj(e.maj),e.etat!="retard"&&e.prov?e.prov+" provisoire"+(e.prov>1?"s":""):"",e.etat!="retard"&&e.feuilles>0?e.feuilles+" feuille"+(e.feuilles>1?"s":"")+" à venir":"",e.reportes?e.reportes+" reporté"+(e.reportes>1?"s":""):""].filter(Boolean).join(" · ");
  /* à jour : seulement si la nuit est complète (Morning Ready) */
  if(fini&&box.hidden)prog=retrouve(r);
  const sit=fini&&INT?situation(periodeRun(r)):null,reste=sit?sit.non.length:0,ajour=fini&&!plus&&!absent()&&!reste,sur_=(!e||e.etat=="prete"||e.etat=="sans")&&!(fini&&(attendues(periodeRun(r)).length||enPreparation())),
    vu=!!(r&&n&&r.night===n&&r.ids.length&&r.ids.every(id=>r.done[id]))&&!plus&&!absent()&&sur_&&(!e||e.etat!="sans")&&(r.min==S.min||!(sur(rattrapable)||[]).length)&&!!sit&&sit.ajour;
  if(attente())return`<div class="mcu"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="26"/><path d="M4 100H196"/></svg>
  <span class="k"><span>My Catch <i>Up</i></span><small class="mr mr-actu">En préparation</small></span>
  <span class="h">Ta nuit NBA,<em>à ton rythme.</em></span>
  <span class="n"><span class="mr-t" role="status"><b>Ta nuit arrive, complète, vers 9 h</b><small>${esc(nuitCourte(n))} · résultats, infos et vérifications en cours</small></span></span>
  <button type="button" class="mcu-go" disabled><i>▶</i>Bientôt prête</button></div>`;
  return`<div class="mcu"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="26"/><path d="M4 100H196"/></svg>
  <span class="k"><span>My Catch <i>Up</i></span>${e?`<small class="mr mr-${vu?"vu":e.etat}">${vu?"Déjà vu":ETATS[e.etat][0]}</small>`:n?`<small>${esc(nightLabel(n))}</small>`:""}</span>
  <span class="h">Ta nuit NBA,<em>à ton rythme.</em></span>
  ${e?`<span class="n">${teams.length?`<span>${teams.map(t=>ecu(t,30)).join("")}</span>`:""}<span class="mr-t" role="status"><b>${esc(vu?"Tu as déjà vu ta nuit · "+resultats(e):titreE)}</b><small>${esc(detail)}</small></span></span>`:L.length?`<span class="n"><span>${teams.map(t=>ecu(t,30)).join("")}</span>${L.length} match${L.length>1?"s":""}</span>`:""}
  ${absent()?`<span class="mcu-abs"><b>${resumeAbs().txt}</b>${resumeAbs().k?`<small>${resumeAbs().k} info${resumeAbs().k>1?"s":""} sur tes joueurs et équipes</small>`:""}</span>`:""}
  <span class="q">Tu as combien de temps ?<details class="mcu-menu"${document.querySelector("#stw .mcu-menu[open]")?" open":""}><summary class="mcu-sum" aria-label="Période et réglages">${PERIODES[per()]||"Réglages"} ▾</summary><span class="mcu-pop">${n?choixPeriode("mcu-per"):""}<button type="button" class="mcu-perso" data-cu="open" aria-label="Personnaliser : favoris et spoilers">⚙ Réglages</button></span></details></span>
  <span class="m">${[2,5,15,25].map(k=>`<button type="button" data-cu="pick" data-min="${k}"${S.min==k?' class="on" aria-pressed="true"':' aria-pressed="false"'}><b>${mnt(k)}<u>min</u></b><small>${short[k]}</small></button>`).join("")}</span>`+
  (plus?`<span class="mcu-neuf">${plus} nouveauté${plus>1?"s":""} depuis ton dernier passage</span><button type="button" class="mcu-go" data-cu="complement"><i>▶</i>Rattraper les nouveautés · ${duree} min</button>`:ajour?`<span class="mcu-neuf mcu-ok">${sit&&sit.code=="vide"?"✓ Programme terminé · aucun incontournable identifié pour l’instant":sur_?"✓ Tu es à jour":"✓ Programme terminé · la nuit n’est pas encore complète"}</span><button type="button" class="mcu-go" data-cu="revoir"><i>▶</i>${vu?"Revoir ma nuit":"Revoir mon programme"} depuis le début</button><button type="button" class="mcu-sec" data-cu="resume">Voir mon bilan</button>`:fini&&reste?`<span class="mcu-neuf">${sit.code=="protege"?`Programme terminé · ${reste} incontournable${reste>1?"s":""} protégé${reste>1?"s":""} par ta Safe Zone`:`${reste} incontournable${reste>1?"s":""} encore à voir`}</span><button type="button" class="mcu-go" data-cu="resume"><i>▶</i>Voir mon bilan</button>`:unfinished()&&R().min==S.min&&(!R().per||R().per==per())&&(per()!="nuit"||R().night==n)?`<button type="button" class="mcu-go" data-cu="resume"><i>▶</i>Reprendre mon programme${R().night!=n?" du "+esc(quand(R().night)):""}</button>`:reel()+`<button type="button" class="mcu-go" data-cu="quick"><i>▶</i>Lancer mes ${mnt(S.min)} min</button>`)+(!ajour&&r&&r.night===n&&Object.keys(r.done).length?`<button type="button" class="mcu-sec" data-cu="revoir">↺ Tout revoir depuis le début</button>`:"")+`</div>`};
/* pour js/modules.js : retrouver une carte du programme et redessiner après un vote ou une réponse */
window.cuCarte=id=>prog.find(x=>x.id==id);window.cuRedessine=()=>{if(!box.hidden)render()};
/* historique effacé : les favoris et le format choisi restent */
window.cuOublie=()=>{try{localStorage.removeItem("nba:modules")}catch(e){}S.seen={};S.modVus={};S.run=null;S.per="";S.vue="";S.used=false;RV.clear();save()};
visit();cuAccueil();
/* préchargement au calme : le programme s'ouvre sans attendre */
setTimeout(async()=>{try{const[,a]=await Promise.all([loadINT(),loadARC(),ensureRec()]);AR=a||AR;PRET=true;sur(szPeriode);cuAccueil();if(S.used){await Promise.all([ensureFeu(),dpTout()]);cuAccueil()}}catch(e){}},2500);
})();
