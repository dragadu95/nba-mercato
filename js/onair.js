/* Pick & Scroll · NBA On Air : le bon épisode, au bon endroit. Le catalogue est podcasts/catalogue.json (scripts/podcasts.py).
   Aucun audio n'est hébergé ici : l'écoute passe par le lecteur officiel Apple Podcasts, chargé au toucher, jamais lancé tout seul. */
const OA_G={debrief:"Débrief",mercato:"Mercato",debat:"Débat",analyse:"Analyse",interview:"Interview",scouting:"Scouting",histoire:"Histoire et culture"},
  /* durée de validité, en heures : au-delà, un épisode n'est plus proposé comme une actualité */
  OA_VIE={debrief:48,mercato:14*24,debat:21*24,analyse:30*24,scouting:120*24,interview:240*24,histoire:1e6},
  OA_SEUIL=65,OAK="nba:onair";
let OAR=false,OA=null,OAP=null,OAF={q:"tout",duree:"",pod:"",theme:"",eq:"",j:"",ouvert:false,n:6},OAJ=null,OAC="";
function oaCharger(){if(OA)return Promise.resolve(OA);if(!OAP)OAP=fetch("podcasts/catalogue.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{
    const P={};((j&&j.podcasts)||[]).forEach(p=>{if(p&&p.cle&&/^\d+$/.test(p.apple))P[p.cle]=p});
    const L=((j&&j.episodes)||[]).filter(e=>e&&/^\d+$/.test(e.id)&&P[e.p]&&e.titre&&!isNaN(Date.parse(e.publie))).map(e=>Object.assign({joueurs:[],second:[],equipes:[],equipes2:[],themes:[]},e));
    if(!L.length)throw 0;return OA={P,L,maj:j.maj}}).catch(()=>{OAP=null;return null});return OAP}
/* ---- ce que le lecteur garde : sauvegardes et podcasts préférés ici, écoute dans My Progress ---- */
const oaEtat=()=>{const e=lsObj(OAK),o=x=>x&&typeof x=="object"&&!Array.isArray(x)?x:{};return{sauve:o(e.sauve),pref:o(e.pref)}};
const oaEcrire=e=>{try{localStorage.setItem(OAK,JSON.stringify(e))}catch(x){}};
const oaSauve=id=>!!oaEtat().sauve[id];
/* « en cours » et « écouté » sont déclarés par le lecteur : le lecteur officiel ne dit rien au site. Ouvrir une carte ou le lecteur ne change aucun état. */
const oaSuivi=id=>PG.etat("o:"+id,"");
const oaEcoute=id=>oaSuivi(id)=="fini",oaCours=id=>oaSuivi(id)=="partiel";
const oaAge=e=>(Date.now()-Date.parse(e.publie))/36e5;
/* Dossier mercato : l'épisode vient-il avant ou après l'accord ou l'annonce qui concerne son joueur ? Preuve exigée : un article du site, daté.
   Le même jour, l'heure tranche : publié avant que l'article existe, et sans affirmer lui-même le mouvement, l'épisode parlait d'une rumeur. */
const OA_FAIT=/(?:^|[^\p{L}])(?:trad[ée]e?s?|échangée?|trade d['’e]\S*|sign[eé]|prolongée?|prolonge|officiel\S*|rejoint|débarque)(?=$|[^\p{L}])/iu;
const oaMercato=e=>e.genre=="mercato"||e.themes.includes("mercato");
function oaDossier(e,qui){if(!oaMercato(e)||!e.joueurs.length||e.joueurs.length>2)return null;const J_=(qui?[qui]:e.joueurs).map(kn),p=parisOf(e.publie).slice(0,16),d=p.slice(0,10),fait=OA_FAIT.test(e.titre)&&!/\?/.test(e.titre);
  const C=items.filter(o=>["accord","officiel"].includes(statutDe(o))&&Math.abs(Date.parse(dkey(o.date))-Date.parse(d))<=45*864e5&&[].concat(o.rumeur||[]).some(r=>["accord","officiel","attendu"].includes(r.degre)&&(r.joueurs||[]).some(j=>J_.includes(kn(j)))));if(!C.length)return null;
  const apres=o=>{const q=dkey(o.date),a=String(o.ajouteLe||"");return q>d||q==d&&!fait&&a.slice(0,10)==d&&a.length>=16&&a.slice(0,16)>p},S=C.filter(apres),P=C.filter(o=>!apres(o));
  if(!S.length)return{k:"apres",deg:P.some(o=>statutDe(o)=="officiel")?"officiel":"accord",depasse:false};
  const deg=S.some(o=>statutDe(o)=="officiel")?"officiel":"accord";
  /* un épisode qui commente un mouvement déjà conclu reste juste, même si l'annonce officielle vient après */
  return{k:"avant",deg,depasse:!fait&&!P.length}}
const oaDepasse=e=>{const D=oaDossier(e);return!!(D&&D.depasse)};
const oaRepere=(e,qui)=>{const D=oaDossier(e,qui);return!D?"":D.k=="apres"?"Retour sur le dossier":D.deg=="officiel"?"Avant l'officialisation":"Avant l'accord"};
/* un tour d'horizon vaut la semaine ; l'analyse d'un match ou d'une finale ne vaut que quelques jours */
const oaVie=e=>/\bhebdo\b/i.test(e.titre)?6*24:["analyse","debat"].includes(e.genre)&&/\b(finale|demi-finales?|preview|match)\b/i.test(e.titre)?5*24:OA_VIE[e.genre]||72;
const oaValide=e=>oaAge(e)<=oaVie(e)&&!oaDepasse(e);
/* où en était le dossier quand l'épisode a été publié : lu dans les articles du site */
function oaPhase(e,j){const Z=oaDossier(e,j);if(Z)return Z.k=="apres"?Z.deg=="officiel"?"Après l'officialisation":"Après l'accord rapporté":oaRepere(e,j);const d=parisOf(e.publie).slice(0,10),D=items.filter(o=>dkey(o.date)<=d&&[].concat(o.rumeur||[]).some(r=>(r.joueurs||[]).some(x=>kn(x)==kn(j)))).map(statutDe);
  return D.some(k=>k=="officiel")?"Après l'officialisation":D.some(k=>k=="accord"||k=="devenue")?"Après l'accord rapporté":D.length?"Au stade de la rumeur":""}
const oaEst=(L,n)=>(L||[]).some(x=>kn(x)==kn(n));
/* ce que le lecteur garde ou déclare écouté dit ses goûts : un podcast ou un genre retenu au moins deux fois */
let OAA=null;function oaAffinite(e){if(!OAA){const S=oaEtat().sauve,n={};OA.L.forEach(x=>{if(S[x.id]||oaSuivi(x.id)!="neuf")[x.p,"g:"+x.genre].forEach(k=>n[k]=(n[k]||0)+1)});OAA=n;setTimeout(()=>OAA=null,50)}
  return(OAA[e.p]>=2?4:0)+(OAA["g:"+e.genre]>=2?4:0)}
/* ---- Moteur : 100 points, tous expliqués. c = {joueurs, equipes, themes} : le sujet consulté ; sans sujet, c'est l'actualité du moment ---- */
function oaSujets(){const j=new Set(),t=new Set();items.filter(o=>!isGrand(o)&&dkey(o.date)>=ilya(3)&&RECO.essentiel(o)).forEach(o=>{(o.joueurs||[]).slice(0,2).forEach(x=>j.add(x));(o.equipes||[]).slice(0,2).forEach(x=>t.add(x))});return{joueurs:[...j],equipes:[...t],actu:true}}
function oaNote(e,c,deja){c=c||{};const J_=c.joueurs||[],T=c.equipes||[],p={},nJ=e.joueurs.length;
  const pj=J_.find(n=>oaEst(e.joueurs,n)),sj=J_.find(n=>oaEst(e.second,n)),pt=T.find(t=>e.equipes.includes(t));
  /* sujet : 35 */
  p.sujet=pj?35:pt?28:sj?16:0;if(c.themes&&c.themes.some(g=>g==e.genre||e.themes.includes(g)||(e.themes2||[]).includes(g)))p.sujet=Math.min(35,p.sujet+7);
  /* place réelle dans l'épisode : 20. Une simple mention ne vaut rien. */
  p.place=pj?(nJ==1?20:nJ==2?16:13)-(e.genre=="debrief"&&nJ+e.equipes.length>2?3:0):pt?(e.equipes.length==1&&!nJ?20:e.equipes.length==1?15:10):sj?5:0;
  /* fraîcheur : 15, sur la durée de vie du genre */
  p.fraicheur=e.genre=="histoire"?11:Math.round(15*Math.max(0,1-oaAge(e)/oaVie(e)*.6));
  const fj=MON.players.find(n=>oaEst(e.joueurs,n)),ft=MON.teams.find(t=>e.equipes.includes(t));p.favoris=fj?15:ft?12:Math.min(8,oaAffinite(e));
  p.complement=oaCours(e.id)?2:["analyse","debat","interview","scouting","histoire"].includes(e.genre)?10:7;
  p.diversite=(deja||[]).some(x=>x.p==e.p)?0:5;
  return{total:Object.values(p).reduce((a,v)=>a+v,0),parts:p,pj,sj,pt,fj,ft}}
const oaTri=(L,c)=>{const sort=L.map(e=>({e,n:oaNote(e,c)})).sort((a,b)=>b.n.total-a.n.total||b.e.publie.localeCompare(a.e.publie));const out=[];
  /* à pertinence proche, on alterne les producteurs */
  while(sort.length){let k=0,m=-1e9;sort.slice(0,12).forEach((x,i)=>{const v=x.n.total-out.slice(-3).filter(y=>y.e.p==x.e.p).length*9-(oaHors(x.e)?8:0);if(v>m){m=v;k=i}});out.push(sort.splice(k,1)[0])}return out};
/* associations d'une page : le joueur ou l'équipe doit être le sujet de l'épisode, qui doit être encore valable et pas déjà écouté */
function oaLies(c,max,filtre){if(!OA)return[];return oaTri(OA.L.filter(e=>!oaEcoute(e.id)&&oaValide(e)&&!oaCache(e)&&(!filtre||filtre(e))),c).filter(x=>x.n.total>=OA_SEUIL&&(x.n.pj||x.n.pt)).slice(0,max)}
/* ---- Safe Zone ---- */
const oaCache=e=>szProt(e.publie)&&!RV.has("oa"+e.id)&&(imm()||e.resultat||szText({categories:["matchs"]},e.titre,imm()));
const oaPropre=t=>{t=String(t).replace(/\s+/g," ").trim();
  if(t.length>12&&t==t.toUpperCase()){t=t.toLowerCase().replace(/(^|[.!?:]\s+)(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());const N=[...new Set((OA?OA.L:[]).flatMap(e=>e.joueurs).flatMap(n=>n.split(" ")).concat(TEAMS.flatMap(x=>x.split(" ")),Object.keys(PT||{}).flatMap(n=>n.split(" ")),["Noël","France","Paris","Europe","Guerschon","Yabusele","Marine","Johannès","Bird","Larry","Carmelo","Tracy","McGrady"]))].filter(w=>w.length>2);
    N.forEach(w=>{t=t.replace(new RegExp("(^|[^\\p{L}])"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").toLowerCase()+"(?=$|[^\\p{L}])","gu"),(m,a)=>a+w)});t=t.replace(/\b(nba|mvp|faq)\b/gi,x=>x.toUpperCase())}
  return t.replace(/^\s*(?:EP|E)\s*#?\d+\s*[-–:]\s*/i,"").replace(/\s*[-–]\s*EP\s*\d+\s*$/i,"")};
const oaJour=e=>{const d=parisOf(e.publie).slice(0,10);return d==ilya(0)?"aujourd'hui":d==ilya(1)?"hier":jourC({date:d})+(d.slice(0,4)!=ilya(0).slice(0,4)?" "+d.slice(0,4):"")};
const oaTitre=e=>oaCache(e)?`${OA_G[e.genre]} du ${jourC({date:parisOf(e.publie).slice(0,10)})}`:oaPropre(e.titre);
const oaDuree=s=>{const m=Math.max(1,Math.round(s/60));return m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+String(m%60).padStart(2,"0"):"")};
/* une ligne seulement si elle apprend quelque chose que le titre ne dit pas ; jamais le texte du producteur */
function oaResume(e){if(oaCache(e))return"Titre masqué par ta Safe Zone.";const et=L=>L.length>1?L.slice(0,-1).join(", ")+" et "+L[L.length-1]:L[0],t=" "+nomCle(e.titre)+" ",
    dit=n=>{const m=nomCle(n).split(" ").filter(w=>!/^(jr|sr|ii|iii|iv)$/.test(w));return t.includes(" "+m[m.length-1]+" ")},L=e.joueurs.filter(n=>!dit(n)).concat(e.second.filter(n=>!dit(n))).slice(0,3);
  return L.length?"Avec aussi "+et(L)+".":""}
/* pourquoi cet épisode : une seule raison, vraie */
function oaPourquoi(e,n,ctx){if(oaCache(e))return"";if(ctx=="debat")return"Pour prolonger le débat";if(ctx=="radar")return oaPhase(e,(n&&n.pj)||e.joueurs[0]||"");
  if(n&&n.fj)return"Parce que tu suis "+n.fj;if(n&&n.ft)return"Parce que tu suis les "+shortT(n.ft);
  if(ctx=="pick")return"En lien avec ton dernier Daily Pick";if(ctx=="scout")return"Pour mieux connaître son jeu";
  if(ctx=="article"&&oaMercato(e))return oaRepere(e,n&&n.pj)||"Pour comprendre ce mouvement";
  return oaMercato(e)?oaRepere(e,n&&n.pj):""}
/* ---- Cartes ---- */
const oaI=(d,p)=>`<svg class="oa-i" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="${d}" ${p?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'}/></svg>`,
  OAI={lire:oaI("M7 4.5v15l12-7.5Z",1),ok:oaI("m5 12.5 4.5 4.5L19 7.5"),x:oaI("M6 6l12 12M18 6 6 18"),bas:oaI("m6 9 6 6 6-6"),haut:oaI("m6 15 6-6 6 6"),dehors:oaI("M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9")};
/* visuels de remplacement, dessinés pour le site : un motif par genre */
const OA_VIS={debrief:"M12 58h72M12 58V30h20v28M84 58V30H64v28M48 58V22M38 40a10 10 0 1 0 20 0 10 10 0 1 0-20 0",mercato:"M20 36h48l-11-11M76 60H28l11 11",analyse:"M22 26l12 12M34 26 22 38M62 62a7 7 0 1 0 14 0 7 7 0 1 0-14 0M40 34c22 2 4 26 18 28M40 34",
  scouting:"M42 20a20 20 0 1 0 .1 0M57 55l19 19M42 31l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z",histoire:"M34 20h28v18a14 14 0 0 1-28 0ZM34 26H22c0 12 5 16 13 17M62 26h12c0 12-5 16-13 17M48 52v14M36 72h24",interview:"M48 16a10 10 0 0 1 10 10v16a10 10 0 0 1-20 0V26a10 10 0 0 1 10-10ZM28 42a20 20 0 0 0 40 0M48 62v14M36 76h24",debat:"M16 22h42v26H36l-10 9v-9H16ZM66 36h14v24h-8v9l-10-9H44v-6"};
const oaVis=g=>`<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M0 96C10 40 56 4 96 0M-6 70a40 40 0 0 1 40 40" stroke="#fff" stroke-opacity=".08" stroke-width="2" fill="none"/><path d="${OA_VIS[g]||OA_VIS.analyse}" fill="none" stroke="#ff7a45" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/* Apple demande un compte connecté pour les épisodes au langage cru : le lecteur intégré ne les lit pas. Ils sont présentés pour ce qu'ils sont, une écoute hors du site. */
const oaHors=e=>!!e.explicite;
const oaRisque=e=>szProt(e.publie)&&!RV.has("oa"+e.id)&&(oaCache(e)||e.genre=="debrief");
const oaImg=e=>{const u=okUrl(OA.P[e.p].image);return`<span class="oa-img" aria-hidden="true">${oaVis(e.genre)}${u?`<img src="${esc(u)}" alt="" loading="lazy" width="96" height="96" onerror="this.remove()">`:""}</span>`};
const oaLien=e=>`https://podcasts.apple.com/fr/podcast/id${OA.P[e.p].apple}?i=${e.id}`;
function oaCarte(e,o){o=o||{};const p=OA.P[e.p],s=oaSauve(e.id),w=oaPourquoi(e,o.n,o.ctx),av=oaEcoute(e.id)?"Écouté":oaCours(e.id)?"En cours":"";
  return`<article class="oa-c${o.une?" oa-une":""}${OAJ==e.id?" oa-joue":""}" data-oae="${esc(e.id)}">${oaImg(e)}<div class="oa-t"><small class="oa-p">${esc(p.nom)} · ${esc(oaJour(e))}</small><h4>${esc(oaTitre(e))}</h4>${w?`<small class="oa-w">${esc(w)}</small>`:""}${oaResume(e)?`<p>${esc(oaResume(e))}</p>`:""}
    <small class="oa-m"><em>${esc(OA_G[e.genre])}</em> · ${oaDuree(e.duree)}${o.ctx=="mon"?" · FR":""}${oaHors(e)?" · langage cru · hors du site":""}${av?` · <b>${av}</b>`:""}</small>
    <div class="oa-a">${oaHors(e)?`<a class="oa-go" data-oal="${esc(e.id)}" href="${oaLien(e)}" target="_blank" rel="noopener noreferrer">${OAI.dehors}Ouvrir dans Apple Podcasts</a>`:`<button type="button" class="oa-go" data-oaj="${esc(e.id)}">${OAJ==e.id?"Dans le lecteur":OAI.lire+"Écouter"}</button>`}<button type="button" class="oa-s" data-oas="${esc(e.id)}" aria-pressed="${s}" aria-label="${s?"Retirer de « À écouter plus tard »":"Garder pour plus tard"}">${ICO.garde}</button>${oaHors(e)?"":`<a data-oal="${esc(e.id)}" href="${oaLien(e)}" target="_blank" rel="noopener noreferrer">Apple Podcasts${OAI.dehors}</a>`}</div>
    ${OAC==e.id?`<div class="oa-av" role="alert"><p><b>Attention, résultats possibles.</b> Cet épisode et son titre peuvent révéler des scores. Ta Safe Zone reste active partout ailleurs.</p>${oaHors(e)?`<a class="mchip on" href="${oaLien(e)}" target="_blank" rel="noopener noreferrer">Ouvrir quand même</a>`:`<button type="button" class="mchip on" data-oaok="${esc(e.id)}">Écouter quand même</button>`}<button type="button" class="mchip" data-oano>Annuler</button></div>`:""}</div></article>`}
/* ---- Lecteur : un seul à la fois, en bas de l'écran, toujours visible tant qu'il est ouvert. Il reste en place d'une rubrique à l'autre. ---- */
function oaDock(){let d=$("oaDock");if(!d){d=document.createElement("section");d.id="oaDock";d.className="oa-dock";d.hidden=true;d.setAttribute("aria-label","Lecteur NBA On Air");document.body.appendChild(d)}return d}
/* Réduit : la même instance du lecteur reste dans la page, à sa taille, sous la barre ; elle n'est ni rechargée, ni redimensionnée, ni déplacée.
   Le site ne sait pas si le son joue : il l'écrit nulle part. Réduire est toujours un choix du lecteur, jamais automatique. */
function oaBarre(){const d=oaDock(),b=d.querySelector(".oa-b"),e=OA&&OA.L.find(x=>x.id==OAJ);if(!b||!OAJ||!e)return;const f=oaEcoute(OAJ),c=oaCours(OAJ),w=d.querySelector(".oa-lec");
  d.classList.toggle("oa-red",OAR);if(w)w.inert=OAR;
  b.innerHTML=OAR?`<button type="button" class="oa-ro" data-oar aria-expanded="false" aria-label="Agrandir le lecteur Apple Podcasts : ${esc(oaTitre(e))}">${oaImg(e)}<span><small>${esc(OA.P[e.p].nom)} · Apple Podcasts</small><b>${esc(oaTitre(e))}</b></span>${OAI.haut}</button><button type="button" data-oax aria-label="Fermer le lecteur">${OAI.x}</button>`
    :`<span>NBA On Air</span><button type="button" data-oac="${esc(OAJ)}" aria-pressed="${c}">En cours</button><button type="button" data-oaf="${esc(OAJ)}" aria-pressed="${f}">${OAI.ok}Écouté</button><button type="button" data-oar aria-expanded="true" aria-label="Réduire le lecteur">${OAI.bas}</button><button type="button" data-oax aria-label="Fermer le lecteur">${OAI.x}</button>`}
function oaJouer(id){const e=OA&&OA.L.find(x=>x.id==id);if(!e||oaHors(e))return;OAC="";OAJ=id;OAR=false;const d=oaDock();
  d.innerHTML=`<div class="oa-b"></div><div class="oa-lec"><iframe title="Lecteur Apple Podcasts" height="175" allow="autoplay *; encrypted-media *; clipboard-write" sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation" src="https://embed.podcasts.apple.com/fr/podcast/id${esc(OA.P[e.p].apple)}?i=${esc(id)}&amp;theme=dark"></iframe><p>Lecteur fourni par Apple, qui mesure son utilisation. <a href="https://www.apple.com/fr/legal/privacy/data/fr/apple-podcasts-web" target="_blank" rel="noopener noreferrer">Confidentialité</a> · Rien ne s'affiche ? <a href="${oaLien(e)}" target="_blank" rel="noopener noreferrer">Ouvrir dans Apple Podcasts</a></p></div>`;
  d.hidden=false;document.body.classList.add("oa-on");oaBarre();oaHaut();if(window.cuPing)cuPing("onair-lecteur");oaTout()}
const oaHaut=()=>{const d=$("oaDock");document.documentElement.style.setProperty("--oah",d&&!d.hidden?d.offsetHeight+"px":"0px")};
function oaFermer(){OAJ=null;const d=oaDock();d.innerHTML="";d.hidden=true;document.body.classList.remove("oa-on");oaHaut();oaTout()}
addEventListener("resize",oaHaut);
/* ---- Emplacements : <div data-oa="..."> remplis ici, cachés quand il n'y a rien de vraiment pertinent ---- */
const oaZone=(vue,o)=>`<div class="oa" data-oa="${vue}" ${Object.entries(o||{}).map(([k,v])=>`data-${k}="${esc(Array.isArray(v)?v.join("|"):v==null?"":v)}"`).join(" ")} hidden></div>`;
const oaListe=v=>String(v||"").split("|").filter(Boolean);
const oaBloc=(t,L,ctx)=>L.length?`<h3 class="st-h">${t}</h3>`+L.map(x=>oaCarte(x.e,{n:x.n,ctx})).join(""):"";
const oaPlus=(t,L,ctx,el,n)=>el.dataset.tout=="1"||L.length<=n?oaBloc(t,L,ctx):oaBloc(t,L.slice(0,n),ctx)+`<button type="button" class="tmore" data-oavp>Voir ${L.length-n} épisode${L.length-n>1?"s":""} de plus</button>`;
const oaRun=()=>{const r=window.cuRun&&cuRun();return r?(r.oa||(r.oa={}),r):null},oaMax=m=>m>=25?2:m>=5?1:0;
/* joueurs suivis par un texte (question d'un débat) : nom complet ou nom de famille d'un sujet du catalogue */
const OA_VUES={
  page(){return oaPage()},
  joueur(el){const n=el.dataset.n;return oaPlus("À écouter sur ce joueur",oaLies({joueurs:[n]},6,e=>oaEst(e.joueurs,n)),"joueur",el,2)},
  equipe(el){const t=el.dataset.e;return oaPlus("À écouter sur cette équipe",oaLies({equipes:[t]},4,e=>e.equipes.includes(t)),"equipe",el,1)},
  scout(el){const n=el.dataset.n;return oaBloc("À écouter pour le comprendre",oaLies({joueurs:[n],themes:["scouting","analyse","interview","histoire"]},1,e=>oaEst(e.joueurs,n)&&e.genre!="debrief"&&!oaMercato(e)),"scout")},
  radar(el){const n=el.dataset.n;return oaBloc("Ils en parlent",oaLies({joueurs:[n],themes:["mercato"]},2,e=>oaEst(e.joueurs,n)&&(oaMercato(e)||(e.themes2||[]).includes("mercato")||oaAge(e)<72)),"radar")},
  /* un article : le même joueur ou la même équipe comme sujet, et le même thème ; une info ne se complète pas avec un épisode d'une autre époque */
  article(el){const J_=oaListe(el.dataset.n),T=oaListe(el.dataset.e),c=el.dataset.c,grand=+el.dataset.g,d=Date.parse(el.dataset.d);
    return oaBloc("À écouter aussi",oaLies({joueurs:J_,equipes:J_.length?[]:T,themes:[c=="mercato"?"mercato":grand?"analyse":"debrief"]},1,e=>(J_.length?e.joueurs.some(x=>oaEst(J_,x)):T.length==1&&e.equipes.includes(T[0]))&&(!grand||(e.genre=="debrief"?J_.length&&oaEst(e.joueurs,J_[0])&&Math.abs(Date.parse(e.publie)-d)<=2*864e5:grand==2||e.genre!="histoire"))&&(grand||c=="mercato"&&(e.genre=="mercato"||e.themes.includes("mercato"))||c=="matchs"&&e.genre=="debrief")&&(grand||Math.abs(Date.parse(e.publie)-d)<=(c=="mercato"?7:2)*864e5)),c=="mercato"?"article":"")},
  /* My Catch Up : hors durée. 2 min : rien ; 5 : une suggestion à la fin, si elle est très pertinente ; 15 : une ; 25 : deux au plus */
  cu(el){const m=+el.dataset.m,run=oaRun(),fin=el.dataset.fin=="1",ctx=el.dataset.ctx;if(!run||!oaMax(m)||m<15&&!fin)return"";const ici=fin?"fin":String((run.ids||[])[run.idx]);
    const pris=run.oa[ici];let x=pris&&OA.L.find(e=>e.id==pris);x=x&&{e:x,n:null};
    if(!x){if(Object.keys(run.oa).length>=oaMax(m))return"";const deja=new Set(Object.values(run.oa)),autres=OA.L.filter(a=>deja.has(a.id)),J_=oaListe(el.dataset.n),T=oaListe(el.dataset.e);if(!J_.length&&!T.length)return"";
      x=oaLies({joueurs:J_,equipes:T,themes:ctx=="debat"?["debat","analyse"]:ctx=="decouverte"?["scouting","histoire","interview"]:[]},6,e=>!deja.has(e.id)&&!oaHors(e)&&!autres.some(a=>a.genre==e.genre||a.joueurs.concat(a.equipes).some(x=>e.joueurs.concat(e.equipes).includes(x)))&&(!autres.length||!["debrief","mercato"].includes(e.genre))).filter(y=>!fin||m>=15||y.n.total>=80)[0];if(!x)return"";run.oa[ici]=x.e.id;cuSauve()}
    return(fin&&m>=15?"":`<h3 class="st-h">${ctx=="debat"?"Pour prolonger le débat":fin?"À écouter après ton programme":"Pour aller plus loin"}</h3><p class="cu-s">NBA On Air · en option, hors durée du programme.</p>`)+oaCarte(x.e,{n:x.n,ctx:ctx=="debat"?"":ctx})},
  mon(){const ref=PG.ref(),L=OA.L.filter(e=>!oaEcoute(e.id)&&oaValide(e)&&!oaCache(e)&&(MON.players.some(n=>oaEst(e.joueurs,n))||MON.teams.some(t=>e.equipes.includes(t)))),neuf=e=>ref&&Date.parse(e.publie)>ref;
    if(!L.length)return"";const X=oaTri(L,{joueurs:MON.players,equipes:MON.teams}).sort((a,b)=>neuf(b.e)-neuf(a.e)).slice(0,3),k=L.filter(neuf).length;return`<h3 class="msec">À écouter<small>${k?compte(k,"nouvel épisode").replace("nouvel épisodes","nouveaux épisodes"):""}</small></h3>`+X.map(x=>oaCarte(x.e,{n:x.n,ctx:"mon"})).join("")},
  accueil(){const x=oaDuJour();return x&&x.n.total>=80?`<h3 class="st-h">À écouter aujourd'hui</h3>`+oaCarte(x.e,{n:x.n,ctx:"actu"}):""}};
/* la recommandation principale : l'actualité majeure des trois derniers jours, puis les favoris ; un débrief protégé n'y passe pas en Safe Zone */
function oaDuJour(){const c=oaSujets(),L=OA.L.filter(e=>!oaEcoute(e.id)&&!oaCours(e.id)&&oaValide(e)&&oaAge(e)<=24*7&&!oaCache(e)&&!oaHors(e));return oaTri(L,c)[0]||null}
function oaTexte(L){return L.map(e=>oaCarte(e.e||e,{n:e.n})).join("")}
function oaPage(){const F=OAF,E=oaEtat(),vus=new Set(),out=[],libre=e=>!vus.has(e.id)&&!E.sauve[e.id],prend=(cle,titre,L,n,ctx)=>{const X=L.filter(x=>libre(x.e)).slice(0,n);if(!X.length)return;X.forEach(x=>vus.add(x.e.id));out.push(`<h3 class="tsec">${titre}</h3>`+X.map(x=>oaCarte(x.e,{n:x.n,ctx,une:cle=="une"})).join(""))};
  const actif=F.duree||F.pod||F.theme||F.eq||F.j||F.q!="tout";
  const chip=(k,l)=>`<button type="button" class="mchip${F.q==k?" on":""}" data-oaq="${k}" aria-pressed="${F.q==k}">${l}</button>`,opt=(k,t,L)=>`<label>${t}<select class="in" data-oafil="${k}"><option value="">Tous</option>${L.map(([v,l])=>`<option value="${esc(v)}"${F[k]==v?" selected":""}>${esc(l)}</option>`).join("")}</select></label>`,
    compteurs=f=>{const n={};OA.L.forEach(e=>f(e).forEach(x=>n[x]=(n[x]||0)+1));return Object.keys(n).sort((a,b)=>n[b]-n[a]||a.localeCompare(b))};
  const nf=["duree","pod","theme","eq","j"].filter(k=>F[k]).length;
  let h=`<div class="mchips oa-f">${chip("tout","Sélection")}${chip("neuf","Non écoutés")}${chip("sauve","Plus tard")}${chip("fini","Historique")}<button type="button" class="mchip${nf?" on":""}" data-oaplus aria-expanded="${F.ouvert}">Filtres${nf?" · "+nf:""}</button></div>`;
  if(F.ouvert)h+=`<div class="oa-fil">${opt("duree","Durée",[["10","Moins de 10 min"],["30","10 à 30 min"],["60","30 à 60 min"],["99","Plus de 60 min"]])}${opt("theme","Thème",Object.entries(OA_G))}${opt("pod","Podcast",Object.values(OA.P).map(p=>[p.cle,p.nom]))}${opt("eq","Franchise",compteurs(e=>e.equipes).map(t=>[t,shortT(t)]))}${opt("j","Joueur",compteurs(e=>e.joueurs).map(n=>[n,n]))}${nf?'<button type="button" class="mrst" data-oaraz>Effacer les filtres</button>':""}</div>`;
  if(actif){const m=e=>e.duree/60,D={10:e=>m(e)<10,30:e=>m(e)>=10&&m(e)<30,60:e=>m(e)>=30&&m(e)<=60,99:e=>m(e)>60};
    const L=OA.L.filter(e=>(!F.duree||D[F.duree](e))&&(!F.pod||e.p==F.pod)&&(!F.theme||e.genre==F.theme||e.themes.includes(F.theme))&&(!F.eq||e.equipes.includes(F.eq))&&(!F.j||e.joueurs.includes(F.j))&&(F.q=="neuf"?!oaEcoute(e.id):F.q=="sauve"?E.sauve[e.id]:F.q=="fini"?oaEcoute(e.id)||oaCours(e.id):true)).sort((a,b)=>b.publie.localeCompare(a.publie)),
      perdus=F.q=="sauve"&&!nf?Object.entries(E.sauve).filter(([id])=>!OA.L.some(e=>e.id==id)):[];
    return h+`<p class="fpn" role="status">${L.length} épisode${L.length>1?"s":""}</p>`+L.slice(0,F.n).map(e=>oaCarte(e)).join("")+(L.length>F.n?`<button type="button" class="tmore" data-oan>Voir ${Math.min(10,L.length-F.n)} de plus</button>`:"")
      +perdus.map(([id,s])=>`<p class="fpn">${esc(s.t||"Épisode")} : retiré du catalogue. <a href="https://podcasts.apple.com/fr/podcast/id${esc(s.a)}?i=${esc(id)}" target="_blank" rel="noopener noreferrer">Le chercher sur Apple Podcasts</a> <button type="button" class="plien" data-oas="${esc(id)}">Retirer</button></p>`).join("")
      +(L.length||perdus.length?"":`<p class="empty">${F.q=="sauve"?"Rien de gardé pour l'instant. Le marque-page d'un épisode le range ici.":F.q=="fini"?"Rien de déclaré pour l'instant. Pendant l'écoute, touche « En cours » ou « Écouté ».":"Aucun épisode avec ces filtres."}</p>`)}
  const bons=OA.L.filter(e=>!oaEcoute(e.id)&&oaValide(e)),c=oaSujets(),une=oaDuJour(),par=(L,ctx)=>oaTri(L,ctx||c);
  const cours=OA.L.filter(e=>oaCours(e.id)).slice(0,2);if(cours.length){cours.forEach(e=>vus.add(e.id));out.push(`<h3 class="tsec">Reprendre mon écoute</h3>`+cours.map(e=>oaCarte(e)).join(""))}
  if(une)prend("une","À écouter aujourd'hui",[une],1,"actu");
  /* pour toi : les favoris, et le joueur du dernier Daily Pick ; rien si aucun épisode ne leur est consacré */
  const pick=(k=>k?dpEtat().jours[k].nom:"")(Object.keys(dpEtat().jours).sort().pop()),mien=e=>MON.players.some(n=>oaEst(e.joueurs,n))||MON.teams.some(t=>e.equipes.includes(t));
  prend("toi","Pour toi",par(bons.filter(e=>mien(e)||pick&&oaEst(e.joueurs,pick)),{joueurs:MON.players.concat(pick||[]),equipes:MON.teams}).map(x=>x),3,pick?"pick":"");
  const chrono=OA.L.filter(e=>!oaEcoute(e.id)&&oaAge(e)<24*10).map(e=>({e}));prend("neuf","Les derniers épisodes",chrono,4);
  prend("debat","Les grands débats",par(bons.filter(e=>e.genre=="debat"||e.genre=="analyse"&&(e.joueurs.length||e.equipes.length||e.second.length))),3);
  prend("mercato","Mercato",par(bons.filter(e=>(e.genre=="mercato"||e.themes.includes("mercato"))&&oaAge(e)<=OA_VIE.mercato)),3);
  prend("portrait","Portraits et découverte",par(bons.filter(e=>["histoire","scouting","interview"].includes(e.genre))),3);
  const S=OA.L.filter(e=>E.sauve[e.id]).slice(0,5);if(S.length)out.push(`<h3 class="tsec">À écouter plus tard</h3>`+S.map(e=>oaCarte(e)).join(""));
  return h+(out.join("")||'<p class="empty">Aucun épisode récent pour le moment.</p>')+`<p class="fpn">Épisodes hébergés et diffusés par leurs producteurs : ${Object.values(OA.P).map(p=>esc(p.nom+" ("+p.producteur+")")).join(", ")}. ${OA.maj?"Catalogue relevé "+esc(ago(OA.maj))+".":""} Thèmes et sujets reconnus automatiquement d'après les titres.</p>`}
async function oaRemplir(el){const f=OA_VUES[el.dataset.oa];if(!f)return;const page=el.dataset.oa=="page";if(!OA&&page)el.innerHTML='<p class="fpn" role="status">Chargement des épisodes…</p>';await oaCharger();if(!el.isConnected)return;
  if(!OA){el.innerHTML=page?'<p class="empty">Les podcasts sont momentanément indisponibles. <button type="button" class="mchip" data-oare>Réessayer</button></p>':"";el.hidden=!page;return}
  if(!items.length&&!page)return;let h="";try{h=f(el)||""}catch(e){console.error(e)}el.innerHTML=h;el.hidden=!h&&!page}
/* accueil : une seule carte, après le chargement du reste, et seulement si l'épisode est au cœur de l'actualité */
let oaPret=false;function oaAccueil(){const el=$("oaHome");if(!el||!items.length)return;if(oaPret)return void oaRemplir(el);oaPret=true;const f=()=>oaRemplir(el);"requestIdleCallback"in window?requestIdleCallback(f,{timeout:6000}):setTimeout(f,2500)}
const oaTout=()=>document.querySelectorAll("[data-oa]").forEach(el=>{if(el.offsetParent||!el.closest("#oaPage"))oaRemplir(el)});
new MutationObserver(M=>M.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!=1)return;(n.matches("[data-oa]")?[n]:[...n.querySelectorAll("[data-oa]")]).forEach(oaRemplir)}))).observe(document.body,{childList:true,subtree:true});
/* sous une carte de My Catch Up : le débat, un grand format, une découverte ou une info mercato ; ailleurs, rien */
function oaCu(i,m){if(m<15)return"";const o=i.o;if(i.mod=="debat")return oaZone("cu",{m,ctx:"debat",n:(i.d&&i.d.js)||[],e:(i.d&&i.d.eq)||[]});
  if(m>=25&&(i.type=="grand"||i.mod=="spotlight"||i.type=="scout"||i.mod=="time"))return oaZone("cu",{m,ctx:"decouverte",n:o?stNommes(o):i.mod?[i.d&&i.d.n].filter(Boolean):(i.L||[]).map(x=>x.n)});return""}
const oaNoms=prog=>[...new Set(prog.filter(i=>i.o||i.type=="journal").flatMap(i=>i.o?stNommes(i.o):i.L.flatMap(y=>stNommes(y.o))))].slice(0,8);
const oaCuFin=(m,prog)=>oaZone("cu",{m,fin:1,n:oaNoms(prog),e:[...new Set(prog.flatMap(i=>i.mod=="ripple"?i.d.map(x=>x.t):[]))]});
document.addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest("[data-oaj],[data-oal],[data-oas],[data-oaok],[data-oano],[data-oac],[data-oaf],[data-oax],[data-oar],[data-oavp],[data-oaq],[data-oaplus],[data-oaraz],[data-oan],[data-oare]");if(!t)return;const d=t.dataset;
  if(d.oaj||d.oal){const id=d.oaj||d.oal,e=OA&&OA.L.find(x=>x.id==id);if(!e||OAJ==d.oaj)return;if(oaRisque(e)){ev.preventDefault();OAC=id;const c=t.closest("[data-oa]");oaTout();setTimeout(()=>{const v=(c||document).querySelector(".oa-av");v&&v.scrollIntoView({block:"center"})},60);return}return d.oaj?oaJouer(d.oaj):undefined}
  if(d.oaok){RV.add("oa"+d.oaok);return oaJouer(d.oaok)} /* cet épisode seulement : la Safe Zone n'est pas touchée */
  if("oano" in d){OAC="";return oaTout()}
  if(d.oas){const s=oaEtat(),e=OA&&OA.L.find(x=>x.id==d.oas);if(s.sauve[d.oas])delete s.sauve[d.oas];else if(e)s.sauve[d.oas]={d:ilya(0),a:OA.P[e.p].apple,t:OA.P[e.p].nom+" du "+jourC({date:parisOf(e.publie).slice(0,10)})};oaEcrire(s);const on=!!s.sauve[d.oas];document.querySelectorAll(`[data-oas="${CSS.escape(d.oas)}"]`).forEach(b=>b.setAttribute("aria-pressed",on));if(!e)oaTout();return}
  if(d.oac||d.oaf){const id=d.oac||d.oaf,f=!!d.oaf,deja=f?oaEcoute(id):oaCours(id);if(deja)PG.oublier("o:"+id);else{if(oaEcoute(id))PG.oublier("o:"+id);PG.note("o:"+id,f?"f":"p",f?3:1,null);if(f&&window.cuPing)cuPing("onair-ecoute")}oaBarre();return oaTout()}
  if("oar" in d){OAR=!OAR;oaBarre();oaHaut();const b=oaDock().querySelector("[data-oar]");b&&b.focus({preventScroll:true});return}
  if("oavp" in d){const z=t.closest("[data-oa]");z.dataset.tout="1";return oaRemplir(z)}
  if("oax" in d)return oaFermer();
  if(d.oaq){OAF.q=d.oaq;OAF.n=6}else if("oaplus" in d)OAF.ouvert=!OAF.ouvert;else if("oaraz" in d)Object.assign(OAF,{duree:"",pod:"",theme:"",eq:"",j:"",n:6});else if("oan" in d)OAF.n+=10;
  oaRemplir($("oaPage").firstElementChild)});
document.addEventListener("change",e=>{const k=e.target.dataset&&e.target.dataset.oafil;if(!k)return;OAF[k]=e.target.value;OAF.n=6;oaRemplir($("oaPage").firstElementChild)});
$("nsp")&&$("nsp").addEventListener("click",()=>setTimeout(oaTout,0));
