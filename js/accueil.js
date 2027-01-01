/* Pick & Scroll · Accueil et vidéos */
/* un match ne s'affiche qu'une fois : le résultat (avec sa feuille) passe avant le direct, le direct avant « À venir » */
function dedoublonner(){
  const L=[...$("dG").children],R=[...$("games").querySelectorAll("[data-k]")];
  [...L,...R].forEach(e=>e.hidden=false);
  L.forEach(d=>{const r=R.find(x=>x.dataset.k==d.dataset.k);if(!r)return;
    if(r.classList.contains("soon"))r.hidden=true;else if(!d.classList.contains("live"))d.hidden=true;else r.hidden=true});
  /* match terminé : il reste ici, avec score et feuille, tant que sa nuit n'est pas celle affichée à côté */
  const nuit=String((J.scores||{}).date||"");
  L.forEach(d=>{if(d.classList.contains("fini")&&d.dataset.k.split("|")[0]<=nuit)d.hidden=true});
  const vu=L.some(d=>!d.hidden);$("direct").hidden=!vu;$("dM").hidden=!vu;
  if(!vu&&nuitProv()){$("dM").hidden=false;$("dM").textContent="Scores BALLDONTLIE non officiels · stats à venir"}
}
function play(i){const v=vids[i];if(!v)return;const p=$("player");p.hidden=false;
  const og=location.origin&&location.origin!="null"?"&origin="+encodeURIComponent(location.origin):"";
  p.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${esc(v.youtubeId)}?autoplay=1&rel=0&playsinline=1&enablejsapi=1${og}" title="${vt(v)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p>${vt(v)} · ${esc(v.chaine)} · <a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener">ouvrir sur YouTube</a></p>`;
  p.scrollIntoView({behavior:"smooth",block:"center"})}

/* accueil */
const o_=u=>{const e=etiq(u);return e?" · "+e.replace(/<[^>]+>/g,""):""};
function home(){
  const L=[...items].sort(byDate),u=L.find(o=>o.une)||L[0];
  if(!u){$("home").innerHTML='<p class="empty"><b>Les infos arrivent bientôt</b>Repasse dans quelques minutes.</p>';return}
    const G=L.filter(o=>isGrand(o)&&o!==u).slice(0,8);
  const s=isGrand(u)&&!(szProt(u.date)&&(u.genre=="recap"||u.genre=="portrait"||szSens(u)||szCorps(u)))?keyStat(u):null,M=media(u,"ph",""),ph=M.p;
  const une=`<button class="une${PG.etat("a:"+u.id)!="maj"&&LUS.has(u.id)?" lu":""}" data-o="${esc(u.id)}" data-ph type="button">${M.h}${ph&&ph.credit?`<span class="cr">${esc(ph.credit)}</span>`:""}<span class="k">${esc(isGrand(u)?(GENRES[u.genre]||"Grand format"):(CL[catsOf(u).filter(c=>c!="grands")[0]]||"NBA"))}${o_(u)}</span>${s?`<span class="stat"><b>${esc(s.n)}</b><span>${esc(s.t)}</span></span>`:""}<h2>${esc(u.titre)}</h2><p>${esc(u.resume)}</p><span class="m"><span>${esc(u.source)}${isGrand(u)?" · "+mins(u)+" min":""}</span><b>${isGrand(u)?"Lire l'article":u.fiche?"Lire la fiche":"Lire"}</b></span></button>`;
  /* à la une et grands formats réunis en une seule rangée ; seule la une reste en orange */
  let h=`<section class="gfs full" aria-labelledby="gH"><div class="sec-h"><h2 id="gH">À la <span>une</span></h2>${G.length?`<button class="all" type="button" data-cat="grands">Grands formats →</button>`:""}</div><div class="hs">${une}${G.map(gfCard).join("")}</div></section>`;
  $("uneH").innerHTML=h;h="";
  const vus=new Set();
  const R=SHELVES.map(c=>{const S=seuls(L.filter(o=>o!==u&&!(EV.get(u.id)||[]).includes(o)&&!isGrand(o)&&catsOf(o).includes(c)));if(!S.length)return"";
    /* un article déjà montré dans une rubrique plus haut n'est pas répété ; « Tout voir » garde la liste complète */
    const T=S.filter(o=>!vus.has(o.id)).slice(0,3);if(!T.length)return"";T.forEach(o=>vus.add(o.id));
    return{c,t:CL[c],n:S.length,h:T.map(mini).join("")}}).filter(Boolean);
  /* équipes suivies : leur actu s'ouvre en premier */
  if(MON.teams.length){const S=seuls(L.filter(o=>!isGrand(o)&&(o.equipes||[]).some(t=>MON.teams.includes(t))));
    if(S.length)R.unshift({c:"mon",t:"★ "+(MON.teams.length>1?"Mes équipes":shortT(MON.teams[0])),n:S.length,h:S.slice(0,3).map(mini).join("")})}
  h=filHTML(R);
  $("home").innerHTML=h;$("stw").innerHTML=rail();monCard();try{oaAccueil()}catch(e){console.error(e)}try{watchApercu()}catch(e){console.error(e)}
}

/* vidéos */
const STA_ACC=["brief","essentiel","blessures"];
function rail(){return sur(rail0)||""}
function rail0(){if(!$("sv").hidden)return $("stw").innerHTML;ST=buildStories();if(!ST.length)return document.body.classList.contains("boot")?$("stw").innerHTML:"";const day=dkey((J.scores||{}).date||"");
  const n=ST.reduce((a,s)=>a+s.sl.length,0);
  return `${window.catchUpBanner?catchUpBanner():""}<div class="sec-h st-h"><h2>En stories</h2></div><div class="strail" role="list" aria-label="Stories">${ST.map((s,i)=>ST.some(x=>STA_ACC.includes(x.id))&&!STA_ACC.includes(s.id)?"":`<div role="listitem"><button type="button" class="sb${SEENS.has(cleStory(s))||SEENS.has(day+s.id)?" seen":""}" data-st="${i}" aria-label="Story ${esc(s.t)}, ${s.sl.length} écran${s.sl.length>1?"s":""}"><span class="ring"><span class="in${s.ic.d?" duo":""}" style="${s.ic.s}">${s.ic.img?`<img src="${esc(vign(s.ic.img.url,250))}" loading="lazy" alt="" onerror="this.remove()">`:""}${esc(s.ic.ab||"")}</span></span>${esc(s.t)}</button></div>`).join("")}</div>`}
