/* Pick & Scroll · Lecteur d'article */
/* lecteur */
let openId=null;
/* fait confirmé ou rumeur : dit en toutes lettres avant la lecture */
function rdStatut(o){const R=[].concat(o.rumeur||[]).filter(r=>r&&r.type!="sanction");if(!R.length||!catsOf(o).includes("mercato"))return"";const off=R.filter(r=>r.degre=="officiel").length;
  return`<p class="rdst${off==R.length?" ok":""}">${off==R.length?"<b>Officiel</b> : le mouvement est annoncé.":off?"<b>Officiel et rumeurs</b> : seule une partie de cet article est confirmée.":catsOf(o).some(c=>c=="matchs"||c=="blessures")?"<b>Contient une rumeur</b> : la partie mercato est rapportée par la source, pas confirmée par une équipe.":window.radarAccord&&radarAccord(o)?"<b>Accord rapporté</b> : la presse l'annonce, les équipes ne l'ont pas encore confirmé.":"<b>Rumeur</b> : rapportée par la source, pas confirmée par une équipe."}</p>`}
/* rebonds utiles : le match, le dossier du Radar, puis deux articles sur le même sujet. Rien si rien n'existe. */
function rdPlus(o){const L=[],lg=(attr,t,s)=>`<button type="button" class="dp-ligne" ${attr}><span><b>${esc(t)}</b><small>${esc(s)}</small></span><span aria-hidden="true">›</span></button>`;
  const g=CAL&&matchDe(o,calIdx()),fk=g&&feuilleKey(g.d,g.x);if(fk)L.push(lg(`data-fm="${esc(fk)}"`,shortT(g.x.ext)+" – "+shortT(g.x.dom),"Feuille du match"));
  const j=[].concat(o.rumeur||[]).filter(r=>r&&r.type!="sanction").flatMap(r=>r.joueurs||[])[0];if(j&&catsOf(o).includes("mercato")&&!evenementDe(o))L.push(lg(`data-dossier="${esc(slugD(j))}"`,j,"Son dossier au Radar des rumeurs"));
  const s0=stNommes(o)[0]||(o.joueurs||[])[0],ev=(EV.get(o.id)||[]).concat((evenementDe(o)||{L:[]}).L);
  if(s0)seuls(items.filter(x=>x.id!=o.id&&!ev.includes(x)&&stNommes(x).includes(s0)).sort(byDate)).slice(0,2).forEach(x=>L.push(lg(`data-o="${esc(x.id)}"`,x.titre,(isGrand(x)?"Grand format":x.source||"")+" · "+dayLabel(dkey(x.date)))));
  return L.length?`<section class="rdplus"><h3>Pour aller plus loin</h3>${L.join("")}</section>`:""}
function openRd(id){const o=article(id);if(!o)return;openId=id;
  if(szProt(o.date)&&!RV.has(id)&&(szSens(o)||szCorps(o))){$("rdT").textContent=o.titre;$("rdK").textContent=(o.equipes||[]).slice(0,3).join(", ");$("rdM").textContent="";$("rdC").innerHTML=szBox(id,"","Ce texte et ses résultats sont");$("rdFav").textContent=favs.has(id)?"★ Gardé":"☆ Garder";
    const was=!$("rd").hidden;$("rd").hidden=false;document.body.style.overflow="hidden";if(!was)try{history.pushState({rd:1},"")}catch(e){}dlSet();return}
  const par=t=>String(t||"").split(/\n+/).filter(Boolean).map(x=>`<p class="t">${esc(x)}</p>`).join("");
  const eq=(o.equipes||[]).slice(0,3).join(", ");let h="",srcs=[];
  const M=media(o,"ph",""),ph=M.p;
  const fig=M.h?`<figure class="rdph" data-ph style="margin-left:0;margin-right:0">${M.h.replace(/^<span class="ph/,'<div class="ph').replace(/<\/span>$/,"</div>")}${ph&&ph.credit?`<figcaption class="credit">${credit(ph,true)}</figcaption>`:""}</figure>`:"";
  $("rdT").textContent=o.titre||"";
  {const r=remplaceePar(o);if(r)h+=`<button type="button" class="rdst rdnew${r.k=="devenue"?" ok":""}" data-o="${esc(r.n.id)}"><b>${{devenue:"Officialisé depuis",depassee:"Info dépassée",suite:"Une info plus récente existe",avant:"Publié avant cette annonce"}[r.k]}</b> · ${esc(jourC(r.n))} : ${esc(r.n.titre)} ›</button>`}
  if(isGrand(o)){const p=o.papier,secs=(p.sections||[]).filter(s=>s&&s.texte);
    $("rdK").textContent=(GENRES[o.genre]||"Grand format")+(eq?" · "+eq:"")+avantOfficiel(o);
    h+=fig+`<p class="rdlead chapo">${esc(p.chapo||o.resume)}</p>`;
    secs.forEach((s,i)=>{if(s.intertitre)h+=`<h3>${esc(s.intertitre)}</h3>`;h+=par(s.texte);
      if(i==0&&p.encadre&&Array.isArray(p.encadre.lignes))h+=`<div class="kpi"><p class="rdmeta">${esc(p.encadre.titre||"Les chiffres clés")}</p><ul>${p.encadre.lignes.filter(x=>typeof x=="string"&&x).slice(0,8).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`});
    srcs=(p.sources||[]).filter(x=>x&&okUrl(x.url));
  }else{const f=o.fiche&&typeof o.fiche=="object"?o.fiche:null;
    $("rdK").textContent=catsOf(o).map(c=>CL[c]).filter(Boolean).join(" · ")+(eq?" · "+eq:"");
    h+=(["depassee","devenue"].includes(statutDe(o))?"":rdStatut(o))+`<p class="rdlead">${esc(o.resume)}</p>`+fig;
    if(f){const ch=(f.chiffres||[]).filter(x=>typeof x=="string"&&x).slice(0,6);
      if(f.quoi)h+=`<h3>Ce qui s'est passé</h3>${par(f.quoi)}`;
      if(ch.length)h+=`<div class="kpi"><p class="rdmeta">Les chiffres clés</p><ul>${ch.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`;
      if(f.contexte)h+=`<h3>Le contexte</h3>${par(f.contexte)}`;if(f.analyse)h+=`<h3>L'analyse <small>interprétation</small></h3>${par(f.analyse)}`;if(f.suite)h+=`<h3>La suite <small>à surveiller</small></h3>${par(f.suite)}`}
    else h+=`<p class="rdmeta" style="background:var(--card2);padding:12px;border-radius:12px">La fiche complète de cette info est en préparation : l'agent la rédige à son prochain passage.</p>`;
    srcs=(f&&Array.isArray(f.sources)?f.sources:[]).filter(x=>x&&okUrl(x.url));if(!srcs.find(x=>x.url==o.url)&&okUrl(o.url))srcs.unshift({nom:o.source,url:o.url});
    for(const x of EV.get(o.id)||[])if(okUrl(x.url)&&!srcs.find(y=>y.url==x.url))srcs.push({nom:x.source,url:x.url});
    h+=evenementDe(o)?evMajeur(o):evBloc(o)}
  const ns=srcs.length;
  $("rdM").textContent=dayLabel(dkey(o.date))+" · rédigé par Claude à partir de "+(ns>1?ns+" sources":"la source citée")+(isGrand(o)?" · "+mins(o)+" min de lecture":"");
  {const J1=(o.joueurs||[]).filter(hasPlayer);if(J1.length)h+=`<p class="rdmeta">Les joueurs : photos et infos</p>${jChips(J1)}`;h+=eqChips(o.equipes)}
  h+=rdPlus(o);
  h+=`<div class="rdsrc"><p class="rdmeta">Sources</p><ul>${srcs.map(x=>`<li><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">${esc(x.nom||"Article")}</a></li>`).join("")}</ul>${!isGrand(o)?(srcLink(o.url)?`<a class="orig" href="${esc(okUrl(o.url))}" target="_blank" rel="noopener">Article d'origine (${esc(o.source)}) →</a>`:(o.source?`<p class="rdmeta">Source : ${esc(o.source)}</p>`:"")):""}</div>`;
  {const j0=sujets(o)[0],pp=j0&&portraitOf(j0);if(pp)h=`<div class="rdwho">${avatar(j0,(o.equipes||[])[0],52)}<div><b>${esc(j0)}</b><small><a href="${esc(okUrl(pp.lien))}" target="_blank" rel="noopener">${esc(pp.credit)}</a></small></div></div>`+h}
  h+=stZone("liste",{n:stNommes(o),e:o.equipes||[],strict:1})+oaZone("article",{n:stNommes(o).filter(n=>!isGrand(o)||(o.joueurs||[]).slice(0,2).includes(n)),e:(o.equipes||[]).slice(0,2),c:["mercato","matchs"].find(k=>catsOf(o).includes(k))||"",g:isGrand(o)?o.genre=="portrait"?2:1:0,d:dkey(o.date)});
  $("rdC").innerHTML=h;$("rdFav").textContent=favs.has(id)?"★ Gardé":"☆ Garder";$("rdP").style.width="0";
  const was=!$("rd").hidden;$("rd").hidden=false;$("rd").scrollTop=0;document.body.style.overflow="hidden";$("rdT").focus({preventScroll:true});if(!was)try{history.pushState({rd:1},"")}catch(e){}dlSet()}
function hideRd(){$("rd").hidden=true;openId=null;document.body.style.overflow="";dlSet()}
$("rdX").addEventListener("click",()=>{if(history.state&&history.state.rd)history.back();else hideRd()});
addEventListener("popstate",()=>{if(!$("rd").hidden)hideRd()});
$("rd").addEventListener("scroll",()=>{const r=$("rd");$("rdP").style.width=(100*r.scrollTop/Math.max(1,r.scrollHeight-r.clientHeight))+"%"});
$("rdFav").addEventListener("click",()=>{if(!openId)return;favs.has(openId)?favs.delete(openId):favs.add(openId);try{localStorage.setItem("nba:fav",JSON.stringify([...favs]))}catch(e){}gardes();$("rdFav").textContent=favs.has(openId)?"★ Gardé":"☆ Garder";if(view=="list")list();if(view=="home")home()});
function credits(){const seen=new Map();
  Object.entries(PT).forEach(([n,f])=>{if(f&&f.portrait&&okUrl(f.portrait.url))seen.set(f.portrait.lien,{n:"Portrait : "+n,p:f.portrait});if(f&&!f.aucune&&okUrl(f.url))seen.set(f.lien,{n:"En match : "+n,p:f});(f&&Array.isArray(f.autres)?f.autres:[]).forEach(x=>{if(x&&okUrl(x.url))seen.set(x.lien,{n:"En match : "+n,p:x})})});
  Object.entries(SAL).forEach(([t,x])=>{if(x&&okUrl(x.url))seen.set(x.lien,{n:"Salle : "+(x.salle||t),p:x})});
  items.forEach(o=>{if(o.photo&&okUrl(o.photo.url))seen.set(o.photo.lien,{n:o.titre,p:o.photo})});
  bank.forEach(b=>seen.set(b.lien,{n:b.alt||"Photo générique",p:b}));
  $("crC").innerHTML=`<ul class="crlist">${[...seen.values()].sort((a,b)=>a.n.localeCompare(b.n)).map(x=>`<li><span><b>${esc(x.n)}</b><br>${okUrl(x.p.lien)?`<a href="${esc(x.p.lien)}" target="_blank" rel="noopener">${esc(x.p.credit||"")}</a>`:esc(x.p.credit||"")}</span></li>`).join("")}</ul>`}
$("crO").addEventListener("click",()=>{credits();$("crd").hidden=false;$("crd").scrollTop=0;document.body.style.overflow="hidden";$("crT").focus()});
$("crX").addEventListener("click",()=>{$("crd").hidden=true;document.body.style.overflow=""});
$("mlO").addEventListener("click",()=>{$("ml").hidden=false;$("ml").scrollTop=0;document.body.style.overflow="hidden";$("mlT").focus()});
$("mlX").addEventListener("click",()=>{$("ml").hidden=true;document.body.style.overflow=""});
document.addEventListener("keydown",e=>{if(e.key!="Escape")return;if(!$("rd").hidden)$("rdX").click();else if(!$("ml").hidden)$("mlX").click();else if(!$("crd").hidden)$("crX").click();else if(!$("fmd").hidden)$("fmX").click()});
