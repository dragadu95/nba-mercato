/* Pick & Scroll · Calendrier, classement, feuilles : chargement et fraîcheur */
/* stats automatiques (stats/*.json, programme sans IA, sources BALLDONTLIE et API-NBA) */
let CAL=null,FEU={},SCL=null,SLD=null,QUAL=null;
/* date de fraîcheur propre à un jeu de données (« 2026-12-23T15:56 » → « 23 décembre à 15h56 » ; « …Z » est converti à l'heure de Paris) */
function fraiche(v){const t=String(v||"");if(t.length<10)return"";if(t.length==10)return longDate(t);
  if(/Z$|[+-]\d\d:\d\d$/.test(t)){const d=new Date(t);if(isNaN(d))return"";return d.toLocaleDateString("fr-FR",{timeZone:"Europe/Paris",day:"numeric",month:"long"}).replace(J1,"1er ")+" à "+d.toLocaleTimeString("fr-FR",{timeZone:"Europe/Paris",hour:"2-digit",minute:"2-digit"}).replace(":","h")}
  return longDate(t.slice(0,10))+" à "+t.slice(11,16).replace(":","h")}
/* ---- Morning Ready : l'état d'une nuit, le même pour toutes les rubriques (mêmes règles que scripts/matin.py) ---- */
const ECARTE=/postpon|ppd|report|cancel|annul/i,aScore=x=>x.sExt!=null&&x.sDom!=null;
const finAttendue=(d,x)=>{const t=debutMatch(x);return isNaN(t)?Date.parse(d+"T00:00:00Z")+32*36e5:t+126e5};
function couverture(d){const L=CAL&&CAL.jours[d]||[],A=L.filter(x=>aScore(x)||!ECARTE.test(x.note||"")),q=QUAL&&QUAL.soirees&&QUAL.soirees[d]||null,S=A.filter(aScore),a=k=>q&&q[k]||[];
  const conflits=S.filter(x=>a("conflits").includes(x.dom)),prov=S.filter(x=>!conflits.includes(x)&&(x.prov||a("provisoires").includes(x.dom)||x.sourceScore&&!a("complets").includes(x.dom)));
  return{L,A,S,q,prov,conflits,feuilles:S.filter(x=>x.feuille&&!x.prov).length}}
function etatDe(d,c){const n=maintenantParis(),m=c.A.filter(x=>!aScore(x));
  if(!c.A.length)return"sans";if(m.some(x=>finAttendue(d,x)>n))return"encours";
  const D=m.concat(c.prov,c.conflits);if(D.length)return D.some(x=>n-finAttendue(d,x)>216e5)?"retard":"actu";
  return"prete"}
/* une nouvelle nuit reste en coulisses tant qu'elle n'est pas à jour (scores officiels et feuilles de tous les matchs) :
   on garde la précédente, avec tout son contenu. Garde-fou : 12 h après la fin attendue du dernier match, elle s'affiche quand même. */
const joues=d=>(CAL&&CAL.jours[d]||[]).filter(x=>aScore(x)||!ECARTE.test(x.note||""));
const aJour=d=>joues(d).every(x=>aScore(x)&&!x.prov&&x.feuille);
const nuitTenue=d=>{const L=joues(d);return L.length>0&&!aJour(d)&&maintenantParis()-Math.max(...L.map(x=>finAttendue(d,x)))<=432e5};
const complete=d=>{const L=joues(d);return L.length>0&&L.every(aScore)};
/* nuit encore en coulisses : tenue, et la précédente est complète (même règle que l'accueil) */
const enCoulisses=d=>{if(!nuitTenue(d))return false;const p=Object.keys(CAL.jours).filter(k=>k<d&&joues(k).length).sort().pop();return !!p&&complete(p)};
/* la nuit dont on parle : la dernière commencée, sinon celle d'hier (date américaine = veille à Paris) */
function matinee(){if(!CAL)return CALKO?{etat:"retard",d:"",total:0,dispo:0,prov:0,feuilles:0,maj:""}:null;
  const n=maintenantParis(),hier=new Date(n-864e5).toISOString().slice(0,10),D=Object.keys(CAL.jours).filter(d=>CAL.jours[d].length).sort();
  if(!D.length)return null;
  let d=D.filter(d=>d>hier&&CAL.jours[d].some(x=>debutMatch(x)<=n)).pop()||hier;
  if(nuitTenue(d)){const p=D.filter(k=>k<d).pop();if(p&&complete(p))d=p}
  const c=couverture(d);let etat=etatDe(d,c);
  /* jamais « Prête » sans le contrôle qualité de cette nuit, ni tant que les recommandations ne couvrent pas tous les résultats */
  const reco=INT&&INT.nuits&&INT.nuits[d]||[];
  if(etat=="prete"&&(!c.q||c.q.matchs!=c.A.length||!INT&&INTKO||INT&&c.S.some(x=>!reco.some(r=>r.dom==x.dom&&r.sExt==x.sExt&&r.sDom==x.sDom))))etat="actu";
  if(DIRECT.some(m=>m.date==d&&!m.fini&&c.A.some(x=>x.dom==m.dom&&!aScore(x))))etat="encours";
  const age=(n-Date.parse(String(CAL.maj||"").slice(0,16)+":00Z"))/36e5;
  if(CALKO||age>30||!D.some(k=>k>=d)&&age>12)etat="retard";
  return{etat,d,total:c.A.length,dispo:c.S.length,prov:c.prov.length+c.conflits.length,feuilles:c.S.length-c.feuilles,reportes:c.L.length-c.A.length,maj:CAL.maj||""}}
/* état d'une soirée (calendrier, rattrapage) : « ok » seulement si tout est confirmé et chaque feuille présente */
function etatSoiree(d){const c=couverture(d),T=c.A.length,n=c.S.length;if(!T)return null;
  if(!n)return (d<String((J.scores||{}).date||""))?["ko","Résultats indisponibles"]:null;
  if(n<T)return["att","Soirée incomplète : "+n+" score"+(n>1?"s":"")+" sur "+T];
  if(c.prov.length||c.conflits.length||(c.q&&c.q.statut=="indisponible"))return["att","Scores provisoires, à confirmer"];
  if(c.feuilles<T||(c.q&&c.q.statut!="confirmee"))return["att","Résultats confirmés · feuilles de match à compléter"];
  return["ok","Résultats confirmés"]}
const feuilleKey=(d,m)=>{if(!d||!m)return"";const k=d+"|"+m.dom;if(FEU[k])return k;const L=CAL&&CAL.jours&&CAL.jours[d];return L&&L.some(x=>x&&x.dom==m.dom&&(x.feuille||x.quarts))?k:""};
let RECp=null;
function ensureRec(){if(FEUok)return Promise.resolve();return RECp||(RECp=fetch("stats/feuilles-recentes.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(f=>{if(f&&f.matchs&&!FEUok)FEU=Object.assign({},f.matchs,FEU)}).catch(()=>{}).finally(()=>{RECp=null}))}
/* feuilles de match de toute la saison : fichier lourd, chargé seulement à l'ouverture d'une feuille */
let FEUok=false,FEUp=null;
function ensureFeu(force){if(FEUok&&!force)return Promise.resolve();if(FEUp)return FEUp;
  FEUp=fetch("stats/feuilles.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(f=>{if(f&&f.matchs&&typeof f.matchs=="object"){FEU=f.matchs;FEUok=true}}).catch(()=>{}).finally(()=>{FEUp=null});return FEUp}
async function loadStats(){
  const get=async f=>{try{const r=await fetch("stats/"+f+"?t="+Date.now(),{cache:"no-store"});return r.ok?await r.json():null}catch(e){return null}};
  const avant=CAL&&CAL.maj;
  const [c,cl,ld,ef,q]=await Promise.all([get("calendrier.json"),get("classement.json"),get("leaders.json"),get("effectifs.json"),get("qualite.json")]);
  if(q&&q.jeux)QUAL=q;
  if(ef&&ef.joueurs&&typeof ef.joueurs=="object"){nomsNoter("eff",Object.keys(ef.joueurs));const m={},vu={};Object.keys(ef.joueurs).forEach(n=>{const k=nrm(canon(n)),e=ef.joueurs[n];if(!vu[k]||String(e.date)>vu[k]){vu[k]=String(e.date);m[k]=e.equipe}});EFF=m;nomsUnifier()}
  /* une lecture ratée garde les dernières données valides */
  const neuf=c&&c.jours&&typeof c.jours=="object"?c:null;
  if(neuf){for(const d in neuf.jours){const vu=new Set();neuf.jours[d]=(neuf.jours[d]||[]).filter(x=>x&&!vu.has(x.ext+"|"+x.dom)&&vu.add(x.ext+"|"+x.dom))}CAL=neuf}
  CALKO=!neuf;if(cl&&Array.isArray(cl.est))SCL=cl;if(ld&&Array.isArray(ld.cats))SLD=ld;
  /* le calendrier a changé : les recommandations, les feuilles et les vidéos sont relues elles aussi */
  if(avant&&neuf&&neuf.maj!=avant){const i=await get("interet.json");if(i&&i.nuits)INT=i;ARC=null;if(FEUok)await ensureFeu(true);else FEU={}}
  /* ancien format du calendrier (sans repère de feuille) : on charge les feuilles tout de suite */
  if(CAL&&!Object.values(CAL.jours).some(L=>(L||[]).some(x=>x&&"feuille" in x)))await ensureFeu(true);
  if(items.length)apply(J,true)}
/* Nuit provisoire : dès que le relais a tous les scores finaux d'une nuit que les stats n'ont pas encore, le site l'affiche */
let DIRECT=[],DIRV=[];
function promouvoir(){
  if(!CAL||!DIRECT.length)return false;let change=false;const vu=String((J.scores||{}).date||"");
  for(const d of [...new Set(DIRECT.map(m=>m.date))].sort()){const L=CAL.jours[d];if(!L||!L.length||d<=vu)continue;
    const R=L.map(x=>x.sExt!=null&&x.sDom!=null?null:DIRECT.find(m=>m.date==d&&m.fini&&m.dom==x.dom&&m.ext==x.ext));
    if(!R.some(Boolean))continue;
    L.forEach((x,i)=>{const m=R[i];if(!m)return;x.sExt=+m.sExt;x.sDom=+m.sDom;x.prov=true;x.q=m.q;if(m.periode>4)x.prolongation=true});change=true}
  return change}
/* notes d'intérêt sur le seul score final : mêmes seuils que scripts/interet.py (note_provisoire) */
function noteProv(d,x){const a=+x.sExt,b=+x.sDom,m=Math.abs(a-b),t=a+b,ot=!!x.prolongation,off=t>=240,dfn=t<=205,tags=[];let s=0;
  /* avec les quarts-temps (relais) : remontée et changements de meneur, comme scripts/interet.py */
  const q=x.q&&Array.isArray(x.q.ext)&&Array.isArray(x.q.dom)&&x.q.ext.length==x.q.dom.length?x.q:null;let rem=0,ch=0;
  if(q){let ce=0,cd=0,av=0;q.ext.forEach((v,i)=>{ce+=v;cd+=q.dom[i];const l=Math.sign(ce-cd);rem=Math.max(rem,a>b?cd-ce:ce-cd);if(l&&av&&l!=av)ch++;av=l})}
  if(ot){s+=3;tags.push(["Prolongation","h"])}
  if(m<=3){s+=3;tags.push(["Très serré","h"])}else if(m<=6){s+=2;tags.push(["Serré","h"])}else if(m<=10)s+=1;else if(m>=25){s-=3;tags.push(["À sens unique","c"])}else if(m>=18){s-=2;tags.push(["À sens unique","c"])}
  if(rem>=12){s+=2;tags.push(["Grosse remontée","h"])}else if(rem>=8){s+=1;tags.push(["Remontée","h"])}if(ch>=2)s+=1;
  if(off){s+=1;tags.push(["Offensif","h"])}else if(dfn)tags.push(["Défensif","n"]);
  if(!tags.length)tags.push(["Neutre","n"]);
  let n=s>=6?5:s>=4?4:s>=2?3:s>=0?2:1;if(m<=3||ot)n=Math.max(n,3);if(m>=25)n=1;else if(m>=18)n=Math.min(n,2);
  if(!ot&&m>6&&m<18&&!off&&!dfn&&rem<8)n=Math.min(n,2);
  const rang=t=>["Prolongation","Très serré","Remontée","Grosse perf","Serré","Offensif","Défensif","À sens unique","Neutre"].findIndex(k=>t[0].includes(k));tags.sort((y,z)=>rang(y)-rang(z));
  const accroche=ot&&rem>=12?"Prolongation et grosse remontée : à voir en entier":rem>=12?"Grosse remontée : ça vaut le détour":ot?"Décidé en prolongation":rem>=8&&m<18?"Le match a bien basculé en cours de route":m<=3&&ch>=2?"Le match a basculé plusieurs fois, final serré":m<=3?"Score final très serré":m<=6?"Score final serré":m>=18?"Large écart au score final":off?"Beaucoup de points des deux côtés":dfn?"Peu de points au score final":m>=10?"Écart net au score final":"Match sans relief particulier au score";
  return{accroche,k:d+"|"+x.dom,ext:x.ext,dom:x.dom,sExt:a,sDom:b,note:s,niveau:n,tags:tags.slice(0,2),final:true}}
const nuitProv=()=>{const d=(J.scores||{}).date,L=CAL&&CAL.jours[d];return L&&L.some(x=>x.prov)?d:""};
/* recommandations toujours alignées sur les résultats : matchs arrivés ensuite ajoutés, scores corrigés recalculés, sans doublon */
function intProv(){if(!INT||!CAL)return;const N=INT.nuits||(INT.nuits={}),cible=String((J.scores||{}).date||"");
  for(const d of new Set([...Object.keys(N),cible])){const S=(CAL.jours[d]||[]).filter(aScore);if(!S.length)continue;const vu=N[d]||[];let neuf=vu.length!=S.length;
    const L=S.map(x=>{const e=vu.find(r=>r.dom==x.dom&&r.ext==x.ext);if(e&&e.sExt==x.sExt&&e.sDom==x.sDom)return e;neuf=true;return noteProv(d,x)});
    if(neuf)N[d]=L.sort((a,b)=>b.niveau-a.niveau||b.note-a.note)}}
function mergeStats(){
  if(SCL&&(!J.classement||String(SCL.maj||"")>=String(J.classement.maj||"")))J.classement=SCL;
  if(SLD&&(!J.leaders||String(SLD.maj||"")>=String(J.leaders.maj||"")))J.leaders=SLD;
  if(!CAL)return;
  promouvoir();
  /* scores manquants dans les stats (ex. matchs de NBA Cup pas encore mis à jour par la source) : on prend ceux de la rédaction, vérifiés */
  {const o=J.scores||{},L=CAL.jours[o.date];if(L&&Array.isArray(o.matchs))L.forEach(x=>{if(x.sExt!=null&&x.sDom!=null)return;const m=o.matchs.find(m=>m&&m.dom==x.dom&&m.ext==x.ext);if(m&&m.sExt!=null&&m.sDom!=null&&m.sExt!==""&&m.sDom!==""&&Number.isFinite(+m.sExt)&&Number.isFinite(+m.sDom)){x.sExt=+m.sExt;x.sDom=+m.sDom}})}
  /* une nuit est affichée dès son premier résultat ; la Safe Zone, elle, compte à partir de la dernière nuit complète */
  const auj=new Date(maintenantParis()).toISOString().slice(0,10),days=Object.keys(CAL.jours).sort(),done=days.filter(d=>d<=auj&&CAL.jours[d].some(aScore));
  J.szRef=done.filter(d=>!(d==done[done.length-1]&&nuitTenue(d)&&complete(done[done.length-2]||""))&&CAL.jours[d].every(x=>aScore(x)||ECARTE.test(x.note||""))).pop()||done[0]||"";
  let last=done[done.length-1];const old=J.scores||{};
  /* le premier résultat d'une nouvelle nuit ne remplace pas la précédente tant que la nouvelle n'est pas à jour */
  const tenue=!!last&&nuitTenue(last)&&complete(done[done.length-2]||"");
  if(tenue){if(old.date==last)old.date="";last=done[done.length-2]}
  if(last&&String(last)>=String(old.date||"")){
    J.scores={date:last,source:CAL.source,matchs:CAL.jours[last].map(x=>{const o=(old.date==last&&(old.matchs||[]).find(m=>m.dom==x.dom))||{};
      let top=o.top||x.top||"";if(!top){const fe=FEU[last+"|"+x.dom];if(fe){top=fe.equipes.map(e=>{const b=[...e.joueurs].filter(j=>j.pts!=null).sort((a,b)=>b.pts-a.pts)[0];return b?b.joueur.split(" ").filter(w=>!/^(jr|sr|ii|iii|iv)\.?$/i.test(w)).pop()+" "+b.pts+" pts":""}).filter(Boolean).join(", ")}}
      const att=aScore(x)?"":ECARTE.test(x.note||"")?"Reporté":etatMatch(x)=="attente"?"Score attendu":etatMatch(x)=="encours"?"En cours":"À venir";
      return{ext:x.ext,dom:x.dom,sExt:x.sExt,sDom:x.sDom,att,note:o.note||[x.note,x.prolongation?"Prolongation":"",x.prov?"Provisoire":""].filter(Boolean).join(" · "),top}})}}
  intProv();
  const next=days.find(d=>CAL.jours[d].some(x=>x.sExt==null)&&(!J.scores||d>String(J.scores.date||"")));
  if(next){const os=J.soir||{};J.soir={date:next,source:CAL.source,matchs:CAL.jours[next].filter(x=>x.sExt==null).map(x=>{const o=(os.date==next&&(os.matchs||[]).find(m=>m.dom==x.dom))||{};const dv=(J.diffuseurs||{})[next+"|"+x.dom]||o.diffuseur||"";return{ext:x.ext,dom:x.dom,heure:x.heure,note:o.note||x.note||"",diffuseur:dv}})}}
}
let calDay="";
function renderCal(){if(!CAL)return;
  const all=Object.keys(CAL.jours).filter(d=>CAL.jours[d].length).sort();if(!all.length)return;
  if(!all.includes(calDay)){const s0=J.scores&&J.scores.date;calDay=all.includes(s0)?s0:(all.find(d=>CAL.jours[d].some(x=>x.sExt==null))||all[all.length-1])}
  const block=d=>{const L=CAL.jours[d];if(!L.length)return"";
    const veil=szProt(d)&&!RV.has("cal|"+d)&&L.some(x=>x.sExt!=null);
    return `${veil?szBox("cal|"+d,"","Les scores de cette soirée sont"):""}<h3 class="cday">${esc(nightLabel(d))}<small>${esc(new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}).replace(J1,"1er "))} aux États-Unis · ${L.length} match${L.length>1?"s":""}</small></h3>${(e=>e?`<p class="etat ${e[0]}">${e[1]}</p>`:"")(etatSoiree(d))}`+L.map(x=>{const fin=x.sExt!=null&&x.sDom!=null,vu=!veil||RV.has(d+"|"+x.dom),k=fin&&vu?feuilleKey(d,x):"",lv=!fin&&window.liveOuvre&&enDirect(d+"|"+x.dom)?d+"|"+x.dom:"";
      const dv=(J.diffuseurs||{})[d+"|"+x.dom]||((J.soir||{}).date==d?(((J.soir.matchs||[]).find(m=>m.dom==x.dom)||{}).diffuseur||""):"");
      const inner=`<span class="h">${fin?"FIN":lv?"LIVE":esc(heureFr(x.heure))}</span><span class="tm2">${ecu(x.ext,16)} ${esc(shortT(x.ext))} <span style="color:var(--mut)">@</span> ${ecu(x.dom,16)} ${esc(shortT(x.dom))}${repereSuivi([x.ext,x.dom])}<small>${esc([x.note,x.prolongation?"Prolongation":"",fin&&vu&&x.top?x.top:"",!fin&&x.dateParis&&x.dateParis!=d?"le "+new Date(x.dateParis+"T12:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric"})+" (Paris)":"",!fin?(dv||"NBA League Pass"):""].filter(Boolean).join(" · "))}</small></span><span class="r">${fin?!vu?`••<small>Voir</small>`:`${x.sExt}-${x.sDom}${k?"<small>Feuille de match →</small>":""}`:""}</span>`;
      return fin&&!vu?`<button class="cgame" type="button" data-sz="${esc(d+"|"+x.dom)}" aria-label="Révéler le score : ${esc(shortT(x.ext))} – ${esc(shortT(x.dom))}">${inner}</button>`:k||lv||!fin&&aSuivre(x)?`<button class="cgame" type="button" data-fm="${esc(k||lv||d+"|"+x.dom)}">${inner}</button>`:`<div class="cgame">${inner}</div>`}).join("")};
  const i=all.indexOf(calDay),s1=Math.max(0,Math.min(i-3,all.length-7)),st=all.slice(s1,s1+7);
  const wd=d=>new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"short"}).replace(".","");
  $("pK").innerHTML=`<div class="cnav"><button type="button" class="cnb" data-cd="${esc(all[i-1]||"")}" ${i>0?"":"disabled"} aria-label="Soirée précédente">‹</button><div class="cstrip">${st.map(d=>`<button type="button" class="cchip" data-cd="${esc(d)}" aria-pressed="${d==calDay}"><small>${esc(wd(d))}</small><b>${+d.slice(8)}</b><small>${esc(["janv","févr","mars","avr","mai","juin","juil","août","sept","oct","nov","déc"][+d.slice(5,7)-1])}</small></button>`).join("")}</div><button type="button" class="cnb" data-cd="${esc(all[i+1]||"")}" ${i<all.length-1?"":"disabled"} aria-label="Soirée suivante">›</button></div><label class="cjump">Aller à une date (américaine) <input type="date" id="cdate" value="${esc(calDay)}" min="${esc(all[0])}" max="${esc(all[all.length-1])}"></label>`+block(calDay)+`<p class="clleg">Heures de Paris. Source : ${esc(CAL.source||"Basketball-Reference")}. Chaîne indiquée quand beIN SPORTS ou Prime Video diffuse le match ; sinon, il n'est visible en France que sur le NBA League Pass (programme TV connu à ce jour).</p>`}
$("pK").addEventListener("click",e=>{const b=e.target.closest("[data-cd]");if(!b||!b.dataset.cd)return;calDay=b.dataset.cd;renderCal();const n=$("pK").querySelector(`.cchip[aria-pressed="true"]`);if(n)n.focus()});
$("pK").addEventListener("change",e=>{if(e.target.id!="cdate"||!e.target.value||!CAL)return;const all=Object.keys(CAL.jours).filter(d=>CAL.jours[d].length).sort();calDay=all.find(d=>d>=e.target.value)||all[all.length-1];renderCal()});
