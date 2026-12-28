/* Pick & Scroll · NBA Scout : Choisir, Révéler, Comprendre, Observer. Tout est calculé sur l'appareil à partir des
   feuilles de match et des fiches existantes : aucun appel payant, aucune note inventée. Données : nba:scout. */
const SCK="nba:scout",SC={vue:"choisir",nom:"",onglet:"decouverts"};
function scLire(){let e={};try{e=JSON.parse(localStorage.getItem(SCK))||{}}catch(x){}
  const obs={};for(const [n,o] of Object.entries(e.obs&&typeof e.obs=="object"?e.obs:{}))if(o&&/^\d{4}-\d\d-\d\d$/.test(o.depuis)&&Array.isArray(o.matchs))obs[n]=o;
  return{v:1,obs,prio:e.prio&&e.prio.nom?e.prio:null,trio:e.trio&&Array.isArray(e.trio.L)?e.trio:null}}
let SCmem=null;
const scEtat=()=>SCmem||scLire(),scEcrire=e=>{SCmem=null;try{localStorage.setItem(SCK,JSON.stringify(e))}catch(x){SCmem=e}};
const scObserve=n=>!!scEtat().obs[n];
/* ---- les matchs réellement joués par un joueur, du plus ancien au plus récent ---- */
let SCI={f:null,j:null,fin:""};
function scIndex(){if(SCI.f===FEU&&SCI.j)return SCI;const M=Object.values(FEU||{}),cup={},J_={};let fin="";
  M.forEach(m=>{if(m.note=="NBA Cup"&&String(m.date).slice(5,7)=="12")cup[m.date]=(cup[m.date]||0)+1});
  M.forEach(m=>{if(m.note=="NBA Cup"&&cup[m.date]==1)return;if(m.date>fin)fin=m.date;(m.equipes||[]).forEach(E=>(E.joueurs||[]).forEach(j=>{if(!j.mp||j.mp=="0:00")return;const t=String(j.mp).split(":"),n=canon(j.joueur);
    (J_[n]=J_[n]||[]).push({d:m.date,e:E.equipe,min:+t[0]+(+t[1]||0)/60,pts:+j.pts||0,trb:+j.trb||0,ast:+j.ast||0,stl:+j.stl||0,blk:+j.blk||0,fg3:+j.fg3||0,fg3a:+j.fg3a||0,fga:+j.fga||0})}))});
  for(const n in J_)J_[n].sort((a,b)=>a.d.localeCompare(b.d));return SCI={f:FEU,j:J_,fin}}
const scMatchs=n=>scIndex().j[n]||[];
const scMoy=(L,k)=>L.length?L.reduce((a,x)=>a+x[k],0)/L.length:null;
const SCM={pts:["Points","pts"],trb:["Rebonds","reb"],ast:["Passes","passes"],stl:["Interceptions","int"],blk:["Contres","ctr"],fg3:["Tirs à 3 points réussis","à 3 pts"],min:["Minutes","min"]};
const scMetrique=cat=>({rebondeur:"trb",passeur:"ast",dribbleur:"ast",contreur:"blk",defenseur:"stl",shooter:"fg3"})[cat]||"pts";
/* le dernier match comparé à l'habitude (au moins 5 matchs avant lui) */
function scSignal(n,k){const L=scMatchs(n);if(L.length<6)return null;const d=L[L.length-1],av=L.slice(0,-1);return{v:d[k],h:scMoy(av,k),n:av.length,d:d.d,k}}
/* la statistique la plus remarquable du dernier match : celle de la catégorie si elle dépasse l'habitude, sinon le plus fort écart */
function scFort(n,k){const s=scSignal(n,k);if(!s)return null;if(s.v>s.h)return s;
  const L=["pts","trb","ast"].map(x=>scSignal(n,x)).filter(x=>x.v>x.h&&x.v-x.h>=1.5).sort((a,b)=>b.v/(b.h+1)-a.v/(a.h+1));return L[0]||s}
/* la saison est « vivante » si la dernière feuille a moins de 10 jours : sinon intersaison, aucun signal */
const scVivant=()=>{const f=scIndex().fin;return!!f&&Date.parse(dpJour())-Date.parse(f)<=10*864e5};
/* ---- Sous les radars : trois joueurs par jour, figés pour la journée ---- */
const scHache=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const scAbsent=n=>(Array.isArray(J.absences)?J.absences:[]).some(a=>a&&canon(a.joueur||"")==n&&dkey(a.date_match)>=dpJour());
function scTrio(){if(!FEUok||!scVivant())return[];const e=scEtat(),jour=dpJour(),cle=jour+"|"+scIndex().fin;
  if(e.trio&&e.trio.cle==cle)return e.trio.L;
  const W=watchCalc(),pris=new Set([(dpEtat().jours[jour]||{}).nom].filter(Boolean)),hier=new Set(e.trio&&e.trio.cle.slice(0,10)!=jour?e.trio.L.map(x=>x.n):[]);
  const choix=L=>{const libres=L.filter(x=>!pris.has(x.n)&&!scAbsent(x.n)),neufs=libres.filter(x=>!hier.has(x.n)),P=(neufs.length?neufs:libres).slice(0,6);
    if(!P.length)return null;const x=P[scHache(jour+P.map(y=>y.n).join())%P.length];pris.add(x.n);return x};
  const carte=(tag,x,signal)=>x&&{n:x.n,e:x.e,tag,signal};
  const prog=choix(W.filter(x=>["explosion","role","revelation","retour"].includes(x.cat))),sous=choix(W.filter(x=>["radar","special"].includes(x.cat)));
  /* la surprise : un dernier match très au-dessus de son habitude, chez un joueur peu en vue */
  const S=Object.keys(scIndex().j).map(n=>{const s=scSignal(n,"pts"),L=scMatchs(n);return s&&s.d>=scIndex().fin&&s.h<14&&s.n>=8&&s.v>=s.h+8?{n,e:L[L.length-1].e,ecart:s.v-s.h,s}:null}).filter(Boolean).sort((a,b)=>b.ecart-a.ecart||a.n.localeCompare(b.n));
  const sur=choix(S.length?S:W);
  const L=[carte("En progression",prog,prog&&`${prog.val} ${prog.lib} : ${prog.cadre}`),carte("Sous-coté",sous,sous&&`${sous.val} ${sous.lib} : ${sous.cadre}`),
    carte("La surprise",sur,sur&&(sur.s?`${dpN(sur.s.v,0)} points au dernier match, contre ${dpN(sur.s.h)} d'habitude`:`${sur.val} ${sur.lib} : ${sur.cadre}`))].filter(Boolean);
  if(L.length){e.trio={cle,L};scEcrire(e)}return L}
/* ---- Observation : les cinq prochains matchs réellement disputés ---- */
function scObserver(n,src){const e=scEtat();if(e.obs[n])return;const L=scMatchs(n),av=L.slice(-10),base={n:av.length};for(const k in SCM)base[k]=scMoy(av,k);
  const cat=(Object.values(dpEtat().jours).find(x=>x.nom==n)||{}).cat||"";
  e.obs[n]={depuis:scIndex().fin||dpJour(),le:dpJour(),src,k:scMetrique(cat),duree:5,base,matchs:[],e:(L[L.length-1]||{}).e||teamOfPlayer(n)||""};scEcrire(e);dpMesure("scout_observer")}
/* les matchs observés sont recopiés dans l'observation : une purge ou un changement de saison ne les efface pas */
function scSuivre(){if(!FEUok)return;const e=scEtat();let change=false;
  for(const [n,o] of Object.entries(e.obs)){const vus=new Set(o.matchs.map(m=>m.d));for(const m of scMatchs(n)){if(o.matchs.length>=o.duree)break;if(m.d>o.depuis&&!vus.has(m.d)){o.matchs.push(m);change=true}}
    o.matchs.sort((a,b)=>a.d.localeCompare(b.d))}
  if(change)scEcrire(e)}
/* confirmé : la moyenne observée tient au moins la base majorée de 10 %, sans perte nette de temps de jeu */
function scStatut(o){const n=o.matchs.length;if(!n)return["aobs","À observer"];if(n<o.duree)return["obs","Sous observation"];
  if(!o.base.n)return["non","Signal non confirmé"];const a=scMoy(o.matchs,o.k),b=o.base[o.k],m=scMoy(o.matchs,"min");
  return a>=b*1.1&&a>b&&m>=o.base.min*.85?["ok","Signal confirmé"]:["non","Signal non confirmé"]}
function scEvolutions(){const out=[];for(const [n,o] of Object.entries(scEtat().obs)){const b=o.base,L=o.matchs;if(!b.n)continue;let max=b[o.k];
  L.forEach(m=>{let t="";if(m[o.k]>=b[o.k]*1.5&&m[o.k]-b[o.k]>=(o.k=="pts"?6:2))t=`${dpN(m[o.k],0)} ${SCM[o.k][1]}, contre ${dpN(b[o.k])} avant la découverte`;
    else if(m.min>=b.min+6)t=`Temps de jeu en hausse : ${dpN(m.min,0)} min, contre ${dpN(b.min,0)}`;else if(m.min<=b.min-8)t=`Temps de jeu en baisse : ${dpN(m.min,0)} min, contre ${dpN(b.min,0)}`;
    if(t)out.push({n,d:m.d,t})})}return out.sort((a,b)=>b.d.localeCompare(a.d)).slice(0,6)}
/* ---- Points forts et faibles : rang parmi les joueurs de la saison (au moins 10 matchs) ---- */
const SCF=[["pts","Scoring"],["reb","Rebond"],["ast","Passe"],["stl","Interceptions"],["blk","Contre"],["fg_pct","Adresse au tir"],["fg3_pct","Adresse à 3 points"],["ft_pct","Lancers francs"]];
function scForces(f){if(!f)return null;const x=dpRef(dpSaisons(f));if(!x||x.gp<10)return null;
  const tous=DPD.joueurs.map(g=>dpSaisons(g).find(s=>s.an==x.an)).filter(s=>s&&s.gp>=10);if(tous.length<30)return null;const fort=[],faible=[];
  for(const [k,l] of SCF){if(x[k]==null||k=="fg3_pct"&&!(x.fg3a>=2))continue;const V=tous.filter(s=>s[k]!=null&&(k!="fg3_pct"||s.fg3a>=2)).map(s=>+s[k]),p=V.filter(v=>v<+x[k]).length/V.length;
    if(p>=.8)fort.push(l);else if(p<=.2)faible.push(l)}
  return{fort,faible,an:x.an}}
/* la barre du bas ramène toujours à l'écran principal */
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest('[data-go="daily"]'))SC.vue="choisir"},true);
/* ---- écrans ---- */
const scFiche=n=>DPD&&DPD.joueurs.find(f=>f.nom==n);
/* en Safe Zone, un chiffre d'un match récent reste masqué tant qu'on ne le demande pas */
const scVoile=()=>nsOn()&&!RV.has("scout");
const scMasque=()=>`<button type="button" class="mchip" data-sz="scout">🛡 Chiffres masqués : afficher</button>`;
const scVisuel=(n,e,cl)=>`<span class="sc-vis ${cl||""}">${dpVisuel(n,e,(scFiche(n)||{}).numero)}</span>`;
const scRetour=(vue,t)=>`<p class="sc-ret"><button type="button" data-scvue="${vue}" aria-label="Retour">←</button><span>${esc(t)}</span></p>`;
function scChoisir(){const e=dpEtat(),x=e.jours[dpJour()],T=FEUok?scTrio():null,prio=(scEtat().prio||{}).jour==dpJour()?scEtat().prio.nom:"",n=Object.keys(scEtat().obs).length;
  const cats=DPC.filter(c=>!["espoir","radar"].includes(c[0]));
  const pick=!DPD?`<p class="empty">Les fiches sont momentanément indisponibles. <button type="button" class="mchip" data-dpretry>Réessayer</button></p>`:x?`<div class="dp-rev${DPanim?" go":""}"><button type="button" class="dp-card dp-c-${esc(x.cat)}" data-scnom="${esc(x.nom)}" data-scvue="reveler">${dpVisuel(x.nom,x.equipe,(scFiche(x.nom)||{}).numero)}<span class="dp-k">${DPN[x.cat]}</span><b>${esc(x.nom)}</b><small>${esc([x.poste,x.equipe].filter(Boolean).join(" · "))}</small><span class="dp-voir">Revoir ma découverte</span></button></div><p class="dp-next" role="timer">Prochaine découverte dans <b id="dpCd"></b></p>`
    :`<div class="dp-grid sc-grid">${cats.map(c=>{const vide=!dpListe(c[0]).length;return`<button type="button" class="dp-cat" data-dpsel="${c[0]}" aria-pressed="${DPsel==c[0]}"${vide?" disabled":""}>${DPI[c[0]]}<span>${c[1]}</span></button>`}).join("")}</div>
      <button type="button" class="dp-go" data-dpcat="${esc(DPsel)}"${DPsel?"":" disabled"}>Révéler mon joueur →</button>`;
  const radars=T===null?`<p class="fpn" role="status">Chargement des feuilles de match…</p>`:!T.length?`<p class="fpn" role="status">${scVivant()?"Aucun signal assez solide aujourd'hui : il faut plusieurs matchs pour comparer.":"Pas de match récent : les signaux reviennent avec la saison."}</p>`
    :`<div class="sc-trio">${T.map(t=>`<div class="sc-t${prio==t.n?" prio":""}"><button type="button" class="sc-tm" data-scnom="${esc(t.n)}" data-scvue="profil">${scVisuel(t.n,t.e,"petit")}<span><b>${esc(t.n)}</b><em>${esc(t.tag)}</em><small>${scVoile()?"Signal masqué par la Safe Zone":esc(t.signal)}</small></span></button><button type="button" class="sc-o" data-scprio="${esc(t.n)}" aria-pressed="${prio==t.n}" aria-label="Observer ${esc(t.n)} en priorité">${prio==t.n?"●":"○"}</button></div>`).join("")}</div>${scVoile()?scMasque():""}`;
  return`<div class="sc-ban">${DPHERO}<div><h2>Découvrir<br><b>NBA Scout</b></h2><span>Découvre-les avant tout le monde.</span></div></div>
  <h3 class="msec">Daily Pick</h3>${pick}
  <h3 class="msec">Sous les radars</h3><p class="sc-sous">3 talents · à toi de choisir</p>${radars}
  <button type="button" class="dp-ligne" data-scvue="coll"><span><b>Ma collection</b><small>${dpCollection().length} découvert${dpCollection().length>1?"s":""} · ${n} observé${n>1?"s":""}</small></span><span aria-hidden="true">›</span></button>`}
/* origine d'une découverte : le tirage du jour, ou l'un des trois « sous les radars » */
function scOrigine(n){const d=Object.entries(dpEtat().jours).sort().reverse().find(([,x])=>x.nom==n);if(d)return{src:"Daily Pick",cat:d[1].cat,tag:DPN[d[1].cat],e:d[1].equipe};
  const t=((scEtat().trio||{}).L||[]).find(x=>x.n==n);if(t)return{src:"Sous les radars",cat:"",tag:t.tag,e:t.e,signal:t.signal};
  const o=scEtat().obs[n];return{src:o?o.src:"NBA Scout",cat:"",tag:"",e:o?o.e:(scFiche(n)||{}).equipe||""}}
function scReveler(){const n=SC.nom,o=scOrigine(n),f=scFiche(n),s=FEUok?scFort(n,scMetrique(o.cat)):null,k=s?s.k:"pts";
  let bloc;
  if(!FEUok)bloc=`<p class="fpn" role="status">Chargement des feuilles de match…</p>`;
  else if(!s)bloc=`<p>Pas encore assez de matchs joués pour comparer : au moins 6 sont nécessaires.</p>`;
  else if(scVoile())bloc=scMasque();
  else bloc=`<div class="sc-cmp"><b>${dpN(s.v,0)} ${SCM[k][1]}</b><span><strong>${dpN(s.h)}</strong> d'habitude</span></div><p>${s.v>s.h?"Au-dessus de son habitude":"Pas de pic à son dernier match"} : match du ${esc(dpDate(s.d))}, comparé à sa moyenne sur les ${s.n} précédents.</p>`;
  return scRetour("choisir",o.src+(o.tag?" · "+o.tag:""))+`<h2 class="sc-h">Ta découverte</h2>
  <div class="sc-carte${DPanim?" go":""}">${dpVisuel(n,o.e,(f||{}).numero)}<div><b>${esc(n)}</b><em>${esc(o.tag||o.src)}</em></div></div>
  <section class="dp-bloc"><h3>Pourquoi lui aujourd'hui ?</h3>${bloc}${f&&o.cat?dpRaison(f,o.cat):""}</section>
  <button type="button" class="dp-go" data-scnom="${esc(n)}" data-scvue="profil">Découvrir son profil →</button>`}
function scCourbe(L,k){if(L.length<2)return`<p class="fpn">Il faut au moins deux matchs joués pour tracer une évolution.</p>`;const V=L.map(x=>x[k]),mx=Math.max(1,...V),X=i=>24+i*(312/(L.length-1)),Y=v=>104-v/mx*80,P=V.map((v,i)=>X(i).toFixed(1)+","+Y(v).toFixed(1)).join(" ");
  return`<svg viewBox="0 0 360 134" role="img" aria-label="${SCM[k][0]} sur les ${L.length} derniers matchs : ${V.map(v=>dpN(v,0)).join(", ")}"><path d="M14 104H346" stroke="var(--line)"/><polygon points="24,104 ${P} 336,104" fill="var(--o)" opacity=".16"/><polyline points="${P}" fill="none" stroke="var(--o)" stroke-width="2.5"/>${L.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x[k])}" r="4.5" fill="var(--o)"/><text x="${X(i)}" y="${Y(x[k])-10}" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">${dpN(x[k],0)}</text><text x="${X(i)}" y="124" text-anchor="middle" fill="var(--mut)" font-size="10">${esc(x.d.slice(8)+"/"+x.d.slice(5,7))}</text>`).join("")}</svg>`}
function scProfil(){const n=SC.nom,o=scOrigine(n),f=scFiche(n),k=scMetrique(o.cat),L=FEUok?scMatchs(n):[],cinq=L.slice(-5),avant=L.slice(0,-5),obs=scEtat().obs[n],e=(L[L.length-1]||{}).e||o.e||teamOfPlayer(n);
  const tuile=(t,cle,d=1)=>{const a=scMoy(cinq,cle),b=avant.length>=3?scMoy(avant,cle):null;return`<div><small>${t}</small><b>${a==null?"–":dpN(a,d)}</b><span>${b==null?"pas d'historique":"vs "+dpN(b,d)+" avant"}</span></div>`};
  const role=(()=>{if(cinq.length<3||avant.length<3)return"Trop tôt pour juger";const m=scMoy(cinq,"min")-scMoy(avant,"min"),t=scMoy(cinq,"fga")-scMoy(avant,"fga");return m>=3||t>=2?"Plus de responsabilités":m<=-3||t<=-2?"Rôle en recul":"Rôle stable"})();
  const F=scForces(f),arts=items.filter(x=>!isGrand(x)?(x.joueurs||[]).includes(n):(x.joueurs||[]).includes(n)).sort(byDate).slice(0,3),pm=prochain(e);
  const chiffres=!FEUok?`<p class="fpn" role="status">Chargement des feuilles de match…</p>`:!L.length?`<p class="fpn">Aucun match joué dans les feuilles disponibles.</p>`:scVoile()?scMasque()
    :`<section class="dp-bloc"><h3>${SCM[k][0]} · ${cinq.length} dernier${cinq.length>1?"s":""} match${cinq.length>1?"s":""}</h3>${scCourbe(cinq,k)}</section>
      <div class="sc-tuiles">${tuile("Temps de jeu","min",0)}${tuile(SCM[k=="min"?"pts":k][0],k)}${k!="trb"?tuile("Rebonds","trb"):tuile("Points","pts")}${k!="ast"?tuile("Passes","ast"):tuile("Points","pts")}</div>
      <p class="sc-role"><b>${esc((f&&(f.postes||[])[0])||"Rôle")}</b> · ${role}${scAbsent(n)?" · absence annoncée":""}</p>`;
  return scRetour(o.src=="Daily Pick"?"reveler":"choisir",n)+`<h2 class="sc-h">Son évolution</h2>${chiffres}
  ${F&&!scVoile()?`<section class="dp-bloc"><h3>Points forts et faibles</h3><p><b>Forts :</b> ${F.fort.length?esc(F.fort.join(", ")):"aucun nettement au-dessus de la ligue"}</p><p><b>À travailler :</b> ${F.faible.length?esc(F.faible.join(", ")):"aucun nettement en dessous"}</p><p class="fpn">Saison ${dpAn(F.an)} : parmi les 20 % du haut ou du bas des joueurs à 10 matchs ou plus.</p></section>`:""}
  ${arts.length?`<h3 class="msec">Articles associés</h3>${arts.map(a=>`<button type="button" class="dp-ligne" data-o="${esc(a.id)}"><span><b>${esc(a.titre)}</b><small>${esc(a.source||"Pick & Scroll")}</small></span><span aria-hidden="true">›</span></button>`).join("")}`:""}
  ${pm?`<h3 class="msec">Prochain match</h3>${pm}`:""}
  <div class="sc-act">${(c=>c?`<button type="button" class="mchip" data-dpfiche="${esc(c.id)}">Fiche joueur</button>`:`<button type="button" class="mchip" data-player="${esc(n)}">Fiche joueur</button>`)(dpCollection().find(x=>x.nom==n))}${obs?`<button type="button" class="dp-go" data-scvue="coll" data-sconglet="observes">✓ Observé : voir le suivi</button>`:`<button type="button" class="dp-go" data-scobs="${esc(n)}">▶ Observer ses 5 prochains matchs</button>`}</div>`}
function scObserves(){const E=Object.entries(scEtat().obs).sort((a,b)=>b[1].le.localeCompare(a[1].le));
  if(!E.length)return`<p class="empty"><b>Aucun joueur observé</b>Ouvre un profil et appuie sur « Observer ses 5 prochains matchs ».</p>`;
  const cartes=E.map(([n,o])=>{const[cl,st]=scStatut(o),fait=o.matchs.length,a=scMoy(o.matchs,o.k),fini=fait>=o.duree;
    return`<div class="sc-ob"><button type="button" class="sc-tm" data-scnom="${esc(n)}" data-scvue="profil">${scVisuel(n,o.e,"petit")}<span><b>${esc(n)}</b><small>${esc(o.src)}${scAbsent(n)?" · absence annoncée":""}</small><em class="sc-st ${cl}">${scVoile()&&fini?"Cycle terminé":st}</em></span></button>
    <div class="sc-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${o.duree}" aria-valuenow="${fait}" aria-label="${fait} matchs sur ${o.duree}">${Array.from({length:o.duree},(_,i)=>`<i class="${i<fait?"on":""}"></i>`).join("")}<span>${fait} match${fait>1?"s":""} sur ${o.duree}</span></div>
    ${fait&&!scVoile()?`<p class="fpn">${SCM[o.k][0]} : ${dpN(a)} depuis la découverte, ${o.base.n?dpN(o.base[o.k])+" avant":"aucun match avant"}. Minutes : ${dpN(scMoy(o.matchs,"min"),0)}${o.base.n?" contre "+dpN(o.base.min,0):""}.</p>`:""}
    <div class="sc-act2">${fini?`<button type="button" class="mchip" data-scplus="${esc(n)}">Prolonger de 5 matchs</button><button type="button" class="mchip" data-follow="${esc(n)}" aria-pressed="${MON.players.includes(n)}">${MON.players.includes(n)?"★ Suivi dans Mon NBA":"☆ Suivre dans Mon NBA"}</button>`:""}<button type="button" class="mchip" data-scstop="${esc(n)}">Arrêter</button></div></div>`}).join("");
  const ev=scVoile()?[]:scEvolutions();
  return cartes+(scVoile()?scMasque():"")+(ev.length?`<h3 class="msec">Dernières évolutions</h3><ul class="sc-ev">${ev.map(x=>`<li><b>${esc(dpDate(x.d))} · ${esc(x.n)}</b><span>${esc(x.t)}</span></li>`).join("")}</ul>`:"")}
function scColl(){return scRetour("choisir","NBA Scout")+`<h2 class="sc-h">Ma collection</h2><div class="sttabs sc-tabs">${[["decouverts","Découverts"],["observes","Observés"]].map(([k,l])=>`<button type="button" data-sconglet="${k}" aria-pressed="${SC.onglet==k}">${l}</button>`).join("")}</div>${SC.onglet=="observes"?scObserves():dpCollHTML()}`}
function scoutHTML(){if(FEUok)scSuivre();else ensureFeu().then(()=>{if(FEUok&&view=="daily"){scSuivre();dailyPage()}});
  return SC.vue=="coll"?scColl():SC.vue=="reveler"&&SC.nom?scReveler():SC.vue=="profil"&&SC.nom?scProfil():scChoisir()}
function scAller(vue,nom){SC.vue=vue;if(nom)SC.nom=nom;dailyPage();scrollTo(0,0)}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-scvue],[data-scprio],[data-scobs],[data-sconglet],[data-scplus],[data-scstop]");if(!t)return;const d=t.dataset;
  if(d.scprio){const s=scEtat();s.prio={jour:dpJour(),nom:d.scprio};scEcrire(s);dailyPage();return}
  if(d.scobs){scObserver(d.scobs,scOrigine(d.scobs).src);SC.onglet="observes";scAller("coll");return}
  if(d.scplus){const s=scEtat();if(s.obs[d.scplus]){s.obs[d.scplus].duree+=5;scEcrire(s)}dailyPage();return}
  if(d.scstop){const s=scEtat();delete s.obs[d.scstop];scEcrire(s);dailyPage();return}
  if(d.sconglet)SC.onglet=d.sconglet;
  if(d.scvue){if(view!="daily")go("daily");scAller(d.scvue,d.scnom);return}
  dailyPage()});
