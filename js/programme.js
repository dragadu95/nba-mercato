/* Pick & Scroll · Programme du soir */
/* ---- Programme du soir : prochains matchs, heure de Paris, raisons tirées des faits (aucun pronostic) ---- */
/* joueurs français : référentiel daily/francais.json (nationalité sportive, Wikidata), relu à chaque ouverture ; cette copie ne sert que s'il est injoignable */
let FRA=["Victor Wembanyama","Zaccharie Risacher","Alexandre Sarr","Bilal Coulibaly","Joan Beringer","Maxime Raynaud","Noah Penda","Rudy Gobert","Nolan Traoré","Tidjane Salaün","Moussa Diabaté","Ousmane Dieng","Pacôme Dadiet","Noa Essengue","Mohamed Diawara","Rayan Rupert","Sidy Cissoko"];
async function loadFRA(){try{const j=await fetch("daily/francais.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null);if(j&&Array.isArray(j.joueurs)&&j.joueurs.length>=8)FRA=j.joueurs.filter(x=>typeof x=="string")}catch(e){}}
/* la prochaine soirée : la première date du calendrier avec un match pas encore joué et commencé depuis moins de 2 h 30 */
function soiree(){if(!CAL)return null;const now=Date.parse(new Date().toLocaleString("sv-SE",{timeZone:"Europe/Paris"}).replace(" ","T")+"Z");
  for(const d of Object.keys(CAL.jours).sort()){const L=[];for(const x of CAL.jours[d]){if(x.sExt!=null)continue;const h=String(x.heure||"").replace("h",":"),t=Date.parse(x.dateParis+"T"+h.padStart(5,"0")+":00Z");
      if(t>now-9e6&&t<now+2*864e5)L.push(Object.assign({t,h:h.replace(":","h"),commence:t<=now&&now-t<126e5},x))}
    if(L.length)return{d,L:L.sort((a,b)=>a.t-b.t)}}
  return null}
/* bilans et séries : en Safe Zone, seulement les soirées hors protection (jamais un résultat masqué) et aucune série */
function bilans(){const B={},cup={};Object.values(CAL.jours).forEach(L=>L.forEach(x=>{if(x.note=="NBA Cup"&&String(x.dateParis).slice(5,7)=="12")cup[x.dateParis]=(cup[x.dateParis]||0)+1}));
  for(const d of Object.keys(CAL.jours).sort()){if(szProt(d))continue;for(const x of CAL.jours[d]){if(x.sExt==null||x.sDom==null||x.note=="NBA Cup"&&cup[x.dateParis]==1)continue;
      for(const[t,g]of[[x.ext,+x.sExt>+x.sDom],[x.dom,+x.sDom>+x.sExt]]){const b=B[t]=B[t]||{v:0,d:0,s:0};g?(b.v++,b.s++):(b.d++,b.s=0)}}}
  return B}
function top4(B){const C=J.classement||{},T=new Set();for(const c of["est","ouest"]){const L=(C[c]||[]).map(e=>e.equipe);
    /* en Safe Zone, le rang est recalculé sur les bilans d'avant les soirées masquées */
    const R=nsOn()?L.filter(t=>B[t]).sort((a,b)=>B[b].v/(B[b].v+B[b].d)-B[a].v/(B[a].v+B[a].d)):L;R.slice(0,4).forEach(t=>T.add(t+"|"+c))}
  return t=>["est","ouest"].some(c=>T.has(t+"|"+c))}
function absences(d,x){return(Array.isArray(J.absences)?J.absences:[]).filter(a=>a&&a.joueur&&dkey(a.date_match)==d&&(a.equipe==x.ext||a.equipe==x.dom)&&/^https:\/\//.test(a.url||""))}
function francais(x,abs){const hors=new Set(abs.map(q=>nomCle(canon(q.joueur))));return[...new Set(FRA.map(canon))].filter(n=>{const t=EFF[nrm(n)];return!hors.has(nomCle(n))&&(t==x.ext||t==x.dom)})}
function soirMatch(d,x,B,haut,enFeuille){const abs=absences(d,x),fr=francais(x,abs),sante=[...new Set(items.filter(o=>catsOf(o).includes("blessures")).flatMap(o=>o.joueurs||[]).map(canon))].filter(n=>[x.ext,x.dom].includes(teamOfPlayer(n))&&!abs.some(q=>nrm(q.joueur)==nrm(n))&&santeDe(n)).slice(0,3),R=[],a=B[x.ext],b=B[x.dom],tv=(J.diffuseurs||{})[d+"|"+x.dom]||"";
  const eqFav=[x.ext,x.dom].find(t=>MON.teams.includes(t)),jFav=MON.players.find(n=>[x.ext,x.dom].includes(teamOfPlayer(n))&&!abs.some(q=>nrm(q.joueur)==nrm(n)));
  if(a&&b&&a.v+a.d>=8&&b.v+b.d>=8&&haut(x.ext)&&haut(x.dom))R.push("Deux équipes du top 4 de leur conférence");
  /* enjeu au classement : même conférence et au plus une victoire et demie d'écart, calculé sur les bilans connus */
  if(a&&b&&a.v+a.d>=8&&b.v+b.d>=8){const C=J.classement||{},c=["est","ouest"].find(k=>[x.ext,x.dom].every(t=>(C[k]||[]).some(e=>e.equipe==t))),g=Math.abs((a.v-a.d)-(b.v-b.d))/2;
    if(c&&g<=1.5)R.push(g?`${g==.5?"Une demi-victoire":g==1?"Une victoire":"Une victoire et demie"} d'écart entre les deux au classement de l'${c=="est"?"Est":"Ouest"}`:`À égalité au classement de l'${c=="est"?"Est":"Ouest"}`)}
  if(!nsOn()&&a&&b&&a.s>=3&&b.s>=3)R.push("Deux équipes en forme : "+a.s+" et "+b.s+" victoires de suite");
  else if(!nsOn())for(const[t,q]of[[x.ext,a],[x.dom,b]])if(q&&q.s>=5){R.push(shortT(t)+" : "+q.s+" victoires de suite");break}
  if(fr.length)R.push((fr.length>1?"Français dans les effectifs : ":"Français dans l'effectif : ")+fr.join(", "));
  const bil=a&&b?shortT(x.ext)+" "+a.v+"-"+a.d+" · "+shortT(x.dom)+" "+b.v+"-"+b.d:"";
  return{x,R,fav:eqFav||jFav?1:0,poids:R.length,t:x.t,h:`<article class="sm${eqFav||jFav?" fav":""}"${fr.length?" data-fr":""}><div class="sm-k"><span>${eqFav?"<b>★ TON ÉQUIPE</b>":jFav?"<b>★ TON JOUEUR</b>":x.commence?"EN COURS":""}</span><span>${tv?esc(tv):"Diffuseur non confirmé"}</span></div>
    <div class="sm-m"><time>${esc(x.h)}</time><span><button type="button" data-team="${esc(x.ext)}">${esc(shortT(x.ext))}</button> – <button type="button" data-team="${esc(x.dom)}">${esc(shortT(x.dom))}</button></span></div>
    ${x.commence&&window.liveOuvre&&enDirect(d+"|"+x.dom)?`<button type="button" class="lv-go" data-fm="${esc(d+"|"+x.dom)}"><i aria-hidden="true"></i>Suivre en direct</button>`:enFeuille?"":`<button type="button" class="sm-av" data-fm="${esc(d+"|"+x.dom)}">Avant-match ›</button>`}
    ${R.length?`<p>${esc(R.join(". "))}.</p>`:""}${bil?`<p class="sm-s">${nsOn()?"Bilans avant les soirées masquées : ":"Bilans : "}${esc(bil)}</p>`:""}
    ${abs.length?`<p class="sm-s">Absents annoncés : ${abs.map(q=>`${esc(q.joueur)} (<a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.source||"source")}</a>)`).join(", ")}</p>`:""}${sante.length?`<p class="sm-s">Infos santé récentes : ${sante.map(n=>`<button type="button" class="plien" data-player="${esc(n)}">${esc(n)}</button>`).join(", ")}</p>`:""}</article>`}}
/* accueil : My Catch Up reste en haut à toute heure. L'onglet des matchs suit l'heure : « La nuit » le matin ou pendant un direct, « Ce soir » ensuite ; un choix fait à la main est gardé. */
let MXC="";
function ordreAccueil(){const m=$("mx");if(!m)return;const s=$("soir"),h=+new Date().toLocaleString("en-GB",{timeZone:"Europe/Paris",hour:"2-digit",hour12:false}),vif=$("direct")&&!$("direct").hidden&&$("direct").classList.contains("vif");
  $("mxS").hidden=!s||s.hidden;const on=$("mxS").hidden?"nuit":MXC||(vif||h>=5&&h<13?"nuit":"soir");if(m.dataset.on!=on)m.dataset.on=on;
  for(const b of[$("mxN"),$("mxS")])b.setAttribute("aria-selected",b.dataset.mx==on)}
function soir(){const el=$("soir");if(!el)return;
  if(!CAL){el.hidden=!CALKO;if(CALKO)el.innerHTML='<div class="wrap"><div class="sec-h"><h2 id="soirH">Au programme</h2></div><p class="fpn" role="status">Programme momentanément indisponible.</p></div>';return}
  const S=soiree();if(!S){el.hidden=true;el.innerHTML="";ordreAccueil();return}
  const B=bilans(),haut=top4(B),M=S.L.map(x=>soirMatch(S.d,x,B,haut)).sort((a,b)=>b.fav-a.fav||b.poids-a.poids||a.t-b.t),V=M.slice().sort((a,b)=>b.fav-a.fav||a.t-b.t);
  el.hidden=false;el.innerHTML=`<div class="wrap"><div class="sec-h"><h2 id="soirH">Au <span>programme</span></h2><small>${esc(nightLabel(S.d))} · heure de Paris</small></div><div class="hs" tabindex="0" aria-label="Les ${V.length} matchs, à faire défiler">${V.map(m=>m.h).join("")}</div></div>`;ordreAccueil()}
