/* Pick & Scroll · Analyse : calculs partagés à partir des feuilles de match (aucune valeur inventée) */
let ANF=null,ANC=null;
/* feuilles de saison régulière, hors finale de la NBA Cup, soirées encore incomplètes et soirées protégées */
/* jamais appelé sans une demande explicite en Safe Zone : les dernières soirées comptent, sinon les chiffres sont périmés */
function anMatchs(){const M=Object.values(FEU||{}),cup={};M.forEach(m=>{if(m.note=="NBA Cup"&&String(m.date).slice(5,7)=="12")cup[m.date]=(cup[m.date]||0)+1});
  return M.filter(m=>!(m.note=="NBA Cup"&&cup[m.date]==1)&&!m.partiel&&!(CAL&&enCoulisses(m.date))).sort((a,b)=>a.date.localeCompare(b.date))}
/* une donnée absente reste absente : elle n'entre dans aucune moyenne */
const anVal=v=>v==null||v===""||isNaN(+v)?null:+v;
const anMin=v=>{const t=String(v||"").split(":");return(+t[0]||0)+(+t[1]||0)/60};
function anSaison(){const cle=FEU,sig=nsOn()+"|"+RV.size;if(ANF===cle&&ANC.sig==sig)return ANC;
  const J_={},T={};for(const m of anMatchs()){const E=m.equipes||[];
    E.forEach(e=>{const adv=m.dom==e.equipe?m.ext:m.dom,dom=m.dom==e.equipe,pour=+(dom?m.sDom:m.sExt),contre=+(dom?m.sExt:m.sDom);
      (T[e.equipe]=T[e.equipe]||[]).push({d:m.date,adv,dom,pour,contre,k:m.date+"|"+m.dom});
      (e.joueurs||[]).forEach(j=>{if(!j.mp||j.mp=="0:00")return;const n=canon(j.joueur);(J_[n]=J_[n]||[]).push({d:m.date,e:e.equipe,adv,dom,k:m.date+"|"+m.dom,mn:anMin(j.mp),pts:anVal(j.pts),trb:anVal(j.trb),ast:anVal(j.ast),stl:anVal(j.stl),blk:anVal(j.blk),fg3:anVal(j.fg3),fg:anVal(j.fg),fga:anVal(j.fga)})})})}
  ANF=cle;return ANC={sig,J:J_,T}}
const anMoy=(L,c)=>{const V=L.filter(x=>x[c]!=null);return V.length?V.reduce((a,x)=>a+x[c],0)/V.length:0};
const an1=v=>(Math.round(v*10)/10).toFixed(1).replace(".",",");
const anSg=v=>(Math.round(v*10)>0?"+":"")+an1(v);
function anFeu(suite){if(FEUok)return true;ensureFeu().then(()=>{if(FEUok)suite()});return false}

/* ---- Page équipe : effectif, contributeurs, forme collective ---- */
function anEffectif(t){const S=anSaison(),L=[];
  for(const[n,g]of Object.entries(S.J)){if(g[g.length-1].e!=t)continue;const ici=g.filter(x=>x.e==t);L.push({n,g:ici.length,mn:anMoy(ici,"mn"),pts:anMoy(ici,"pts"),trb:anMoy(ici,"trb"),ast:anMoy(ici,"ast")})}
  return L.sort((a,b)=>b.mn-a.mn)}
/* rôles lus dans les chiffres : parmi les joueurs présents à au moins la moitié des matchs */
function anRoles(L,nbMatchs){const R=new Map(),ok=L.filter(x=>x.g>=nbMatchs/2),top=(c,nom)=>{const x=[...ok].sort((a,b)=>b[c]-a[c])[0];if(x)(R.get(x.n)||R.set(x.n,[]).get(x.n)).push(nom)};
  top("pts","Marqueur n° 1");top("ast","Le plus de passes");top("trb","Le plus de rebonds");top("mn","Le plus utilisé");return R}
let anTout=false;
function anEquipe(t){const box=$("anEq");if(!box)return;
  if(!anFeu(()=>{if(view=="team"&&curTeam==t)anEquipe(t)})){box.innerHTML='<p class="fpn" role="status">Chargement des feuilles de match…</p>';return}
  const S=anSaison(),M=S.T[t]||[];if(!M.length){box.innerHTML="";return}let h="";
  if(M.length>=12){const R=M.slice(-10),v=L=>L.filter(x=>x.pour>x.contre).length,max=Math.max(1,...R.map(x=>Math.abs(x.pour-x.contre)));
    h+=`<h3 class="tsec">Forme récente</h3><div class="anf"><div><b>${v(R)}-${R.length-v(R)}</b><span>10 derniers matchs</span></div>`+[["pour","points marqués",true],["contre","points encaissés",false]].map(([c,l])=>{const a=anMoy(R,c),d=a-anMoy(M,c);return`<div><b>${an1(a)}</b><span>${l} (${anSg(d)} sur la saison)</span></div>`}).join("")+`</div>
    <div class="anb" role="group" aria-label="Écart de points des 10 derniers matchs">${R.map(x=>{const e=x.pour-x.contre;return`<button type="button" data-fm="${esc(x.k)}" class="${e>0?"v":"d"}" aria-label="${e>0?"Victoire":"Défaite"} ${x.pour}-${x.contre} ${x.dom?"contre":"à"} ${esc(x.adv)}, ${esc(longDate(x.d))}"><i style="height:${Math.max(8,Math.abs(e)/max*100)}%"></i><small>${e>0?"+":""}${e}</small></button>`}).join("")}</div><p class="fpn">Écart de points, du plus ancien au plus récent. Touche une barre pour la feuille de match.</p>`}
  const L=anEffectif(t),R=anRoles(L,M.length),V=anTout?L:L.slice(0,10);
  if(L.length)h+=`<h3 class="tsec">Effectif et contributeurs</h3><div class="antw"><table class="cltab ant"><thead><tr><th>Joueur</th><th>M</th><th>Min</th><th>Pts</th><th>Reb</th><th>Pd</th></tr></thead><tbody>${V.map(x=>`<tr><td><button type="button" class="plien" data-player="${esc(x.n)}">${esc(x.n)}</button>${R.has(x.n)?`<small>${esc(R.get(x.n).join(" · "))}</small>`:""}</td><td>${x.g}</td><td>${Math.round(x.mn)}</td><td>${an1(x.pts)}</td><td>${an1(x.trb)}</td><td>${an1(x.ast)}</td></tr>`).join("")}</tbody></table></div>${L.length>10?`<button type="button" class="tmore" data-antout aria-expanded="${anTout}">${anTout?"Voir les 10 principaux":`Voir tout l'effectif (${L.length})`}</button>`:""}<p class="fpn">Moyennes avec cette équipe, saison régulière, triées par minutes. Joueurs dont le dernier match est avec l'équipe. Rôles : parmi ceux présents à la moitié des matchs au moins.</p>`;
  box.innerHTML=h}

/* ---- Leaders : période, conférence, seuil de participation ---- */
let ldP="s",ldC="";
function anLeaders(cle){const S=anSaison(),conf={};[["Est",(J.classement||{}).est],["Ouest",(J.classement||{}).ouest]].forEach(([n,L])=>(L||[]).forEach(x=>conf[x.equipe]=n));
  const rec=ldP=="r",R=[];
  for(const[n,g]of Object.entries(S.J)){const e=g[g.length-1].e,M=S.T[e]||[],dix=M.slice(-10),L=rec?g.filter(x=>dix.length&&x.d>=dix[0].d):g,seuil=rec?7:Math.ceil(M.length*.7);
    if(ldC&&conf[e]!=ldC)continue;if(!L.length||L.length<seuil)continue;R.push({joueur:n,equipe:e,val:anMoy(L,cle),g:L.length})}
  return R.sort((a,b)=>b.val-a.val).slice(0,10)}
function anFiltres(){const b=(a,v,l,c)=>`<button type="button" class="mchip${c?" on":""}" data-${a}="${v}" aria-pressed="${c}">${l}</button>`;
  return`<div class="mchips" role="group" aria-label="Période">${b("ldp","s","Saison",ldP=="s")}${b("ldp","r","10 derniers matchs",ldP=="r")}</div><div class="mchips" role="group" aria-label="Conférence">${b("ldc","","Toute la ligue",!ldC)}${b("ldc","Est","Est",ldC=="Est")}${b("ldc","Ouest","Ouest",ldC=="Ouest")}</div>`}

/* ---- NBA Watch : performances marquantes de la dernière nuit, comparées à l'habitude du joueur ---- */
function anNuit(){const S=anSaison(),dates=Object.values(S.T).map(L=>L[L.length-1].d).sort(),d=dates.pop();if(!d)return{d:"",L:[]};const out=[];
  for(const[n,g]of Object.entries(S.J)){const x=g[g.length-1];if(x.d!=d||g.length<9)continue;const av=g.slice(0,-1),m=c=>anMoy(av,c),haut=c=>x[c]>Math.max(...av.map(y=>y[c]));
    const c=[],dbl=["pts","trb","ast","stl","blk"].filter(k=>x[k]>=10).length,add=(cat,score,val,lib,habit)=>c.push({cat,score,val,lib,habit});
    if(x.pts>=25&&haut("pts"))add("Record de la saison",3+(x.pts-m("pts"))/10,x.pts,"points",`${an1(m("pts"))} d'habitude`);
    else if(x.pts>=20&&x.pts>=m("pts")+10)add("Scoring",(x.pts-m("pts"))/6,x.pts,"points",`${an1(m("pts"))} d'habitude`);
    if(dbl>=3)add("Triple-double",4,`${x.pts}-${x.trb}-${x.ast}`,"pts, reb, pd",`${an1(m("pts"))}, ${an1(m("trb"))}, ${an1(m("ast"))} d'habitude`);
    if(x.trb>=12&&x.trb>=m("trb")+6)add("Rebonds",(x.trb-m("trb"))/4,x.trb,"rebonds",`${an1(m("trb"))} d'habitude`);
    if(x.ast>=10&&x.ast>=m("ast")+5)add("Passes",(x.ast-m("ast"))/3,x.ast,"passes",`${an1(m("ast"))} d'habitude`);
    if(x.stl+x.blk>=6)add("Défense",(x.stl+x.blk)/3,x.stl+x.blk,"interceptions + contres",`${an1(m("stl")+m("blk"))} d'habitude`);
    if(x.fg3>=6&&x.fg3>=m("fg3")+3)add("Adresse à 3 points",(x.fg3-m("fg3"))/2,x.fg3,"tirs à 3 points réussis",`${an1(m("fg3"))} d'habitude`);
    if(c.length)out.push(Object.assign(c.sort((a,b)=>b.score-a.score)[0],{n,e:x.e,adv:x.adv,dom:x.dom,k:x.k,d}))}
  /* variété : au plus trois cartes d'une même famille */
  const nb={},L=[];for(const c of out.sort((a,b)=>b.score-a.score)){if((nb[c.cat]=(nb[c.cat]||0)+1)<=3)L.push(c);if(L.length==8)break}
  return{d,L}}
function anCarte(x){const v=videoFor({dom:x.dom?x.e:x.adv,ext:x.dom?x.adv:x.e},x.d);
  return`<article class="wc anc"><header>${avatar(x.n,x.e,56)}<div><h4>${esc(x.n)}</h4><p>${esc(shortT(x.e))} · ${x.dom?"contre":"à"} ${esc(shortT(x.adv))}</p></div><p class="wv"><b>${esc(x.val)}</b><small>${esc(x.lib)}</small></p></header><p class="wq">${esc(x.cat)} · ${esc(x.habit)}</p><div class="wb"><button type="button" class="mchip" data-player="${esc(x.n)}">Fiche joueur</button><button type="button" class="mchip" data-fm="${esc(x.k)}">Feuille de match</button>${v>=0?`<button type="button" class="mchip" data-vp="${v}">▶ Résumé</button>`:""}</div></article>`}
function anWatch(){const{d,L}=anNuit();return L.length?`<p class="fpn">Soirée du ${esc(longDate(d))} (date américaine). Chaque performance est comparée à la moyenne du joueur avant ce match, à partir de 8 matchs joués.</p>${L.map(anCarte).join("")}`:'<p class="fpn">Aucune performance nettement au-dessus de l\'habitude sur la dernière soirée.</p>'}

document.addEventListener("click",e=>{const g=s=>e.target.closest&&e.target.closest(s);let b;
  if(g("[data-antout]")){anTout=!anTout;return anEquipe(curTeam)}
  if(b=g("[data-ldp]")){ldP=b.dataset.ldp;return renderLd()}
  if(b=g("[data-ldc]")){ldC=b.dataset.ldc;return renderLd()}});

/* ---- Indisponibilités (liste officielle) : rien n'est ajouté à ce que la source donne ---- */
let BLES=null,BLESp=null;
function anBles(suite){if(BLES)return true;if(!BLESp)BLESp=fetch("stats/blessures.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{BLES=j&&j.joueurs?j:{joueurs:{},absent:true}}).catch(()=>{BLES={joueurs:{},absent:true}});BLESp.then(suite);return false}
/* au-delà de deux jours sans actualisation, la liste n'est plus présentée comme actuelle */
const anPerime=()=>!BLES||BLES.absent||!(Date.now()-Date.parse(BLES.maj)<2*864e5);
const anJour=d=>/^\d{4}-\d\d-\d\d/.test(d||"")?longDate(d.slice(0,10)):"";
const anStatut=x=>x.etat=="absent"?"Absent":"Incertain";
function anLigneBles(n,x){const h=(x.historique||[]).slice(0,-1).reverse();
  return`<li class="bl ${x.etat=="absent"?"off":"inc"}"><button type="button" class="plien" data-player="${esc(n)}">${esc(n)}</button><b>${anStatut(x)}</b><small>Statut depuis le ${esc(anJour(x.depuis))}${x.retour?` · retour annoncé le ${esc(anJour(x.retour))}`:" · pas de date de retour annoncée"}</small>${h.length?`<small>Avant : ${h.slice(0,3).map(e=>esc((/^out/i.test(e.statut)?"absent":"incertain")+" ("+anJour(e.vu)+")")).join(", ")}</small>`:""}</li>`}
function anInfirmerie(t){const box=$("anBl");if(!box)return;if(!anBles(()=>{if(view=="team"&&curTeam==t)anInfirmerie(t)}))return;
  if(anPerime()){box.innerHTML="";return}
  const L=Object.entries(BLES.joueurs).filter(([n,x])=>x.equipe==t).sort((a,b)=>(a[1].etat!="absent")-(b[1].etat!="absent")||a[0].localeCompare(b[0]));
  box.innerHTML=`<h3 class="tsec">Indisponibles et incertains</h3>${L.length?`<ul class="blist">${L.map(([n,x])=>anLigneBles(n,x)).join("")}</ul>`:'<p class="fpn">Aucun joueur signalé par la source.</p>'}<p class="fpn">Source : BALLDONTLIE, actualisé le ${esc(fraiche(BLES.maj))}. Historique noté depuis la mise en place de cette liste.</p>`}

/* ---- Grands formats : graphiques tirés des feuilles de match, arrêtés à la date de l'article ---- */
function anBarres(V,libelle,moy){const max=Math.max(1,...V.map(x=>x.v),moy||0);
  return`<div class="anb ang" role="img" aria-label="${esc(libelle)} : ${V.map(x=>x.v).join(", ")}">${V.map(x=>`<span class="${x.c||"n"}"><i style="height:${Math.max(3,x.v/max*74)}px"></i><small>${esc(x.t==null?x.v:x.t)}</small></span>`).join("")}</div>`}
function anGraphes(o){const fin=String(o.date).slice(0,10),S=anSaison(),H=[];
  /* un article paru à Paris parle des matchs de la veille au plus tard (date américaine) */
  const avant=L=>(L||[]).filter(x=>x.d<fin);
  for(const n of (o.joueurs||[]).map(canon)){if(H.length>=2)break;const L=avant(S.J[n]);if(L.length<5)continue;const R=L.slice(-10),m=anMoy(L,"pts");
    H.push(`<figure class="anfig"><figcaption><b>${esc(n)}</b> · points sur ses ${R.length} derniers matchs avant cet article. Saison à cette date : ${an1(m)} points, ${an1(anMoy(L,"trb"))} rebonds, ${an1(anMoy(L,"ast"))} passes (${L.length} matchs).</figcaption>${anBarres(R.map(x=>({v:x.pts,c:x.pts>=m?"v":"n"})),"Points de "+n,m)}<p class="fpn">En vert : au-dessus de sa moyenne.</p></figure>`)}
  for(const t of (o.equipes||[])){if(H.length>=3)break;const L=avant(S.T[t]);if(L.length<10)continue;const R=L.slice(-10),g=A=>A.filter(x=>x.pour>x.contre).length;
    H.push(`<figure class="anfig"><figcaption><b>${esc(t)}</b> · écart sur les 10 derniers matchs avant cet article : ${g(R)}-${10-g(R)} (saison à cette date : ${g(L)}-${L.length-g(L)}).</figcaption>${anBarres(R.map(x=>({v:Math.abs(x.pour-x.contre),c:x.pour>x.contre?"v":"d",t:(x.pour>x.contre?"+":"")+(x.pour-x.contre)})),"Écart de points, "+t)}</figure>`)}
  return H.length?`<section class="angraphes"><h3>En chiffres</h3>${H.join("")}<p class="fpn">Calculé sur les feuilles de match de saison régulière. Source : BALLDONTLIE et API-NBA.</p></section>`:""}
const anOuvrir=openRd;
openRd=function(id){anOuvrir.apply(this,arguments);const o=article(id);if(!o||!isGrand(o)||$("rdC").querySelector(".szbox"))return;
  /* les barres révèlent des résultats : en Safe Zone, à la demande seulement */
  const poser=()=>{if(openId!=id||$("rd").hidden||$("rdC").querySelector(".angraphes,.anszg"))return;
    if(nsOn()&&!RV.has("graphes|"+id)){const d=document.createElement("div");d.className="anszg";d.innerHTML=szBox("graphes|"+id,"","Les statistiques en graphiques sont");$("rdC").appendChild(d);
      d.addEventListener("click",e=>{if(e.target.closest("[data-sz]")){RV.add("graphes|"+id);d.remove();poser()}},true);return}
    if(!anFeu(poser))return;const h=anGraphes(o);if(h)$("rdC").insertAdjacentHTML("beforeend",h)};
  poser()};
