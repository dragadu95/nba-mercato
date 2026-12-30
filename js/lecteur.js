/* Pick & Scroll · Lecteur d'article */
/* lecteur */
let openId=null;
function openRd(id){const o=article(id);if(!o)return;openId=id;
  if(szProt(o.date)&&!RV.has(id)&&(szSens(o)||szCorps(o))){$("rdT").textContent=o.titre;$("rdK").textContent=(o.equipes||[]).slice(0,3).join(", ");$("rdM").textContent="";$("rdC").innerHTML=szBox(id,"","Ce texte et ses résultats sont");$("rdFav").textContent=favs.has(id)?"★ Gardé":"☆ Garder";
    const was=!$("rd").hidden;$("rd").hidden=false;document.body.style.overflow="hidden";if(!was)try{history.pushState({rd:1},"")}catch(e){}dlSet();return}
  const par=t=>String(t||"").split(/\n+/).filter(Boolean).map(x=>`<p class="t">${esc(x)}</p>`).join("");
  const eq=(o.equipes||[]).slice(0,3).join(", ");let h="",srcs=[];
  const M=media(o,"ph",""),ph=M.p;
  const fig=M.h?`<figure class="rdph" data-ph style="margin-left:0;margin-right:0">${M.h.replace(/^<span class="ph/,'<div class="ph').replace(/<\/span>$/,"</div>")}${ph&&ph.credit?`<figcaption class="credit">${credit(ph,true)}</figcaption>`:""}</figure>`:"";
  $("rdT").textContent=o.titre||"";
  if(isGrand(o)){const p=o.papier,secs=(p.sections||[]).filter(s=>s&&s.texte);
    $("rdK").textContent=(GENRES[o.genre]||"Grand format")+(eq?" · "+eq:"");
    h+=fig+`<p class="rdlead chapo">${esc(p.chapo||o.resume)}</p>`;
    secs.forEach((s,i)=>{if(s.intertitre)h+=`<h3>${esc(s.intertitre)}</h3>`;h+=par(s.texte);
      if(i==0&&p.encadre&&Array.isArray(p.encadre.lignes))h+=`<div class="kpi"><p class="rdmeta">${esc(p.encadre.titre||"Les chiffres clés")}</p><ul>${p.encadre.lignes.filter(x=>typeof x=="string"&&x).slice(0,8).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`});
    srcs=(p.sources||[]).filter(x=>x&&okUrl(x.url));
  }else{const f=o.fiche&&typeof o.fiche=="object"?o.fiche:null;
    $("rdK").textContent=catsOf(o).map(c=>CL[c]).filter(Boolean).join(" · ")+(eq?" · "+eq:"");
    h=`<p class="rdlead">${esc(o.resume)}</p>`+fig;
    if(f){const ch=(f.chiffres||[]).filter(x=>typeof x=="string"&&x).slice(0,6);
      if(f.quoi)h+=`<h3>Ce qui s'est passé</h3>${par(f.quoi)}`;
      if(ch.length)h+=`<div class="kpi"><p class="rdmeta">Les chiffres clés</p><ul>${ch.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`;
      if(f.contexte)h+=`<h3>Le contexte</h3>${par(f.contexte)}`;if(f.analyse)h+=`<h3>L'analyse</h3>${par(f.analyse)}`;if(f.suite)h+=`<h3>La suite</h3>${par(f.suite)}`}
    else h+=`<p class="rdmeta" style="background:var(--card2);padding:12px;border-radius:12px">La fiche complète de cette info est en préparation : l'agent la rédige à son prochain passage.</p>`;
    srcs=(f&&Array.isArray(f.sources)?f.sources:[]).filter(x=>x&&okUrl(x.url));if(!srcs.find(x=>x.url==o.url)&&okUrl(o.url))srcs.unshift({nom:o.source,url:o.url});
    for(const x of EV.get(o.id)||[])if(okUrl(x.url)&&!srcs.find(y=>y.url==x.url))srcs.push({nom:x.source,url:x.url});
    h+=evBloc(o)}
  const ns=srcs.length;
  $("rdM").textContent=dayLabel(dkey(o.date))+" · rédigé par Claude à partir de "+(ns>1?ns+" sources":"la source citée")+(isGrand(o)?" · "+mins(o)+" min de lecture":"");
  {const J1=(o.joueurs||[]).filter(hasPlayer);if(J1.length)h+=`<p class="rdmeta">Les joueurs : photos et infos</p>${jChips(J1)}`;h+=eqChips(o.equipes)}
  h+=`<div class="rdsrc"><p class="rdmeta">Sources</p><ul>${srcs.map(x=>`<li><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">${esc(x.nom||"Article")}</a></li>`).join("")}</ul>${!isGrand(o)?(srcLink(o.url)?`<a class="orig" href="${esc(okUrl(o.url))}" target="_blank" rel="noopener">Article d'origine (${esc(o.source)}) →</a>`:(o.source?`<p class="rdmeta">Source : ${esc(o.source)}</p>`:"")):""}</div>`;
  {const j0=sujets(o)[0],pp=j0&&portraitOf(j0);if(pp)h=`<div class="rdwho">${avatar(j0,(o.equipes||[])[0],52)}<div><b>${esc(j0)}</b><small><a href="${esc(okUrl(pp.lien))}" target="_blank" rel="noopener">${esc(pp.credit)}</a></small></div></div>`+h}
  h+=stZone("liste",{n:o.joueurs||[],e:o.equipes||[],strict:1});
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
