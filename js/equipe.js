/* Pick & Scroll · Page équipe */
/* page équipe */
let curTeam="";
function teamPage(){const hide=nsOn()&&!RV.has("team|"+curTeam);if(!curTeam){try{curTeam=localStorage.getItem("nba:team")||""}catch(e){}}if(!curTeam||teamPick){$("tC").innerHTML=teamPicker();return}const t=curTeam;try{localStorage.setItem("nba:team",t)}catch(e){}
  const c=J.classement||{};let conf="",rank=0,row=null;
  [["Est",c.est],["Ouest",c.ouest]].forEach(([n,L])=>{(Array.isArray(L)?L:[]).forEach((x,i)=>{if(x&&x.equipe==t){conf=n;rank=i+1;row=x}})});
  const v=row?+row.v||0:null,d=row?+row.d||0:null;
  const s=J.scores||{},g=(s.matchs||[]).find(m=>m&&(m.dom==t||m.ext==t)&&m.sExt!=null&&m.sDom!=null);
  const so=J.soir||{},n=(so.matchs||[]).find(m=>m&&(m.dom==t||m.ext==t));
  const L=(J.leaders&&Array.isArray(J.leaders.cats)?J.leaders.cats:[]).flatMap(cat=>(cat.top||[]).map((p,i)=>({p,i,cat}))).filter(x=>x.p.equipe==t);
  const A=seuls(items.filter(o=>(o.equipes||[]).includes(t)).sort(byDate));
  const res=m=>{const a=+m.sExt,b=+m.sDom,me=m.dom==t?b:a,op=m.dom==t?a:b,opp=m.dom==t?m.ext:m.dom;return `<p class="tgame">${me>op?"Victoire":"Défaite"} <b>${me}-${op}</b> ${m.dom==t?"contre":"à"} ${esc(opp)}${m.note?` · ${esc(m.note)}`:""}${m.top?`<br><span style="color:var(--mut);font-size:14px">${esc(m.top)}</span>`:""}</p>`};
  let h=`<div class="thead">${teamVis([t],"tv",conf?`Conférence ${conf}`:"")}</div>`;
  h=h.replace('<span class="lb"',`<h2>${ecu(t,44)}${esc(t)}</h2><p>${row&&!hide?`${rank}${rank==1?"er":"e"} à l'${conf=="Est"?"Est":"Ouest"} · ${v} victoires, ${d} défaites`:""}</p><span class="lb"`);
  h+=teamBar(t,h);
  h+=`<p class="tsuivre"><button type="button" class="mchip" data-tsuivre="${esc(t)}" aria-pressed="${MON.teams.includes(t)}">${MON.teams.includes(t)?"★ Équipe suivie":"☆ Suivre cette équipe"}</button></p>`;
  {const sl=SAL[t];if(sl&&okUrl(sl.url)&&sl.credit)h+=`<figure class="tsalle" data-ph><div class="ph">${phImg(sl)}</div><figcaption class="credit"><b>${esc(sl.salle||"La salle")}</b> · ${credit(sl,true)}</figcaption></figure>`}
  if(hide)h+=szBox("team|"+t,"","Bilan, classement et résultats sont");else h+=`<div class="tstats"><div><b>${row?rank+(rank==1?"er":"e"):"–"}</b><span>${conf?"à l'"+conf:"Classement"}</span></div><div><b>${row?v+"-"+d:"–"}</b><span>Bilan</span></div><div><b>${row&&v+d?(v/(v+d)*100).toFixed(0)+" %":"–"}</b><span>Victoires</span></div></div><p class="fpn">Saison régulière 2026-27${c.maj?`, matchs jusqu'au ${esc(longDate(c.maj))}`:""}. La finale de la NBA Cup ne compte pas.</p>`;
  if(g&&!hide)h+=`<h3 class="tsec">${esc(nightLabel(s.date))}</h3>${res(g)}`;
  h+='<div id="anBl"></div>';if(!hide)h+='<div id="anEq"></div>';
  h+=radarLignes([],[t],"Au Radar des rumeurs");h+=pulseZone({e:[t],max:3});h+=teamVids(t)+teamNextTV(t);if(!CAL&&n&&!(g&&s.date>=so.date))h+=`<h3 class="tsec">Prochain match</h3><p class="tgame">Cette nuit${n.heure?` à ${esc(heureFr(n.heure))}`:""} · ${n.dom==t?"contre":"à"} ${esc(n.dom==t?n.ext:n.dom)}${n.note?` · ${esc(n.note)}`:""}${n.diffuseur?` · ${esc(n.diffuseur)}`:""}</p>`;
  if(L.length&&!hide)h+=`<h3 class="tsec">Dans les leaders</h3><p class="fpn">Moyennes par match, saison régulière.</p><div class="tlead">${L.map(x=>`<p style="display:flex;gap:10px;align-items:center">${avatar(x.p.joueur,t,36)}<span><b>${esc(x.p.joueur)}</b> : ${x.i+1}${x.i==0?"er":"e"} de la ligue en ${esc((x.cat.libelle||x.cat.nom).toLowerCase())} (${fmt(x.p.val)} ${esc(x.cat.unite||"")})</span></p>`).join("")}</div>`;
  if(CAL){const R=[];Object.keys(CAL.jours).sort().forEach(d=>(CAL.jours[d]||[]).forEach(x=>{if(x&&(x.dom==t||x.ext==t))R.push([d,x])}));
    const P=R.filter(([d,x])=>x.sExt!=null&&x.sDom!=null).reverse(),N=R.filter(([d,x])=>x.sExt==null&&aSuivre(x)).slice(0,5);
    if(N.length)h+=`<h3 class="tsec">Prochains matchs</h3><div class="list">${N.map(([d,x])=>`<button type="button" class="cgame" data-fm="${esc(d+"|"+x.dom)}" aria-label="Avant-match : ${esc(shortT(x.ext))} – ${esc(shortT(x.dom))}"><span class="h">${esc(heureFr(x.heure))}</span><span class="tm2">${x.dom==t?"contre":"à"} ${ecu(x.dom==t?x.ext:x.dom,16)} ${esc(x.dom==t?x.ext:x.dom)}<small>${esc(nightLabel(d))}${x.note?" · "+esc(x.note):""}</small></span><span class="r">›</span></button>`).join("")}</div>`;
    if(P.length&&!hide)h+=`<h3 class="tsec">Résultats de la saison · ${P.filter(([d,x])=>x.note!="NBA Cup"&&(x.dom==t?x.sDom>x.sExt:x.sExt>x.sDom)).length}-${P.filter(([d,x])=>x.note!="NBA Cup"&&(x.dom==t?x.sDom<x.sExt:x.sExt<x.sDom)).length}</h3><div class="list">${P.slice(0,teamAll?P.length:5).map(([d,x])=>{const me=x.dom==t?x.sDom:x.sExt,op=x.dom==t?x.sExt:x.sDom,k=feuilleKey(d,x),w=me>op;
      const inner=`<span class="h ${w?"wv":"lv"}">${w?"V":"D"}</span><span class="tm2">${x.dom==t?"contre":"à"} ${ecu(x.dom==t?x.ext:x.dom,16)} ${esc(shortT(x.dom==t?x.ext:x.dom))}<small>${esc(longDate(d))}${x.note?" · "+esc(x.note=="NBA Cup"?"Finale de la NBA Cup, hors bilan":x.note):""}${x.top?" · "+esc(x.top):""}</small></span><span class="r">${esc(me)}-${esc(op)}${k?"<small>Feuille de match →</small>":""}</span>`;
      return k?`<button class="cgame" type="button" data-fm="${esc(k)}">${inner}</button>`:`<div class="cgame">${inner}</div>`}).join("")}</div>${P.length>5?`<button type="button" class="tmore" data-tall aria-expanded="${teamAll}">${teamAll?"Voir seulement les 5 derniers":`Voir tous les matchs (${P.length})`}</button>`:""}`}
  {const N=[...new Set(A.filter(o=>(o.equipes||[]).length==1).flatMap(o=>o.joueurs||[]))].filter(n=>photosOf(n).length).slice(0,10);if(N.length)h+=`<h3 class="tsec">Les joueurs dont on parle</h3>${jChips(N)}`}
  h+=stZone("liste",{e:[t],max:2})+oaZone("equipe",{e:t});
  h+=`<h3 class="tsec">Les dernières infos · ${A.length}</h3><div class="list">${A.length?grouped(A):'<p class="empty">Pas encore d\'info sur cette équipe.</p>'}</div>`;
  $("tC").innerHTML=h;if(!hide)anEquipe(t);anInfirmerie(t)}
