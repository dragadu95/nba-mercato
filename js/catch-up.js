/* Pick & Scroll · My Catch Up (et mesure d'audience sans cookie) */
/* ---- My Catch Up ---- */
(function(){
const KEY="nba:catchup",box=$("cu"),VID=180; /* résumé : 3 min tant que la durée réelle n'est pas connue, pour que le programme ne repose pas sur une vidéo */
const MODES={2:["Express","L’incontournable"],5:["L’essentiel","Actus, matchs, performances"],15:["Highlights","L’essentiel, les matchs et les résumés disponibles"],30:["Immersion","Dossiers, mercato, stats"]};
let S={min:5,boost:true,used:false,run:null,seen:{},stats:{},last:""};
Object.assign(S,lsObj(KEY));
if(!S.seen||typeof S.seen!="object")S.seen={};if(!S.stats||typeof S.stats!="object")S.stats={};if(![2,5,15,30].includes(S.min))S.min=5;
if(S.run&&!(Array.isArray(S.run.ids)&&S.run.done&&typeof S.run.done=="object"))S.run=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let VDISPO=null; /* des résumés vidéo existent-ils pour cette nuit ? (inconnu tant que le programme n'est pas ouvert) */
const modeTxt=k=>k==15&&VDISPO===false?"L’essentiel, les matchs et leurs chiffres":MODES[k][1];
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
    if(n=="termine"&&t0&&prevu){const r=(Date.now()-t0)/6e4/prevu;t0=0;if(r<6)simple("temps-"+prevu+"min-"+(r<.6?"plus-court":r<=1.3?"conforme":"plus-long"))}};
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
  if(v&&v.dernier==t)return;
  if(!v||!v.premier){v={premier:t};cuPing("visite-nouvelle")}else{const n=Math.round((Date.parse(t)-Date.parse(v.premier))/864e5);if(n==1||n==7||n==30)cuPing("site-j"+n)}
  v.dernier=t;try{localStorage.setItem("nba:visite",JSON.stringify(v))}catch(e){}
  cuPing(document.body.classList.contains("nospoil")?"safezone-active":"safezone-coupee");
  if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)cuPing("pwa-ouverte")})();
addEventListener("appinstalled",()=>cuPing("pwa-installee"));
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#nsp,#szPill"))cuPing("safezone-bascule")});
const sec=t=>Math.max(10,Math.round(String(t||"").split(/\s+/).filter(Boolean).length/200*60));
/* Durées annoncées : ce que l'écran affiche, à 200 mots par minute. Aucune durée gonflée ni plafonnée. */
const lectureActu=(o,m)=>{const f=o.fiche||{};return sec([o._t,o._r,m>=5?f.quoi:"",m>=15?f.contexte:"",m>=30?[].concat(f.chiffres||[]).filter(x=>typeof x=="string").slice(0,4).join(" "):"",m>=30?f.analyse:""].join(" "))};
const ECRAN={pick:20,match:12,stats:20,perfs:n=>6+4*n,flash:n=>8+5*n,radar:n=>6+5*n,avenir:n=>5+3*n,scout:n=>8+6*n};
const dur=s=>s<60?s+" s":Math.floor(s/60)+" min"+(s%60?" "+String(s%60).padStart(2,"0"):"");
const nDays=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/864e5);
/* sans spoil : un texte qui annonce un score, un vainqueur ou un bilan reste masqué */
const REC=/\b\d{1,2}-\d{1,2}\b/,leak=t=>spT(t)||REC.test(t||"")||/\b\d+ points\b|victoires?|défaites?|succès|revers\b|s'incline|l'a emporté/i.test(t||""),hide=t=>nsOn()&&leak(t);
const RUB={rumeur:"Rumeur",blessures:"Blessure",mercato:"Mercato",coulisses:"Coulisses",francais:"Français",draft:"Rookies",matchs:"Match"};
const rub=o=>GENRES[isGrand(o)?o.genre:""]||RUB[catsOf(o).filter(c=>c!="grands")[0]]||"Actu";
const titre=o=>o.titre_sr&&nsOn()?o.titre_sr:hide(o.titre)&&!shown.has(o.id)?rub(o)+((o.equipes||[])[0]?" · "+shortT(o.equipes[0]):"")+" (titre masqué)":o.titre;

function matches(){const d=night(),L=((INT&&INT.nuits)||{})[d]||[],G=((J.scores||{}).matchs)||[],P=habits();
  return L.map(x=>{const v=videoFor(x,d),r=v>=0?{youtubeId:vids[v].youtubeId,lecture:true}:recapOf(d,x,AR);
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
const evolution=(a,b)=>{const deg=o=>[].concat(o.rumeur||[]).map(r=>r.degre),mot=(o,re)=>re.test(o._t+" "+o._r);
  return deg(b).includes("officiel")&&!deg(a).includes("officiel")||mot(b,GRAVE)&&!mot(a,GRAVE)};
/* « Dernière nuit » : ce qui est daté d'après la nuit (heure de Paris), ou arrivé sur le site depuis. Rien de la veille ou de l'avant-veille. */
const depuisNuit=(o,d)=>!!d&&(dkey(o.date)>d||String(o.ajouteLe||"").slice(0,10)>d);
/* tout ce qui peut entrer dans un programme de m minutes, avec sa durée de lecture dans ce format */
function candidats(m){
  const d=night(),M=matches(),P=habits();POP={};
  const recent=items.filter(o=>!isGrand(o)&&depuisNuit(o,d));
  recent.forEach(o=>(o.joueurs||[]).forEach(p=>POP[p]=(POP[p]||0)+1));
  const fav=o=>!!S.boost&&((o.equipes||[]).some(t=>MON.teams.includes(t))||(o.joueurs||[]).some(favP));
  const lect=o=>lectureActu(o,m);
  /* les comptes rendus de match font doublon avec les cartes de match, sauf pour un favori */
  /* d'une nuit à l'autre : une histoire déjà suivie n'est pas resservie sous un autre titre */
  const suivis=items.filter(o=>d&&nDays(d,dkey(o.date))<=5&&PG.connu("a:"+o.id,1)).map(o=>({o}));
  const redite=o=>PG.etat("a:"+o.id)!="maj"&&!catsOf(o).includes("officiel")&&suivis.some(v=>v.o.id!=o.id&&dkey(v.o.date)<dkey(o.date)&&!evolution(v.o,o)&&doublon(v,{o}));
  const news=recent.filter(o=>!redite(o)&&(!catsOf(o).includes("matchs")||fav(o)&&!M.some(y=>(o.equipes||[]).includes(y.x.dom)&&(o.equipes||[]).includes(y.x.ext)))).map(o=>{const f=fav(o),c=catsOf(o);
    const n=RECO.noterActu(o,{jour:d,fav:f,P,pop:POP,propose:REVOIR?null:S.seen[o.id]}),x={id:o.id,type:"news",o,fav:f,cat:c.includes("blessures")?"Blessures":c.includes("mercato")?"Mercato":c.includes("francais")?"Français":"Actus",score:n.score,parts:n.parts,theme:n.theme,sec:lect(o)};
    x.raison=RECO.raison(x,f);return x}).sort((a,b)=>b.score-a.score||byDate(a.o,b.o)).filter((c,i,L)=>!EV.has(c.id)||L.findIndex(z=>EV.get(z.id)===EV.get(c.id))==i);
  const match=M.map(y=>Object.assign({},y,{id:"m-"+y.x.k,type:"match",grp:"Les matchs",sec:ECRAN.match}));
  const video=M.filter(y=>y.rc).map(y=>Object.assign({},y,{id:"v-"+y.x.k,type:"video",grp:"Résumés vidéo",sec:VDUR[y.rc.youtubeId]||y.rc.duree||VID}));
  /* sans feuille de match, on retombe sur les meilleurs marqueurs annoncés avec les scores */
  const varies=d&&!imm()?vedettes([d],nbPerfs(m)):[],tops=varies.length?varies:M.filter(y=>y.top).sort((a,b)=>b.fav-a.fav||(imm()?0:b.pts-a.pts)).slice(0,nbPerfs(m)),perfs=tops.length?{id:"perfs",type:"perfs",grp:"Performances",L:tops,sec:ECRAN.perfs(tops.length)}:null;
  const chiffres=M.map(y=>({y,f:FEU[feuilleKey(d,y.x)]})).filter(z=>z.f&&z.f.equipes&&z.f.equipes.length==2).map(z=>Object.assign({},z.y,{id:"s-"+z.y.x.k,type:"stats",f:z.f,grp:"Les chiffres des matchs",sec:ECRAN.stats}));
  const stats=chiffres.slice(0,3); /* « chiffres » garde tous les matchs, pour retrouver ceux déjà consultés */
  const grands=items.filter(o=>isGrand(o)&&depuisNuit(o,d)&&o.genre!="recap").sort(byDate)
    .map(o=>{const h=RECO.habitude(P,RECO.themesDe(o)),x={id:o.id,type:"grand",o,fav:fav(o),grp:"Grands formats",sec:mins(o)*60,score:h.v,theme:h.t};x.raison=RECO.raison(x,x.fav);return x}).sort((a,b)=>b.fav-a.fav||(!!S.seen[a.id])-(!!S.seen[b.id])||b.score-a.score);
  const flash=match.some(y=>!connuCu(y,m))||news.some(y=>!connuCu(y,m))?{id:"flash",type:"flash",grp:"La nuit en bref",M:M.slice(0,3),N:news.filter(n=>(REVOIR||!PG.connuArticle(n.o,1))&&(m>2||n.fav||RECO.incontournable(n))).slice(0,3),total:M.length}:null;if(flash)flash.sec=ECRAN.flash(flash.M.length+flash.N.length);
  const mods=d?modules(m,[d]):[],deja_=nomsModules(mods),Lp=perfs?perfs.L.filter(y=>!deja_.has(y.n)):[];
  /* un joueur déjà à la loupe ou candidat au MVP n'est pas répété dans les performances */
  const perfs2=perfs&&deja_.size?Lp.length>1?Object.assign({},perfs,{L:Lp,sec:ECRAN.perfs(Lp.length)}):null:perfs;
  return{news,match,video,perfs:perfs2,mods,scout:d?carteScout([d]):null,stats,chiffres,grands,flash,P}}
/* les modules (js/modules.js) : sans spoiler total, seuls ceux qui ne révèlent rien sont proposés */
function modules(m,N,tout){const L=window.CUM?sur(()=>CUM.candidats(m,N,favT,tout))||[]:[];return imm()?L.filter(i=>!CUM.sensible(i)):L}
const nomsModules=L=>new Set(L.flatMap(i=>i.mod=="spotlight"?[i.d.n]:i.mod=="mvp"||i.mod=="cinq"?i.d.map(p=>p.n):[]));
const module_=(C,n)=>(C.mods||[]).find(x=>x.mod==n);

/* My Progress : ce qui est déjà connu n'est pas reproposé ; une évolution le rend de nouveau proposable */
const sait=id=>PG.connu(id,1);
function connuCu(x,m){if(!x||REVOIR)return false;
  if(x.type=="mod")return!!(S.modVus||{})[x.id];
  if(x.type=="news")return PG.connuArticle(x.o,m>=30?3:1);
  if(x.type=="grand")return PG.connu("a:"+x.o.id,1);
  if(x.type=="match"){const k=x.x.k;return PG.etat("sc:"+k)!="maj"&&(sait("mc:"+k)||sait("sc:"+k)||sait("fm:"+k))}
  if(x.type=="video")return sait("v:"+x.rc.youtubeId)||sait("vm:"+x.x.k);
  if(x.type=="stats")return sait("fm:"+x.x.k);
  return false}
const evolue=x=>x.o?PG.etat("a:"+x.o.id)=="maj":x.type=="match"?PG.etat("sc:"+x.x.k)=="maj":x.type=="stats"?PG.etat("fm:"+x.x.k)=="maj":false;
/* ce que « Vu, suivant » ou « Passer » apprend au site ; un score resté masqué n'est pas compté comme connu */
/* ce que « suivant » veut vraiment dire : une vidéo non lancée n'est pas regardée, un contenu resté masqué n'est pas lu */
const lancee=i=>shown.has("v"+i.rc.youtubeId);
const masque=i=>{if(!nsOn())return false;if(i.type=="mod")return CUM.sensible(i)&&!shown.has(i.id);
  if(i.o)return!shown.has(i.o.id)&&(szSens(i.o)||i.type=="grand"&&szCorps(i.o));
  if(i.type=="match"||i.type=="stats")return!shown.has(i.x.k);if(i.type=="perfs")return!i.L.some(y=>shown.has(y.x.k));return false};
const etatApres=(i,st)=>st!="ok"?st:i.type=="video"?lancee(i)?"ok":"nv":masque(i)?"mq":"ok";
const ETAT={ok:"✓ vu",skip:"passé",nv:"non regardée",mq:"masqué"};
function retient(i,st,m){if(st=="nv"||st=="mq"&&i.type!="match")return;
  if(i.type=="mod"){cuPing("module-"+i.mod+(st=="ok"?"":"-passe"));const V=S.modVus=S.modVus||{};V[i.id]=1;if(st=="ok"&&window.CUM)CUM.vu(i);const K=Object.keys(V);while(K.length>60)delete V[K.shift()];return}
  const e=st=="skip"?"i":"f",vu=k=>!nsOn()||shown.has(k);
  if(i.o)PG.note("a:"+i.o.id,e,i.type=="grand"||m<15?1:m<30?2:3);
  else if(i.type=="match"){PG.note("mc:"+i.x.k,e,1);if(st=="ok"&&vu(i.x.k))PG.note("sc:"+i.x.k,"f",3)}
  else if(i.type=="video"){PG.note("v:"+i.rc.youtubeId,e,3,null);PG.note("vm:"+i.x.k,e,3,null)}
  else if(i.type=="stats"){if(st!="ok"||vu(i.x.k))PG.note("fm:"+i.x.k,e,3)}}
const SEUIL=RECO.REGLES.seuil,INC=RECO.incontournable;
const pris=(L,x)=>L.some(y=>y.id==x.id);
/* personnalisé : mis en avant par un favori ou une habitude, sans être un fait majeur */
const perso=x=>(x.fav||!!x.theme)&&!INC(x);
/* à partir de 15 minutes, les articles ne prennent que la moitié du temps tant qu'il reste autre chose à montrer */
const article=i=>i.type=="news"||i.type=="grand";
const tropArticles=(L,it,max)=>article(it)&&!it.fav&&!INC(it)&&sum(L.filter(article))+it.sec>max;
function compose(m,C,out){
  const budget=m*60;let total=out.reduce((a,i)=>a+i.sec,0),plafond=m>=15?budget*.5:Infinity;
  const add=it=>{if(!it||pris(out,it)||connuCu(it,m)||total+it.sec>budget*1.03||tropArticles(out,it,plafond))return false;
    if(it.o&&out.some(y=>y.o&&doublon(y,it)))return false;out.push(it);total+=it.sec;return true};
  /* en express, les infos déjà listées dans « La nuit en bref » ne reviennent pas */
  const deja0=m==2&&C.flash?C.flash.N.map(n=>n.id):[];
  const libre=c=>!deja0.includes(c.id)&&!pris(out,c)&&!connuCu(c,m)&&total+c.sec<=budget*1.03&&!out.some(x=>x.o&&doublon(x,c));
  /* express : l'incontournable et les favoris, rien d'autre */
  const admis=c=>c.score>=SEUIL[m]&&(m>2||INC(c)||c.fav)||INC(c)&&c.score>=SEUIL[5];
  const poser=c=>add(Object.assign(c,{grp:c.score>=80||INC(c)?"À la une":c.fav?"Tes favoris":"L’actu"}));
  /* actus : la meilleure d'abord, chaque nouvelle info d'une même rubrique pèse un peu moins (pas de quota) */
  const actus=max=>{for(let n=0;n<max;){const deja=out.filter(i=>i.type=="news");
      let L=C.news.filter(c=>libre(c)&&admis(c));
      /* pas de bulle : après deux infos personnalisées pour une générale, la suivante est générale */
      const p=deja.filter(perso).length;if(p>=RECO.REGLES.bulle*(deja.length-p+1)){const G=L.filter(c=>!perso(c));if(G.length)L=G}
      let best=null,bs=-1e9;for(const c of L){const s=c.score-13*deja.filter(x=>x.cat==c.cat).length;if(s>bs){bs=s;best=c}}
      if(!best||!poser(best))break;n++}};
  /* le fait majeur et le grand match de la nuit entrent avant les favoris et les habitudes */
  const majeurActu=()=>{const c=C.news.filter(c=>libre(c)&&INC(c)).sort((a,b)=>(b.score-(b.parts.favori||0)-(b.parts.habitude||0))-(a.score-(a.parts.favori||0)-(a.parts.habitude||0)))[0];if(c)poser(c)};
  const grandMatch=()=>{const y=C.match.filter(y=>INC(y)&&!pris(out,{id:"v-"+y.x.k})&&!connuCu(y,m)).sort((a,b)=>b.x.niveau-a.x.niveau||b.pts-a.pts)[0];
    if(!y||out.some(i=>i.type=="video"&&INC(i)))return;const v=m>=15&&C.video.find(v=>v.x.k==y.x.k);if(!v||!add(v))add(y)};
  /* un match déjà pris en vidéo n'est pas répété en carte */
  const cartes=(max,niv)=>{let n=out.filter(i=>i.type=="match").length;for(const y of C.match){if(n>=max)break;if(!(imm()||y.x.niveau>=niv||y.fav)||pris(out,{id:"v-"+y.x.k}))continue;if(add(y))n++}};
  const videos=(max,niv)=>{let n=out.filter(i=>i.type=="video").length;for(const v of C.video){if(n>=max)break;if((imm()||v.x.niveau>=niv||v.fav)&&!pris(out,{id:"m-"+v.x.k})&&add(v))n++}};
  /* les habitudes déplacent le curseur entre les types de contenus */
  const h=t=>((C.P||{})[t]||0)>0?1:0,moins=t=>((C.P||{})[t]||0)<0?1:0;
  const essentielsDAbord=()=>essentiels([night()]).forEach(e=>{if(e.type=="news"){const c=C.news.find(c=>c.id==e.id);if(c&&libre(c))poser(c);return}
    if(out.some(i=>i.x&&i.x.k==e.x.k))return;const v=m>=15&&C.video.find(v=>v.x.k==e.x.k),y=C.match.find(y=>y.x.k==e.x.k);if(!(v&&!connuCu(v,m)&&add(v))&&y)add(y)});
  if(m==2){add(C.flash);add(module_(C,"chiffre"));essentielsDAbord();majeurActu();actus(2-out.filter(i=>i.type=="news").length)}
  if(m==5){essentielsDAbord();majeurActu();grandMatch();add(module_(C,"callr"));add(module_(C,"ripple"));cartes(3+h("matchs")-moins("matchs"),4);add(module_(C,"spotlight"));add(C.perfs);add(C.scout);add(module_(C,"mvp"));actus(6+h("mercato")+h("blessures"))}
  if(m==15){essentielsDAbord();majeurActu();grandMatch();videos(1+h("videos"),3);cartes(3+h("matchs")-moins("matchs"),3);(C.mods||[]).forEach(add);add(C.perfs);add(C.scout);
    if(h("stats"))C.stats.slice(0,2).forEach(add);if(h("grands"))C.grands.slice(0,1).forEach(add);
    actus(5);videos(2+h("videos")-moins("videos"),3);actus(3);if(!C.video.length){C.stats.slice(0,2).forEach(add);C.grands.slice(0,1).forEach(add)}}
  if(m==30){essentielsDAbord();majeurActu();grandMatch();(C.mods||[]).forEach(add);add(C.scout);videos(2+h("videos"),3);C.grands.slice(0,3+h("grands")).forEach(add);if(!moins("stats"))C.stats.forEach(add);cartes(4+h("matchs"),2);add(C.perfs);actus(9);videos(3+h("videos")-moins("videos"),3)}
  completer(m,C,out,budget,add,()=>plafond=Infinity);
  return out}
/* le temps annoncé n'est pas atteint : on élargit seulement avec ce qui vaut le détour, jamais pour remplir */
function completer(m,C,out,budget,add,libere){
  if(m==2)return;
  const tot=()=>out.reduce((a,i)=>a+i.sec,0),manque=()=>tot()<budget*.95,a=(it,grp)=>{if(it&&manque()&&add(it)&&grp)it.grp=grp};
  const actu=()=>{for(const c of C.news){if(!manque())return;if(c.score<SEUIL[m]||out.some(x=>x.type=="news"&&doublon(x,c)))continue;a(c,c.fav?"Tes favoris":"L’actu")}};
  actu();C.match.forEach(y=>{if((imm()||y.fav||y.x.niveau>=3)&&!pris(out,{id:"v-"+y.x.k}))a(y)});
  if(m>5)C.stats.forEach(x=>a(x));
  if(m<15)return;
  /* d'abord tout ce qui n'est pas un article, puis seulement les articles au-delà de la moitié */
  C.video.forEach(v=>{if(!pris(out,{id:"m-"+v.x.k}))a(v)});C.match.forEach(y=>{if(!pris(out,{id:"v-"+y.x.k}))a(y)});C.chiffres.forEach(x=>a(x));
  libere();actu()}
const RANG=["La nuit en bref","Le chiffre de la nuit","À la une","NBA Call : ton résultat","NBA Ripple","Les matchs","NBA Turning Point","NBA Spotlight","Résumés vidéo","My MVP","Performances","Le cinq de la nuit","NBA IQ","NBA Scout","NBA Anomaly","Les chiffres des matchs","NBA Pulse","Tes favoris","NBA Mystery","L’actu","Mercato Evolution","NBA Stock Watch","Grands formats","NBA Storyline","NBA Time Machine","NBA Call"];
const range=L=>L.sort((a,b)=>RANG.indexOf(a.grp)-RANG.indexOf(b.grp));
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
const GF="Tes joueurs et équipes",GM="Les matchs à ne pas rater",GC="Ce qui a changé",GI="Les incontournables",GP="Performances",GR="Au Radar",GG="Grands formats",GA="À ne pas manquer";
/* « Priorité à mes favoris » coupée : aucun favori, aucun joueur observé, aucune habitude ne joue */
const favP=p=>!!S.boost&&(MON.players.includes(p)||scObserve(p)),favT=t=>!!S.boost&&MON.teams.includes(t);
window.cuBoost=()=>!!S.boost;
/* un compte rendu n'entre que s'il cite un joueur favori : sinon la carte du match suffit */
const utile=o=>!isGrand(o)&&(!catsOf(o).includes("matchs")||(o.joueurs||[]).some(favP)||actuEss(o));
/* tout ce qui s'est passé pendant les nuits N ; tout=true garde aussi le déjà vu (reprise d'un programme) */
function bassin(m,N,tout){
  const M=[],V=[];N.forEach((d,i)=>(INT.nuits[d]||[]).forEach(x=>{if(!tout&&(sait("mc:"+x.k)||sait("sc:"+x.k)||sait("vm:"+x.k)))return;const f=[x.ext,x.dom].find(favT),j=S.boost?MON.players.find(p=>[x.ext,x.dom].includes(teamOfPlayer(p))):null;
    const why=(f?"Ton équipe : "+shortT(f):j?"L’équipe de "+j:imm()?"Match de ton absence":x.niveau>=5?"Parmi les plus intenses":"Bien noté")+" · "+jSem(d);
    const base={x,nuit:d,top:"",fav:!!(f||j),why,score:(imm()?0:x.niveau*14+x.note)+(f||j?45:0)-(N.length-1-i)*3};
    M.push(Object.assign({},base,{id:"m-"+x.k,type:"match",sec:ECRAN.match,grp:base.fav?GF:GM}));
    const r=recapOf(d,x,AR);if(r&&r.lecture!==false&&!VBAD[r.youtubeId])V.push(Object.assign({},base,{id:"v-"+x.k,type:"video",rc:r,sec:VDUR[r.youtubeId]||r.duree||VID,grp:base.fav?GF:GM}))}));
  const P=habits();
  const A=items.filter(o=>utile(o)&&(tout||!PG.connuArticle(o,1))&&depuisNuit(o,N[0])).map(o=>{
    const p=(o.joueurs||[]).find(favP),t=(o.equipes||[]).find(favT),c=catsOf(o),maj=MAJEUR.test(o._t+" "+o._r);
    const why=p?"Ton joueur : "+p:t?"Ton équipe : "+shortT(t):o.rumeur&&o.rumeur.degre=="officiel"?"Annonce officielle":maj?"Fait marquant":c.includes("francais")?"Un Français concerné":o.une?"À la une":"Actu récente";
    return{id:o.id,type:"news",o,fav:!!(p||t),cat:rub(o),why,maj,grp:p||t?GF:GC,score:RECO.noterActu(o,{jour:night(),fav:!!(p||t),P,pop:POP,propose:S.seen[o.id]}).score+(p?20:0)+Math.max(0,nDays(night(),dkey(o.date)))*9,
      sec:lectureActu(o,m)}}).sort((a,b)=>b.score-a.score).filter((c,i,L)=>!EV.has(c.id)||L.findIndex(z=>EV.get(z.id)===EV.get(c.id))==i);
  M.sort((a,b)=>b.score-a.score);V.sort((a,b)=>b.score-a.score);
  return{M,V,A}}
/* ---- L'essentiel d'une période : court, déterministe, et le seul critère pour dire « à jour » ---- */
const GRAVE=/transfert|échangé|échange officiel|saison terminée|forfait pour la saison|rupture|limogé|licencié|suspendu|retraite/i;
const actuEss=o=>!isGrand(o)&&(!!o.une||!!(o.rumeur&&o.rumeur.degre=="officiel"&&MAJEUR.test(o._t+" "+o._r))||!o.rumeur&&GRAVE.test(o._t+" "+o._r));
/* les articles d'une nuit (date américaine) paraissent le lendemain à Paris : on les rattache à la nuit qu'ils racontent */
const nuitDe=o=>new Date(Date.parse(dkey(o.date))-864e5).toISOString().slice(0,10);
const dansNuit=(o,d)=>nuitDe(o)==d||d==night()&&depuisNuit(o,d),dans=(o,N)=>N.some(d=>dansNuit(o,d));
function essentiels(N){const out=[];N.forEach(d=>{
    ((INT&&INT.nuits&&INT.nuits[d])||[]).filter(x=>!imm()&&x.niveau>=5).sort((a,b)=>b.note-a.note).slice(0,1).forEach(x=>out.push({id:"m-"+x.k,type:"match",x,nuit:d}));
    items.filter(o=>!isGrand(o)&&dansNuit(o,d)&&actuEss(o)&&!(EV.has(o.id)&&out.some(y=>y.o&&EV.get(y.id)===EV.get(o.id)))).map(o=>({id:o.id,type:"news",o,nuit:d,p:RECO.noterActu(o,{jour:d,P:{},pop:POP}).score}))
      .sort((a,b)=>b.p-a.p).filter((y,i,L)=>!L.slice(0,i).some(z=>doublon(z,y))&&!out.some(z=>z.o&&doublon(z,y))).slice(0,2).forEach(y=>out.push(y))});
  return out}
function couvert(e){const d=(R()&&R().done)||{},lu=(id,n)=>PG.connu(id,n)&&PG.etat(id)!="ignore";
  if(e.type=="match"){const k=e.x.k;return d["m-"+k]=="ok"||d["v-"+k]=="ok"||lu("sc:"+k,1)||lu("fm:"+k,1)||lu("vm:"+k,1)}
  return d[e.id]=="ok"||PG.etat("a:"+e.o.id)!="ignore"&&PG.connuArticle(e.o,1)||prog.some(y=>y.o&&d[y.id]=="ok"&&doublon(y,e))}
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
const RANGS_PERF=["Triple-double","Scoring","Rebonds","Passes","Défense","Adresse","En progression","Temps de jeu","Rookie"];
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
    const fiche=DPD&&DPD.joueurs.find(z=>z.nom==n);if(pts>=12&&fiche&&fiche.draft&&fiche.draft.annee==2026)ajoute("Rookie",pts,y)}))}));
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
function blocs(m,N){const fin=N[N.length-1],out={mods:modules(m,N)},deja_=nomsModules(out.mods);
  if(!imm()){const L=vedettes(N,nbPerfs(m)).filter(y=>!deja_.has(y.n));if(L.length)out.perfs={id:"perfs",type:"perfs",per:true,grp:GP,L,sec:ECRAN.perfs(L.length)}}
  const sc=carteScout(N);if(sc)out.scout=sc;
  const S0=soiree();if(S0&&S0.L.length)out.avenir={id:"avenir-"+S0.d,type:"avenir",grp:GA,d:S0.d,L:S0.L.slice().sort((a,b)=>([b.ext,b.dom].some(favT)-[a.ext,a.dom].some(favT))||a.t-b.t).slice(0,m==5?2:4)};
  if(out.avenir)out.avenir.sec=ECRAN.avenir(out.avenir.L.length);
  const R0=items.filter(o=>!isGrand(o)&&o.rumeur&&dans(o,N)&&(REVOIR||!PG.connuArticle(o,1))).map(o=>({id:o.id,o,p:RECO.noterActu(o,{jour:fin,P:{},pop:POP}).score})).sort((a,b)=>b.p-a.p)
    .filter((y,i,A)=>!A.slice(0,i).some(z=>doublon(z,y)));
  if(R0.length>1)out.radar={id:"radar-"+fin,type:"radar",grp:GR,L:R0,sec:ECRAN.radar(Math.min(R0.length,m==5?3:5))};
  return out}
/* ---- Rattrapage d'une période : l'essentiel d'abord, puis tes favoris, puis la profondeur que permet le temps ---- */
function rattrapage(m,N){
  const {M,V,A}=bassin(m,N,REVOIR),budget=m*60,out=[];let total=0,plafond=m>=15?budget*.5:Infinity;
  const add=(it,grp)=>{if(!it||total+it.sec>budget*1.03||pris(out,it)||tropArticles(out,it,plafond))return false;out.push(grp?Object.assign(it,{grp}):it);total+=it.sec;return true};
  const actu=(x,grp)=>!out.some(y=>y.type=="news"&&doublon(x,y))&&add(x,grp);
  const match=(y,grp)=>!out.some(z=>z.x&&z.x.k==y.x.k)&&add(y,grp);
  const E=essentiels(N),news=new Map(A.map(x=>[x.id,x])),mats=new Map(M.map(y=>[y.id,y]));
  /* les plus récents d'abord : en 2 minutes, ce sont eux qui comptent */
  E.slice().reverse().forEach(e=>{if(e.type=="match"){const y=mats.get(e.id);if(!y)return;const v=m>=15&&V.find(v=>v.x.k==e.x.k);if(!(v&&match(v,GI)))match(y,GI)}
    else{const x=news.get(e.id);if(x)actu(x,GI)}});
  const max={2:[2,1,1,0,0],5:[3,2,3,0,0],15:[5,4,8,3,1],30:[8,7,14,5,3]}[m];
  let n=0;for(const x of A){if(n>=max[0])break;if(x.fav&&actu(x))n++}
  n=0;for(const y of M){if(n>=max[0])break;if(y.fav&&match(y))n++}
  const X=blocs(m,N);
  X.mods.forEach(x=>add(x));if(m>=5){add(X.perfs);add(X.scout);add(X.avenir)}
  let nv=0;for(const v of V){if(nv>=max[3])break;if((v.fav||imm()||v.x.niveau>=(m<30?4:3))&&match(v))nv++}
  n=0;for(const y of M){if(n>=max[1])break;if((imm()||y.x.niveau>=(m<15?4:3))&&match(y))n++}
  /* Mercato Evolution dit déjà ce qui a changé : la liste du Radar ne la double pas */
  if(m>=5&&X.radar&&!out.some(z=>z.mod=="mercato")){const L=X.radar.L.filter(y=>!out.some(z=>z.o&&doublon(z,y))).slice(0,m==5?3:5);if(L.length>1)add(Object.assign({},X.radar,{L,sec:ECRAN.radar(L.length)}))}
  /* une rubrique à la fois : blessures, mercato, Français, rookies ne se font pas évincer par la plus fournie */
  const vus={};n=0;const reste=A.filter(x=>!x.fav&&!(X.radar&&out.some(z=>z.type=="radar"&&z.L.some(y=>y.id==x.id))));
  for(let tour=1;tour<=max[2]&&n<max[2];tour++)for(const x of reste){if(n>=max[2])break;if((vus[x.cat]||0)>=tour)continue;if(actu(x)){vus[x.cat]=(vus[x.cat]||0)+1;n++}}
  const GFm=items.filter(o=>isGrand(o)&&dans(o,N)&&(REVOIR||!PG.connu("a:"+o.id,1))).sort(byDate);
  for(const o of GFm.slice(0,max[4]))add({id:o.id,type:"grand",o,fav:false,sec:mins(o)*60,grp:GG,why:GENRES[o.genre]||"Grand format"});
  if(m==30)M.slice(0,4).forEach(y=>{const f=FEU[feuilleKey(y.nuit,y.x)];if(f&&f.equipes&&f.equipes.length==2)add(Object.assign({},y,{id:"s-"+y.x.k,type:"stats",f,sec:ECRAN.stats,grp:GM}))});
  /* temps restant : d'autres faits réels de la période, jamais deux fois le même */
  if(m>2)for(const x of A){if(total>=budget*.95)break;if(x.fav||x.maj||x.o.une||x.score>=SEUIL[m])actu(x)}
  if(m>2)for(const y of M){if(total>=budget*.95)break;if(imm()||y.x.niveau>=3)match(y)}
  if(m>=15){for(const y of M){if(total>=budget*.95)break;match(y)}plafond=Infinity;for(const x of A){if(total>=budget*.95)break;if(x.fav||x.maj||x.o.une||x.score>=SEUIL[m])actu(x)}}
  const R2=["Le chiffre de la nuit",GI,"NBA Call : ton résultat","NBA Ripple",GF,GM,"NBA Turning Point","NBA Spotlight","My MVP",GC,GP,"Le cinq de la nuit","NBA IQ","NBA Scout","NBA Anomaly",GR,"Mercato Evolution","NBA Pulse",GG,"NBA Mystery","NBA Stock Watch","NBA Storyline","NBA Time Machine",GA,"NBA Call"];return out.sort((a,b)=>R2.indexOf(a.grp)-R2.indexOf(b.grp))}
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
  for(const d of N){const e=etatSoiree(d);if(e&&e[0]!="ok"||attendues([d]).length)break;const E=essentiels([d]);
    if(E.some(x=>!couvert(x)))break;
    if(!E.length&&!prog.some(x=>r.done[x.id]=="ok"&&dateDe(x)>=d))break;
    if(!S.vue||S.vue<d)S.vue=d}}
const dateDe=i=>i.nuit||(i.o?dkey(i.o.date):"")||(i.x?String(i.x.k||"").split("|")[0]:"")||night();
const quand=d=>new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"});
const dates=N=>!N.length?"":N.length==1?nightLabel(N[0]):N.length+" nuits, du "+quand(N[0])+" au "+quand(N[N.length-1]);
const resumeAbs=()=>{const N=manquees(),k=items.filter(o=>!isGrand(o)&&!PG.connuArticle(o,1)&&utile(o)&&((o.equipes||[]).some(t=>MON.teams.includes(t))||(o.joueurs||[]).some(favP))&&dkey(o.date)>=N[0]).length;
  return{n:N.length,k,txt:"Tu as raté "+N.length+" nuits NBA"}};
/* ---- Un programme complet : le frais d'abord, puis ce qui manque, jamais ce qui a déjà été proposé un jour précédent ---- */
const AUSSI="Aussi cette nuit",PICK="Daily Pick",AVANT="Des jours précédents";
/* tout ce qui peut compléter, dans l'ordre de priorité ; « depuis » est la première nuit du programme */
function reserve(m,depuis,C){const d=night(),L=[],met=(x,grp)=>L.push(Object.assign({},x,{grp}));if(!d)return L;
  if(depuis==d){C.news.forEach(x=>met(x,AUSSI));
    C.match.forEach(y=>{const v=m>=15&&C.video.find(v=>v.x.k==y.x.k);met(v||y,AUSSI)});
    if(C.perfs)met(C.perfs,AUSSI);if(m>=15)C.chiffres.forEach(x=>met(x,AUSSI))}
  const jour=sur(()=>scEdition());if(jour)L.push({id:"pick-"+jour,type:"pick",jour,grp:PICK,sec:ECRAN.pick});
  const S0=sur(()=>soiree());if(S0&&S0.L.length){const M=S0.L.slice().sort((a,b)=>([b.ext,b.dom].some(favT)-[a.ext,a.dom].some(favT))||a.t-b.t).slice(0,4);L.push({id:"avenir-"+S0.d,type:"avenir",grp:GA,d:S0.d,L:M,sec:ECRAN.avenir(M.length)})}
  const recent=o=>!depuisNuit(o,depuis)&&nDays(depuis,dkey(o.date))<=6;
  items.filter(o=>!isGrand(o)&&recent(o)&&utile(o)).sort((a,b)=>byDate(a,b)).forEach(o=>{const t=(o.equipes||[]).find(favT),j=(o.joueurs||[]).find(favP);met({id:o.id,type:"news",o,fav:!!(t||j),cat:rub(o),sec:lectureActu(o,m)},AVANT)});
  if(m>=15){items.filter(o=>isGrand(o)&&o.genre!="recap"&&recent(o)).sort(byDate).forEach(o=>met({id:o.id,type:"grand",o,fav:false,sec:mins(o)*60},AVANT));
    soirs().filter(k=>k<depuis&&nDays(depuis,k)<=3).reverse().forEach(k=>(INT.nuits[k]||[]).filter(x=>x.niveau>=3).forEach(x=>met({id:"m-"+x.k,type:"match",x,nuit:k,top:"",fav:[x.ext,x.dom].some(favT),sec:ECRAN.match},AVANT)))}
  return L}
const proposeAvant=id=>{const d=(S.prop||{})[id];return!!d&&d<night()};
function remplir(m,L,depuis,C){const budget=m*60,out=L.slice();let total=sum(out);
  for(const x of reserve(m,depuis,C)){if(total>=budget*.95)break;
    if(total+x.sec>budget*1.03||pris(out,x)||x.x&&out.some(y=>y.x&&y.x.k==x.x.k)||x.type=="perfs"&&out.some(y=>y.type=="perfs")||x.type=="avenir"&&out.some(y=>y.type=="avenir")||x.o&&out.some(y=>y.o&&doublon(y,x)))continue;
    if(!REVOIR&&(connuCu(x,m)||x.grp==AVANT&&proposeAvant(x.id)))continue;
    out.push(x);total+=x.sec}
  return out}
/* ce qui entre dans un programme est retenu : le lendemain, le complément propose autre chose */
function noterProposes(){const d=night();S.prop=S.prop||{};prog.forEach(i=>{if(!S.prop[i.id])S.prop[i.id]=d});for(const k in S.prop)if(nDays(d,S.prop[k])>14)delete S.prop[k]}
/* le rythme : jamais plus de deux cartes du même genre à la suite (info, match, chiffres, jeu, carte masquée) */
const genre=i=>i.type=="mod"&&masque(i)?"masque":article(i)||i.type=="radar"||i.mod=="mercato"?"info":["match","video","flash","avenir"].includes(i.type)?"match":i.type=="pick"||["mvp","mystery","iq","call","callr"].includes(i.mod)?"jeu":"chiffres";
function alterner(L){const tranche=i=>i.grp==DEJA?2:i.grp==AVANT?1:0,out=[];
  for(const t of[0,1,2]){const Q=L.filter(i=>tranche(i)==t),n={},place=new Map();if(!Q.length)continue;
    /* chaque genre est réparti sur toute la durée, dans son ordre de priorité ; l'ouverture reste, le « prochain soir » ferme */
    Q.forEach(i=>{const g=genre(i);n[g]=(n[g]||0)+1});const vu={};Q.forEach(i=>{const g=genre(i);vu[g]=(vu[g]||0)+1;place.set(i,i.type=="avenir"||i.mod=="call"?2:i.mod=="chiffre"||i.mod=="callr"?-1:(vu[g]-.5)/n[g])});
    let premier=true;while(Q.length){const g1=out.length&&genre(out[out.length-1]),bloque=out.length>1&&genre(out[out.length-2])==g1?g1:"";
      let C=Q.filter(i=>genre(i)!=bloque);if(!C.length)C=Q;
      /* le genre le plus fourni passe avant de se retrouver seul à la fin */
      const gros=C.find(i=>{const k=Q.filter(x=>genre(x)==genre(i)).length;return k>2*(Q.length-k)});if(gros)C=C.filter(i=>genre(i)==genre(gros));
      const x=premier&&!out.length?Q[0]:C.reduce((a,b)=>place.get(b)<place.get(a)?b:a);premier=false;out.push(x);Q.splice(Q.indexOf(x),1)}}
  return out}
function build(){const C=candidats(S.min),N=multi()?nuits(per()):null;return alterner(remplir(S.min,N?rattrapage(S.min,N):range(compose(S.min,C,[])),N?N[0]:night(),C))}
/* un résumé se révèle bloqué : on le retire, on garde la carte du match et on complète le temps libéré */
window.cuVideoFail=id=>{if(!R())return;const k=prog.findIndex(i=>i.type=="video"&&i.rc.youtubeId==id);if(k<0)return;
  if(prog[k].nuit){const o=prog[k],c=Object.assign({},o,{id:"m-"+o.x.k,type:"match",sec:ECRAN.match});delete c.rc;prog[k]=c;R().ids=prog.map(i=>i.id);R().idx=k;note="Résumé indisponible ici : voici la fiche du match.";save();render();return}
  const old=prog[k],C=candidats(R().min),carte=C.match.find(y=>y.x.k==old.x.k);
  const before=prog.slice(0,k),after=prog.slice(k+1);if(carte)before.push(carte);
  (R().bad=R().bad||{})["m-"+old.x.k]=id;
  const base=before.concat(after),n0=base.length;compose(R().min,C,base);
  prog=before.concat(after,base.slice(n0));R().ids=prog.map(i=>i.id);R().idx=Math.min(k,prog.length-1);delete R().done[old.id];
  note="Résumé indisponible ici : le programme a été recalculé et dure "+dur(sum(prog))+".";save();render()};

const gardes=()=>Array.isArray(S.aRevoir)?S.aRevoir:[];
const garde=id=>gardes().some(g=>g.id==id);
function garder(id){if(garde(id)){S.aRevoir=gardes().filter(g=>g.id!=id);cuGardes();return}const i=prog.find(x=>x.id==id);if(!i)return;
  S.aRevoir=[{id,type:i.type,o:i.o?i.o.id:"",k:i.x?i.x.k:"",nom:i.x?name(i.x):"",yt:i.rc?i.rc.youtubeId:"",d:dateDe(i)}].concat(gardes()).slice(0,40);cuPing("garde");cuGardes()}
const boutonGarde=i=>["news","grand","match","video","stats"].includes(i.type)?`<p><button type="button" class="cu-gh cu-garde" data-cu="garde" data-v="${esc(i.id)}" aria-pressed="${garde(i.id)}">${garde(i.id)?"✓ Gardé dans À revoir":"🔖 Garder pour À revoir"}</button></p>`:"";
/* la liste gardée, dans la rubrique À revoir : les titres suivent la Safe Zone */
window.cuGardes=()=>{const z=$("cuG");if(!z)return;const L=gardes().map(g=>{const o=g.o&&items.find(x=>x.id==g.o);if(g.o&&!o)return"";
    const t=o?titre(o):(g.type=="video"?"Résumé vidéo : ":g.type=="stats"?"Les chiffres : ":"Match : ")+g.nom,fk=g.k&&sur(()=>feuilleKey(g.d,{dom:g.k.split("|")[1],ext:""}));
    const lien=o?`data-o="${esc(o.id)}"`:g.yt?`data-yt="${esc(g.yt)}"`:`data-fm="${esc(g.d+"|"+g.k.split("|")[1])}"`;
    return`<li><button type="button" class="cu-gl" ${lien}><b>${esc(t)}</b><small>${esc(quand(g.d))}${!o&&!g.yt&&nsOn()?" · la feuille affiche le score":""}</small></button><button type="button" class="cu-gx" data-cuot="${esc(g.id)}" aria-label="Retirer">✕</button></li>`}).join("");
  z.hidden=!L;z.innerHTML=L?`<h3>Gardés depuis My Catch Up</h3><ul>${L}</ul>`:""};
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-cuot],[data-yt]");if(!t)return;
  if(t.dataset.yt){window.open("https://www.youtube.com/watch?v="+encodeURIComponent(t.dataset.yt),"_blank","noopener");return}
  S.aRevoir=gardes().filter(g=>g.id!=t.dataset.cuot);save();cuGardes()});
const col=t=>COL[t]||["#33363c","#17181b"];
const duel=(x,tag)=>`<div class="cu-duel" style="--a:${col(x.ext)[0]};--b:${col(x.dom)[0]}"><em>${esc(tag)}</em><div>${ecu(x.ext,82)}${esc(shortT(x.ext))}</div><span>VS</span><div>${ecu(x.dom,82)}${esc(shortT(x.dom))}</div></div>`;
const tint=i=>i.x?col(i.x.dom)[0]:i.o&&(i.o.equipes||[])[0]?col(i.o.equipes[0])[0]:"#ff5a1f";
/* Morning Ready : des nombres et des états, jamais un résultat (rien à masquer en Safe Zone) */
const ETATS={prete:["Prête","Ta nuit est prête"],actu:["Se complète","Ta nuit se complète"],encours:["En cours","Matchs en cours"],retard:["Retardée","Mise à jour retardée"],sans:["Sans match","Pas de match cette nuit"]};
const resultats=e=>e.dispo+"/"+e.total+" résultat"+(e.total>1?"s disponibles":" disponible");
/* la nuit en court, pour tenir sur une ligne du bloc */
const nuitCourte=d=>nightLabel(d).replace(/janvier|février|juillet|septembre|octobre|novembre|décembre/g,m=>({janvier:"janv.",février:"févr.",juillet:"juil.",septembre:"sept.",octobre:"oct.",novembre:"nov.",décembre:"déc."})[m]);
const incomplete=()=>{const e=matinee();return e&&e.etat!="prete"&&e.etat!="sans"?e:null};
const avisNuit=()=>{const e=incomplete();return e?`<p class="cu-warn">${e.total&&e.dispo<e.total?"Nuit incomplète : "+resultats(e)+".":"Données de la nuit en cours de vérification."} Tu peux lancer ton programme maintenant.</p>`:""};
const heureMaj=v=>{const m=/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)/.exec(String(v||""));if(!m)return"";const auj=new Date(maintenantParis()).toISOString().slice(0,10);return"maj "+(m[1]==auj?"":+m[1].slice(8)+"/"+m[1].slice(5,7)+" ")+m[2]+"h"+m[3]};
const R=()=>S.run,sum=L=>L.reduce((a,i)=>a+i.sec,0),left=()=>sum(prog.filter(i=>!R().done[i.id]));
const name=x=>shortT(x.ext)+" – "+shortT(x.dom);
function line(i){
  if(i.type=="mod")return CUM.ligne(i,masque(i));
  if(i.why&&i.type=="match")return[ecu(i.x.dom,30),name(i.x),imm()?i.why.replace(/^(Parmi les plus intenses|Bien noté)/,"Match"):i.why];
  if(i.why&&i.type=="video")return["▶","Résumé vidéo : "+name(i.x),i.why+" · YouTube"];
  if(i.why&&i.type=="news")return[ecu((i.o.equipes||[])[0],28)||"📰",titre(i.o),i.why+(dateDe(i)!=night()?" · "+quand(dateDe(i)):"")];
  if(i.type=="scout")return["🔭","NBA Scout : tes joueurs observés",i.L.length+" signal"+(i.L.length>1?"s":"")+" nouveau"+(i.L.length>1?"x":"")];
  if(i.type=="pick"){const x=dpEtat().jours[i.jour];return["🎴","Daily Pick du jour",x?"Ta carte : "+x.nom:"Un joueur à découvrir"]}
  if(i.type=="avenir")return["📅","Prochains matchs à suivre",i.L.map(x=>AB[x.ext]+"–"+AB[x.dom]).join(" · ")];
  if(i.type=="radar")return["📡","Ce qui a bougé au Radar",i.L.length+" rumeurs et annonces"];
  if(i.type=="perfs")return["📊",i.per?"Performances de la période":"Performances de la nuit",nsOn()?"Masquées, à révéler":i.L.length+" matchs"];
  if(i.type=="flash")return["⚡","La nuit en bref",i.total+" matchs, l’essentiel en un écran"];
  if(i.type=="stats")return["📈","Les chiffres : "+name(i.x),nsOn()&&!shown.has(i.x.k)?"Masqués, à révéler":"Comparatif des deux équipes"];
  if(i.type=="match")return[ecu(i.x.dom,30),name(i.x),(imm()?"Match de la nuit":(NIV[i.x.niveau]||"")+" · "+"🔥".repeat(i.x.niveau))+(i.raison?" · "+i.raison:"")];
  if(i.type=="video")return["▶","Résumé vidéo : "+name(i.x),(i.rc.verifie?"YouTube":"YouTube · lecture non garantie")+(i.raison?" · "+i.raison:"")];
  return[ecu((i.o.equipes||[])[0],28)||"📰",titre(i.o),(i.type=="grand"?"Grand format, lecture complète":rub(i.o))+(i.raison?" · "+i.raison:"")+(dateDe(i)!=night()?" · "+quand(dateDe(i)):"")]}
const row=(i,k)=>{const [ic,t,s]=line(i),st=R().done[i.id];return`<button type="button" class="cu-row${st?" done":""}" style="--a:${tint(i)}" data-cu="jump" data-k="${k}"><span class="cu-ic">${ic}</span><span><b>${esc(t)}</b><span class="cu-s">${esc(s)}${i.fav&&!i.raison?" · ★ Favori":""}${st?" · "+ETAT[st]:R().revoir&&connuCu(i,R().min)?" · déjà vu":k==R().idx&&Object.keys(R().done).length?" · en cours":""}</span></span><time>${dur(i.sec)}</time></button>`};
const top=r=>`<div class="cu-top"><button type="button" class="cu-t" data-cu="close">✕ Accueil</button>${r||""}<button type="button" class="cu-t${nsOn()?" on":""}" data-cu="spoil" aria-pressed="${nsOn()}">${imm()?"🙈 Immersion":nsOn()?"🙈 Sans spoiler":"👁 Scores visibles"}</button></div>`;

const choixPeriode=cl=>`<span class="${cl}" role="group" aria-label="Période à rattraper">${Object.entries(PERIODES).filter(([k])=>k!="visite"||historique()).sort(([a],[b])=>["nuit","3","7","visite"].indexOf(a)-["nuit","3","7","visite"].indexOf(b)).map(([k,t])=>`<button type="button" data-cu="per" data-v="${k}" class="${per()==k?"on":""}" aria-pressed="${per()==k}">${t}</button>`).join("")}</span>`;
/* ce que contiendrait le programme, avant de le lancer : des nombres, jamais un résultat */
function apercu(){const L=sur(build)||[],n=(t,un,des)=>{const k=L.filter(i=>t.includes(i.type)).length;return k?k+" "+(k>1?des:un):""};
  if(!L.length)return`<p class="cu-apercu">Rien de nouveau sur cette période : la nuit reste à revoir.</p>`;
  return`<p class="cu-apercu" role="status"><b>≈ ${dur(sum(L))}</b> ${[n(["match"],"match","matchs"),n(["video"],"résumé vidéo","résumés vidéo"),n(["news"],"actu","actus"),L.some(i=>i.type=="perfs")?"performances":"",L.some(i=>i.type=="pick")?"Daily Pick":"",n(["stats"],"comparatif chiffré","comparatifs chiffrés"),L.some(i=>i.type=="scout")?"NBA Scout":"",L.some(i=>i.type=="radar")?"Radar":"",L.some(i=>i.type=="avenir")?"prochains matchs":"",n(["grand"],"grand format","grands formats")].filter(Boolean).join(" · ")}</p>`}
function setup(){
  return top()+`<div class="cu-sc"><h2 style="font-size:52px;font-style:italic">My Catch <span style="color:#ff5a1f">Up</span></h2><p><b>Ta nuit NBA, à ton rythme.</b></p>${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}${avisNuit()}
  <h3 class="cu-h">Depuis quand ?</h3>${choixPeriode("cu-per")}<p class="cu-s">${(N=>{if(!N.length)return"";const e=essentiels(N).length;return dates(N)+" · "+e+" incontournable"+(e>1?"s":"")})(nuits(per()))}</p>${(p=>p?`<p class="cu-s cu-prep">${esc(nightLabel(p.d))} : en préparation (${p.dispo}/${p.total} résultats). La dernière nuit prête reste affichée.</p>`:"")(enPreparation())}
  <h3 class="cu-h">Combien de temps ?</h3>
  <div class="cu-times">${Object.entries(MODES).map(([k,[n,t]])=>`<button type="button" class="cu-time${S.min==k?" on":""}" data-cu="min" data-v="${k}" aria-pressed="${S.min==k}"><b>${k}<small style="font-size:18px"> min</small></b><strong>${n}</strong><span>${modeTxt(k)}</span></button>`).join("")}</div>
  ${apercu()}
  <p><button type="button" class="cu-t${S.boost?" on":""}" data-cu="boost" aria-pressed="${S.boost}">${S.boost?"✓ ":""}Priorité à mes favoris</button></p>
  ${S.boost?`<details class="cu-fav"${MON.teams.length?"":" open"}><summary>Mes favoris (${MON.teams.length+MON.players.length})</summary><p>${MON.teams.map(t=>`<button type="button" class="cu-t" data-cu="unteam" data-v="${esc(t)}" aria-label="Retirer ${esc(t)}">${esc(shortT(t))} ✕</button>`).join(" ")} ${MON.players.map(p=>`<span class="cu-t" style="display:inline-block">${esc(p)}</span>`).join(" ")}</p>
  <p><select class="cu-t" id="cuTeam" aria-label="Ajouter une équipe favorite" style="background:#1a1c1f"><option value="">+ Ajouter une équipe</option>${TEAMS.filter(t=>!MON.teams.includes(t)).map(t=>`<option>${esc(t)}</option>`).join("")}</select> <button type="button" class="cu-t" data-cu="mon">Mes joueurs →</button></p><p class="cu-s">Les mêmes favoris que dans « Mon NBA ».</p>${(L=>L.length?`<p class="cu-s">Ton programme tient aussi compte de ce que tu consultes souvent : ${L.join(", ")}.</p>`:"")(Object.entries(habits()).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t])=>RECO.THEMES[t]))}</details>`:`<p class="cu-s">Programme généraliste : ni favoris, ni habitudes.</p>`}
  </div><div class="cu-ft"><button type="button" class="cu-cta" data-cu="go">Préparer mon programme</button>${R()||S.used?`<button type="button" class="cu-gh cu-tout" data-cu="revoir">↺ Tout revoir</button>`:""}</div>`}
function plan(){let last="",h="";const chap=i=>i.grp==DEJA||i.grp==AVANT?i.grp:"Au programme";prog.forEach((i,k)=>{if(chap(i)!=last){last=chap(i);h+=`<h3>${esc(last)}<span>${dur(sum(prog.filter(x=>chap(x)==last)))}</span></h3>`}h+=row(i,k)});
  const t=sum(neufs()),vu=prog.filter(i=>R().done[i.id]=="ok").length,pa=prog.filter(i=>R().done[i.id]&&R().done[i.id]!="ok").length;
  return top()+`<div class="cu-sc">${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}${avisNuit()}<div class="cu-hero">${prog.some(i=>i.why)?"Ton rattrapage · "+esc(MODES[S.min][0]):"Ton programme "+MODES[S.min][0]}<b>${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}</b>sur ${S.min} min choisies · ${neufs().length} contenu${neufs().length>1?"s":""}<div class="cu-mix" aria-hidden="true">${[...new Set(prog.map(x=>x.grp))].map((g,n)=>`<i style="flex:${sum(prog.filter(x=>x.grp==g))};opacity:${n%2?.55:1}"></i>`).join("")}</div></div>
  ${t<S.min*60*(S.min==2?.6:.85)?`<p class="cu-warn" style="margin-top:10px">${prog.some(i=>i.why)?"Ce que tu as manqué d’utile tient en":"L’actu de la nuit tient en"} ${Math.max(1,Math.round(t/60))} min : on ne remplit pas avec du secondaire.</p>`:""}${vu+pa?`<p class="cu-s">✓ Vus : ${vu} · ↷ Laissés de côté : ${pa} · À voir : ${prog.length-vu-pa} (${dur(left())})</p>`:""}${consulte()?`<p><button type="button" class="cu-gh cu-tout" data-cu="revoir">↺ Tout revoir depuis le début</button></p>`:""}${voiles().length>1?toutVoir(voiles().length):""}${h}</div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="setup">Modifier</button><button type="button" class="cu-cta" data-cu="start">C’est parti ▶</button></div>`}
function card(x){x=voile(x);const v=!nsOn()||shown.has(x.k),t=(n,p)=>`<div class="cu-team">${ecu(n,38)}<span>${esc(shortT(n))}</span><em style="${v?"":"color:#55595f"}">${v?esc(p):"••"}</em></div>`;
  return`<div class="cu-card">${t(x.ext,x.sExt)}${t(x.dom,x.sDom)}<p style="margin:8px 0 2px">${"🔥".repeat(x.niveau)} <b>${esc(v?x.accroche||"":NIV[x.niveau]||"")}</b></p><p class="cu-s">${x.tags.map(g=>esc(g[0])).join(" · ")}</p>${v?"":`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Voir le score</button>`}</div>`}
const par=(h,t)=>{const L=String(t||"").split(/\n+/).filter(Boolean),ok=L.filter(x=>!hide(x));return ok.length?`<p class="cu-k">${h}</p>${ok.map(x=>`<p>${esc(x)}</p>`).join("")}`:""};
const voiles=()=>prog.filter(i=>i.type=="mod"&&masque(i)&&!R().done[i.id]);
const toutVoir=n=>`<p><button type="button" class="cu-gh" data-cu="devoile" style="width:100%">Afficher les ${n} cartes masquées</button></p>`;
function body(i){
  if(i.type=="mod"){const c=masque(i),n=c?voiles().length:0;return CUM.corps(i,c)+(n>1?toutVoir(n)+`<p><button type="button" class="cu-gh" data-cu="sautevoiles" style="width:100%">Passer les ${n} cartes masquées</button></p>`:"")}
  if(i.type=="pick"){const x=dpEtat().jours[i.jour];return`<p class="cu-k">Daily Pick</p><h2>${x?esc(x.nom):"Ta carte du jour"}</h2><p>${x?"Tu as tiré ce joueur aujourd’hui.":"Un joueur à découvrir : choisis une catégorie et tire ta carte."}</p><p><button type="button" class="cu-gh" data-cu="dpick" style="width:100%">${x?"Voir ma carte":"Tirer ma carte"} →</button></p>`}
  if(i.type=="avenir")return`<p class="cu-k">À ne pas manquer</p><h2>${esc(nightLabel(i.d))}</h2>${i.L.map(x=>`<div class="cu-perf" style="--a:${col(x.dom)[0]}">${ecu(x.ext,34)}${ecu(x.dom,34)}<div style="flex:1"><b>${esc(name(x))}</b><p class="cu-s" style="margin:2px 0 0">${esc(x.h)} · heure de Paris${[x.ext,x.dom].some(favT)?" · ★ Ton équipe":""}</p></div></div>`).join("")}`;
  if(i.type=="radar")return`<p class="cu-k">Radar</p><h2>Ce qui a bougé</h2>${i.L.map(y=>{const d=y.o.rumeur&&y.o.rumeur.degre;return`<button type="button" class="cu-row" data-cu="read" data-v="${esc(y.id)}" style="--a:${tint(y)}"><span class="cu-ic">${ecu((y.o.equipes||[])[0],28)||"📡"}</span><span><b>${esc(titre(y.o))}</b><span class="cu-s">${d=="officiel"?"Officiel":d=="attendu"?"Attendu":"Rumeur"} · ${esc(y.o.source||"")}</span></span></button>`}).join("")}`;
  if(i.type=="match"){const x=voile(i.x),v=!nsOn()||shown.has(x.k),fk=feuilleKey(i.nuit||night(),x);
    return`${duel(x,(NIV[x.niveau]||"Match")+(i.fav?" · ★ Favori":""))}${v&&x.accroche?`<p class="cu-lead">${esc(x.accroche)}</p>`:""}<div class="cu-chips"><span>${"🔥".repeat(x.niveau)}</span>${x.tags.map(g=>`<span>${esc(g[0])}</span>`).join("")}</div>${v?card(x):`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Voir le score</button>`}${v&&i.top?`<ul><li>${esc(i.top)}</li></ul>`:""}${fk?`<p><button type="button" class="cu-gh" data-fm="${esc(fk)}" style="width:100%">Feuille de match${nsOn()?" (affiche le score)":""} →</button></p>`:""}${(R().bad||{})[i.id]?`<p class="cu-warn">Le résumé vidéo est bloqué ici. <a style="color:#ff7a3d" href="https://www.youtube.com/watch?v=${esc(R().bad[i.id])}" target="_blank" rel="noopener noreferrer">Essayer sur YouTube ↗</a></p>`:""}<p class="cu-s">Intérêt estimé par Pick &amp; Scroll. Scores et chiffres : BALLDONTLIE (non officiels).</p>`}
  if(i.type=="flash")return`<p class="cu-k">La nuit en bref</p><h2>${i.total?i.total+" match"+(i.total>1?"s":"")+" cette nuit":"Pas de match cette nuit"}</h2>${i.M.length?`<p class="cu-k">${imm()?"Au programme":"Les plus intéressants"}</p>${i.M.map(y=>`<div class="cu-perf" style="--a:${col(y.x.dom)[0]}">${ecu(y.x.ext,30)}${ecu(y.x.dom,30)}<div style="flex:1"><b>${esc(name(y.x))}</b><p class="cu-s" style="margin:2px 0 0">${imm()?"":esc(NIV[y.x.niveau]||"")+" "+"🔥".repeat(y.x.niveau)}</p></div></div>`).join("")}`:""}${i.N.length?`<p class="cu-k">À savoir</p>${i.N.map(n=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(n.id)}" style="--a:${tint(n)}"><span class="cu-ic">${ecu((n.o.equipes||[])[0],28)||"📰"}</span><span><b>${esc(titre(n.o))}</b><span class="cu-s">${esc(rub(n.o))}</span></span></button>`).join("")}`:""}`;
  if(i.type=="stats"){const x=i.x,v=!nsOn()||shown.has(x.k),E=i.f.equipes,tot=(e,k)=>(e.joueurs||[]).reduce((a,j)=>a+(+j[k]||0),0),pc=(e,a,b)=>tot(e,b)?Math.round(100*tot(e,a)/tot(e,b)):0;
    const L=[["Adresse aux tirs",e=>pc(e,"fg","fga"),"%"],["Adresse à 3 points",e=>pc(e,"fg3","fg3a"),"%"],["Rebonds",e=>tot(e,"trb"),""],["Passes décisives",e=>tot(e,"ast"),""],["Balles perdues",e=>tot(e,"tov"),""]];
    return`${duel(x,"Les chiffres du match")}${v?`<div class="cu-card">${L.map(([n,f,u])=>`<div class="cu-st"><b>${f(E[0])}${u}</b><span>${n}</span><b>${f(E[1])}${u}</b></div>`).join("")}</div><p class="cu-s">${esc(shortT(E[0].equipe))} à gauche, ${esc(shortT(E[1].equipe))} à droite. Source : BALLDONTLIE (non officiel).</p>`:`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Révéler les chiffres de ce match</button>`}`}
  if(i.type=="video"){const id=i.rc.youtubeId,play=shown.has("v"+id),warn=nsOn()?'<div class="cu-warn">⚠ Le titre affiché par YouTube peut révéler le résultat.</div>':"";
    const x=voile(i.x),btn=(t,sub)=>`<i>▶</i><span><b>${t}</b><small>${sub}</small></span>`;
    return`${i.rc.lecture===true&&play?`<iframe class="cu-vid" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Résumé ${esc(name(x))}" src="https://www.youtube-nocookie.com/embed/${esc(id)}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"></iframe>`:duel(x,"Résumé vidéo · env. "+Math.max(1,Math.round(i.sec/60))+" min")}${i.rc.lecture!==true?`<a class="cu-play" style="text-decoration:none;color:#111" href="https://www.youtube.com/watch?v=${esc(id)}" data-cu="yt" data-v="${esc(id)}" target="_blank" rel="noopener noreferrer">${btn("Regarder le résumé","Ouvre YouTube ↗")}</a>`:play?"":`<button type="button" class="cu-play" data-cu="video" data-v="${esc(id)}">${btn("Lancer le résumé","Sans quitter Pick &amp; Scroll")}</button>`}
    <p class="cu-lead">${esc(!nsOn()||shown.has(x.k)?x.accroche||"":NIV[x.niveau]||"")}</p><div class="cu-chips"><span>${"🔥".repeat(x.niveau)}</span>${x.tags.map(g=>`<span>${esc(g[0])}</span>`).join("")}</div>${i.rc.verifie?"":`<p class="cu-s">Disponibilité non confirmée : si le diffuseur la bloque, elle est remplacée automatiquement.</p>`}${warn}`}
  if(i.type=="perfs")return`<p class="cu-k">Performances individuelles</p><h2>Qui a brillé ?</h2>${i.L.map(y=>{const v=!nsOn()||shown.has(y.x.k);return`<div class="cu-perf" style="--a:${col(y.x.dom)[0]}">${ecu(y.x.dom,40)}<div style="flex:1"><p class="cu-s" style="margin:0 0 3px">${esc(name(y.x))}${y.nuit?" · "+esc(jSem(y.nuit)):""}</p>${v?`${y.cat?`<i class="cu-cat">${esc(y.cat)}</i>`:""}<b>${esc(y.top)}</b>${y.n?`<button type="button" class="cu-fiche" data-cu="fiche" data-v="${esc(y.n)}">Fiche joueur →</button>`:""}`:`<button type="button" class="cu-rev" style="margin:0;padding:8px" data-cu="reveal" data-v="${esc(y.x.k)}">Révéler</button>`}</div></div>`}).join("")}`;
  if(i.type=="scout")return`<p class="cu-k">NBA Scout Update</p><h2>Du nouveau chez tes joueurs observés</h2>${nsOn()?`<p class="cu-s">Masqué par la Safe Zone.</p>`:`<div class="sc">${scListeEv(i.L)}</div><p>${[...new Set(i.L.map(x=>x.n))].map(n=>`<button type="button" class="cu-fiche" data-cu="scout" data-v="${esc(n)}">Suivre ${esc(n)} →</button>`).join(" ")}</p>`}`;
  const o=i.o,f=o.fiche||{},pj=(o.joueurs||[])[0],ph=pj&&sur(()=>portraitOf(pj)),masked=nsOn()&&!shown.has(o.id)&&szSens(o),ch=(f.chiffres&&Array.isArray(f.chiffres)?f.chiffres:[]).filter(x=>typeof x=="string"&&!hide(x)).slice(0,4);
  const t0=(o.equipes||[])[0];
  return`<div class="cu-news" style="--a:${t0?col(t0)[0]:"#ff5a1f"};--b:${t0?col(t0)[1]:"#3a1608"}" data-ab="${esc(t0?AB[t0]||"":"NBA")}">${ph?`<img class="cu-photo" src="${esc(vign(ph.url,500))}" alt="${esc(pj)}" loading="lazy" onerror="this.remove()">`:""}<span class="cu-k">${esc(rub(o))} · ${esc(quand(dkey(o.date)))}</span>${i.why||i.raison||i.fav?`<span class="cu-why">${esc(i.why||i.raison||"★ Favori")}</span>`:""}<h2>${esc(titre(o))}</h2></div>${ph&&ph.credit?`<p class="cu-cred"><a href="${esc(okUrl(ph.lien))}" target="_blank" rel="noopener">${esc(ph.credit)}</a></p>`:""}<p>${esc(o.resume)}</p>${masked?`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(o.id)}">Afficher ce texte (peut révéler un résultat)</button>`:""}
  ${i.type=="news"&&(R().min==5||R().min==15)&&!masked?par("Les faits",f.quoi)+(R().min==15?par("Le contexte",f.contexte):""):""}
  ${i.type=="news"&&R().min==30&&!masked?par("Les faits",f.quoi)+(ch.length?`<ul>${ch.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"")+par("Le contexte",f.contexte)+par("L’analyse",f.analyse):""}
  <p><button type="button" class="cu-gh" data-cu="read" data-v="${esc(o.id)}">${i.type=="grand"?"Lire le grand format ("+mins(o)+" min)":"Lire la fiche complète"}${nsOn()?" · résultats possibles":""} →</button></p><p class="cu-s">Source : ${esc(o.source||"Pick & Scroll")}</p>`}
function play(){const i=prog[R().idx],segs=prog.map((x,k)=>`<i class="${k==R().idx?"cur":R().done[x.id]=="ok"?"ok":R().done[x.id]?"skip":""}"></i>`).join(""),sansVoir=i.type=="video"&&!lancee(i),cache=i.type!="video"&&masque(i);
  return top(`<span class="cu-s"><b>${R().idx+1}/${prog.length}</b> · reste ${left()>=600?Math.round(left()/60)+" min":dur(left())}</span>`)+`<div class="cu-segs">${segs}</div><div class="cu-sc">${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}<p style="margin-top:10px"><button type="button" class="cu-t" data-cu="plan">☰ Mon programme</button></p>${body(i)}${boutonGarde(i)}</div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="prev" aria-label="Précédent"${R().idx?"":" disabled"}>←</button><button type="button" class="cu-gh" data-cu="skip">Passer</button><button type="button" class="cu-cta" data-cu="next">${sansVoir?"Suivant sans regarder":cache?"Suivant sans dévoiler":i.type=="video"?"J’ai regardé":"Vu, suivant"}</button></div>`}
function completerEssentiel(){const M=manquants();if(!M.length)return;const Q=bassin(R().min,periodeRun(R()),true),P=new Map([...Q.M,...Q.A].map(x=>[x.id,x]));
  M.forEach(e=>{const i=prog.findIndex(x=>x.id==e.id||x.id=="v-"+(e.x&&e.x.k));if(i>=0){delete R().done[prog[i].id];return}
    const it=P.get(e.id)||(e.type=="news"?{id:e.id,type:"news",o:e.o,sec:lectureActu(e.o,R().min),why:"Incontournable"}:null);if(it)prog.push(Object.assign({},it,{grp:GI}))});
  R().ids=prog.map(i=>i.id);const k=prog.findIndex(x=>!R().done[x.id]);if(k>=0){R().idx=k;screen="play"}}
const libelle=e=>e.type=="match"?name(e.x):titre(e.o);
function bilan(N){const E=essentiels(N),nb=prog.filter(i=>i.x&&R().done[i.id]=="ok").length,att=attendues(N),prep=enPreparation();
  const soir=N.map(d=>{const L=E.filter(e=>e.nuit==d),ok=L.filter(couvert).length;return`<li class="${ok==L.length?"ok":""}"><b>${esc(nightLabel(d))}</b><span>${L.length?ok+"/"+L.length+" essentiel"+(L.length>1?"s":""):"Aucun incontournable"}</span></li>`}).join("");
  const vus=E.filter(couvert),non=E.filter(e=>!couvert(e));
  const jours=new Set(N),suivis=S.boost?items.filter(o=>!isGrand(o)&&dans(o,N)&&(o.joueurs||[]).some(favP)&&!PG.connuArticle(o,1)).slice(0,3):[],ev=S.boost&&!nsOn()?(sur(()=>scEvolutions())||[]).filter(x=>jours.has(x.d)).slice(0,3):[];
  return`<h3>Essentiels couverts : ${vus.length}/${E.length}</h3><ul class="cu-nuits">${soir}</ul>
  ${vus.length?`<h3>L’essentiel consulté</h3><ul class="cu-ess">${vus.slice(-6).map(e=>`<li>${esc(libelle(e))}</li>`).join("")}</ul>`:""}
  ${non.length?`<h3>Encore à voir</h3><ul class="cu-ess non">${non.slice(-6).map(e=>`<li>${esc(libelle(e))}</li>`).join("")}</ul><p><button type="button" class="cu-cta" data-cu="essentiels" style="width:100%">Voir ${non.length>1?"les "+non.length+" essentiels restants":"l’essentiel restant"}</button></p>`:""}
  ${att.length||prep?`<h3>Données encore attendues</h3><ul class="cu-ess non">${att.map(a=>`<li>${esc(nightLabel(a.d))} : ${esc(a.txt)}</li>`).join("")}${prep?`<li>${esc(nightLabel(prep.d))} : en préparation</li>`:""}</ul>`:""}
  ${suivis.length||ev.length?`<h3>Du côté de tes joueurs</h3>${ev.length?`<div class="sc">${scListeEv(ev)}</div>`:""}${suivis.map(o=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(o.id)}"><span class="cu-ic">📰</span><span><b>${esc(titre(o))}</b><span class="cu-s">${esc(quand(dkey(o.date)))}</span></span></button>`).join("")}`:""}
  ${window.CUM?CUM.bilan(prog):""}
  <p class="cu-s">${nb} match${nb>1?"s":""} parcouru${nb>1?"s":""}</p>`}
const FIN=pc=>pc>=75?"L’essentiel est rattrapé !":pc>=25?"Encore quelques infos à découvrir.":"Reprends ta nuit NBA quand tu veux.";
function end(){const r=R(),L=neufs(),ok=L.filter(i=>r.done[i.id]=="ok"),pa=L.filter(i=>r.done[i.id]=="skip").length,nv=L.filter(i=>r.done[i.id]=="nv").length,mq=L.filter(i=>r.done[i.id]=="mq").length,rst=L.length-ok.length-pa-nv-mq,pc=L.length?Math.floor(100*ok.length/L.length):0;
  /* suggestions : jamais un contenu déjà au programme ou déjà vu ; les favoris d'abord, les sujets passés en dernier */
  const C=candidats(r.min),sautes=new Set(prog.filter(i=>r.done[i.id]=="skip").flatMap(i=>i.o?(i.o.joueurs||[]).concat(i.o.equipes||[]):[])),
  poids=x=>(x.fav?2:0)-((x.o.joueurs||[]).concat(x.o.equipes||[]).some(n=>sautes.has(n))?1:0),
  plus=[...C.grands,...C.news].filter(x=>!pris(prog,x)&&!connuCu(x,1)).sort((a,b)=>poids(b)-poids(a)).slice(0,3),tps=Math.max(0,Math.round(r.t||0)),partiel=incomplete(),N=periodeRun(r),manque=manquants().length,att=attendues(N).length,ajour=ok.length&&!manque&&!att&&!partiel&&!enPreparation();
  return top()+`<div class="cu-sc"><div style="text-align:center;padding-top:6vh">${ajour?'<div class="cu-done" aria-hidden="true">🏀</div>':""}<h2 style="font-size:${ajour?54:34}px;text-transform:uppercase">${ajour?"Tu es à jour !":!rst?manque&&!att&&!partiel?"Il reste de l’essentiel":"Programme terminé !":FIN(Math.min(pc,99))}</h2><p class="cu-s">${esc(dates(N))}</p>${partiel?`<p class="cu-warn" role="status">La nuit n’est pas complète${partiel.total&&partiel.dispo<partiel.total?" : "+resultats(partiel):""}. Un complément te sera proposé à l’arrivée des nouveautés.</p>`:""}</div>
  <div class="cu-kpi cu-kpi3"><p><b>${ok.length}</b><span>vus</span></p><p><b>${pa}</b><span>ignorés</span></p><p><b>${rst}</b><span>restants</span></p></div>${nv||mq?`<p class="cu-s">${[nv?nv+" vidéo"+(nv>1?"s":"")+" non regardée"+(nv>1?"s":""):"",mq?mq+" contenu"+(mq>1?"s":"")+" resté"+(mq>1?"s":"")+" masqué"+(mq>1?"s":""):""].filter(Boolean).join(" · ")}</p>`:""}
  <div class="cu-bar" role="img" aria-label="${pc} % du programme vu"><i style="width:${pc}%"></i></div><p class="cu-s">${pc} % du programme vu · temps passé : ${dur(tps)}</p>
  ${L.length-ok.length?`<p><button type="button" class="cu-gh" data-cu="passes" style="width:100%">Voir ce que j’ai laissé de côté (${L.length-ok.length})</button></p>`:""}
  ${bilan(N)}
  ${plus.length?`<h3>Pour approfondir</h3>${plus.map(x=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(x.id)}" style="--a:${tint(x)}"><span class="cu-ic">${ecu((x.o.equipes||[])[0],28)||"📰"}</span><span><b>${esc(titre(x.o))}</b><span class="cu-s">${x.fav?"★ Favori · ":""}${esc(x.type=="grand"?"Grand format":rub(x.o))}</span></span><time>${dur(x.sec)}</time></button>`).join("")}`:""}
  <p style="text-align:center;margin-top:22px"><b>Reviens demain matin.</b><br><span class="cu-s">La NBA ne dort jamais. Toi, si.</span></p></div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="revoir">↺ Tout revoir</button><button type="button" class="cu-cta" data-cu="close">Retour à l’accueil</button></div>`}
let last="";
function render(){const zr=screen!="setup"&&R()&&R().ratt?R().ratt:screen=="setup"&&multi()?nuits(per()):null;SZCU=zr&&zr[0]||"";const sc=box.querySelector(".cu-sc"),y=sc?sc.scrollTop:0,k=screen+(R()?R().idx:"");
  box.classList.toggle("cu-anim",k!=last);box.innerHTML=({setup,plan,play,end,maj})[screen]();if(k==last){const n=box.querySelector(".cu-sc");if(n)n.scrollTop=y}last=k}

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
function tardifs(r){if(!INT||!r.ess)return[];const su=new Set(r.ess),ids=new Set(r.ids),Q=bassin(r.min,r.ratt,true),P=new Map([...Q.M,...Q.A].map(x=>[x.id,x]));
  const neufs_=essentiels(r.ratt).filter(e=>!su.has(e.id)&&!ids.has(e.id)&&!ids.has("v-"+(e.x&&e.x.k))&&!couvert(e)).map(e=>P.get(e.id)).filter(Boolean);
  const maj_=r.ids.filter(id=>r.done[id]=="ok").map(id=>P.get(id)).filter(x=>x&&evolue(x));
  return neufs_.concat(maj_)}
function actualiserPeriode(){const r=R(),N=nouveautes();if(!N.length)return resume();const{P}=objets(r);prog=r.ids.map(id=>P[id]).filter(Boolean).map(x=>(r.secs||{})[x.id]?Object.assign({},x,{sec:r.secs[x.id]}):x);
  const ajout=N.filter(x=>!r.ids.includes(x.id)).map(x=>Object.assign({},x,{grp:GI}));N.forEach(x=>delete r.done[x.id]);
  let k=prog.findIndex(x=>!r.done[x.id]);if(k<0)k=prog.length;prog.splice(k,0,...ajout);
  r.ids=prog.map(i=>i.id);r.secs=Object.fromEntries(prog.map(x=>[x.id,x.sec]));r.ess=essentiels(r.ratt).map(e=>e.id);r.idx=Math.max(0,prog.findIndex(x=>!r.done[x.id]));
  note=ajout.length?ajout.length+(ajout.length>1?" nouveautés ajoutées":" nouveauté ajoutée")+" à ton programme.":"";screen="plan";cuPing("actualise")}
/* les nouveautés qui tiennent dans le temps choisi : le nombre et la durée annoncés sont ceux du programme */
function choisir(nouv,F,m,base,total,max){const budget=m*60;let n=0;
  for(const x of nouv){if(n>=max)break;if(base.some(y=>y.id==x.id||y.type=="news"&&x.type=="news"&&doublon(y,x)))continue;if(total+x.sec>budget*1.03)continue;
    if(x.type=="news")x.grp=x.score>=80||majeur(x)?"À la une":x.fav?"Tes favoris":"L’actu";base.push(x);total+=x.sec;n++}
  return total}
const rattrapable=()=>{const L=[],C=nouveautes();if(C.length)choisir(C,{},R().min,L,0,12);return L};
/* nouveau programme : les contenus consultés restent, les nouveautés importantes passent devant, le temps restant est recalculé */
function actualiser(complement){if(R().ratt)return actualiserPeriode();const r=R(),m=r.min,nouv=nouveautes(),C=candidats(m),memeNuit=r.night==night(),P={};
  /* un contenu consulté puis actualisé redevient à voir */
  nouv.filter(evolue).forEach(x=>delete r.done[x.id]);
  tous(C).concat(C.flash||[],C.chiffres,reserve(m,night(),C)).forEach(x=>{P[x.id]=P[x.id]||x});
  const faits=memeNuit?r.ids.filter(id=>r.done[id]).map(id=>P[id]).filter(Boolean):[];
  const consomme=memeNuit&&!complement?r.ids.filter(id=>r.done[id]=="ok").reduce((a,id)=>a+((r.secs||{})[id]||(P[id]||{}).sec||0),0):0;
  const exclu=x=>!x||!jamaisVu(x);
  const F={news:C.news.filter(x=>!exclu(x)),match:C.match.filter(x=>!exclu(x)),video:C.video.filter(x=>!exclu(x)),stats:C.stats.filter(x=>!exclu(x)),grands:C.grands.filter(x=>!exclu(x)),
    perfs:exclu(C.perfs)?null:C.perfs,mods:C.mods.filter(x=>!exclu(x)),flash:memeNuit&&r.done.flash?null:C.flash,P:C.P};
  /* le temps déjà passé est décompté du budget : un « jalon » le réserve pendant la composition */
  const jalon={id:"-deja",type:"jalon",sec:consomme},base=[jalon],budget=m*60;
  let total=consomme;
  total=choisir(nouv,F,m,base,total,complement?12:m==2?2:m==5?4:6);
  /* un complément, après un programme terminé, n'ajoute que les nouveautés */
  if(!complement&&total<budget*.95)compose(m,F,base);
  const suite=alterner(range(base.filter(x=>x.type!="jalon"&&!faits.some(y=>y.id==x.id))));
  const vus=complement?faits.map(x=>Object.assign({},x,{grp:DEJA})):faits;
  prog=complement?suite.concat(vus):vus.concat(suite);
  const done={};faits.forEach(x=>done[x.id]=r.done[x.id]);
  const deja=(complement?faits.map(x=>x.id):(r.deja||[]).filter(id=>done[id]));
  S.run={per:"nuit",ess:essentiels([night()]).map(e=>e.id),night:night(),min:m,ids:prog.map(i=>i.id),deja,done,idx:0,t:memeNuit?r.t:0,connus:tous(C).map(x=>x.id),secs:Object.fromEntries(prog.map(x=>[x.id,x.sec]))};
  S.min=m;S.used=true;const k=prog.findIndex(x=>!done[x.id]);S.run.idx=Math.max(0,k);
  note=k<0?"Ton temps est écoulé : choisis un format plus long pour voir les nouveautés.":"";
  screen=prog.length?"plan":"setup";cuPing("actualise")}
function maj(){const N=nouveautes(),reste=R().ids.filter(id=>!R().done[id]).length;
  return top()+`<div class="cu-sc"><h2 style="font-size:34px">De nouvelles informations sont disponibles</h2><p><b>Actualiser mon programme ?</b></p><p class="cu-s">Tes contenus déjà consultés sont conservés. ${N.length} nouveauté${N.length>1?"s":""} · ${reste} contenu${reste>1?"s":""} restant${reste>1?"s":""} dans ton programme actuel.</p>
  ${N.slice(0,5).map(x=>{const [ic,t,u]=line(x);return`<div class="cu-row" style="--a:${tint(x)}"><span class="cu-ic">${ic}</span><span><b>${esc(t)}</b><span class="cu-s">${esc(u)}</span></span></div>`}).join("")}</div>
  <div class="cu-ft"><button type="button" class="cu-gh" data-cu="garder">Reprendre tel quel</button><button type="button" class="cu-cta" data-cu="actualiser">Actualiser</button></div>`}
async function open(how){
  if(!items.length||!night())return;
  await loadINT();AR=await loadARC()||[];await ensureRec();await Promise.race([Promise.all([ensureFeu(),dpTout()]),new Promise(r=>setTimeout(r,3000))]);note="";visit();cuPing("ouvert");
  VDISPO=candidats(15).video.length>0;
  retour(false);const first=box.hidden;box.hidden=false;document.body.style.overflow="hidden";
  if(first)try{history.pushState({cu:1},"")}catch(e){}
  if(how=="complement"){actualiser(true);save();render()}else if(how=="quick")start();else if(how=="resume"){if(nouveautes().length){screen="maj";render()}else resume()}else if(how=="revoir"){revoir();save();render()}else if(how=="retour"&&R())resume();else{screen="setup";render()}}
/* jusqu'à la prochaine nuit, rien de consulté ne disparaît : « deja » reste listé, hors temps et hors compte */
const estDeja=id=>!!R()&&(R().deja||[]).includes(id);
const neufs=()=>{const L=prog.filter(i=>!estDeja(i.id));return L.length?L:prog};
/* les contenus d'un programme enregistré, retrouvés par leur identifiant */
function objets(r){const avant_=REVOIR;if(r.revoir)REVOIR=true;try{const C=candidats(r.min),P={},Q=r.ratt&&INT?bassin(r.min,r.ratt,true):null;
  (Q?[...modules(r.min,r.ratt,true),...Object.values(blocs(r.min,r.ratt)).flat(),...Q.A,...Q.M,...Q.V,...Q.A.filter(x=>x.o),...items.filter(o=>isGrand(o)).map(o=>({id:o.id,type:"grand",o,fav:false,sec:mins(o)*60,grp:GG,why:GENRES[o.genre]||"Grand format"})),...C.stats,...C.chiffres,...reserve(r.min,r.ratt[0],C)]:[C.flash,C.perfs,C.scout,...C.mods,...modules(r.min,[night()],true),...C.news,...C.match,...C.video,...C.chiffres,...C.grands,...reserve(r.min,night(),C)]).forEach(x=>{if(x)P[x.id]=P[x.id]||x});
  if(!Q)C.news.forEach(n=>n.grp=n.score>=80?"À la une":n.fav?"Tes favoris":"L’actu");return{P,C}}finally{REVOIR=avant_}}
/* tout revoir : le programme complet de la période et du format choisis, comme si rien n'avait été vu.
   L'historique n'est pas effacé : ce qui a déjà été consulté reste signalé « déjà vu ». */
function revoir(){const N=multi()?nuits(per()):null;REVOIR=true;let connus;try{prog=build();connus=tous(candidats(S.min)).map(x=>x.id)}finally{REVOIR=false}
  if(!prog.length){note=RIEN;screen="setup";return}
  S.used=true;noterProposes();S.run={revoir:true,ratt:N||undefined,per:per(),night:night(),min:S.min,ids:prog.map(i=>i.id),deja:[],done:{},idx:0,t:0,connus,secs:Object.fromEntries(prog.map(x=>[x.id,x.sec])),ess:essentiels(N||[night()]).map(e=>e.id)};
  note="";cuPing("revoir");lancer()}
const consulte=()=>!!R()&&Object.keys(R().done).length>0;
const DEJA="Déjà vu";
function nouveau(){const old=R()&&R().night==night()?R():null,P=old?objets(old).P:{},avant=old?old.ids.filter(id=>old.done[id]).map(id=>P[id]).filter(Boolean):[];
  let N=multi()?nuits(per()):null;prog=build();
  let deja=avant.filter(x=>!prog.some(y=>y.id==x.id));
  /* plus rien de neuf (brief, flash et performances mis à part) : la nuit reste à revoir */
  if(!prog.some(i=>!["flash","perfs","radar","avenir","pick"].includes(i.type))){REVOIR=true;try{const tout=build();deja=tout.concat(deja.filter(x=>!tout.some(y=>y.id==x.id)))}finally{REVOIR=false}prog=[]}
  deja=deja.map(x=>Object.assign({},x,{grp:DEJA}));prog=prog.concat(deja);S.used=true;
  S.run={ratt:N||undefined,per:per(),night:night(),min:S.min,ids:prog.map(i=>i.id),deja:deja.map(i=>i.id),done:Object.fromEntries(deja.map(x=>[x.id,old&&old.done[x.id]||"ok"])),idx:0,t:0,connus:tous(candidats(S.min)).map(x=>x.id),secs:Object.fromEntries(prog.map(x=>[x.id,x.sec])),ess:essentiels(N||[night()]).map(e=>e.id)};noterProposes()}
const toutVu=()=>prog.length&&prog.every(i=>R().done[i.id]);
const REVU="Tu as tout vu pour l’instant : la nuit reste à revoir jusqu’à la prochaine mise à jour.";
function lancer(){cuPing("demarre");cuPing("duree-"+R().min);screen="play"}
const RIEN="Rien à afficher pour l’instant. Les nouveautés apparaîtront ici dès leur arrivée.";
function start(){nouveau();if(!prog.length){note=RIEN;screen="setup";return render()}if(toutVu()){note=REVU;screen="plan"}else lancer();save();render()}
/* reprise : exactement les mêmes contenus, dans le même ordre */
function resume(){S.min=R().min;const{P}=objets(R());
  /* programme d'une nuit précédente repris « tel quel » : ce qui n'existe plus n'est pas inventé, il sort de la liste */
  /* un article retiré depuis le programme est annoncé, jamais compté comme consulté */
  const otes=R().ids.filter(id=>!/^([mvs]-|radar-|avenir-|brief$|perfs$|flash$|pick-|mod-)/.test(id)&&!items.some(o=>o.id==id)).length;
  if(otes)note=otes+(otes>1?" contenus de ton programme ont été retirés ou corrigés : ils en sortent.":" contenu de ton programme a été retiré ou corrigé : il en sort.");
  const cur=R().ids[R().idx];prog=R().ids.map(id=>P[id]&&estDeja(id)?Object.assign({},P[id],{grp:DEJA}):P[id]).filter(x=>x&&!(x.type=="video"&&VBAD[x.rc.youtubeId])).map(x=>(R().secs||{})[x.id]?Object.assign({},x,{sec:R().secs[x.id]}):x);if(!prog.length)nouveau();R().ids=prog.map(i=>i.id);
  let k=prog.findIndex(x=>x.id==cur&&!R().done[x.id]);if(k<0)k=prog.findIndex(x=>!R().done[x.id]);R().idx=Math.max(0,k);screen=k<0?"end":"play";save();render()}
setInterval(()=>{if(!box.hidden&&screen=="play"&&!document.hidden&&R()){R().t=(R().t||0)+1;if(R().t%10==0)save()}},1000);
function hideCu(){stop();SZCU="";if(screen=="play"&&R()){const i=prog[R().idx];if(i)cuPing("abandon-"+i.type)}box.hidden=true;box.innerHTML="";document.body.style.overflow="";cuAccueil()}
const close=()=>{if(history.state&&history.state.cu)history.back();else hideCu()};
window.cuFermer=()=>{if(box.hidden)return false;hideCu();return true};
function fin(r){screen="end";rattrape(r);save();const vus=prog.filter(x=>r.done[x.id]=="ok").length;cuPing("termine");if(vus==prog.length)cuPing("complet");else if(vus>=.75*prog.length)cuPing("essentiel")}
/* toutes les cartes masquées passées d'un geste : elles restent « masquées », rien n'est compté comme lu */
function sauterVoiles(){const r=R();voiles().forEach(x=>r.done[x.id]="mq");note="";let n=prog.findIndex((x,k)=>k>r.idx&&!r.done[x.id]);if(n<0)n=prog.findIndex(x=>!r.done[x.id]);if(n<0)fin(r);else r.idx=n}
function move(voulu){const r=R(),it=prog[r.idx],id=it.id,st=etatApres(it,voulu);if(st=="ok"||r.done[id]!="ok")r.done[id]=st;stop();note="";if(!estDeja(id)||st=="ok")retient(it,r.done[id],r.min);
  if(st=="ok"){S.seen[id]=S.seen[id]||night();for(const k in S.seen)if(nDays(night(),S.seen[k])>10)delete S.seen[k]}else if(st=="skip")cuPing("passe-"+it.type);
  let n=prog.findIndex((x,k)=>k>r.idx&&!r.done[x.id]);if(n<0)n=prog.findIndex(x=>!r.done[x.id]);if(n<0)fin(r);else r.idx=n}
addEventListener("popstate",e=>{if(!box.hidden&&!(e.state&&(e.state.cu||e.state.rd)))hideCu()});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!box.hidden&&$("rd").hidden&&$("fmd").hidden)close()});
box.addEventListener("change",e=>{if(e.target.id=="cuTeam"&&e.target.value){monToggle("teams",e.target.value);render()}});
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-cu]");if(!b)return;const a=b.dataset.cu,v=b.dataset.v;
  if(a=="open"){const p=e.target.closest("[data-min]");if(p){S.min=+p.dataset.min;save()}return open()}
  if(a=="per"&&box.hidden){S.per=v;save();cuAccueil();const n=document.querySelector(`.mcu [data-cu="per"][data-v="${v}"]`);if(n)n.focus({preventScroll:true});return}
  if(a=="per"){S.per=v;note=""}
  if(a=="pick"){S.min=+b.dataset.min;save();cuAccueil();const n=document.querySelector(`.mcu [data-min="${S.min}"]`);if(n)n.focus({preventScroll:true});return}
  if(a=="quick"||a=="resume"||a=="complement"||a=="revoir"&&box.hidden)return open(a);
  if(a=="close")return close();
  if(a=="retour")return open(a);
  if(a=="sansretour")return retour(false);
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
  else if(a=="min")S.min=+v;else if(a=="boost")S.boost=!S.boost;else if(a=="essentiels")completerEssentiel();else if(a=="unteam")monToggle("teams",v);
  else if(a=="go"){nouveau();if(prog.length){note=toutVu()?REVU:"";screen="plan"}else{note=RIEN;screen="setup"}}
  else if(a=="setup")screen="setup";else if(a=="start"){if(Object.keys(R().done).length)screen="play";else lancer()}else if(a=="plan"){stop();screen="plan"}
  else if(a=="jump"){stop();R().idx=+b.dataset.k;screen="play"}
  else if(a=="reveal"){shown.add(v);rerender();renderGames()}else if(a=="video")shown.add("v"+v);
  else if(a=="devoile")voiles().forEach(x=>shown.add(x.id));else if(a=="sautevoiles")sauterVoiles();
  else if(a=="next")move("ok");else if(a=="skip")move("skip");else if(a=="prev"){stop();R().idx--}
  save();render()});
/* une main : glisser vers la gauche = suivant, vers la droite = précédent */
let tx=0,ty=0;
box.addEventListener("touchstart",e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
box.addEventListener("touchend",e=>{if(screen!="play"||e.target.closest("iframe,.cu-ft,.cu-top,select"))return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
  if(Math.abs(dx)<80||Math.abs(dy)>50||tx<30||tx>innerWidth-30)return;if(dx<0)move("ok");else if(R().idx){stop();R().idx--}else return;save();render()},{passive:true});
/* après un rechargement, l'entrée d'historique de l'ancien écran ne doit pas bloquer « retour » */
if(history.state&&history.state.cu)try{history.replaceState(null,"")}catch(e){}
/* le format choisi est un maximum : quand la matière manque, l'accueil le dit avant le lancement */
const reel=()=>{if(!PRET)return"";const L=sur(build)||[],t=sum(L);return L.length&&t<S.min*60*(S.min==2?.6:.85)?`<span class="mcu-neuf">≈ ${dur(t)} de contenu réel pour l’instant</span>`:""};
let PRET=false;
window.catchUpBanner=()=>{suivi();
  const L=((J.scores||{}).matchs)||[],teams=L.slice(0,3).flatMap(m=>[m.ext,m.dom]),n=night();
  const short={2:"Express",5:"Essentiel",15:"Highlights",30:"Immersion"};
  const e=matinee(),r=R(),meme=!r||!r.per||r.per==per(),fini=!!(r&&n&&r.night===n&&meme&&r.min==S.min&&r.ids.every(id=>r.done[id])),R2=fini&&!absent()?sur(rattrapable)||[]:[],plus=R2.length,duree=Math.max(1,Math.round(sum(R2)/60));
  const titreE=e&&(e.etat=="sans"?ETATS.sans[1]:e.etat=="retard"?ETATS.retard[1]+" · Dernières données fiables disponibles":ETATS[e.etat][1]+" · "+resultats(e));
  const detail=e&&[n?(e.d&&e.d!=n?nuitCourte(n).replace("Nuit du","Dernière nuit :"):nuitCourte(n)):"",heureMaj(e.maj),e.etat!="retard"&&e.prov?e.prov+" provisoire"+(e.prov>1?"s":""):"",e.etat!="retard"&&e.feuilles>0?e.feuilles+" feuille"+(e.feuilles>1?"s":"")+" à venir":"",e.reportes?e.reportes+" reporté"+(e.reportes>1?"s":""):""].filter(Boolean).join(" · ");
  /* à jour : seulement si la nuit est complète (Morning Ready) */
  if(fini){const{P}=objets(r);prog=box.hidden?r.ids.map(id=>P[id]).filter(Boolean):prog}
  const reste=fini?manquants().length:0,ajour=fini&&!plus&&!absent()&&!reste,sur_=(!e||e.etat=="prete"||e.etat=="sans")&&!(fini&&(attendues(periodeRun(r)).length||enPreparation())),
    vu=!!(r&&n&&r.night===n&&r.ids.length&&r.ids.every(id=>r.done[id]))&&!plus&&!absent()&&sur_&&(!e||e.etat!="sans")&&(r.min==S.min||!(sur(rattrapable)||[]).length);
  return`<div class="mcu"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="26"/><path d="M4 100H196"/></svg>
  <span class="k"><span>My Catch <i>Up</i></span>${e?`<small class="mr mr-${vu?"vu":e.etat}">${vu?"Déjà vu":ETATS[e.etat][0]}</small>`:n?`<small>${esc(nightLabel(n))}</small>`:""}</span>
  <span class="h">Ta nuit NBA,<em>à ton rythme.</em></span>
  ${e?`<span class="n">${teams.length?`<span>${teams.map(t=>ecu(t,30)).join("")}</span>`:""}<span class="mr-t" role="status"><b>${esc(vu?"Tu as déjà vu ta nuit · "+resultats(e):titreE)}</b><small>${esc(detail)}</small></span></span>`:L.length?`<span class="n"><span>${teams.map(t=>ecu(t,30)).join("")}</span>${L.length} match${L.length>1?"s":""}</span>`:""}
  ${absent()?`<span class="mcu-abs"><b>${resumeAbs().txt}</b>${resumeAbs().k?`<small>${resumeAbs().k} info${resumeAbs().k>1?"s":""} sur tes joueurs et équipes</small>`:""}</span>`:""}
  ${n?choixPeriode("mcu-per"):""}
  <span class="q">Tu as combien de temps ?<button type="button" class="mcu-perso" data-cu="open" aria-label="Personnaliser : favoris et spoilers">⚙ Réglages</button></span>
  <span class="m">${[2,5,15,30].map(k=>`<button type="button" data-cu="pick" data-min="${k}"${S.min==k?' class="on" aria-pressed="true"':' aria-pressed="false"'}><b>${k}<u>min</u></b><small>${short[k]}</small></button>`).join("")}</span>`+
  (plus?`<span class="mcu-neuf">${plus} nouveauté${plus>1?"s":""} depuis ton dernier passage</span><button type="button" class="mcu-go" data-cu="complement"><i>▶</i>Rattraper les nouveautés · ${duree} min</button>`:ajour?`<span class="mcu-neuf mcu-ok">${sur_?"✓ Tu es à jour":"✓ Programme terminé · la nuit n’est pas encore complète"}</span><button type="button" class="mcu-go" data-cu="revoir"><i>▶</i>${vu?"Revoir ma nuit":"Revoir mon programme"} depuis le début</button><button type="button" class="mcu-sec" data-cu="resume">Voir mon bilan</button>`:fini&&reste?`<span class="mcu-neuf">${reste} incontournable${reste>1?"s":""} encore à voir</span><button type="button" class="mcu-go" data-cu="resume"><i>▶</i>Voir mon bilan</button>`:unfinished()&&R().min==S.min&&(!R().per||R().per==per())&&(per()!="nuit"||R().night==n)?`<button type="button" class="mcu-go" data-cu="resume"><i>▶</i>Reprendre mon programme${R().night!=n?" du "+esc(quand(R().night)):""}</button>`:reel()+`<button type="button" class="mcu-go" data-cu="quick"><i>▶</i>Lancer mes ${S.min} min</button>`)+(!ajour&&r&&r.night===n&&Object.keys(r.done).length?`<button type="button" class="mcu-sec" data-cu="revoir">↺ Tout revoir depuis le début</button>`:"")+`</div>`};
/* pour js/modules.js : retrouver une carte du programme et redessiner après un vote ou une réponse */
window.cuCarte=id=>prog.find(x=>x.id==id);window.cuRedessine=()=>{if(!box.hidden)render()};
/* historique effacé : les favoris et le format choisi restent */
window.cuOublie=()=>{try{localStorage.removeItem("nba:modules")}catch(e){}S.seen={};S.modVus={};S.run=null;S.per="";S.vue="";S.used=false;RV.clear();save()};
visit();cuAccueil();
/* préchargement au calme : le programme s'ouvre sans attendre */
setTimeout(async()=>{try{const[,a]=await Promise.all([loadINT(),loadARC(),ensureRec()]);AR=a||AR;PRET=true;cuAccueil();if(S.used){await Promise.all([ensureFeu(),dpTout()]);cuAccueil()}}catch(e){}},2500);
})();
