/* Pick & Scroll · Feuille de match */
/* feuille de match, façon appli de scores : en-tête, Détails, Box score, Statistiques */
let FM=null,fmTab="d",fmSide=0,fmLd="pts";
const ini=n=>{const p=String(n||"").split(" ");return p.length>1?p[0][0]+". "+p.slice(1).join(" "):String(n||"")};
const lum=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||"");if(!m)return 0;const v=parseInt(m[1],16);return(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255};
const tcol=t=>{const c=COL[t]||["#5d6066","#8d9096"];return lum(c[0])<.13?c[1]:c[0]};
const recOf=t=>{const c=J.classement||{};const r=[...(c.est||[]),...(c.ouest||[])].find(x=>x&&x.equipe==t);return r?(+r.v||0)+"-"+(+r.d||0):""};
const absTxt=a=>a=="Did Not Play"?"N'a pas joué":a=="Did Not Dress"?"Absent":a=="Not With Team"?"Pas avec l'équipe":a;
const fmtN=x=>String(x).replace(".",",");
/* avant le match : horaire, enjeux, forme, absents, joueurs et articles, tirés des mêmes données que le reste du site */
const fmArts=(e,d)=>seuls(items.filter(o=>!isGrand(o)&&((o.equipes||[]).length>=2&&e.every(t=>o.equipes.includes(t))||d&&(o.equipes||[]).some(t=>e.includes(t))&&!catsOf(o).includes("matchs")&&dkey(o.date)>=ilya(4))).sort(byDate));
function avantMatch(k){const[d,dom]=k.split("|"),x0=CAL&&(CAL.jours[d]||[]).find(y=>y&&y.dom==dom);if(!x0||x0.sExt!=null||!["avenir","encours","reporte"].includes(etatMatch(x0)))return false;
  const e=etatMatch(x0),t=debutMatch(x0),x=Object.assign({t,h:heureFr(x0.heure),commence:e=="encours"},x0),B=bilans(),E=[x.ext,x.dom],n=[shortT(x.ext),shortT(x.dom)];FM=null;fmKey=k;$("fmT").textContent=n.join(" – ");
  /* la liste des indisponibles arrive à part : la page est redessinée une fois quand elle est là */
  anBles(()=>{if(!$("fmd").hidden&&fmKey==k&&!FM)avantMatch(k)});
  let h=`<header class="fh" style="--c0:${tcol(x.ext)};--c1:${tcol(x.dom)}"><p class="fh-k">NBA${x.note?" · "+esc(x.note):""}</p><div class="fh-g">${E.map((q,i)=>`<div class="fh-t">${ecu(q,60)}<button type="button" class="fh-n" data-team="${esc(q)}">${esc(q)}</button><small>${i?"domicile":"extérieur"}</small></div>`).join(`<div class="fh-s"><p class="fh-d">${esc(fdate(x).split(" · ")[0])}</p><p class="fh-sc fh-hr">${esc(x.h)}</p><p class="fh-st">${e=="reporte"?"Match reporté":e=="encours"?"En cours · score pas encore reçu":"Heure de Paris"}</p></div>`)}</div></header><div class="fmb">`;
  if(e!="reporte")h+=`<section class="fm-card fm-av"><h3>L'affiche</h3><div class="fm-in">${soirMatch(d,x,B,top4(B),true).h}</div></section>`;
  const F=E.map(q=>[q,monForme(q)]).filter(y=>y[1]);if(F.length)h+=`<section class="fm-card"><h3>La forme</h3><div class="fm-in">${F.map(([q,f])=>`<p class="fm-eq">${esc(shortT(q))}</p>${f}`).join("")}</div></section>`;
  if(!nsOn()&&FEUok){const off=n=>BLES&&!anPerime()&&BLES.joueurs[n],J2=E.map(q=>[q,[...anEffectif(q)].filter(y=>y.g>=5&&!off(y.n)).sort((a,b)=>b.pts-a.pts).slice(0,2)]).filter(y=>y[1].length);
    if(J2.length)h+=`<section class="fm-card"><h3>Joueurs à surveiller</h3><div class="fm-in">${J2.map(([q,L])=>L.map(y=>`<button type="button" class="dp-ligne" data-player="${esc(y.n)}"><span><b>${esc(y.n)}</b><small>${esc(shortT(q))} · ${an1(y.pts)} pts, ${an1(y.trb)} reb, ${an1(y.ast)} pd par match</small></span><span aria-hidden="true">›</span></button>`).join("")).join("")}<p class="fpn">Meilleurs marqueurs de chaque équipe cette saison, hors joueurs signalés indisponibles.</p></div></section>`}
  /* absences : liste BALLDONTLIE du jour, joueurs donnés « absent » seulement ; les annonces sourcées des clubs restent dans l'affiche */
  if(BLES&&!anPerime()){const O=E.map(q=>[q,Object.entries(BLES.joueurs).filter(([n,b])=>b&&b.etat=="absent"&&teamOfPlayer(n)==q).map(([n])=>n).sort((a,b)=>RECO.cite(b)-RECO.cite(a))]).filter(y=>y[1].length);
    if(O.length)h+=`<section class="fm-card"><h3>Absents</h3><div class="fm-in">${O.map(([q,L])=>`<p class="fm-eq">${esc(shortT(q))}</p><p class="sm-s">${L.slice(0,6).map(n=>`<button type="button" class="plien" data-player="${esc(n)}">${esc(n)}</button>`).join(", ")}${L.length>6?` et ${L.length-6} autre${L.length>7?"s":""}`:""}</p>`).join("")}<p class="fpn">Joueurs donnés absents par BALLDONTLIE, liste du ${esc(anJour(BLES.maj))}. Une décision peut encore changer avant le match.</p></div></section>`}
  const A=fmArts(E,true).slice(0,4);if(A.length)h+=`<section class="fm-card"><h3>À lire avant le match</h3><div class="fm-in">${A.map(o=>mini(o)).join("")}</div></section>`;
  $("fmC").innerHTML=h+"</div>";sur(()=>centre(k,"avant"));$("fmd").hidden=false;$("fmd").scrollTop=0;document.body.style.overflow="hidden";$("fmT").focus();setTimeout(dlSet);return true}
async function openFm(k){if(window.liveOuvre&&liveOuvre(k))return;fmKey=k;setTimeout(dlSet);if(!FEU[k]){FM=null;$("fmT").textContent="Feuille de match";$("fmC").innerHTML='<p class="empty"><b>Chargement de la feuille de match…</b></p>';$("fmd").hidden=false;document.body.style.overflow="hidden";await ensureFeu(true)}
  if(!FEU[k]&&CAL){const [d0,h0]=k.split("|"),x=((CAL.jours||{})[d0]||[]).find(y=>y&&y.dom==h0);if(x&&x.quarts&&x.sExt!=null)FEU[k]={date:d0,ext:x.ext,dom:x.dom,sExt:x.sExt,sDom:x.sDom,note:x.note||"",prolongation:x.prolongation||"",quarts:x.quarts,source:x.sourceScore||"",partiel:true,equipes:[{equipe:x.ext,joueurs:[],total:{}},{equipe:x.dom,joueurs:[],total:{}}]}}
  if(!FEU[k]&&avantMatch(k))return;
  const m=FEU[k];if(!m){$("fmC").innerHTML='<p class="empty"><b>Feuille pas encore disponible</b>Elle arrive après la mise à jour des stats.</p>';$("fmd").hidden=false;document.body.style.overflow="hidden";return}FM=m;fmTab="d";fmSide=0;fmLd="pts";renderFm();
  $("fmd").hidden=false;$("fmd").scrollTop=0;document.body.style.overflow="hidden";$("fmT").focus()}
function renderFm(){const m=FM;if(!m)return;
  const E=m.equipes||[],ext=E.find(e=>e.equipe==m.ext)||E[0],dom=E.find(e=>e.equipe==m.dom)||E[1];if(!ext||!dom)return;
  const T=[ext,dom],S=[m.sExt,m.sDom],w=m.sExt>m.sDom?0:1,c0=tcol(m.ext),c1=tcol(m.dom);
  const ot=m.prolongation?" · "+(/^\d/.test(m.prolongation)?m.prolongation.replace(/OT$/," prolongations"):"prolongation"):"";
  /* période protégée : la feuille montre tout le match, elle ne s'ouvre qu'après un choix explicite */
  if(szProt(m.date)&&!RV.has(fmKey)){$("fmT").textContent=shortT(m.ext)+" – "+shortT(m.dom);$("fmC").innerHTML=szBox(fmKey,"","Les statistiques du match");sur(()=>centre(fmKey,"masque"));return}
  $("fmT").textContent=shortT(m.ext)+" – "+shortT(m.dom)+", "+S[0]+" à "+S[1];
  const side=(e,i)=>{const c=COL[e.equipe]||["#3a3b40","#8d9096"],r=recOf(e.equipe);
    return `<div class="fh-t ${i==w?"w":"l"}">${COL[e.equipe]?ecu(e.equipe,60):`<span class="fh-b" style="--t1:${c[0]};--t2:${c[1]}" aria-hidden="true">${esc(AB[e.equipe]||e.code||"")}</span>`}<button type="button" class="fh-n" data-team="${esc(e.equipe)}">${esc(e.equipe)}</button><small>${r?esc(r)+" · ":""}${i?"domicile":"extérieur"}</small></div>`};
  let h=`<header class="fh" style="--c0:${c0};--c1:${c1}"><p class="fh-k">NBA${m.note?" · "+esc(m.note):""}</p><div class="fh-g">${side(ext,0)}<div class="fh-s"><p class="fh-d">${esc(nightLabel(m.date))}</p><p class="fh-sc" aria-hidden="true"><span class="${w==0?"w":""}">${esc(S[0])}</span><i>-</i><span class="${w==1?"w":""}">${esc(S[1])}</span></p><p class="fh-st">Fin du match${esc(ot)}</p></div>${side(dom,1)}</div></header>`;
  {const vi=videoFor(m);if(vi>=0)h+=`<div class="fm-vid"><button class="pl" type="button" data-v="${vi}"><i>▶</i>Voir le résumé vidéo</button><small>${esc(vids[vi].chaine||"")}</small></div>`}
  h+=`<div class="fm-tabs" role="tablist" aria-label="Feuille de match">${[["d","Détails"],["b","Box score"],["s","Stats"]].map(([k,l])=>`<button type="button" role="tab" data-fmt="${k}" aria-selected="${fmTab==k}">${l}</button>`).join("")}</div><div class="fmb">`;
  if(fmTab=="d"){
    const Q=m.quarts&&Array.isArray(m.quarts.periodes)&&m.quarts.equipes?m.quarts:null,R=Q?T.map(e=>Q.equipes[e.equipe]||[]):null;
    if(Q&&R[0].length&&R[1].length)h+=`<section class="fm-card"><h3>Score</h3><div class="fmwrap" style="margin:0;padding:0"><table class="qt"><thead><tr><th></th>${Q.periodes.map(p=>`<th>${esc(p)}</th>`).join("")}<th class="tt">Score</th></tr></thead><tbody>${T.map((e,i)=>`<tr class="${i==w?"w":""}"><th>${esc(shortT(e.equipe))}</th>${Q.periodes.map((p,j)=>{const a=R[i][j],b=R[1-i][j];return `<td class="${a!=null&&b!=null&&a>b?"hi":""}">${a??""}</td>`}).join("")}<td class="tt">${esc(S[i])}</td></tr>`).join("")}</tbody></table></div></section>`;
    const top=(e,k)=>(e.joueurs||[]).filter(j=>!j.absent&&j[k]!=null).sort((a,b)=>b[k]-a[k]||(b.pts||0)-(a.pts||0))[0];
    h+=`<section class="fm-card"><h3>Leaders du match</h3><div class="seg" role="tablist" aria-label="Catégorie">${[["pts","Points"],["trb","Rebonds"],["ast","Passes"]].map(([k,l])=>`<button type="button" role="tab" data-fml="${k}" aria-selected="${fmLd==k}">${l}</button>`).join("")}</div><div class="ldm">${T.map(e=>{const p=top(e,fmLd);return p?`<div class="ldp">${avatar(p.joueur,e.equipe,64)}<b><button type="button" class="plien" data-player="${esc(p.joueur)}">${esc(ini(p.joueur))}</button></b><small>${esc(shortT(e.equipe))}</small><span class="v">${esc(p[fmLd])}</span><small>${esc(p.pts??"–")} pts · ${esc(p.trb??"–")} reb · ${esc(p.ast??"–")} pd · ${esc(p.mp||"")} min</small></div>`:`<div class="ldp"></div>`}).join("")}</div></section>`;
    const vi=videoFor(m);if(vi>=0){const v=vids[vi];h+=`<section class="fm-card"><h3>Le résumé</h3><div class="fmv vc"><button class="vplay" type="button" data-vp="${vi}" aria-label="Lire la vidéo : ${vt(v)}" ${vth(v)}></button><small>${esc(v.chaine||"")} · <a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener">ouvrir sur YouTube</a></small></div></section>`}
    else{const x={ext:m.ext,dom:m.dom},v=ARC?recapOf(m.date,x,avecDirect()):null;if(!ARC)loadARC().then(()=>{if(FM===m&&fmTab=="d"&&!$("fmd").hidden&&ARC&&recapOf(m.date,x,avecDirect()))renderFm()});
      if(v&&(v.lecture!==true||VBAD[v.youtubeId]))h+=`<section class="fm-card"><h3>Le résumé</h3><div class="fmv vc">${sourceVideo(v)}</div></section>`;
      else if(v&&v.lecture===true)h+=`<section class="fm-card"><h3>Le résumé</h3><div class="fmv vc"><button class="vplay" type="button" data-rpe="${esc(v.youtubeId)}" data-t="Résumé ${esc(shortT(m.ext))} – ${esc(shortT(m.dom))}" aria-label="Lire le résumé vidéo" ${vth(v)}></button>${sourceVideo(v)}</div></section>`}
    if(!h.includes("<h3>Le résumé</h3>"))h+=stZone("liste",{k:m.date+"|"+m.dom,max:1});
    {const A=items.filter(o=>{const g=matchDe(o,calIdx());return g&&g.d==m.date&&g.x.dom==m.dom}).sort(byDate).slice(0,4);if(A.length)h+=`<section class="fm-card"><h3>Le match en articles</h3><div class="fm-in">${A.map(o=>mini(o)).join("")}</div></section>`}
  }else if(fmTab=="b"){
    const e=T[fmSide],J2=e.joueurs||[],tit=J2.filter(j=>j.titulaire&&!j.absent),ban=J2.filter(j=>!j.titulaire&&!j.absent),abs=J2.filter(j=>j.absent);
    const cols=[["mp","Min"],["pts","Pts"],["trb","Reb"],["ast","Pd"],["stl","Int"],["blk","Ct"],["fg","Tirs"],["fg3","3 pts"],["ft","LF"],["tov","BP"],["pf","F"],["plus_minus","+/-"]];
    const sh=k=>k=="fg"||k=="fg3"||k=="ft";
    const val=(j,k)=>sh(k)?(j[k]==null||j[k+"a"]==null?"":j[k]+"/"+j[k+"a"]):(j[k]??"");
    const sum=(L,k)=>L.reduce((s,j)=>s+(+j[k]||0),0);
    const block=(t,tt,L)=>L.length?`<section class="fm-card bs"><h3>${t}</h3><div class="fmwrap"><table class="bst"><thead><tr><th scope="col">Joueur</th>${cols.map(c=>`<th scope="col">${c[1]}</th>`).join("")}</tr></thead><tbody>${L.map(j=>`<tr><td><button type="button" class="pn plien" data-player="${esc(j.joueur)}">${avatar(j.joueur,e.equipe,34)}<span>${esc(ini(j.joueur))}</span></button></td>${cols.map(([k])=>`<td class="${k=="pts"?"pts":""}">${esc(val(j,k))}</td>`).join("")}</tr>`).join("")}<tr class="tot"><td>${tt}</td>${cols.map(([k])=>`<td>${k=="mp"||k=="plus_minus"?"":sh(k)?sum(L,k)+"/"+sum(L,k+"a"):sum(L,k)}</td>`).join("")}</tr></tbody></table></div></section>`:"";
    h+=`<div class="seg seg2" role="tablist" aria-label="Équipe">${T.map((x,i)=>`<button type="button" role="tab" data-fms="${i}" aria-selected="${fmSide==i}" style="--t1:${tcol(x.equipe)}">${esc(shortT(x.equipe))}</button>`).join("")}</div>`;
    h+=(tit.length?block("Titulaires","Total titulaires",tit)+block("Banc","Total banc",ban):block("Joueurs","Total équipe",ban));
    if(!tit.length&&!ban.length)h+=`<p class="empty"><b>Box score pas encore disponible</b>Il arrive avec la prochaine mise à jour des stats.</p>`;
    if(abs.length)h+=`<section class="fm-card"><h3>Absents</h3><ul class="abs">${abs.map(j=>`<li>${avatar(j.joueur,e.equipe,28)}<span>${esc(j.joueur)}</span><small>${esc(absTxt(j.absent))}</small></li>`).join("")}</ul></section>`;
    h+=`<p class="fmsrc">Min = minutes, Pd = passes décisives, Int = interceptions, Ct = contres, LF = lancers francs, BP = balles perdues, F = fautes. Fais glisser le tableau pour voir toutes les colonnes.</p>`;
  }else{
    const pc=(a,b)=>a!=null&&b?Math.round(a/b*1000)/10:null;
    const L=[["Tirs",t=>pc(t.fg,t.fga),"%",t=>t.fg+"/"+t.fga],["3 points",t=>pc(t.fg3,t.fg3a),"%",t=>t.fg3+"/"+t.fg3a],["Lancers francs",t=>pc(t.ft,t.fta),"%",t=>t.ft+"/"+t.fta],["Rebonds",t=>t.trb],["Passes décisives",t=>t.ast],["Interceptions",t=>t.stl],["Contres",t=>t.blk],["Balles perdues",t=>t.tov,"",null,1]];
    if(m.partiel)h+=`<p class="empty"><b>Statistiques pas encore disponibles</b>Elles arrivent avec la prochaine mise à jour des stats.</p>`;else h+=`<section class="fm-card"><h3>Statistiques d'équipe</h3><div class="cmp-h"><span><i style="background:${c0}"></i>${esc(shortT(m.ext))}</span><span>${esc(shortT(m.dom))}<i style="background:${c1}"></i></span></div>${L.map(([l,f,u,d,low])=>{const A=ext.total||{},B=dom.total||{},a=f(A),b=f(B);if(a==null||b==null||isNaN(a)||isNaN(b))return"";const s=(+a)+(+b)||1,best=a==b?-1:(low?a<b:a>b)?0:1;
      return `<div class="cmp"><div class="cmp-v"><b class="${best==0?"w":""}">${fmtN(a)}${u||""}${d?`<small>${esc(d(A))}</small>`:""}</b><span>${l}</span><b class="${best==1?"w":""}">${fmtN(b)}${u||""}${d?`<small>${esc(d(B))}</small>`:""}</b></div><div class="cmp-b" aria-hidden="true"><i style="flex:${a/s};background:${c0}"></i><i style="flex:${b/s};background:${c1}"></i></div></div>`}).join("")}</section>`;
  }
  h+=`<p class="fmsrc">Source : <a href="${esc(okUrl(m.lien)||"https://www.balldontlie.io/")}" target="_blank" rel="noopener">${esc(m.source||(CAL&&CAL.source)||"BALLDONTLIE")}</a>. Données factuelles reprises telles quelles, sans traitement par une IA. Bilan : victoires-défaites à ce jour.</p></div>`;
  $("fmC").innerHTML=h;sur(()=>centre(fmKey,"apres"))}
$("fmC").addEventListener("click",e=>{const b=e.target.closest("[data-fmt],[data-fml],[data-fms]");if(!b)return;
  if(b.dataset.fmt){fmTab=b.dataset.fmt;renderFm();const t=$("fmC").querySelector(".fm-tabs");if(t&&$("fmd").scrollTop>t.offsetTop)$("fmd").scrollTop=t.offsetTop}
  else if(b.dataset.fml){fmLd=b.dataset.fml;renderFm()}
  else{fmSide=+b.dataset.fms;renderFm()}
  const n=$("fmC").querySelector(`[data-fmt="${fmTab}"]`);if(b.dataset.fmt&&n)n.focus()});
$("fmX").addEventListener("click",()=>{$("fmd").hidden=true;document.body.style.overflow="";dlSet()});
