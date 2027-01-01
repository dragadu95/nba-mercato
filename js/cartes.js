/* Pick & Scroll · Cartes d'article et regroupement par événement */
/* officiel et rumeur sont signalés ; une actu ordinaire ne porte pas d'étiquette */
const statutDe=o=>{const x=window.radarStatut&&radarStatut(o.id);if(x)return x.k;const r=[].concat(o.rumeur||[]).filter(y=>y&&y.type!="sanction");return!r.length?"":r.every(y=>y.degre=="officiel")?"officiel":"rumeur"};
function etiq(o){const r=[].concat(o.rumeur||[]).filter(x=>x&&x.type!="sanction");if(!r.length||!catsOf(o).includes("mercato"))return"";const k=statutDe(o);return k=="depassee"?'<span class="etq">Dépassée</span>':k=="devenue"?'<span class="etq">Officialisée depuis</span>':k=="officiel"?'<span class="etq off">Officiel</span>':k=="accord"?'<span class="etq rum">Accord rapporté</span>':'<span class="etq rum">Rumeur</span>'}
/* ---- Un même événement = une seule carte. Sûr d'abord : le champ « fait » du rédacteur ; sinon même joueur principal, 2 jours d'écart au plus, textes proches. Dans le doute, on ne réunit pas. ---- */
let EV=new Map();
const evMots=t=>new Set(String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").match(/[a-z]{4,}/g)||[]),
  proches=(x,y)=>{const A=evMots(x),B=evMots(y),n=[...A].filter(w=>B.has(w)).length;return n/Math.max(1,A.size+B.size-n)},
  ecartJ=(a,b)=>Math.abs(Date.parse(dkey(a))-Date.parse(dkey(b)))/864e5;
function memeFait(x,y){const fx=x.fait&&x.fait.id,fy=y.fait&&y.fait.id;if(fx&&fy)return fx===fy;
  const p=(x.joueurs||[])[0];if(!p||p!==(y.joueurs||[])[0]||ecartJ(x.date,y.date)>2)return false;
  const cx=catsOf(x),cy=catsOf(y);if(!["matchs","blessures","mercato"].some(c=>cx.includes(c)&&cy.includes(c))||cx.includes("mercato")!=cy.includes("mercato"))return false;
  if(proches(x._t||x.titre,y._t||y.titre)>=.25)return true;
  return cx[0]==cy[0]&&proches((x._t||x.titre)+" "+(x._r||x.resume),(y._t||y.titre)+" "+(y._r||y.resume))>=.24}
function evCalc(){EV=new Map();try{const L=items.filter(o=>!isGrand(o)).sort(byDate),G=[];
  /* chaque article rejoint un groupe seulement s'il correspond à son article le plus récent ou porte le même « fait » : pas de chaîne de proche en proche */
  for(const o of L){const g=G.find(g=>g.some(x=>x.fait&&o.fait&&x.fait.id===o.fait.id)||memeFait(g[0],o));g?g.push(o):G.push([o])}
  G.forEach(g=>{if(g.length>1)g.forEach(o=>EV.set(o.id,g))})}catch(e){EV=new Map()}}
/* dans une liste, un événement n'apparaît qu'une fois, à la place de son article le plus haut */
const seuls=L=>{const vu=new Set();return L.filter(o=>{const g=EV.get(o.id);if(!g)return true;if(vu.has(g))return false;vu.add(g);return true})};
const sourcesDe=g=>[...new Set(g.map(o=>o.source).filter(Boolean))];
const APPORT={nouveau:"Nouvel élément",confirmation:"Confirmation",contradiction:"Contradiction",analyse:"Analyse"};
const jourC=o=>new Date(dkey(o.date)+"T12:00:00Z").toLocaleDateString("fr-FR",{day:"numeric",month:"short",timeZone:"UTC"}).replace(J1,"1er ");
function evLigne(o){const g=EV.get(o.id);if(!g)return"";const n=sourcesDe(g).length,a=jourC(g[g.length-1]),b=jourC(g[0]);return`<span class="evl">${g.length} articles · ${n} source${n>1?"s":""} · ${a==b?b:"du "+a+" au "+b}</span>`}
function evBloc(o){const g=EV.get(o.id);if(!g)return"";const C=[...g].reverse(),n=sourcesDe(g).length;
  return`<section class="evb" aria-label="Le même événement"><h3>Cet événement</h3><p class="rdmeta">Première publication le ${esc(jourC(C[0]))} · dernière évolution le ${esc(jourC(g[0]))} · ${n} source${n>1?"s":""}</p>${nsOn()?"":`<p><b>Dernier état${g[0].source?", d'après "+esc(g[0].source):""} :</b> ${esc(g[0].resume||g[0].titre)}</p>`}<p class="rdmeta">Sources : ${g.filter((x,i)=>x.source&&x.url&&g.findIndex(y=>y.source==x.source)==i).map(x=>`<a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">${esc(x.source)}</a>`).join(" · ")}</p><ol>${C.map((x,i)=>{const k=i?APPORT[x.fait&&x.fait.apport]||(x.id==o.id?"Cet article":"Autre article"):"Au départ",t=`<b>${esc(jourC(x))} · ${esc(k)}</b><span>${esc(x.titre)}</span><small>${esc(x.source||"")}</small>`;
    return x.id==o.id?`<li class="ici">${t}</li>`:`<li><button type="button" data-o="${esc(x.id)}">${t}</button></li>`}).join("")}</ol></section>`}
/* ---- Événement majeur : un transfert, une annonce ou une blessure essentiels, et ce qui a été écrit ensuite sur les joueurs concernés (6 jours).
   Le lien est celui des joueurs nommés par la rédaction ; un simple compte rendu de match n'y entre pas. ---- */
let EVM={L:null,m:new Map()};
function evenementDe(o){if(EVM.L!==items){const offi=x=>[].concat(x.rumeur||[]).some(r=>r.degre=="officiel")?1:0,DOS_=x=>[].concat(x.rumeur||[]).map(r=>r.dossier).filter(Boolean),TYP=x=>[].concat(x.rumeur||[]).map(r=>r.type),
      m=new Map(),C=items.filter(x=>!isGrand(x)&&!catsOf(x).includes("matchs")&&(catsOf(x).includes("mercato")||catsOf(x).includes("blessures"))&&sur(()=>RECO.essentiel(x))).sort((a,b)=>offi(b)-offi(a)||RECO.importance(b)-RECO.importance(a)||byDate(b,a));EVM={L:items,m};
    for(const h of C){if(m.has(h.id))continue;const P=new Set([].concat(h.rumeur||[]).flatMap(r=>r.joueurs||[]).concat((h.joueurs||[]).slice(0,1))),t0=Date.parse(dkey(h.date)),mer=catsOf(h).includes("mercato"),dh=DOS_(h),pro=TYP(h).length&&TYP(h).every(t=>t=="prolongation"),
        /* le même fait, pas seulement le même joueur : même dossier, même « fait » de la rédaction, ou un article mercato (ou santé) dont il est le sujet et qui parle du même mouvement */
        meme=x=>{if(x.fait&&h.fait&&x.fait.id==h.fait.id||EV.has(h.id)&&EV.get(x.id)===EV.get(h.id)||DOS_(x).some(d=>dh.includes(d)))return true;const J_=x.joueurs||[],sujet=P.has(J_[0])||J_.filter(j=>P.has(j)).length>1;if(!sujet)return false;
          if(!mer)return catsOf(x).includes("blessures")&&!catsOf(x).includes("mercato");if(!catsOf(x).includes("mercato"))return false;const t=TYP(x);return!t.length||(pro?t.includes("prolongation"):!t.every(y=>y=="prolongation"))};
      const S=items.filter(x=>x.id!=h.id&&!m.has(x.id)&&!isGrand(x)&&(!catsOf(x).includes("matchs"))&&meme(x)&&(n=>n<=6&&(n>=0||n>=-10&&(!mer||["depassee","devenue"].includes(statutDe(x))||EV.get(x.id)===EV.get(h.id)&&EV.has(h.id))))((Date.parse(dkey(x.date))-t0)/864e5)).sort(byDate);
      if(!S.length)continue;const g={tete:h,L:[h,...S],P:[...P]};g.L.forEach(x=>m.set(x.id,g))}}
  return EVM.m.get(o.id)||null}
/* le rôle d'un article dans l'événement, lu dans ce que la rédaction a écrit */
const evRole=(g,x)=>x==g.tete?"L'info principale":["depassee","devenue"].includes(statutDe(x))||dkey(x.date)<dkey(g.tete.date)?"Avant l'annonce":(x.fait||{}).apport=="analyse"?"Analyse":RECO.echo(x)?"Réaction":(x.fait||{}).apport=="confirmation"||x.rumeur&&[].concat(x.rumeur).every(r=>r.degre=="officiel")?"Confirmation":x.rumeur?"Conséquence":"Suite";
/* une info plus récente a remplacé celle-ci : dit en clair, sans retirer l'article */
function remplaceePar(o){const d=dkey(o.date);
  /* un grand format publié avant l'annonce qui change son sujet : il le dit aussi */
  if(isGrand(o)){const J_=stNommes(o),h=catsOf(o).includes("mercato")&&J_.length&&items.map(x=>evenementDe(x)).find(g=>g&&g.tete.date&&dkey(g.tete.date)>d&&g.P.some(p=>J_.includes(p)));return h?{n:h.tete,k:"avant"}:null}
  const s=window.radarStatut&&radarStatut(o.id),x=s&&s.par&&items.find(y=>y.id==s.par);if(x)return{n:x,k:s.k};
  const j=(o.joueurs||[])[0];if(!catsOf(o).includes("blessures")||catsOf(o).includes("matchs")||!j)return null;
  const n=items.filter(y=>y.id!=o.id&&!isGrand(y)&&catsOf(y).includes("blessures")&&(y.joueurs||[])[0]==j&&dkey(y.date)>d&&stNommes(y).includes(j)).sort(byDate)[0];return n?{n,k:"suite"}:null}
function evMajeur(o){const g=evenementDe(o);if(!g)return"";const rang=["L'info principale","Confirmation","Conséquence","Suite","Analyse","Réaction","Avant l'annonce"],lg=(attr,k,t,s)=>`<li><button type="button" ${attr}><b>${esc(k)}</b><span>${esc(t)}</span><small>${esc(s)}</small></button></li>`,
    A=g.L.filter(x=>x.id!=o.id).map(x=>[evRole(g,x),x]).sort((a,b)=>rang.indexOf(a[0])-rang.indexOf(b[0])||byDate(a[1],b[1])),t0=Date.parse(dkey(g.tete.date)),
    F=items.filter(x=>isGrand(x)&&x.id!=o.id&&x.genre!="recap"&&stNommes(x).some(p=>g.P.includes(p))&&(n=>n>=0&&n<=6)((Date.parse(dkey(x.date))-t0)/864e5)).sort(byDate).slice(0,1),
    D=window.radarInfo?g.P.filter(p=>radarInfo(slugD(p))).slice(0,2):[];
  return`<section class="evb" aria-label="Autour de cet événement"><h3>Autour de cet événement</h3><ol>${A.slice(0,6).map(([k,x])=>lg(`data-o="${esc(x.id)}"`,jourC(x)+" · "+k,x.titre,x.source||"")).join("")}${F.map(x=>lg(`data-o="${esc(x.id)}"`,jourC(x)+" · Pour comprendre",x.titre,"Grand format · "+mins(x)+" min")).join("")}${D.map(p=>lg(`data-dossier="${esc(slugD(p))}"`,"Dossier Radar",p,"Toutes les pistes et la chronologie")).join("")}</ol></section>${stZone("liste",{n:g.P.slice(0,4),c:"interview|debat",max:1})}`}
function mini(o,enMatch){const c=catsOf(o).filter(x=>x!="grands"),ti=enMatch===true&&!o.titre_sr&&o._t!==undefined&&o.titre!==o._t?(c.includes("matchs")?"Résumé du match (masqué)":"Titre masqué"):o.titre;
  const pg=PG.etat("a:"+o.id);return `<button class="mini c-${esc(c[0]||"")}${pg!="maj"&&(pg=="fini"||LUS.has(o.id))?" lu":""}" data-o="${esc(o.id)}" type="button"><span><h3>${esc(ti)}</h3><span class="s">${PG.etiquette("a:"+o.id)}${repereSuivi(o.equipes||[],o.joueurs||[])}${etiq(o)}${c.slice(0,2).map(x=>esc(CL[x]||"")).join(" · ")}<span>·</span>${esc(o.source)}${o.langue=="en"?'<span class="en">EN</span>':""}${favs.has(o.id)?"<span>★</span>":""}</span>${evLigne(o)}</span><span class="tm">${isGrand(o)?mins(o)+" min":thumb(o)}</span></button>`}
function gfCard(g){const p=g.papier,s=szProt(g.date)&&!RV.has(g.id)&&(g.genre=="recap"||g.genre=="portrait"||szSens(g)||szCorps(g))?null:keyStat(g),M=media(g,"ph",GENRES[g.genre]||"Grand format"),ph=M.p;
  const pg=PG.etat("a:"+g.id);return `<button class="gf${pg!="maj"&&(pg=="fini"||LUS.has(g.id))?" lu":""}" data-o="${esc(g.id)}" data-ph type="button">${M.h}<span class="band"><span class="k">${esc(GENRES[g.genre]||"Grand format")} · ${mins(g)} min${avantOfficiel(g)}</span>${s?`<span class="big">${esc(s.n)}</span><small>${esc(s.t)}</small>`:""}</span><span class="body"><h3>${esc(g.titre)}</h3><p>${esc(g.resume)}</p><span class="m">${PG.etiquette("a:"+g.id)}${esc(dayLabel(dkey(g.date)))} · ${(p.sources||[]).length} source${(p.sources||[]).length>1?"s":""} · rédigé par Claude</span>${ph&&ph.credit?`<span class="cr">${esc(ph.credit)}</span>`:""}</span></button>`}
function grouped(L,fav){if(!L.length)return fav?'<p class="empty"><b>Rien de gardé pour l\'instant</b>Appuie sur ☆ dans un article pour le garder.</p>':'<p class="empty"><b>Aucune info ici</b>Essaie une autre rubrique.</p>';let out="",last=null;L.forEach(o=>{const d=dkey(o.date);if(d!==last){out+=`<p class="day">${esc(dayLabel(d))}</p>`;last=d}out+=isGrand(o)?gfCard(o):mini(o)});return out}
