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

/* tout ce qui peut entrer dans un programme de m minutes, avec sa durée de lecture dans ce format */
function candidats(m){
  const d=night(),M=matches(),P=habits();POP={};
  const recent=items.filter(o=>{if(isGrand(o)||!d)return false;const k=nDays(dkey(o.date),d);return k>=-1&&k<=2});
  recent.forEach(o=>(o.joueurs||[]).forEach(p=>POP[p]=(POP[p]||0)+1));
  const fav=o=>!!S.boost&&((o.equipes||[]).some(t=>MON.teams.includes(t))||(o.joueurs||[]).some(p=>MON.players.includes(p)));
  const lect=o=>{const f=o.fiche||{};if(m==2)return Math.min(sec(o._t+" "+o._r),25);if(m==5)return Math.min(sec([o._t,o._r,f.quoi].join(" ")),45);if(m==15)return Math.min(sec([o._t,o._r,f.quoi,f.contexte].join(" ")),100);return Math.min(sec([o._r,f.quoi,f.contexte,f.analyse,[].concat(f.chiffres||[]).join(" ")].join(" ")),150)};
  /* les comptes rendus de match font doublon avec les cartes de match, sauf pour un favori */
  /* d'une nuit à l'autre : une histoire déjà suivie n'est pas resservie sous un autre titre */
  const suivis=items.filter(o=>d&&nDays(d,dkey(o.date))<=5&&PG.connu("a:"+o.id,1)).map(o=>({o}));
  const redite=o=>PG.etat("a:"+o.id)!="maj"&&!catsOf(o).includes("officiel")&&suivis.some(v=>v.o.id!=o.id&&dkey(v.o.date)<dkey(o.date)&&doublon(v,{o}));
  const news=recent.filter(o=>!redite(o)&&(!catsOf(o).includes("matchs")||fav(o)&&!M.some(y=>(o.equipes||[]).includes(y.x.dom)&&(o.equipes||[]).includes(y.x.ext)))).map(o=>{const f=fav(o),c=catsOf(o);
    const n=RECO.noterActu(o,{jour:d,fav:f,P,pop:POP,propose:S.seen[o.id]}),x={id:o.id,type:"news",o,fav:f,cat:c.includes("blessures")?"Blessures":c.includes("mercato")?"Mercato":c.includes("francais")?"Français":"Actus",score:n.score,parts:n.parts,theme:n.theme,sec:lect(o)};
    x.raison=RECO.raison(x,f);return x}).sort((a,b)=>b.score-a.score||byDate(a.o,b.o)).filter((c,i,L)=>!EV.has(c.id)||L.findIndex(z=>EV.get(z.id)===EV.get(c.id))==i);
  const match=M.map(y=>Object.assign({},y,{id:"m-"+y.x.k,type:"match",grp:"Les matchs",sec:m==30?50:25}));
  const video=M.filter(y=>y.rc).map(y=>Object.assign({},y,{id:"v-"+y.x.k,type:"video",grp:"Résumés vidéo",sec:VDUR[y.rc.youtubeId]||y.rc.duree||VID}));
  const tops=M.filter(y=>y.top).sort((a,b)=>b.fav-a.fav||(imm()?0:b.pts-a.pts)),perfs=tops.length?{id:"perfs",type:"perfs",grp:"Performances",L:tops.slice(0,m==5?3:m==15?5:tops.length),sec:m==5?25:m==15?40:70}:null;
  const chiffres=M.map(y=>({y,f:FEU[feuilleKey(d,y.x)]})).filter(z=>z.f&&z.f.equipes&&z.f.equipes.length==2).map(z=>Object.assign({},z.y,{id:"s-"+z.y.x.k,type:"stats",f:z.f,grp:"Les chiffres des matchs",sec:60}));
  const stats=chiffres.slice(0,3); /* « chiffres » garde tous les matchs, pour retrouver ceux déjà consultés */
  const grands=items.filter(o=>isGrand(o)&&d&&Math.abs(nDays(d,dkey(o.date)))<=5&&(o.genre!="recap")).sort(byDate)
    .map(o=>{const h=RECO.habitude(P,RECO.themesDe(o)),x={id:o.id,type:"grand",o,fav:fav(o),grp:"Grands formats",sec:mins(o)*60,score:h.v,theme:h.t};x.raison=RECO.raison(x,x.fav);return x}).sort((a,b)=>b.fav-a.fav||(!!S.seen[a.id])-(!!S.seen[b.id])||b.score-a.score);
  const flash=match.some(y=>!connuCu(y,m))||news.some(y=>!connuCu(y,m))?{id:"flash",type:"flash",grp:"La nuit en bref",M:M.slice(0,3),N:news.filter(n=>!PG.connuArticle(n.o,1)&&(m>2||n.fav||RECO.incontournable(n))).slice(0,3),total:M.length,sec:45}:null;
  return{news,match,video,perfs,stats,chiffres,grands,flash,P}}

/* My Progress : ce qui est déjà connu n'est pas reproposé ; une évolution le rend de nouveau proposable */
const sait=id=>PG.connu(id,1);
function connuCu(x,m){if(!x||REVOIR)return false;
  if(x.type=="news")return PG.connuArticle(x.o,m>=30?3:1);
  if(x.type=="grand")return PG.connu("a:"+x.o.id,1);
  if(x.type=="match"){const k=x.x.k;return PG.etat("sc:"+k)!="maj"&&(sait("mc:"+k)||sait("sc:"+k)||sait("fm:"+k))}
  if(x.type=="video")return sait("v:"+x.rc.youtubeId)||sait("vm:"+x.x.k);
  if(x.type=="stats")return sait("fm:"+x.x.k);
  return false}
const evolue=x=>x.o?PG.etat("a:"+x.o.id)=="maj":x.type=="match"?PG.etat("sc:"+x.x.k)=="maj":x.type=="stats"?PG.etat("fm:"+x.x.k)=="maj":false;
/* ce que « Vu, suivant » ou « Passer » apprend au site ; un score resté masqué n'est pas compté comme connu */
function retient(i,st,m){const e=st=="ok"?"f":"i",vu=k=>!nsOn()||shown.has(k);
  if(i.o)PG.note("a:"+i.o.id,e,i.type=="grand"||m<15?1:m<30?2:3);
  else if(i.type=="match"){PG.note("mc:"+i.x.k,e,1);if(st=="ok"&&vu(i.x.k))PG.note("sc:"+i.x.k,"f",3)}
  else if(i.type=="video"){PG.note("v:"+i.rc.youtubeId,e,3,null);PG.note("vm:"+i.x.k,e,3,null)}
  else if(i.type=="stats"){if(st!="ok"||vu(i.x.k))PG.note("fm:"+i.x.k,e,3)}}
const SEUIL=RECO.REGLES.seuil,INC=RECO.incontournable;
const pris=(L,x)=>L.some(y=>y.id==x.id);
/* personnalisé : mis en avant par un favori ou une habitude, sans être un fait majeur */
const perso=x=>(x.fav||!!x.theme)&&!INC(x);
function compose(m,C,out){
  const budget=m*60;let total=out.reduce((a,i)=>a+i.sec,0);
  const add=it=>{if(!it||pris(out,it)||connuCu(it,m)||total+it.sec>budget*1.03)return false;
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
  if(m==2){add(C.flash);majeurActu();actus(2-out.filter(i=>i.type=="news").length)}
  if(m==5){majeurActu();grandMatch();cartes(3+h("matchs")-moins("matchs"),4);add(C.perfs);actus(6+h("mercato")+h("blessures"))}
  if(m==15){majeurActu();grandMatch();videos(1+h("videos"),3);cartes(3+h("matchs")-moins("matchs"),3);add(C.perfs);
    if(h("stats"))C.stats.slice(0,2).forEach(add);if(h("grands"))C.grands.slice(0,1).forEach(add);
    actus(5);videos(2+h("videos")-moins("videos"),3);actus(3);if(!C.video.length){C.stats.slice(0,2).forEach(add);C.grands.slice(0,1).forEach(add)}}
  if(m==30){majeurActu();grandMatch();videos(2+h("videos"),3);C.grands.slice(0,3+h("grands")).forEach(add);if(!moins("stats"))C.stats.forEach(add);cartes(4+h("matchs"),2);add(C.perfs);actus(9);videos(3+h("videos")-moins("videos"),3)}
  completer(m,C,out,budget,add);
  return out}
/* le temps annoncé n'est pas atteint : on élargit seulement avec ce qui vaut le détour, jamais pour remplir */
function completer(m,C,out,budget,add){
  if(m==2)return;
  const tot=()=>out.reduce((a,i)=>a+i.sec,0),manque=()=>tot()<budget*.95,a=(it,grp)=>{if(it&&manque()&&add(it)&&grp)it.grp=grp};
  const actu=()=>{for(const c of C.news){if(!manque())return;if(c.score<SEUIL[m]||out.some(x=>x.type=="news"&&doublon(x,c)))continue;a(c,c.fav?"Tes favoris":"L’actu")}};
  actu();C.match.forEach(y=>{if((imm()||y.fav||y.x.niveau>=3)&&!pris(out,{id:"v-"+y.x.k}))a(y)});
  if(m>5)C.stats.forEach(x=>a(x))}
const RANG=["La nuit en bref","À la une","Les matchs","Résumés vidéo","Performances","Les chiffres des matchs","Tes favoris","L’actu","Grands formats"];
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
const favP=p=>MON.players.includes(p),favT=t=>MON.teams.includes(t);
/* un compte rendu n'entre que s'il cite un joueur favori : sinon la carte du match suffit */
const utile=o=>!isGrand(o)&&(!catsOf(o).includes("matchs")||(o.joueurs||[]).some(favP)||actuEss(o));
/* tout ce qui s'est passé pendant les nuits N ; tout=true garde aussi le déjà vu (reprise d'un programme) */
function bassin(m,N,tout){
  const M=[],V=[];N.forEach((d,i)=>(INT.nuits[d]||[]).forEach(x=>{if(!tout&&(sait("mc:"+x.k)||sait("sc:"+x.k)||sait("vm:"+x.k)))return;const f=[x.ext,x.dom].find(favT),j=MON.players.find(p=>[x.ext,x.dom].includes(teamOfPlayer(p)));
    const why=(f?"Ton équipe : "+shortT(f):j?"L’équipe de "+j:imm()?"Match de ton absence":x.niveau>=5?"Parmi les plus intenses":"Bien noté")+" · "+jSem(d);
    const base={x,nuit:d,top:"",fav:!!(f||j),why,score:(imm()?0:x.niveau*14+x.note)+(f||j?45:0)-(N.length-1-i)*3};
    M.push(Object.assign({},base,{id:"m-"+x.k,type:"match",sec:m==30?50:25,grp:base.fav?GF:GM}));
    const r=recapOf(d,x,AR);if(r&&r.lecture!==false&&!VBAD[r.youtubeId])V.push(Object.assign({},base,{id:"v-"+x.k,type:"video",rc:r,sec:VDUR[r.youtubeId]||r.duree||VID,grp:base.fav?GF:GM}))}));
  const depuis=new Date(Date.parse(N[0])-864e5).toISOString().slice(0,10),P=habits();
  const A=items.filter(o=>utile(o)&&(tout||!PG.connuArticle(o,1))&&dkey(o.date)>depuis).map(o=>{
    const p=(o.joueurs||[]).find(favP),t=(o.equipes||[]).find(favT),c=catsOf(o),maj=MAJEUR.test(o._t+" "+o._r);
    const why=p?"Ton joueur : "+p:t?"Ton équipe : "+shortT(t):o.rumeur&&o.rumeur.degre=="officiel"?"Annonce officielle":maj?"Fait marquant":c.includes("francais")?"Un Français concerné":o.une?"À la une":"Actu récente";
    return{id:o.id,type:"news",o,fav:!!(p||t),cat:rub(o),why,maj,grp:p||t?GF:GC,score:RECO.noterActu(o,{jour:night(),fav:!!(p||t),P,pop:POP,propose:S.seen[o.id]}).score+(p?20:0)+Math.max(0,nDays(night(),dkey(o.date)))*9,
      sec:Math.min(sec([o._t,o._r,m>5?(o.fiche||{}).quoi:""].join(" ")),m==2?25:m==5?45:100)}}).sort((a,b)=>b.score-a.score).filter((c,i,L)=>!EV.has(c.id)||L.findIndex(z=>EV.get(z.id)===EV.get(c.id))==i);
  M.sort((a,b)=>b.score-a.score);V.sort((a,b)=>b.score-a.score);
  return{M,V,A}}
/* ---- L'essentiel d'une période : court, déterministe, et le seul critère pour dire « à jour » ---- */
const GRAVE=/transfert|échangé|échange officiel|saison terminée|forfait pour la saison|rupture|limogé|licencié|suspendu|retraite/i;
const actuEss=o=>!isGrand(o)&&(!!o.une||!!(o.rumeur&&o.rumeur.degre=="officiel"&&MAJEUR.test(o._t+" "+o._r))||!o.rumeur&&GRAVE.test(o._t+" "+o._r));
function essentiels(N){const out=[];N.forEach(d=>{
    ((INT&&INT.nuits&&INT.nuits[d])||[]).filter(x=>!imm()&&x.niveau>=5).sort((a,b)=>b.note-a.note).slice(0,1).forEach(x=>out.push({id:"m-"+x.k,type:"match",x,nuit:d}));
    items.filter(o=>dkey(o.date)==d&&actuEss(o)&&!(EV.has(o.id)&&out.some(y=>y.o&&EV.get(y.id)===EV.get(o.id)))).map(o=>({id:o.id,type:"news",o,nuit:d,p:RECO.noterActu(o,{jour:d,P:{},pop:POP}).score}))
      .sort((a,b)=>b.p-a.p).filter((y,i,L)=>!L.slice(0,i).some(z=>doublon(z,y))&&!out.some(z=>z.o&&doublon(z,y))).slice(0,2).forEach(y=>out.push(y))});
  return out}
function couvert(e){const d=(R()&&R().done)||{};if(e.type=="match"){const k=e.x.k;return d["m-"+k]=="ok"||d["v-"+k]=="ok"||sait("mc:"+k)||sait("sc:"+k)||sait("vm:"+k)||sait("fm:"+k)}
  return d[e.id]=="ok"||PG.connuArticle(e.o,1)||prog.some(y=>y.o&&d[y.id]=="ok"&&doublon(y,e))}
const periodeRun=r=>r&&r.ratt?r.ratt:[night()];
const manquants=()=>R()&&INT?essentiels(periodeRun(R())).filter(e=>!couvert(e)):[];
/* meilleur marqueur de chaque match de la période, lu dans les feuilles */
const marqueur=(d,x)=>{const f=FEU[feuilleKey(d,x)];let b=null;((f&&f.equipes)||[]).forEach(E=>(E.joueurs||[]).forEach(j=>{if(!b||+j.pts>b.pts)b={n:j.joueur,pts:+j.pts||0,trb:+j.trb||0,ast:+j.ast||0}}));return b};
function blocs(m,N){const fin=N[N.length-1],out={};
  const L=[];N.forEach(d=>((INT.nuits[d])||[]).forEach(x=>{const b=marqueur(d,x);if(b)L.push({x,nuit:d,pts:b.pts,fav:favP(b.n),top:b.n+" · "+b.pts+" pts, "+b.trb+" reb, "+b.ast+" pd"})}));
  L.sort((a,b)=>b.fav-a.fav||(imm()?0:b.pts-a.pts));
  if(L.length&&!imm())out.perfs={id:"perfs",type:"perfs",per:true,grp:GP,L:L.slice(0,m==5?3:m==15?5:8),sec:m==5?25:m==15?40:70};
  const S0=soiree();if(S0&&S0.L.length)out.avenir={id:"avenir-"+S0.d,type:"avenir",grp:GA,d:S0.d,L:S0.L.slice().sort((a,b)=>([b.ext,b.dom].some(favT)-[a.ext,a.dom].some(favT))||a.t-b.t).slice(0,m==5?2:4),sec:m==5?15:25};
  const R0=items.filter(o=>!isGrand(o)&&o.rumeur&&N.includes(dkey(o.date))&&!PG.connuArticle(o,1)).map(o=>({id:o.id,o,p:RECO.noterActu(o,{jour:fin,P:{},pop:POP}).score})).sort((a,b)=>b.p-a.p)
    .filter((y,i,A)=>!A.slice(0,i).some(z=>doublon(z,y)));
  if(R0.length>1)out.radar={id:"radar-"+fin,type:"radar",grp:GR,L:R0,sec:m==5?25:40};
  return out}
/* ---- Rattrapage d'une période : l'essentiel d'abord, puis tes favoris, puis la profondeur que permet le temps ---- */
function rattrapage(m,N){
  const {M,V,A}=bassin(m,N,REVOIR),budget=m*60,out=[];let total=0;
  const add=(it,grp)=>{if(!it||total+it.sec>budget*1.03||pris(out,it))return false;out.push(grp?Object.assign(it,{grp}):it);total+=it.sec;return true};
  const actu=(x,grp)=>!out.some(y=>y.type=="news"&&doublon(x,y))&&add(x,grp);
  const match=(y,grp)=>!out.some(z=>z.x&&z.x.k==y.x.k)&&add(y,grp);
  const E=essentiels(N),news=new Map(A.map(x=>[x.id,x])),mats=new Map(M.map(y=>[y.id,y]));
  /* les plus récents d'abord : en 2 minutes, ce sont eux qui comptent */
  E.slice().reverse().forEach(e=>{if(e.type=="match"){const y=mats.get(e.id);if(!y)return;const v=m>=15&&V.find(v=>v.x.k==e.x.k);if(!(v&&match(v,GI)))match(y,GI)}
    else{const x=news.get(e.id);if(x)actu(x,GI)}});
  const max={2:[2,1,1,0,0],5:[3,2,3,0,0],15:[5,4,8,3,1],30:[8,7,14,5,3]}[m];
  let n=0;for(const x of A){if(n>=max[0])break;if(x.fav&&actu(x))n++}
  n=0;for(const y of M){if(n>=max[0])break;if(y.fav&&match(y))n++}
  const X=REVOIR?{}:blocs(m,N);
  if(m>=5){add(X.perfs);add(X.avenir)}
  let nv=0;for(const v of V){if(nv>=max[3])break;if((v.fav||imm()||v.x.niveau>=(m<30?4:3))&&match(v))nv++}
  n=0;for(const y of M){if(n>=max[1])break;if((imm()||y.x.niveau>=(m<15?4:3))&&match(y))n++}
  if(m>=5&&X.radar){const L=X.radar.L.filter(y=>!out.some(z=>z.o&&doublon(z,y))).slice(0,m==5?3:5);if(L.length>1)add(Object.assign({},X.radar,{L}))}
  /* une rubrique à la fois : blessures, mercato, Français, rookies ne se font pas évincer par la plus fournie */
  const vus={};n=0;const reste=A.filter(x=>!x.fav&&!(X.radar&&out.some(z=>z.type=="radar"&&z.L.some(y=>y.id==x.id))));
  for(let tour=1;tour<=max[2]&&n<max[2];tour++)for(const x of reste){if(n>=max[2])break;if((vus[x.cat]||0)>=tour)continue;if(actu(x)){vus[x.cat]=(vus[x.cat]||0)+1;n++}}
  const GFm=items.filter(o=>isGrand(o)&&N.includes(dkey(o.date))&&(REVOIR||!PG.connu("a:"+o.id,1))).sort(byDate);
  for(const o of GFm.slice(0,max[4]))add({id:o.id,type:"grand",o,fav:false,sec:mins(o)*60,grp:GG,why:GENRES[o.genre]||"Grand format"});
  if(m==30)M.slice(0,4).forEach(y=>{const f=FEU[feuilleKey(y.nuit,y.x)];if(f&&f.equipes&&f.equipes.length==2)add(Object.assign({},y,{id:"s-"+y.x.k,type:"stats",f,sec:60,grp:GM}))});
  /* temps restant : d'autres faits réels de la période, jamais deux fois le même */
  if(m>2)for(const x of A){if(total>=budget*.95)break;if(x.fav||x.maj||x.o.une||x.score>=SEUIL[m])actu(x)}
  if(m>2)for(const y of M){if(total>=budget*.95)break;if(imm()||y.x.niveau>=3)match(y)}
  const R2=[GI,GF,GM,GC,GP,GR,GG,GA];return out.sort((a,b)=>R2.indexOf(a.grp)-R2.indexOf(b.grp))}
/* point de départ : la dernière nuit rattrapée (au premier passage, la dernière visite connue) */
/* une simple visite ne vaut rattrapage que pour qui n'a jamais lancé de programme */
/* rien avant le calendrier : sans lui, la « dernière nuit » connue est périmée.
   Un repère antérieur à la première visite est forcément faux : on le remet à la nuit en cours */
function suivi(){const n=CAL?night():"";if(!n||!INT)return;let p="";try{p=(JSON.parse(localStorage.getItem("nba:visite"))||{}).premier||""}catch(e){}
  const faux=!!(S.vue&&p)&&S.vue<new Date(Date.parse(p)-3*864e5).toISOString().slice(0,10);
  if((!S.vue||faux||!S.used&&manquees().length<2)&&S.vue!=n){S.vue=n;save()}}
/* fin d'un programme : on n'avance que jusqu'à la dernière nuit dont rien n'a été passé */
function rattrape(r){const n=night();if(!n)return;
  if(!r.ratt){const e=etatSoiree(n);if((!e||e[0]=="ok")&&neufs().filter(x=>r.done[x.id]=="ok").length>=.75*neufs().length&&(!S.vue||S.vue<n))S.vue=n;return}
  const passe=new Set(neufs().filter(x=>r.done[x.id]!="ok"&&x.nuit!==null&&!["perfs","radar","avenir"].includes(x.type)).map(x=>x.nuit||(x.o?dkey(x.o.date):n)));
  /* une soirée dont il manque des scores ou des feuilles n'est jamais comptée comme rattrapée */
  const N=[...r.ratt].sort();if(S.vue&&soirs().some(k=>k>S.vue&&k<N[0]))return;
  for(const d of N){const e=etatSoiree(d);if([...passe].some(p=>p<=d)||e&&e[0]!="ok")break;S.vue=d}}
const resumeAbs=()=>{const N=manquees(),k=items.filter(o=>!isGrand(o)&&!PG.connuArticle(o,1)&&utile(o)&&((o.equipes||[]).some(t=>MON.teams.includes(t))||(o.joueurs||[]).some(p=>MON.players.includes(p)))&&dkey(o.date)>=N[0]).length;
  return{n:N.length,k,txt:"Tu as raté "+N.length+" nuits NBA"}};
function build(){const C=candidats(S.min);return multi()?rattrapage(S.min,nuits(per())):range(compose(S.min,C,[]))}
/* un résumé se révèle bloqué : on le retire, on garde la carte du match et on complète le temps libéré */
window.cuVideoFail=id=>{if(!R())return;const k=prog.findIndex(i=>i.type=="video"&&i.rc.youtubeId==id);if(k<0)return;
  if(prog[k].nuit){const o=prog[k],c=Object.assign({},o,{id:"m-"+o.x.k,type:"match",sec:25});delete c.rc;prog[k]=c;R().ids=prog.map(i=>i.id);R().idx=k;note="Résumé indisponible ici : voici la fiche du match.";save();render();return}
  const old=prog[k],C=candidats(R().min),carte=C.match.find(y=>y.x.k==old.x.k);
  const before=prog.slice(0,k),after=prog.slice(k+1);if(carte)before.push(carte);
  (R().bad=R().bad||{})["m-"+old.x.k]=id;
  const base=before.concat(after),n0=base.length;compose(R().min,C,base);
  prog=before.concat(after,base.slice(n0));R().ids=prog.map(i=>i.id);R().idx=Math.min(k,prog.length-1);delete R().done[old.id];
  note="Résumé indisponible ici : le programme a été recalculé et dure "+dur(sum(prog))+".";save();render()};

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
  if(i.why&&i.type=="match")return[ecu(i.x.dom,30),name(i.x),imm()?i.why.replace(/^(Parmi les plus intenses|Bien noté)/,"Match"):i.why];
  if(i.why&&i.type=="video")return["▶","Résumé vidéo : "+name(i.x),i.why+" · YouTube"];
  if(i.why&&i.type=="news")return[ecu((i.o.equipes||[])[0],28)||"📰",titre(i.o),i.why];
  if(i.type=="avenir")return["📅","Prochains matchs à suivre",i.L.map(x=>AB[x.ext]+"–"+AB[x.dom]).join(" · ")];
  if(i.type=="radar")return["📡","Ce qui a bougé au Radar",i.L.length+" rumeurs et annonces"];
  if(i.type=="perfs")return["📊",i.per?"Performances de la période":"Performances de la nuit",nsOn()?"Masquées, à révéler":i.L.length+" matchs"];
  if(i.type=="flash")return["⚡","La nuit en bref",i.total+" matchs, l’essentiel en un écran"];
  if(i.type=="stats")return["📈","Les chiffres : "+name(i.x),nsOn()&&!shown.has(i.x.k)?"Masqués, à révéler":"Comparatif des deux équipes"];
  if(i.type=="match")return[ecu(i.x.dom,30),name(i.x),(imm()?"Match de la nuit":(NIV[i.x.niveau]||"")+" · "+"🔥".repeat(i.x.niveau))+(i.raison?" · "+i.raison:"")];
  if(i.type=="video")return["▶","Résumé vidéo : "+name(i.x),(i.rc.verifie?"YouTube":"YouTube · lecture non garantie")+(i.raison?" · "+i.raison:"")];
  return[ecu((i.o.equipes||[])[0],28)||"📰",titre(i.o),(i.type=="grand"?"Grand format":rub(i.o))+(i.raison?" · "+i.raison:"")]}
const row=(i,k)=>{const [ic,t,s]=line(i),st=R().done[i.id];return`<button type="button" class="cu-row${st?" done":""}" style="--a:${tint(i)}" data-cu="jump" data-k="${k}"><span class="cu-ic">${ic}</span><span><b>${esc(t)}</b><span class="cu-s">${esc(s)}${i.fav&&!i.raison?" · ★ Favori":""}${st?st=="ok"?" · ✓ vu":" · passé":k==R().idx&&Object.keys(R().done).length?" · en cours":""}</span></span><time>${dur(i.sec)}</time></button>`};
const top=r=>`<div class="cu-top"><button type="button" class="cu-t" data-cu="close">✕ Accueil</button>${r||""}<button type="button" class="cu-t${nsOn()?" on":""}" data-cu="spoil" aria-pressed="${nsOn()}">${imm()?"🙈 Immersion":nsOn()?"🙈 Sans spoiler":"👁 Scores visibles"}</button></div>`;

const choixPeriode=cl=>`<span class="${cl}" role="group" aria-label="Période à rattraper">${Object.entries(PERIODES).filter(([k])=>k!="visite"||historique()).sort(([a],[b])=>["nuit","3","7","visite"].indexOf(a)-["nuit","3","7","visite"].indexOf(b)).map(([k,t])=>`<button type="button" data-cu="per" data-v="${k}" class="${per()==k?"on":""}" aria-pressed="${per()==k}">${t}</button>`).join("")}</span>`;
function setup(){
  return top()+`<div class="cu-sc"><h2 style="font-size:52px;font-style:italic">My Catch <span style="color:#ff5a1f">Up</span></h2><p><b>Ta nuit NBA, à ton rythme.</b></p>${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}${avisNuit()}
  <h3 class="cu-h">Depuis quand ?</h3>${choixPeriode("cu-per")}<p class="cu-s">${(N=>{if(!N.length)return"";const e=essentiels(N).length;return(N.length>1?N.length+" nuits":nightLabel(N[0]))+" · "+e+" incontournable"+(e>1?"s":"")})(nuits(per()))}</p>
  <h3 class="cu-h">Combien de temps ?</h3>
  <div class="cu-times">${Object.entries(MODES).map(([k,[n,t]])=>`<button type="button" class="cu-time${S.min==k?" on":""}" data-cu="min" data-v="${k}" aria-pressed="${S.min==k}"><b>${k}<small style="font-size:18px"> min</small></b><strong>${n}</strong><span>${modeTxt(k)}</span></button>`).join("")}</div>
  <p><button type="button" class="cu-t${S.boost?" on":""}" data-cu="boost" aria-pressed="${S.boost}">${S.boost?"✓ ":""}Priorité à mes favoris</button></p>
  ${S.boost?`<p>${MON.teams.map(t=>`<button type="button" class="cu-t" data-cu="unteam" data-v="${esc(t)}" aria-label="Retirer ${esc(t)}">${esc(shortT(t))} ✕</button>`).join(" ")} ${MON.players.map(p=>`<span class="cu-t" style="display:inline-block">${esc(p)}</span>`).join(" ")}</p>
  <p><select class="cu-t" id="cuTeam" aria-label="Ajouter une équipe favorite" style="background:#1a1c1f"><option value="">+ Ajouter une équipe</option>${TEAMS.filter(t=>!MON.teams.includes(t)).map(t=>`<option>${esc(t)}</option>`).join("")}</select> <button type="button" class="cu-t" data-cu="mon">Mes joueurs →</button></p><p class="cu-s">Les mêmes favoris que dans « Mon NBA ».</p>${(L=>L.length?`<p class="cu-s">Ton programme tient aussi compte de ce que tu consultes souvent : ${L.join(", ")}.</p>`:"")(Object.entries(habits()).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t])=>RECO.THEMES[t]))}`:""}
  </div><div class="cu-ft"><button type="button" class="cu-cta" data-cu="go">Préparer mon programme</button></div>`}
function plan(){let last="",h="";prog.forEach((i,k)=>{if(i.grp!=last){last=i.grp;h+=`<h3>${esc(imm()&&last==GM?"Les matchs":last)}<span>${dur(sum(prog.filter(x=>x.grp==last)))}</span></h3>`}h+=row(i,k)});
  const t=sum(neufs()),vu=prog.filter(i=>R().done[i.id]=="ok").length,pa=prog.filter(i=>R().done[i.id]=="skip").length;
  return top()+`<div class="cu-sc">${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}${avisNuit()}<div class="cu-hero">${prog.some(i=>i.why)?"Ton rattrapage · "+esc(MODES[S.min][0]):"Ton programme "+MODES[S.min][0]}<b>${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}</b>sur ${S.min} min choisies · ${neufs().length} contenu${neufs().length>1?"s":""}<div class="cu-mix" aria-hidden="true">${[...new Set(prog.map(x=>x.grp))].map((g,n)=>`<i style="flex:${sum(prog.filter(x=>x.grp==g))};opacity:${n%2?.55:1}"></i>`).join("")}</div></div>
  ${t<S.min*60*(S.min==2?.6:.85)?`<p class="cu-warn" style="margin-top:10px">${prog.some(i=>i.why)?"Ce que tu as manqué d’utile tient en":"L’actu de la nuit tient en"} ${Math.max(1,Math.round(t/60))} min : on ne remplit pas avec du secondaire.</p>`:""}${vu+pa?`<p class="cu-s">✓ Vus : ${vu} · ↷ Passés : ${pa} · À voir : ${prog.length-vu-pa} (${dur(left())})</p>`:""}${h}</div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="setup">Modifier</button><button type="button" class="cu-cta" data-cu="start">C’est parti ▶</button></div>`}
function card(x){x=voile(x);const v=!nsOn()||shown.has(x.k),t=(n,p)=>`<div class="cu-team">${ecu(n,38)}<span>${esc(shortT(n))}</span><em style="${v?"":"color:#55595f"}">${v?esc(p):"••"}</em></div>`;
  return`<div class="cu-card">${t(x.ext,x.sExt)}${t(x.dom,x.sDom)}<p style="margin:8px 0 2px">${"🔥".repeat(x.niveau)} <b>${esc(v?x.accroche||"":NIV[x.niveau]||"")}</b></p><p class="cu-s">${x.tags.map(g=>esc(g[0])).join(" · ")}</p>${v?"":`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Voir le score</button>`}</div>`}
const par=(h,t)=>{const L=String(t||"").split(/\n+/).filter(Boolean),ok=L.filter(x=>!hide(x));return ok.length?`<p class="cu-k">${h}</p>${ok.map(x=>`<p>${esc(x)}</p>`).join("")}`:""};
function body(i){
  if(i.type=="avenir")return`<p class="cu-k">À ne pas manquer</p><h2>${esc(nightLabel(i.d))}</h2>${i.L.map(x=>`<div class="cu-perf" style="--a:${col(x.dom)[0]}">${ecu(x.ext,34)}${ecu(x.dom,34)}<div style="flex:1"><b>${esc(name(x))}</b><p class="cu-s" style="margin:2px 0 0">${esc(x.h)} · heure de Paris${[x.ext,x.dom].some(favT)?" · ★ Ton équipe":""}</p></div></div>`).join("")}`;
  if(i.type=="radar")return`<p class="cu-k">Radar</p><h2>Ce qui a bougé</h2>${i.L.map(y=>{const d=y.o.rumeur&&y.o.rumeur.degre;return`<button type="button" class="cu-row" data-cu="read" data-v="${esc(y.id)}" style="--a:${tint(y)}"><span class="cu-ic">${ecu((y.o.equipes||[])[0],28)||"📡"}</span><span><b>${esc(titre(y.o))}</b><span class="cu-s">${d=="officiel"?"Officiel":d=="attendu"?"Attendu":"Rumeur"} · ${esc(y.o.source||"")}</span></span></button>`}).join("")}`;
  if(i.type=="match"){const x=voile(i.x),v=!nsOn()||shown.has(x.k),fk=feuilleKey(i.nuit||night(),x);
    return`${duel(x,(NIV[x.niveau]||"Match")+(i.fav?" · ★ Favori":""))}${v&&x.accroche?`<p class="cu-lead">${esc(x.accroche)}</p>`:""}<div class="cu-chips"><span>${"🔥".repeat(x.niveau)}</span>${x.tags.map(g=>`<span>${esc(g[0])}</span>`).join("")}</div>${v?card(x):`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Voir le score</button>`}${v&&i.top?`<ul><li>${esc(i.top)}</li></ul>`:""}${fk?`<p><button type="button" class="cu-gh" data-fm="${esc(fk)}" style="width:100%">Feuille de match${nsOn()?" (affiche le score)":""} →</button></p>`:""}${(R().bad||{})[i.id]?`<p class="cu-warn">Le résumé vidéo est bloqué ici. <a style="color:#ff7a3d" href="https://www.youtube.com/watch?v=${esc(R().bad[i.id])}" target="_blank" rel="noopener noreferrer">Essayer sur YouTube ↗</a></p>`:""}<p class="cu-s">Intérêt estimé par Pick &amp; Scroll.</p>`}
  if(i.type=="flash")return`<p class="cu-k">La nuit en bref</p><h2>${i.total?i.total+" match"+(i.total>1?"s":"")+" cette nuit":"Pas de match cette nuit"}</h2>${i.M.length?`<p class="cu-k">${imm()?"Au programme":"Les plus intéressants"}</p>${i.M.map(y=>`<div class="cu-perf" style="--a:${col(y.x.dom)[0]}">${ecu(y.x.ext,30)}${ecu(y.x.dom,30)}<div style="flex:1"><b>${esc(name(y.x))}</b><p class="cu-s" style="margin:2px 0 0">${imm()?"":esc(NIV[y.x.niveau]||"")+" "+"🔥".repeat(y.x.niveau)}</p></div></div>`).join("")}`:""}${i.N.length?`<p class="cu-k">À savoir</p>${i.N.map(n=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(n.id)}" style="--a:${tint(n)}"><span class="cu-ic">${ecu((n.o.equipes||[])[0],28)||"📰"}</span><span><b>${esc(titre(n.o))}</b><span class="cu-s">${esc(rub(n.o))}</span></span></button>`).join("")}`:""}`;
  if(i.type=="stats"){const x=i.x,v=!nsOn()||shown.has(x.k),E=i.f.equipes,tot=(e,k)=>(e.joueurs||[]).reduce((a,j)=>a+(+j[k]||0),0),pc=(e,a,b)=>tot(e,b)?Math.round(100*tot(e,a)/tot(e,b)):0;
    const L=[["Adresse aux tirs",e=>pc(e,"fg","fga"),"%"],["Adresse à 3 points",e=>pc(e,"fg3","fg3a"),"%"],["Rebonds",e=>tot(e,"trb"),""],["Passes décisives",e=>tot(e,"ast"),""],["Balles perdues",e=>tot(e,"tov"),""]];
    return`${duel(x,"Les chiffres du match")}${v?`<div class="cu-card">${L.map(([n,f,u])=>`<div class="cu-st"><b>${f(E[0])}${u}</b><span>${n}</span><b>${f(E[1])}${u}</b></div>`).join("")}</div><p class="cu-s">${esc(shortT(E[0].equipe))} à gauche, ${esc(shortT(E[1].equipe))} à droite. Source : Basketball-Reference.</p>`:`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(x.k)}">Révéler les chiffres de ce match</button>`}`}
  if(i.type=="video"){const id=i.rc.youtubeId,play=shown.has("v"+id),warn=nsOn()?'<div class="cu-warn">⚠ Le titre affiché par YouTube peut révéler le résultat.</div>':"";
    const x=voile(i.x),btn=(t,sub)=>`<i>▶</i><span><b>${t}</b><small>${sub}</small></span>`;
    return`${i.rc.lecture===true&&play?`<iframe class="cu-vid" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Résumé ${esc(name(x))}" src="https://www.youtube-nocookie.com/embed/${esc(id)}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"></iframe>`:duel(x,"Résumé vidéo · env. "+Math.max(1,Math.round(i.sec/60))+" min")}${i.rc.lecture!==true?`<a class="cu-play" style="text-decoration:none;color:#111" href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener noreferrer">${btn("Regarder le résumé","Ouvre YouTube ↗")}</a>`:play?"":`<button type="button" class="cu-play" data-cu="video" data-v="${esc(id)}">${btn("Lancer le résumé","Sans quitter Pick &amp; Scroll")}</button>`}
    <p class="cu-lead">${esc(!nsOn()||shown.has(x.k)?x.accroche||"":NIV[x.niveau]||"")}</p><div class="cu-chips"><span>${"🔥".repeat(x.niveau)}</span>${x.tags.map(g=>`<span>${esc(g[0])}</span>`).join("")}</div>${i.rc.verifie?"":`<p class="cu-s">Disponibilité non confirmée : si le diffuseur la bloque, elle est remplacée automatiquement.</p>`}${warn}`}
  if(i.type=="perfs")return`<p class="cu-k">Performances individuelles</p><h2>Qui a brillé ?</h2>${i.L.map(y=>{const v=!nsOn()||shown.has(y.x.k);return`<div class="cu-perf" style="--a:${col(y.x.dom)[0]}">${ecu(y.x.dom,40)}<div style="flex:1"><p class="cu-s" style="margin:0 0 3px">${esc(name(y.x))}${y.nuit?" · "+esc(jSem(y.nuit)):""}</p>${v?`<b>${esc(y.top)}</b>`:`<button type="button" class="cu-rev" style="margin:0;padding:8px" data-cu="reveal" data-v="${esc(y.x.k)}">Révéler</button>`}</div></div>`}).join("")}`;
  const o=i.o,f=o.fiche||{},masked=nsOn()&&!shown.has(o.id)&&szSens(o),ch=(f.chiffres&&Array.isArray(f.chiffres)?f.chiffres:[]).filter(x=>typeof x=="string"&&!hide(x)).slice(0,4);
  const t0=(o.equipes||[])[0];
  return`<div class="cu-news" style="--a:${t0?col(t0)[0]:"#ff5a1f"};--b:${t0?col(t0)[1]:"#3a1608"}" data-ab="${esc(t0?AB[t0]||"":"NBA")}"><span class="cu-k">${esc(rub(o))}${i.why||i.raison?" · "+esc(i.why||i.raison):i.fav?" · ★ Favori":""}</span><h2>${esc(titre(o))}</h2></div><p>${esc(o.resume)}</p>${masked?`<button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(o.id)}">Afficher ce texte (peut révéler un résultat)</button>`:""}
  ${i.type=="news"&&(R().min==5||R().min==15)&&!masked?par("Les faits",f.quoi)+(R().min==15?par("Le contexte",f.contexte):""):""}
  ${i.type=="news"&&R().min==30&&!masked?par("Les faits",f.quoi)+(ch.length?`<ul>${ch.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"")+par("Le contexte",f.contexte)+par("L’analyse",f.analyse):""}
  <p><button type="button" class="cu-gh" data-cu="read" data-v="${esc(o.id)}">${i.type=="grand"?"Lire le grand format ("+mins(o)+" min)":"Lire la fiche complète"}${nsOn()?" · résultats possibles":""} →</button></p><p class="cu-s">Source : ${esc(o.source||"Pick & Scroll")}</p>`}
function play(){const i=prog[R().idx],segs=prog.map((x,k)=>`<i class="${k==R().idx?"cur":R().done[x.id]=="ok"?"ok":R().done[x.id]?"skip":""}"></i>`).join("");
  return top(`<span class="cu-s"><b>${R().idx+1}/${prog.length}</b> · reste ${dur(left())}</span>`)+`<div class="cu-segs">${segs}</div><div class="cu-sc">${note?`<p class="cu-warn" role="status">${esc(note)}</p>`:""}<p style="margin-top:10px"><button type="button" class="cu-t" data-cu="plan">☰ Mon programme</button></p>${body(i)}</div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="prev" aria-label="Précédent"${R().idx?"":" disabled"}>←</button><button type="button" class="cu-gh" data-cu="skip">Passer</button><button type="button" class="cu-cta" data-cu="next">Vu, suivant</button></div>`}
function completerEssentiel(){const M=manquants();if(!M.length)return;const Q=bassin(R().min,periodeRun(R()),true),P=new Map([...Q.M,...Q.A].map(x=>[x.id,x]));
  M.forEach(e=>{const i=prog.findIndex(x=>x.id==e.id||x.id=="v-"+(e.x&&e.x.k));if(i>=0){delete R().done[prog[i].id];return}
    const it=P.get(e.id)||(e.type=="news"?{id:e.id,type:"news",o:e.o,sec:Math.min(sec(e.o._t+" "+e.o._r),45),why:"Incontournable"}:null);if(it)prog.push(Object.assign({},it,{grp:GI}))});
  R().ids=prog.map(i=>i.id);const k=prog.findIndex(x=>!R().done[x.id]);if(k>=0){R().idx=k;screen="play"}}
const libelle=e=>e.type=="match"?name(e.x):titre(e.o);
function bilan(N){const E=essentiels(N),nb=prog.filter(i=>i.x&&R().done[i.id]=="ok").length;
  const soir=N.map(d=>{const L=E.filter(e=>e.nuit==d),ok=L.filter(couvert).length;return`<li class="${ok==L.length?"ok":""}"><b>${esc(nightLabel(d))}</b><span>${L.length?ok+"/"+L.length+" essentiel"+(L.length>1?"s":""):"Aucun incontournable"}</span></li>`}).join("");
  const vus=E.filter(couvert),non=E.filter(e=>!couvert(e));
  return`<h3>${N.length>1?"Les nuits de ta période":"La nuit"}</h3><ul class="cu-nuits">${soir}</ul>
  ${vus.length?`<h3>L’essentiel consulté</h3><ul class="cu-ess">${vus.slice(-6).map(e=>`<li>${esc(libelle(e))}</li>`).join("")}</ul>`:""}
  ${non.length?`<h3>Encore à voir</h3><ul class="cu-ess non">${non.slice(-6).map(e=>`<li>${esc(libelle(e))}</li>`).join("")}</ul><p><button type="button" class="cu-cta" data-cu="essentiels" style="width:100%">Voir ${non.length>1?"les "+non.length+" essentiels restants":"l’essentiel restant"}</button></p>`:""}
  <p class="cu-s">${nb} match${nb>1?"s":""} parcouru${nb>1?"s":""}</p>`}
const FIN=pc=>pc>=100?"Tu es à jour !":pc>=75?"L’essentiel est rattrapé !":pc>=25?"Encore quelques infos à découvrir.":"Reprends ta nuit NBA quand tu veux.";
function end(){const r=R(),L=neufs(),ok=L.filter(i=>r.done[i.id]=="ok"),pa=L.filter(i=>r.done[i.id]=="skip").length,rst=L.length-ok.length-pa,pc=L.length?Math.floor(100*ok.length/L.length):0;
  /* suggestions : jamais un contenu déjà au programme ou déjà vu ; les favoris d'abord, les sujets passés en dernier */
  const C=candidats(r.min),sautes=new Set(prog.filter(i=>r.done[i.id]=="skip").flatMap(i=>i.o?(i.o.joueurs||[]).concat(i.o.equipes||[]):[])),
  poids=x=>(x.fav?2:0)-((x.o.joueurs||[]).concat(x.o.equipes||[]).some(n=>sautes.has(n))?1:0),
  plus=[...C.grands,...C.news].filter(x=>!pris(prog,x)&&!connuCu(x,1)).sort((a,b)=>poids(b)-poids(a)).slice(0,3),tps=Math.max(0,Math.round(r.t||0)),partiel=incomplete(),N=periodeRun(r),manque=manquants().length;
  return top()+`<div class="cu-sc"><div style="text-align:center;padding-top:6vh">${pc>=75&&!manque?'<div class="cu-done" aria-hidden="true">🏀</div>':""}<h2 style="font-size:${pc>=100&&!partiel&&!manque?54:34}px;text-transform:uppercase">${pc>=100&&(partiel||manque)?"Programme terminé !":manque&&pc>=75?"Il reste de l’essentiel":FIN(pc)}</h2><p class="cu-s">${esc(N.length>1?N.length+" nuits, du "+N[0].slice(8)+"/"+N[0].slice(5,7)+" au "+N[N.length-1].slice(8)+"/"+N[N.length-1].slice(5,7):nightLabel(N[0]))}</p>${partiel?`<p class="cu-warn" role="status">La nuit n’est pas complète${partiel.total&&partiel.dispo<partiel.total?" : "+resultats(partiel):""}. Un complément te sera proposé à l’arrivée des nouveautés.</p>`:""}</div>
  <div class="cu-kpi cu-kpi3"><p><b>${ok.length}</b><span>vus</span></p><p><b>${pa}</b><span>ignorés</span></p><p><b>${rst}</b><span>restants</span></p></div>
  <div class="cu-bar" role="img" aria-label="${pc} % du programme vu"><i style="width:${pc}%"></i></div><p class="cu-s">${pc} % du programme vu · temps passé : ${tps<60?tps+" s":Math.floor(tps/60)+" min"}</p>
  ${pa+rst?`<p><button type="button" class="cu-gh" data-cu="passes" style="width:100%">Voir ce que j’ai laissé de côté (${pa+rst})</button></p>`:""}
  ${bilan(N)}
  ${plus.length?`<h3>Pour approfondir</h3>${plus.map(x=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(x.id)}" style="--a:${tint(x)}"><span class="cu-ic">${ecu((x.o.equipes||[])[0],28)||"📰"}</span><span><b>${esc(titre(x.o))}</b><span class="cu-s">${x.fav?"★ Favori · ":""}${esc(x.type=="grand"?"Grand format":rub(x.o))}</span></span><time>${dur(x.sec)}</time></button>`).join("")}`:""}
  <p style="text-align:center;margin-top:22px"><b>Reviens demain matin.</b><br><span class="cu-s">La NBA ne dort jamais. Toi, si.</span></p></div><div class="cu-ft"><button type="button" class="cu-gh" data-cu="plan">Revoir</button><button type="button" class="cu-cta" data-cu="close">Retour à l’accueil</button></div>`}
let last="";
function render(){const zr=screen!="setup"&&R()&&R().ratt?R().ratt:screen=="setup"&&multi()?nuits(per()):null;SZCU=zr&&zr[0]||"";const sc=box.querySelector(".cu-sc"),y=sc?sc.scrollTop:0,k=screen+(R()?R().idx:"");
  box.classList.toggle("cu-anim",k!=last);box.innerHTML=({setup,plan,play,end,maj})[screen]();if(k==last){const n=box.querySelector(".cu-sc");if(n)n.scrollTop=y}last=k}

const stop=()=>{};
const unfinished=()=>{const r=R();return!!(r&&r.night&&night()&&nDays(night(),r.night)<=1&&r.ids.some(id=>!r.done[id]))};
/* ---- Reprise après une actualisation ---- */
const tous=C=>[C.perfs,...C.news,...C.match,...C.video,...C.grands].filter(Boolean);
const majeur=x=>imm()&&x.type!="news"?false:x.type=="news"?MAJEUR.test(x.o._t+" "+x.o._r)||EXCEPT.test(x.o._t+" "+x.o._r):x.type=="match"||x.type=="video"?x.pts>=45||x.x.niveau>=5:false;
const jamaisVu=x=>evolue(x)||!R().done[x.id]&&!connuCu(x,R().min);
/* ce qui est apparu depuis la préparation du programme et qui mérite d'y entrer */
function nouveautes(){const r=R(),C=candidats(r.min),connus=new Set(r.connus||[]),nuit=r.night!=night();
  if(r.ratt||!r.connus&&!nuit)return[];
  const neuf=x=>!connus.has(x.id)||evolue(x);
  const L=C.news.filter(n=>neuf(n)&&jamaisVu(n)&&(n.score>=SEUIL[r.min]||majeur(n)));
  const M=C.match.filter(y=>neuf(y)&&jamaisVu(y)&&(imm()||y.x.niveau>=3||y.fav));
  const G=C.grands.filter(g=>neuf(g)&&jamaisVu(g)&&r.min>=15);
  return[...M,...L].sort((a,b)=>majeur(b)-majeur(a)||b.score-a.score).concat(G)}
/* les nouveautés qui tiennent dans le temps choisi : le nombre et la durée annoncés sont ceux du programme */
function choisir(nouv,F,m,base,total,max){const budget=m*60;let n=0;
  for(const x of nouv){if(n>=max)break;if(base.some(y=>y.id==x.id||y.type=="news"&&x.type=="news"&&doublon(y,x)))continue;if(total+x.sec>budget*1.03)continue;
    if(x.type=="news")x.grp=x.score>=80||majeur(x)?"À la une":x.fav?"Tes favoris":"L’actu";base.push(x);total+=x.sec;n++}
  return total}
const rattrapable=()=>{const L=[],C=nouveautes();if(C.length)choisir(C,{},R().min,L,0,12);return L};
/* nouveau programme : les contenus consultés restent, les nouveautés importantes passent devant, le temps restant est recalculé */
function actualiser(complement){const r=R(),m=r.min,nouv=nouveautes(),C=candidats(m),memeNuit=r.night==night(),P={};
  /* un contenu consulté puis actualisé redevient à voir */
  nouv.filter(evolue).forEach(x=>delete r.done[x.id]);
  tous(C).concat(C.flash||[],C.chiffres).forEach(x=>{P[x.id]=P[x.id]||x});
  const faits=memeNuit?r.ids.filter(id=>r.done[id]).map(id=>P[id]).filter(Boolean):[];
  const consomme=memeNuit&&!complement?r.ids.filter(id=>r.done[id]=="ok").reduce((a,id)=>a+((r.secs||{})[id]||(P[id]||{}).sec||0),0):0;
  const exclu=x=>!x||!jamaisVu(x);
  const F={news:C.news.filter(x=>!exclu(x)),match:C.match.filter(x=>!exclu(x)),video:C.video.filter(x=>!exclu(x)),stats:C.stats.filter(x=>!exclu(x)),grands:C.grands.filter(x=>!exclu(x)),
    perfs:exclu(C.perfs)?null:C.perfs,flash:memeNuit&&r.done.flash?null:C.flash,P:C.P};
  /* le temps déjà passé est décompté du budget : un « jalon » le réserve pendant la composition */
  const jalon={id:"-deja",type:"jalon",sec:consomme},base=[jalon],budget=m*60;
  let total=consomme;
  total=choisir(nouv,F,m,base,total,complement?12:m==2?2:m==5?4:6);
  /* un complément, après un programme terminé, n'ajoute que les nouveautés */
  if(!complement&&total<budget*.95)compose(m,F,base);
  const suite=range(base.filter(x=>x.type!="jalon"&&!faits.some(y=>y.id==x.id)));
  const vus=complement?faits.map(x=>Object.assign({},x,{grp:DEJA})):faits;
  prog=complement?suite.concat(vus):vus.concat(suite);
  const done={};faits.forEach(x=>done[x.id]=r.done[x.id]);
  const deja=(complement?faits.map(x=>x.id):(r.deja||[]).filter(id=>done[id]));
  S.run={per:"nuit",night:night(),min:m,ids:prog.map(i=>i.id),deja,done,idx:0,t:memeNuit?r.t:0,connus:tous(C).map(x=>x.id),secs:Object.fromEntries(prog.map(x=>[x.id,x.sec]))};
  S.min=m;S.used=true;const k=prog.findIndex(x=>!done[x.id]);S.run.idx=Math.max(0,k);
  note=k<0?"Ton temps est écoulé : choisis un format plus long pour voir les nouveautés.":"";
  screen=prog.length?"plan":"setup";cuPing("actualise")}
function maj(){const N=nouveautes(),reste=R().ids.filter(id=>!R().done[id]).length;
  return top()+`<div class="cu-sc"><h2 style="font-size:34px">De nouvelles informations sont disponibles</h2><p><b>Actualiser mon programme ?</b></p><p class="cu-s">Tes contenus déjà consultés sont conservés. ${N.length} nouveauté${N.length>1?"s":""} · ${reste} contenu${reste>1?"s":""} restant${reste>1?"s":""} dans ton programme actuel.</p>
  ${N.slice(0,5).map(x=>{const [ic,t,u]=line(x);return`<div class="cu-row" style="--a:${tint(x)}"><span class="cu-ic">${ic}</span><span><b>${esc(t)}</b><span class="cu-s">${esc(u)}</span></span></div>`}).join("")}</div>
  <div class="cu-ft"><button type="button" class="cu-gh" data-cu="garder">Reprendre tel quel</button><button type="button" class="cu-cta" data-cu="actualiser">Actualiser</button></div>`}
async function open(how){
  if(!items.length||!night())return;
  await loadINT();AR=await loadARC()||[];await ensureRec();note="";visit();cuPing("ouvert");
  VDISPO=candidats(15).video.length>0;
  const first=box.hidden;box.hidden=false;document.body.style.overflow="hidden";
  if(first)try{history.pushState({cu:1},"")}catch(e){}
  if(how=="complement"){actualiser(true);save();render()}else if(how=="quick")start();else if(how=="resume"){if(nouveautes().length){screen="maj";render()}else resume()}else{screen="setup";render()}}
/* jusqu'à la prochaine nuit, rien de consulté ne disparaît : « deja » reste listé, hors temps et hors compte */
const estDeja=id=>!!R()&&(R().deja||[]).includes(id);
const neufs=()=>{const L=prog.filter(i=>!estDeja(i.id));return L.length?L:prog};
/* les contenus d'un programme enregistré, retrouvés par leur identifiant */
function objets(r){const C=candidats(r.min),P={},Q=r.ratt&&INT?bassin(r.min,r.ratt,true):null;
  (Q?[...Object.values(blocs(r.min,r.ratt)),...Q.A,...Q.M,...Q.V,...Q.A.filter(x=>x.o),...items.filter(o=>isGrand(o)).map(o=>({id:o.id,type:"grand",o,fav:false,sec:mins(o)*60,grp:GG,why:GENRES[o.genre]||"Grand format"})),...C.stats,...C.chiffres]:[C.flash,C.perfs,...C.news,...C.match,...C.video,...C.chiffres,...C.grands]).forEach(x=>{if(x)P[x.id]=P[x.id]||x});
  if(!Q)C.news.forEach(n=>n.grp=n.score>=80?"À la une":n.fav?"Tes favoris":"L’actu");return{P,C}}
const DEJA="Déjà vu";
function nouveau(){const old=R()&&R().night==night()?R():null,P=old?objets(old).P:{},avant=old?old.ids.filter(id=>old.done[id]).map(id=>P[id]).filter(Boolean):[];
  let N=multi()?nuits(per()):null;prog=build();
  let deja=avant.filter(x=>!prog.some(y=>y.id==x.id));
  /* plus rien de neuf (brief, flash et performances mis à part) : la nuit reste à revoir */
  if(!prog.some(i=>!["flash","perfs","radar","avenir"].includes(i.type))){REVOIR=true;try{const tout=build();deja=tout.concat(deja.filter(x=>!tout.some(y=>y.id==x.id)))}finally{REVOIR=false}prog=[]}
  deja=deja.map(x=>Object.assign({},x,{grp:DEJA}));prog=prog.concat(deja);S.used=true;
  S.run={ratt:N||undefined,per:per(),night:night(),min:S.min,ids:prog.map(i=>i.id),deja:deja.map(i=>i.id),done:Object.fromEntries(deja.map(x=>[x.id,old&&old.done[x.id]||"ok"])),idx:0,t:0,connus:tous(candidats(S.min)).map(x=>x.id),secs:Object.fromEntries(prog.map(x=>[x.id,x.sec]))}}
const toutVu=()=>prog.length&&prog.every(i=>R().done[i.id]);
const REVU="Tu as tout vu pour l’instant : la nuit reste à revoir jusqu’à la prochaine mise à jour.";
function lancer(){cuPing("demarre");cuPing("duree-"+R().min);screen="play"}
const RIEN="Rien à afficher pour l’instant. Les nouveautés apparaîtront ici dès leur arrivée.";
function start(){nouveau();if(!prog.length){note=RIEN;screen="setup";return render()}if(toutVu()){note=REVU;screen="plan"}else lancer();save();render()}
/* reprise : exactement les mêmes contenus, dans le même ordre */
function resume(){S.min=R().min;const{P}=objets(R());
  /* programme d'une nuit précédente repris « tel quel » : ce qui n'existe plus n'est pas inventé, il sort de la liste */
  /* un article retiré depuis le programme est annoncé, jamais compté comme consulté */
  const otes=R().ids.filter(id=>!/^([mvs]-|radar-|avenir-|brief$|perfs$|flash$)/.test(id)&&!items.some(o=>o.id==id)).length;
  if(otes)note=otes+(otes>1?" contenus de ton programme ont été retirés ou corrigés : ils en sortent.":" contenu de ton programme a été retiré ou corrigé : il en sort.");
  const cur=R().ids[R().idx];prog=R().ids.map(id=>P[id]&&estDeja(id)?Object.assign({},P[id],{grp:DEJA}):P[id]).filter(x=>x&&!(x.type=="video"&&VBAD[x.rc.youtubeId]));if(!prog.length)nouveau();R().ids=prog.map(i=>i.id);
  let k=prog.findIndex(x=>x.id==cur&&!R().done[x.id]);if(k<0)k=prog.findIndex(x=>!R().done[x.id]);R().idx=Math.max(0,k);screen=k<0?"end":"play";save();render()}
setInterval(()=>{if(!box.hidden&&screen=="play"&&!document.hidden&&R()){R().t=(R().t||0)+1;if(R().t%10==0)save()}},1000);
function hideCu(){stop();SZCU="";if(screen=="play"&&R()){const i=prog[R().idx];if(i)cuPing("abandon-"+i.type)}box.hidden=true;box.innerHTML="";document.body.style.overflow="";cuAccueil()}
const close=()=>{if(history.state&&history.state.cu)history.back();else hideCu()};
window.cuFermer=()=>{if(box.hidden)return false;hideCu();return true};
function move(st){const r=R(),it=prog[r.idx],id=it.id;if(st=="ok"||r.done[id]!="ok")r.done[id]=st;stop();note="";if(!estDeja(id)||st=="ok")retient(it,r.done[id],r.min);
  if(st=="ok"){S.seen[id]=S.seen[id]||night();for(const k in S.seen)if(nDays(night(),S.seen[k])>10)delete S.seen[k]}else cuPing("passe-"+it.type);
  let n=prog.findIndex((x,k)=>k>r.idx&&!r.done[x.id]);if(n<0)n=prog.findIndex(x=>!r.done[x.id]);if(n<0){screen="end";rattrape(r);save();const vus=prog.filter(x=>r.done[x.id]=="ok").length;cuPing("termine");if(vus==prog.length)cuPing("complet");else if(vus>=.75*prog.length)cuPing("essentiel")}else r.idx=n}
addEventListener("popstate",e=>{if(!box.hidden&&!(e.state&&(e.state.cu||e.state.rd)))hideCu()});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!box.hidden&&$("rd").hidden&&$("fmd").hidden)close()});
box.addEventListener("change",e=>{if(e.target.id=="cuTeam"&&e.target.value){monToggle("teams",e.target.value);render()}});
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-cu]");if(!b)return;const a=b.dataset.cu,v=b.dataset.v;
  if(a=="open"){const p=e.target.closest("[data-min]");if(p){S.min=+p.dataset.min;save()}return open()}
  if(a=="per"&&box.hidden){S.per=v;save();cuAccueil();const n=document.querySelector(`.mcu [data-cu="per"][data-v="${v}"]`);if(n)n.focus({preventScroll:true});return}
  if(a=="per"){S.per=v;note=""}
  if(a=="pick"){S.min=+b.dataset.min;save();cuAccueil();const n=document.querySelector(`.mcu [data-min="${S.min}"]`);if(n)n.focus({preventScroll:true});return}
  if(a=="quick"||a=="resume"||a=="complement")return open(a);
  if(a=="close")return close();
  if(a=="mon"){hideCu();try{history.replaceState(null,"")}catch(x){}return go("mon")}
  if(a=="read")return openRd(v);
  if(a=="spoil")$("nsp").click();
  else if(a=="actualiser")actualiser();
  else if(a=="passes"){const k=prog.findIndex(i=>R().done[i.id]!="ok");if(k>=0){prog.forEach(i=>{if(R().done[i.id]=="skip")delete R().done[i.id]});R().idx=k;screen="play"}}
  else if(a=="garder"){R().connus=tous(candidats(R().min)).map(x=>x.id);resume();return}
  else if(a=="min")S.min=+v;else if(a=="boost")S.boost=!S.boost;else if(a=="essentiels")completerEssentiel();else if(a=="unteam")monToggle("teams",v);
  else if(a=="go"){nouveau();if(prog.length){note=toutVu()?REVU:"";screen="plan"}else{note=RIEN;screen="setup"}}
  else if(a=="setup")screen="setup";else if(a=="start"){if(Object.keys(R().done).length)screen="play";else lancer()}else if(a=="plan"){stop();screen="plan"}
  else if(a=="jump"){stop();R().idx=+b.dataset.k;screen="play"}
  else if(a=="reveal"){shown.add(v);rerender();renderGames()}else if(a=="video")shown.add("v"+v);
  else if(a=="next")move("ok");else if(a=="skip")move("skip");else if(a=="prev"){stop();R().idx--}
  save();render()});
/* une main : glisser vers la gauche = suivant, vers la droite = précédent */
let tx=0,ty=0;
box.addEventListener("touchstart",e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
box.addEventListener("touchend",e=>{if(screen!="play"||e.target.closest("iframe,.cu-ft,.cu-top,select"))return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
  if(Math.abs(dx)<80||Math.abs(dy)>50||tx<30||tx>innerWidth-30)return;if(dx<0)move("ok");else if(R().idx){stop();R().idx--}else return;save();render()},{passive:true});
/* après un rechargement, l'entrée d'historique de l'ancien écran ne doit pas bloquer « retour » */
if(history.state&&history.state.cu)try{history.replaceState(null,"")}catch(e){}
window.catchUpBanner=()=>{suivi();
  const L=((J.scores||{}).matchs)||[],teams=L.slice(0,3).flatMap(m=>[m.ext,m.dom]),n=night();
  const short={2:"Express",5:"Essentiel",15:"Highlights",30:"Immersion"};
  const e=matinee(),r=R(),meme=!r||!r.per||r.per==per(),fini=!!(r&&n&&r.night===n&&meme&&r.min==S.min&&r.ids.every(id=>r.done[id])),R2=fini&&!absent()?sur(rattrapable)||[]:[],plus=R2.length,duree=Math.max(1,Math.round(sum(R2)/60));
  const titreE=e&&(e.etat=="sans"?ETATS.sans[1]:e.etat=="retard"?ETATS.retard[1]+" · Dernières données fiables disponibles":ETATS[e.etat][1]+" · "+resultats(e));
  const detail=e&&[n?(e.d&&e.d!=n?nuitCourte(n).replace("Nuit du","Dernière nuit :"):nuitCourte(n)):"",heureMaj(e.maj),e.etat!="retard"&&e.prov?e.prov+" provisoire"+(e.prov>1?"s":""):"",e.etat!="retard"&&e.feuilles>0?e.feuilles+" feuille"+(e.feuilles>1?"s":"")+" à venir":"",e.reportes?e.reportes+" reporté"+(e.reportes>1?"s":""):""].filter(Boolean).join(" · ");
  /* à jour : seulement si la nuit est complète (Morning Ready) */
  if(fini){const{P}=objets(r);prog=box.hidden?r.ids.map(id=>P[id]).filter(Boolean):prog}
  const reste=fini?manquants().length:0,ajour=fini&&!plus&&!absent()&&!reste,sur_=!e||e.etat=="prete"||e.etat=="sans",
    vu=!!(r&&n&&r.night===n&&r.ids.length&&r.ids.every(id=>r.done[id]))&&!plus&&!absent()&&sur_&&(!e||e.etat!="sans")&&(r.min==S.min||!(sur(rattrapable)||[]).length);
  return`<div class="mcu"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="26"/><path d="M4 100H196"/></svg>
  <span class="k"><span>My Catch <i>Up</i></span>${e?`<small class="mr mr-${vu?"vu":e.etat}">${vu?"Déjà vu":ETATS[e.etat][0]}</small>`:n?`<small>${esc(nightLabel(n))}</small>`:""}</span>
  <span class="h">Ta nuit NBA,<em>à ton rythme.</em></span>
  ${e?`<span class="n">${teams.length?`<span>${teams.map(t=>ecu(t,30)).join("")}</span>`:""}<span class="mr-t" role="status"><b>${esc(vu?"Tu as déjà vu ta nuit · "+resultats(e):titreE)}</b><small>${esc(detail)}</small></span></span>`:L.length?`<span class="n"><span>${teams.map(t=>ecu(t,30)).join("")}</span>${L.length} match${L.length>1?"s":""}</span>`:""}
  ${absent()?`<span class="mcu-abs"><b>${resumeAbs().txt}</b>${resumeAbs().k?`<small>${resumeAbs().k} infos sur tes joueurs et équipes</small>`:""}</span>`:""}
  ${n?choixPeriode("mcu-per"):""}
  <span class="q">Tu as combien de temps ?<button type="button" class="mcu-perso" data-cu="open" aria-label="Personnaliser : favoris et spoilers">⚙ Réglages</button></span>
  <span class="m">${[2,5,15,30].map(k=>`<button type="button" data-cu="pick" data-min="${k}"${S.min==k?' class="on" aria-pressed="true"':' aria-pressed="false"'}><b>${k}<u>min</u></b><small>${short[k]}</small></button>`).join("")}</span>`+
  (plus?`<span class="mcu-neuf">${plus} nouveauté${plus>1?"s":""} depuis ton dernier passage</span><button type="button" class="mcu-go" data-cu="complement"><i>▶</i>Rattraper les nouveautés · ${duree} min</button>`:ajour?`<span class="mcu-neuf mcu-ok">${sur_?"✓ Tu es à jour":"✓ Programme terminé · la nuit n’est pas encore complète"}</span><button type="button" class="mcu-go" data-cu="resume"><i>▶</i>${vu?"Revoir ma nuit":"Revoir mon programme"}</button>`:fini&&reste?`<span class="mcu-neuf">${reste} incontournable${reste>1?"s":""} encore à voir</span><button type="button" class="mcu-go" data-cu="resume"><i>▶</i>Voir mon bilan</button>`:unfinished()&&R().min==S.min&&(!R().per||R().per==per())?`<button type="button" class="mcu-go" data-cu="resume"><i>▶</i>Reprendre mon programme</button>`:`<button type="button" class="mcu-go" data-cu="quick"><i>▶</i>Lancer mes ${S.min} min</button>`)+`</div>`};
/* historique effacé : les favoris et le format choisi restent */
window.cuOublie=()=>{S.seen={};S.run=null;S.per="";S.vue="";S.used=false;RV.clear();save()};
visit();cuAccueil();
/* préchargement au calme : le programme s'ouvre sans attendre */
setTimeout(()=>{sur(()=>loadINT());sur(()=>loadARC())},2500);
})();
