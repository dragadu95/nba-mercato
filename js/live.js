/* Pick & Scroll · Feuille de match en direct */
/* Données : BALLDONTLIE via le relais (relais/worker.js), qui mutualise les appels. Une valeur absente de la source
   reste absente. Les titulaires ne sont pas fournis en direct : ils ne sont pas devinés. */
const RELAIS_LIVE="https://nba-mercato-direct.dragadu95.workers.dev/match";
const LV_PAS=30000;
let LV=null,lvMin=0;
/* la source en panne renvoie les derniers scores connus : au-delà de trois minutes, ce n'est plus du direct */
const lvVieux=maj=>{const t=Date.parse(maj);return Number.isFinite(t)&&Date.now()-t>18e4};
const directDe=k=>(DIRECT||[]).find(m=>m.date+"|"+m.dom==k);
const lvFinale=k=>!!(FEU[k]&&!FEU[k].partiel);
const enDirect=k=>!!directDe(k)&&!lvFinale(k);
const lvHeure=iso=>new Date(iso).toLocaleTimeString("fr-FR",{timeZone:"Europe/Paris",hour:"2-digit",minute:"2-digit",second:"2-digit"});
const lvPeriode=i=>i<4?"Q"+(i+1):"P"+(i-3);
function lvStatut(m){
  if(m.fini)return"Fin du match";
  if(/half/i.test(m.temps||m.statut))return"Mi-temps";
  const q=m.periode>4?"Prolongation":m.periode+(m.periode==1?"er":"e")+" quart-temps",t=String(m.temps||"").replace(/^(Q\d|OT\d?)\s*/i,"");
  return q+(t&&!/final/i.test(t)?" · "+t:"")}
/* deux couleurs distinctes et lisibles sur fond sombre (deux équipes en bleu marine donneraient deux barres identiques) */
function lvCouleurs(m){const clair=t=>{const c=COL[t]||["#8d9096","#e9e9e6"];return lum(c[0])>=.25?c[0]:c[1]},
  a=clair(m.ext);let b=clair(m.dom);const rvb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=rvb(a),y=rvb(b);
  if(Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])<90)b="#e9e9e6";return[a,b]}
/* appelé par openFm : vrai si la feuille à montrer est celle du direct */
function liveOuvre(k){
  if(lvFinale(k)||!directDe(k)){lvStop();return false}
  if(!LV||LV.k!=k){lvStop();LV={k,m:directDe(k),d:null,avant:null,change:new Set(),tab:"d",side:0,ld:"pts",panne:false,sans:false}}
  fmKey=k;FM=null;$("fmd").hidden=false;document.body.style.overflow="hidden";setTimeout(dlSet);
  lvRender();lvTour();$("fmT").focus();return true}
function lvStop(){clearTimeout(lvMin);LV=null}
const lvVisible=()=>LV&&!$("fmd").hidden&&fmKey==LV.k;
/* un direct est toujours récent : masqué dès que la Safe Zone est active, quelle que soit la période */
const lvMasque=()=>nsOn()&&!matchVu(LV.k);
async function lvTour(){
  clearTimeout(lvMin);const L=LV;if(!lvVisible()||lvMasque()||document.hidden)return;
  if(lvFinale(L.k)){lvStop();openFm(fmKey);return}
  try{
    const [d,dom]=L.k.split("|"),r=await fetch(RELAIS_LIVE+"?d="+encodeURIComponent(d)+"&dom="+encodeURIComponent(dom),{cache:"no-store"});
    if(!r.ok)throw 0;const x=await r.json();if(LV!==L)return;
    if(!x||!Array.isArray(x.equipes))L.sans=true;else{lvCompare(L,x);L.d=x;L.sans=false}
    L.panne=false;
  }catch(e){if(LV!==L)return;L.panne=true}
  L.m=directDe(L.k)||L.m;
  if(lvVisible())lvRender();
  const fini=(L.d||L.m).fini&&!L.panne;
  if(fini){ /* plus d'actualisation du direct : on attend seulement la feuille définitive */
    try{await ensureFeu(true)}catch(e){}
    if(LV!==L)return;if(lvFinale(L.k)){lvStop();openFm(fmKey);return}
    lvMin=setTimeout(lvTour,300000);return}
  lvMin=setTimeout(lvTour,LV_PAS)}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&LV)lvTour()});
/* valeurs qui ont bougé depuis la lecture précédente */
function lvCompare(L,x){L.change=new Set();if(!L.d)return;
  const avant=new Map();L.d.equipes.forEach(e=>e.joueurs.forEach(j=>avant.set(e.equipe+"|"+j.joueur,j)));
  x.equipes.forEach(e=>e.joueurs.forEach(j=>{const a=avant.get(e.equipe+"|"+j.joueur)||{};
    for(const c of Object.keys(j))if(c!="joueur"&&c!="mp"&&c!="plus_minus"&&j[c]!==a[c]&&j[c])L.change.add(e.equipe+"|"+j.joueur+"|"+c)}))}
const lvDouble=j=>{const n=["pts","trb","ast","stl","blk"].filter(k=>j[k]>=10).length;return n>=3?"TD":n==2?"DD":""};
const lvSomme=(L,k)=>L.some(j=>j[k]!=null)?L.reduce((s,j)=>s+(+j[k]||0),0):null;
const lvTotal=e=>Object.fromEntries(["pts","trb","ast","stl","blk","tov","pf","fg","fga","fg3","fg3a","ft","fta"].map(k=>[k,lvSomme(e.joueurs,k)]));
function lvCourbe(m,c0,c1){const Q=m.quarts;if(!Q)return"";
  const n=Q.ext.findIndex((v,i)=>v==null||Q.dom[i]==null),N=n<0?Q.ext.length:n;if(N<2)return"";
  const cum=L=>L.slice(0,N).reduce((a,v)=>(a.push(a[a.length-1]+v),a),[0]),A=cum(Q.ext),B=cum(Q.dom),max=Math.max(A[N],B[N],1),
    X=i=>24+i*(312/N),Y=v=>104-v/max*88,pts=L=>L.map((v,i)=>X(i).toFixed(1)+","+Y(v).toFixed(1)).join(" ");
  return`<section class="fm-card lv-graph"><h3>Évolution du score</h3><svg viewBox="0 0 360 126" role="img" aria-label="Score cumulé à la fin de chaque période : ${esc(shortT(m.ext))} ${A.slice(1).join(", ")} ; ${esc(shortT(m.dom))} ${B.slice(1).join(", ")}"><path d="M24 104H336" stroke="var(--line)"/><polyline points="${pts(A)}" fill="none" stroke="${c0}" stroke-width="3"/><polyline points="${pts(B)}" fill="none" stroke="${c1}" stroke-width="3"/>${A.slice(1).map((v,i)=>`<text x="${X(i+1)}" y="120">${lvPeriode(i)}</text>`).join("")}</svg></section>`}
function lvRender(){const L=LV;if(!L)return;const m=L.d||L.m;
  $("fmT").textContent=shortT(m.ext)+" – "+shortT(m.dom);
  if(lvMasque()){$("fmC").innerHTML=szBox(L.k,"",m.fini?"Le résultat du match":"Les scores en direct");sur(()=>centre(L.k,"masque"));return}
  $("fmT").textContent+=", "+m.sExt+" à "+m.sDom;
  const [c0,c1]=lvCouleurs(m),w=+m.sExt>+m.sDom?0:+m.sDom>+m.sExt?1:-1;
  const cote=(t,i)=>`<div class="fh-t ${!m.fini||i==w?"w":"l"}">${COL[t]?ecu(t,60):`<span class="fh-b" aria-hidden="true">${esc(AB[t]||"")}</span>`}<button type="button" class="fh-n" data-team="${esc(t)}">${esc(t)}</button><small>${i?"domicile":"extérieur"}</small></div>`;
  const retard=!m.fini&&lvVieux((L.d||{}).maj);
  let h=`<header class="fh" style="--c0:${c0};--c1:${c1}"><p class="fh-k">NBA${m.fini?"":lvVieux((L.d||{}).maj)?" · Données en retard":' · <span class="lv-on"><i aria-hidden="true"></i>En direct</span>'}</p><div class="fh-g">${cote(m.ext,0)}<div class="fh-s"><p class="fh-d">${esc(nightLabel(m.date))}</p><p class="fh-sc" aria-label="${esc(m.sExt+" à "+m.sDom)}"><span class="${w==0?"w":""}">${esc(m.sExt)}</span><i>-</i><span class="${w==1?"w":""}">${esc(m.sDom)}</span></p><p class="fh-st">${esc(lvStatut(m))}</p></div>${cote(m.dom,1)}</div></header>`;
  h+=`<p class="lv-maj${L.panne||retard?" ko":""}" role="status">${L.panne?"Actualisation impossible pour le moment"+(L.d?" · dernières données de "+lvHeure(L.d.maj):""):retard?"La source ne répond plus · dernières données de "+lvHeure(L.d.maj)+" (Paris)":L.d?"Actualisé à "+lvHeure(L.d.maj)+" (Paris)":"Chargement du direct…"} · <b>données provisoires</b>${m.fini?". La feuille définitive les remplacera après la mise à jour des stats.":""}</p>`;
  h+=`<div class="fm-tabs" role="tablist" aria-label="Feuille en direct">${[["d","Détails"],["b","Box score"],["s","Stats"]].map(([k,l])=>`<button type="button" role="tab" data-lvt="${k}" aria-selected="${L.tab==k}">${l}</button>`).join("")}</div><div class="fmb">`;
  const E=L.d?[L.d.equipes.find(e=>e.equipe==m.ext),L.d.equipes.find(e=>e.equipe==m.dom)]:null,ok=E&&E[0]&&E[1],joueurs=ok&&(E[0].joueurs.length||E[1].joueurs.length);
  const attente=`<p class="empty"><b>${L.sans?"Statistiques en direct pas encore disponibles":L.d?"Aucune statistique publiée pour le moment":"Statistiques en cours de chargement"}</b>${L.sans?"Seul le score est disponible.":""}</p>`;
  if(L.tab=="d"){
    const Q=m.quarts;
    if(Q&&Q.ext&&Q.ext.some(v=>v!=null)){const P=Q.ext.map((v,i)=>i).filter(i=>i<4||Q.ext[i]!=null);
      h+=`<section class="fm-card"><h3>Score par quart-temps</h3><div class="fmwrap" style="margin:0;padding:0"><table class="qt"><thead><tr><th></th>${P.map(i=>`<th>${lvPeriode(i)}</th>`).join("")}<th class="tt">Score</th></tr></thead><tbody>${[[m.ext,Q.ext,m.sExt],[m.dom,Q.dom,m.sDom]].map(([t,R,s])=>`<tr><th>${esc(shortT(t))}</th>${P.map(i=>`<td>${R[i]??""}</td>`).join("")}<td class="tt">${esc(s)}</td></tr>`).join("")}</tbody></table></div></section>`}
    if(joueurs){const top=e=>e.joueurs.filter(j=>j[L.ld]!=null).sort((a,b)=>b[L.ld]-a[L.ld]||(b.pts||0)-(a.pts||0))[0];
      h+=`<section class="fm-card"><h3>Meilleures performances</h3><div class="seg" role="tablist" aria-label="Catégorie">${[["pts","Points"],["trb","Rebonds"],["ast","Passes"]].map(([k,l])=>`<button type="button" role="tab" data-lvl="${k}" aria-selected="${L.ld==k}">${l}</button>`).join("")}</div><div class="ldm">${E.map(e=>{const p=top(e);return p?`<div class="ldp">${avatar(p.joueur,e.equipe,64)}<b><button type="button" class="plien" data-player="${esc(p.joueur)}">${esc(ini(p.joueur))}</button></b><small>${esc(shortT(e.equipe))}</small><span class="v${L.change.has(e.equipe+"|"+p.joueur+"|"+L.ld)?" lv-up":""}">${esc(p[L.ld])}</span><small>${esc(p.pts??0)} pts · ${esc(p.trb??0)} reb · ${esc(p.ast??0)} pd · ${esc(p.mp||"")} min</small></div>`:`<div class="ldp"></div>`}).join("")}</div></section>`}
    else h+=attente;
  }else if(L.tab=="b"){
    if(!joueurs)h+=attente;else{
      const e=E[L.side],somme=lvSomme(e.joueurs,"pts"),officiel=+(e.equipe==m.ext?m.sExt:m.sDom);
      if(somme!=null&&somme!==officiel)h+=`<p class="fpn">Détail des joueurs : ${somme} points pour un score de ${officiel}. Les deux ne sont pas encore à jour au même moment.</p>`;
      const J2=[...e.joueurs].sort((a,b)=>parseFloat(b.mp.replace(":","."))-parseFloat(a.mp.replace(":",".")));
      const cols=[["mp","Min"],["pts","Pts"],["trb","Reb"],["ast","Pd"],["stl","Int"],["blk","Ct"],["tov","BP"],["pf","F"],["fg","Tirs"],["fg3","3 pts"],["ft","LF"],["plus_minus","+/-"]];
      const tir=k=>k=="fg"||k=="fg3"||k=="ft",val=(j,k)=>tir(k)?(j[k]==null||j[k+"a"]==null?"":j[k]+"/"+j[k+"a"]):(j[k]??""),T=lvTotal(e);
      h+=`<div class="seg seg2" role="tablist" aria-label="Équipe">${E.map((x,i)=>`<button type="button" role="tab" data-lvs="${i}" aria-selected="${L.side==i}" style="--t1:${tcol(x.equipe)}">${esc(shortT(x.equipe))}</button>`).join("")}</div>`;
      h+=`<section class="fm-card bs"><h3>Joueurs</h3><div class="fmwrap"><table class="bst"><thead><tr><th scope="col">Joueur</th>${cols.map(c=>`<th scope="col">${c[1]}</th>`).join("")}</tr></thead><tbody>${J2.map(j=>{const dd=lvDouble(j);return`<tr${dd?' class="lv-dd"':""}><td><button type="button" class="pn plien" data-player="${esc(j.joueur)}">${avatar(j.joueur,e.equipe,34)}<span>${esc(ini(j.joueur))}</span>${dd?`<em class="lv-tag" title="${dd=="TD"?"Triple-double":"Double-double"}">${dd}</em>`:""}</button></td>${cols.map(([k])=>`<td class="${k=="pts"?"pts":""}${L.change.has(e.equipe+"|"+j.joueur+"|"+k)?" lv-up":""}">${esc(val(j,k))}</td>`).join("")}</tr>`}).join("")}<tr class="tot"><td>Total des joueurs</td>${cols.map(([k])=>`<td>${k=="mp"||k=="plus_minus"?"":tir(k)?(T[k]??"")+"/"+(T[k+"a"]??""):(T[k]??"")}</td>`).join("")}</tr></tbody></table></div></section>`;
      h+=`<p class="fmsrc">DD = double-double, TD = triple-double. Les titulaires ne sont pas indiqués en direct : les joueurs sont classés par temps de jeu. Fais glisser le tableau pour voir toutes les colonnes.</p>`}
  }else{
    if(!joueurs)h+=attente;else{
      const A=lvTotal(E[0]),B=lvTotal(E[1]),pc=(a,b)=>a!=null&&b?Math.round(a/b*1000)/10:null;
      const lignes=[["Tirs",t=>pc(t.fg,t.fga),"%",t=>t.fg+"/"+t.fga],["3 points",t=>pc(t.fg3,t.fg3a),"%",t=>t.fg3+"/"+t.fg3a],["Lancers francs",t=>pc(t.ft,t.fta),"%",t=>t.ft+"/"+t.fta],["Rebonds",t=>t.trb],["Passes décisives",t=>t.ast],["Interceptions",t=>t.stl],["Contres",t=>t.blk],["Balles perdues",t=>t.tov,"",null,1],["Fautes",t=>t.pf,"",null,1]];
      h+=`<section class="fm-card"><h3>Comparaison des équipes</h3><div class="cmp-h"><span><i style="background:${c0}"></i>${esc(shortT(m.ext))}</span><span>${esc(shortT(m.dom))}<i style="background:${c1}"></i></span></div>${lignes.map(([l,f,u,d,bas])=>{const a=f(A),b=f(B);if(a==null||b==null)return"";const s=a+b||1,mx=a==b?-1:(bas?a<b:a>b)?0:1;
        return`<div class="cmp"><div class="cmp-v"><b class="${mx==0?"w":""}">${fmtN(a)}${u||""}${d?`<small>${esc(d(A))}</small>`:""}</b><span>${l}</span><b class="${mx==1?"w":""}">${fmtN(b)}${u||""}${d?`<small>${esc(d(B))}</small>`:""}</b></div><div class="cmp-b" aria-hidden="true"><i style="flex:${a/s};background:${c0}"></i><i style="flex:${b/s};background:${c1}"></i></div></div>`}).join("")}</section>`;
      h+=lvCourbe(m,c0,c1);
      h+=`<p class="fmsrc">Totaux additionnés à partir des joueurs : les rebonds et pertes de balle comptés à l'équipe n'y figurent pas.</p>`}
  }
  h+=`<p class="fmsrc">Source : <a href="https://www.balldontlie.io/" target="_blank" rel="noopener">BALLDONTLIE</a> (non officiel). Données reprises telles quelles, sans traitement par une IA.</p></div>`;
  const sc=$("fmC").querySelector(".fmwrap"),x=sc?sc.scrollLeft:0;
  $("fmC").innerHTML=h;sur(()=>centre(L.k,"direct"));const s2=$("fmC").querySelector(".fmwrap");if(s2)s2.scrollLeft=x}
$("fmC").addEventListener("click",e=>{const b=e.target.closest("[data-lvt],[data-lvl],[data-lvs]");if(!b||!LV)return;
  if(b.dataset.lvt)LV.tab=b.dataset.lvt;else if(b.dataset.lvl)LV.ld=b.dataset.lvl;else LV.side=+b.dataset.lvs;lvRender()});
$("fmX").addEventListener("click",lvStop);
