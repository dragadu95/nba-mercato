/* Pick & Scroll · Stats : classement, leaders, progression */
/* stats */
const fmt=v=>{const n=+v;return Number.isFinite(n)?n.toFixed(1).replace(".",","):esc(v)};
function stats(){
  const c=J.classement,l=J.leaders,hasL=!!(l&&Array.isArray(l.cats)&&l.cats.length);
  $("tbL").hidden=!hasL;$("tbK").hidden=!CAL;
  const parts=[];if(c&&c.maj)parts.push("Classement après les matchs du "+longDate(c.maj));if(hasL&&l.maj)parts.push("leaders jusqu'au "+longDate(l.maj));if(CAL&&CAL.maj)parts.push("scores mis à jour le "+fraiche(CAL.maj));$("stM").textContent=parts.join(" · ");
  const tab=(n,L)=>{if(!Array.isArray(L)||!L.length)return"";const R=L.filter(x=>x&&x.equipe);
    return `<table class="cltab"><caption>Conférence ${n}</caption><thead><tr><th>#</th><th>Équipe</th><th>V</th><th>D</th><th>%</th></tr></thead><tbody>${R.map((x,i)=>{const v=+x.v||0,d=+x.d||0;return `<tr class="${i==5?"po6":i==9?"pi10":""}"><td>${i+1}</td><td><button type="button" class="ecu-t" data-team="${esc(x.equipe)}">${ecu(x.equipe,20)}${esc(x.equipe)}</button></td><td>${v}</td><td>${d}</td><td>${v+d?(v/(v+d)).toFixed(3).replace(/^0/,""):"–"}</td></tr>`}).join("")}</tbody></table>`};
  $("pC").innerHTML=c?`<div class="stgrid two">${tab("Est",c.est)}${tab("Ouest",c.ouest)}</div><p class="clleg">Trait orange : qualifiés directs pour les playoffs (1 à 6). Pointillés : fin du play-in (7 à 10). Bilans de saison régulière : la finale de la NBA Cup ne compte pas.${c.source?" Source : "+esc(c.source)+".":""}</p>`:'<p class="empty"><b>Classement bientôt disponible</b></p>';
  if(nsOn()&&c&&!RV.has("classement"))$("pC").innerHTML=szBox("classement","","Le classement et les bilans sont");
  if(!$("stQ"))$("vStats").querySelector(".sttabs").insertAdjacentHTML("afterend",`<div class="mchips stq" id="stQ">${[["d","Qui domine ?"],["1","Qui progresse ?"],["-1","Qui recule ?"]].map(([k,l])=>`<button type="button" class="mchip" data-stq="${k}">${l}</button>`).join("")}</div>`);
  $("stQ").hidden=!hasL;setTab(stTab,true);
}
function setTab(t,quiet){if(!quiet)stVoulu="";else if(stVoulu)t=stVoulu;if(t=="k"&&!CAL)t="c";if(t=="l"&&$("tbL").hidden)t="c";stTab=t;
  [["c","tbC","pC"],["l","tbL","pL"],["k","tbK","pK"]].forEach(([k,b,p])=>{$(b).setAttribute("aria-selected",t==k);$(b).tabIndex=t==k?0:-1;$(p).hidden=t!=k});
  if(!quiet)try{localStorage.setItem("nba:cltab",t)}catch(e){}
  if(t=="l")renderLd();if(t=="k")renderCal();if(view=="stats")dlSet()}
/* joueurs en progression : moyenne des 10 derniers matchs joués comparée à celle de la saison, feuilles de match seulement */
let PGK="pts",PGO=false,PGS=1;
function progCalc(k){const M=Object.values(FEU||{}),cup={};M.forEach(m=>{if(m.note=="NBA Cup"&&m.date.slice(5,7)=="12")cup[m.date]=(cup[m.date]||0)+1});
  const G={};let fin="";M.forEach(m=>{if(m.note=="NBA Cup"&&cup[m.date]==1)return;if(m.date>fin)fin=m.date;(m.equipes||[]).forEach(E=>(E.joueurs||[]).forEach(j=>{if(!j.mp||j.mp=="0:00")return;(G[j.joueur]=G[j.joueur]||[]).push({d:m.date,e:E.equipe,v:j[k]==null||j[k]===""?null:+j[k],mn:+String(j.mp).split(":")[0]+(+String(j.mp).split(":")[1]||0)/60})}))});
  const moy=(L,c)=>{const V=L.filter(x=>x[c]!=null);return V.length?V.reduce((a,x)=>a+x[c],0)/V.length:0},lim=fin?new Date(Date.parse(fin)-10*864e5).toISOString().slice(0,10):"";
  return Object.entries(G).map(([n,L])=>{L.sort((a,b)=>a.d.localeCompare(b.d));const R=L.slice(-10),dern=L[L.length-1];
    if(L.length<15||dern.d<lim||moy(R,"mn")<20)return null;const a=moy(R,"v"),b=moy(L,"v");return{n,e:dern.e,a,b,d:a-b,g:L.length}}).filter(x=>x&&x.d*PGS>0).sort((a,b)=>(b.d-a.d)*PGS).slice(0,5)}
function progRender(){const box=$("prog");if(!box)return;if(nsOn()&&!RV.has("leaders")){box.innerHTML="";return}
  const f=v=>v.toFixed(1).replace(".",","),K=[["pts","Points"],["trb","Rebonds"],["ast","Passes"]];
  let h='<h3 class="tsec">En progression et en recul</h3>';
  if(!PGO){box.innerHTML=h+'<button type="button" class="mchip" data-prog="1">Voir qui monte et qui recule</button>';return}
  if(!FEUok){box.innerHTML=h+'<p class="fpn">Chargement des feuilles de match…</p>';ensureFeu().then(()=>{if(FEUok)progRender();else{PGO=false;progRender()}});return}
  const L=progCalc(PGK);
  h+=`<div class="mchips">${[[1,"En hausse"],[-1,"En baisse"]].map(([v,l])=>`<button type="button" class="mchip${PGS==v?" on":""}" data-pgs="${v}" aria-pressed="${PGS==v}">${l}</button>`).join("")}</div><div class="mchips">${K.map(([k,l])=>`<button type="button" class="mchip${PGK==k?" on":""}" data-prog="${k}" aria-pressed="${PGK==k}">${l}</button>`).join("")}</div>`;
  h+=L.length?`<div class="lcard">${L.map(x=>`<div class="pgr">${avatar(x.n,x.e,36)}<button type="button" data-player="${esc(x.n)}"><b>${esc(x.n)}</b><small>${esc(shortT(x.e))} · ${f(x.b)} sur la saison</small></button><span><b>${f(x.a)}</b><small>${x.d>0?"+":""}${f(x.d)}</small></span></div>`).join("")}</div>`:'<p class="fpn">Pas assez de matchs pour comparer.</p>';
  box.innerHTML=h+'<p class="fpn">Moyenne des 10 derniers matchs joués comparée à celle de la saison. Au moins 15 matchs, 20 minutes en moyenne sur les 10 derniers, et un match dans les 10 derniers jours.</p>'}
document.addEventListener("click",e=>{const q=e.target.closest&&e.target.closest("[data-stq]");if(!q)return;const k=q.dataset.stq;if(k!="d"){PGO=true;PGS=+k}setTab("l");(k=="d"||nsOn()&&!RV.has("leaders")?$("ldB"):$("prog")).scrollIntoView({behavior:"smooth",block:"center"})});
document.addEventListener("click",e=>{const s=e.target.closest&&e.target.closest("[data-pgs]");if(s){PGS=+s.dataset.pgs;return progRender()}const b=e.target.closest&&e.target.closest("[data-prog]");if(!b)return;PGO=true;if(b.dataset.prog!="1")PGK=b.dataset.prog;progRender()});
