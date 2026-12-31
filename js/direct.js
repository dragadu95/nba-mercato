/* Pick & Scroll · Scores en direct */
/* Scores en direct : seulement sur GitHub Pages, via le relais (voir relais/LISEZMOI.md). RELAIS vide = rien. */
(function(){
  const RELAIS="https://nba-mercato-direct.dragadu95.workers.dev/";
  if(!RELAIS||!/(\.github\.io|pickandscroll\.fr)$/.test(location.hostname))return;
  const bloc=document.getElementById("direct");let minuteur,enCours=false,enMatch=false,vifs="";
  const quart=m=>m.fini?"Terminé":/half/i.test(m.temps||m.statut)?"Mi-temps":(m.periode>4?"Prolongation":m.periode+(m.periode==1?"er":"e")+" quart-temps")+(m.temps&&!/final/i.test(m.temps)?" · "+m.temps.replace(/^Q\d\s*/i,""):"");
  const dejaPublie=m=>{const c=CAL&&(CAL.jours[m.date]||[]).find(x=>x.dom==m.dom&&x.ext==m.ext);return !!(c&&c.sExt!=null&&c.sDom!=null)};
  function afficher(d){
    const retard=lvVieux(d&&d.maj);
    const L=(d&&Array.isArray(d.matchs)?d.matchs:[]).filter(m=>m&&m.dom&&m.ext&&(!m.fini||!dejaPublie(m)&&!nuitTenue(m.date))).sort((a,b)=>a.fini-b.fini);
    DIRECT=Array.isArray(d&&d.matchs)?d.matchs.filter(m=>m&&m.date&&m.dom&&m.ext&&Number.isFinite(+m.sExt)&&Number.isFinite(+m.sDom)):[];
    const nv=(Array.isArray(d&&d.videos)?d.videos:[]).filter(v=>v&&/^[A-Za-z0-9_-]{11}$/.test(String(v.youtubeId||""))&&Array.isArray(v.equipes));
    const neuf=nv.map(v=>v.youtubeId).join()!=DIRV.map(v=>v.youtubeId).join();DIRV=nv;if(neuf&&view=="videos")vlist();
    if(items.length&&promouvoir()){apply(J,true);return afficher(d)}
    bloc.hidden=!L.length;{const v=L.some(m=>!m.fini);if(bloc.classList.contains("vif")!=v){bloc.classList.toggle("vif",v);sur(ordreAccueil)}}bloc.lastChild.textContent=L.some(m=>!m.fini)?(retard?"Scores en retard":"En direct"):"Terminé";
    document.getElementById("dG").innerHTML=L.map(m=>`<article class="game cl${m.fini||retard?"":" live"}" data-k="${esc(m.date+"|"+m.dom)}" data-fm="${esc(m.date+"|"+m.dom)}" role="button" tabindex="0" aria-label="${m.fini?"Feuille":"Direct"} : ${esc(shortT(m.ext))} – ${esc(shortT(m.dom))}"><p class="st"><span>${esc(quart(m))}</span><span>${m.fini?"":retard?"En retard":"● En cours"}</span></p>${trow(m.ext,+m.sExt,m.fini&&+m.sExt>+m.sDom,m.fini)}${trow(m.dom,+m.sDom,m.fini&&+m.sDom>+m.sExt,m.fini)}</article>`).join("");
    document.getElementById("dM").hidden=!L.length;document.getElementById("dM").textContent=L.length?"Scores BALLDONTLIE (non officiels) · "+new Date(d.maj).toLocaleTimeString("fr-FR",{timeZone:"Europe/Paris",hour:"2-digit",minute:"2-digit"})+" Paris":"";
    dedoublonner();document.getElementById("nrow").scrollLeft=0;
    /* lien direct vers un match ouvert avant l'arrivée des scores : on bascule sur le direct */
    if(!$("fmd").hidden&&fmKey&&!FM&&window.liveOuvre&&!LV&&enDirect(fmKey))openFm(fmKey);
    /* programme et calendrier : redessinés seulement quand la liste des matchs en direct change */
    const cles=L.map(m=>m.date+"|"+m.dom).join();if(cles!=vifs){vifs=cles;try{soir()}catch(e){}if(view=="stats")try{renderCal()}catch(e){}}
    return L.some(m=>!m.fini);
  }
  async function tour(){
    clearTimeout(minuteur);if(document.hidden||enCours)return;enCours=true;let vif=false;
    try{const r=await fetch(RELAIS,{cache:"no-store"});if(!r.ok)throw 0;vif=enMatch=afficher(await r.json())}catch(e){vif=enMatch; /* panne en plein match : on réessaie vite */bloc.hidden=true;document.getElementById("dG").innerHTML="";document.getElementById("dM").hidden=true}
    enCours=false;minuteur=setTimeout(tour,vif?30000:180000); /* 30 s pendant un match, 3 min sinon */
  }
  document.addEventListener("visibilitychange",tour);tour();
})();
