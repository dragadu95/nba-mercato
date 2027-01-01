/* Pick & Scroll · Mon NBA */
/* Mon NBA : tout est stocké sur l'appareil (clé nba:mon), aucun compte */
function monGames(){const out={next:[],last:[],since:0,manques:[]},sk=new Set();if(!CAL)return out;const days=Object.keys(CAL.jours).sort(),pd=PG.refParis().slice(0,10);
  MON.teams.forEach(t=>{let nx=null,lt=null;for(const d of days)for(const x of CAL.jours[d]){if(x.ext!=t&&x.dom!=t)continue;x.d=d;if(x.sExt==null){if(!nx&&aSuivre(x))nx=x}else if(!enCoulisses(d)){lt=x;const kk=x.dateParis+x.ext+x.dom;if(pd&&x.dateParis>pd&&!sk.has(kk)){sk.add(kk);out.since++;out.manques.push(x)}}}
    if(nx)out.next.push([t,nx]);if(lt)out.last.push([t,lt])});
  if(pd)MON.players.map(teamOfPlayer).forEach(t=>{if(!t)return;for(const d of days)for(const x of CAL.jours[d])if((x.ext==t||x.dom==t)&&x.sExt!=null&&x.dateParis>pd&&!enCoulisses(d)){x.d=d;const kk=x.dateParis+x.ext+x.dom;if(!sk.has(kk)){sk.add(kk);out.since++;out.manques.push(x)}}});return out}
function monStories(){return szRaw(monStories0)}
function monStories0(){const S=[],G=monGames(),sp=o=>SPN.test((o.titre||"")+" "+(o.resume||""));
  MON.teams.forEach(t=>{const sl=[],nx=G.next.find(x=>x[0]==t),lt=G.last.find(x=>x[0]==t);
    if(nx){const x=nx[1];sl.push({c:colOf([t]),k:shortT(t),sp:false,h:`<p class="k">${esc(shortT(t))} · ${etatMatch(x)=="encours"?"En cours":"Prochain match"}</p><h2>${x.ext==t?"À "+esc(shortT(x.dom)):"Contre "+esc(shortT(x.ext))}</h2><p class="rs">${esc(fdate(x))}</p>`})}
    if(lt){const x=lt[1],we=x.sExt>x.sDom;sl.push({c:colOf([t]),k:shortT(t),sp:true,rk:cleMatch(x.d,x.dom),tm:[x.ext,x.dom],h:`<p class="k">${esc(shortT(t))} · Dernier match</p><div class="score"><div class="${we?"":"l"}"><span>${esc(shortT(x.ext))}</span><b>${esc(x.sExt)}</b></div><div class="${we?"l":""}"><span>${esc(shortT(x.dom))}</span><b>${esc(x.sDom)}</b></div></div>`})}
    seuls(items.filter(o=>(o.equipes||[]).includes(t)).sort(byDate)).slice(0,3).forEach(o=>{const x=newsSlide(o,shortT(t));x.sp=x.sz||sp(o);sl.push(x)});
    if(sl.length)S.push({id:"t:"+t,t:shortT(t),ic:colOf([t]),sl})});
  MON.players.forEach(n=>{const sl=[],ln=n.split(" ").filter(w=>!/^(jr|sr|ii|iii|iv)\.?$/i.test(w)).pop();
    ((J.scores||{}).matchs||[]).forEach(m=>{const r=new RegExp(ln.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+" (\\d+) pts").exec(m.top||"");if(r)sl.push({c:colOf([m.ext,m.dom]),k:ln,sp:true,tm:[m.ext,m.dom],h:`<p class="k">${esc(n)} · Dernière nuit</p><h2>${r[1]} points</h2><p class="rs">${esc(shortT(m.ext))} – ${esc(shortT(m.dom))}</p>`})});
    seuls(items.filter(o=>(o.joueurs||[]).includes(n)).sort(byDate)).slice(0,4).forEach(o=>{const x=newsSlide(o,ln);x.sp=x.sz||sp(o);sl.push(x)});
    if(sl.length)S.push({id:"p:"+n,t:ln,ic:Object.assign({},colOf([teamOfPlayer(n)]),{img:portraitOf(n)}),sl})});
  return S}
/* ---- Mon NBA : ce qui est nouveau, disponibilité sourcée, tendance et forme (rien d'inventé : rien à dire = rien d'affiché) ---- */
const ilya=j=>new Date(Date.now()-j*864e5).toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"});
const virg=v=>(Math.round(v*10)/10).toFixed(1).replace(".",",");
const typeNouv=o=>{const c=catsOf(o);if(c.includes("blessures"))return"Blessure";if(o.rumeur&&c.includes("mercato"))return{officiel:"Officiel",accord:"Accord rapporté",depassee:"Dépassée",devenue:"Officialisée depuis"}[statutDe(o)]||"Rumeur";if(isGrand(o))return"À lire";return c.includes("matchs")?"Match":"Actu"};
const ligne=(k,o)=>`<button type="button" class="mdv-l" data-o="${esc(o.id)}"><b>${k}</b><span>${esc(o.titre)}</span></button>`;
/* résumés des équipes suivies arrivés depuis le dernier passage et pas encore vus */
function monVideosNeuves(){const r=PG.ref();return r?vids.map((v,i)=>[v,i]).filter(([v])=>MON.teams.some(t=>String(v.match||"").includes(t))&&Date.parse(v.publie||v.date)>r&&!vueVideo(v.youtubeId)):[]}
const compte=(n,mot)=>n?n+" "+mot+(n>1?"s":""):"";
/* l'important d'abord : ce que le site juge majeur, puis blessures, annonces officielles, rumeurs, et le reste dans l'ordre reçu */
const monRang=o=>{const t=typeNouv(o);if(RECO.essentiel(o))return-1;return t=="Blessure"?0:t=="Officiel"||t=="Accord rapporté"?1:t=="Rumeur"?2:3};
/* ---- interface en quatre onglets : Résumé, Joueurs, Équipes, Actus. Un seul onglet est dessiné à la fois. ---- */
let monTab="resume",monQui="tout",monCat="",monQ="",monPlus=0;
const ICO={cadenas:'<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M6 11V8a6 6 0 0 1 12 0v3h1v10H5V11Zm2 0h8V8a4 4 0 0 0-8 0Z" fill="currentColor"/></svg>',
  garde:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  roue:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M10.3 2.5h3.4l.5 2.6 1.7.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.7 2.6.5v3.4l-2.6.5-.7 1.7 1.5 2.2-2.4 2.4-2.2-1.5-1.7.7-.5 2.6h-3.4l-.5-2.6-1.7-.7-2.2 1.5-2.4-2.4 1.5-2.2-.7-1.7-2.6-.5v-3.4l2.6-.5.7-1.7-1.5-2.2 2.4-2.4 2.2 1.5 1.7-.7Z"/><circle cx="12" cy="12" r="3.2"/></svg>'};
const duo=(a,b)=>`<span class="mnv duo">${ecu(a,30)}<i>–</i>${ecu(b,30)}</span>`;
/* vignette d'un article : photo créditée, sinon écussons ; jamais de photo sur un article masqué */
const monVis=o=>{const v=thumb(o);if(v)return v;const T=(o.equipes||[]).filter(t=>COL[t]);if(T.length>1)return duo(T[0],T[1]);
  return`<span class="mnv">${T.length?ecu(T[0],38):`<small>${esc(CL[catsOf(o).find(c=>c!="grands")]||"NBA")}</small>`}</span>`};
const monCache=o=>o._t!==undefined&&o.titre!==o._t?`<span class="mnsz">${ICO.cadenas} Titre masqué · Safe Zone</span>`:"";
const monGarde=o=>`<button type="button" class="mna-s" data-mfav="${esc(o.id)}" aria-pressed="${favs.has(o.id)}" aria-label="${favs.has(o.id)?"Retirer des articles gardés":"Garder cet article"}">${ICO.garde}</button>`;
const monArt=o=>`<div class="mna"><button type="button" class="mna-o" data-o="${esc(o.id)}">${monVis(o)}<span class="mna-t"><b>${esc(o.titre)}</b><small>${PG.etiquette("a:"+o.id)}${etiq(o)}${esc(isGrand(o)?"Pick & Scroll · Grand format":o.source||"")} · ${mins(o)} min</small>${monCache(o)}</span></button>${monGarde(o)}</div>`;
/* grande carte seulement avec une vraie photo : sinon, la ligne compacte */
const monUne=o=>{const M=media(o,"mnh-ph",CL[catsOf(o)[0]]||"Actu");if(!M.p)return monArt(o);return`<div class="mna mnu"><button type="button" class="mna-o" data-o="${esc(o.id)}">${M.h}${M.p&&M.p.credit?`<span class="mncr">${esc(M.p.credit)}</span>`:""}<span class="mna-t"><b>${esc(o.titre)}</b><small>${PG.etiquette("a:"+o.id)}${etiq(o)}${esc(o.source||"")} · ${mins(o)} min</small>${monCache(o)}</span></button>${monGarde(o)}</div>`};
const monAvecPhoto=L=>{const i=L.slice(0,4).findIndex(o=>media(o,"mnh-ph","").p);return i>0?[L[i],...L.slice(0,i),...L.slice(i+1)]:L};
const monBloc=(t,L,vide,plus,une)=>`<h3 class="msec">${t}${plus||""}</h3>`+(L.length?`<div class="mnl">${L.map((o,i)=>une&&!i?monUne(o):monArt(o)).join("")}</div>`:`<p class="empty">${vide}</p>`);
const tout=(tab,qui)=>`<button type="button" class="mnplus" data-mtab="${tab}"${qui?` data-mqui="${qui}"`:""}>Tout voir ›</button>`;
/* un joueur est le sujet d'une actu s'il est cité en premier ou nommé dans le titre : une mention secondaire reste « autour » */
const monSujet=o=>(o.joueurs||[]).some((p,i)=>MON.players.includes(p)&&(i==0||String(o._t||o.titre).includes(p.split(" ").filter(w=>!/^(jr|sr|ii|iii|iv)\.?$/i.test(w)).pop())));
const monEquipes=()=>new Set([...MON.teams,...MON.players.map(teamOfPlayer).filter(Boolean)]);
const monAutour=o=>(o.equipes||[]).some(t=>monEquipes().has(t))||(o.joueurs||[]).some(p=>MON.players.includes(p))||catsOf(o).some(c=>MON.cats.includes(c));
let monVus=new Set();
function monDepuis(G,N){N=[...N].sort((a,b)=>monRang(a)-monRang(b));monVus=new Set(N.slice(0,4).map(o=>o.id));
  const rang=(o,k)=>`<button type="button" class="mdv-l" data-o="${esc(o.id)}">${monVis(o)}<span><b class="mbadge ${k=="Blessure"?"bl":""}">${k}</b>${esc(o.titre)}${monCache(o)}</span><i aria-hidden="true">›</i></button>`;
  const L=N.slice(0,4).map(o=>rang(o,PG.etat("a:"+o.id)=="maj"?"Actualisé":typeNouv(o)));
  const V=monVideosNeuves(),M=G.manques.filter(x=>!PG.connu("sc:"+cleMatch(x.d,x.dom),1)).sort((a,b)=>String(b.dateParis).localeCompare(String(a.dateParis)));
  for(const [v,i] of V.slice(0,2))L.push(`<button type="button" class="mdv-l" data-vp="${i}"><span class="mnv play" aria-hidden="true">▶</span><span><b class="mbadge">Vidéo</b>${vt(v)}</span><i aria-hidden="true">›</i></button>`);
  for(const x of M.slice(0,3)){const k=cleMatch(x.d,x.dom),vu=!matchMasque(k),corps=`${duo(x.ext,x.dom)}<span><b class="mbadge ma">Match</b>${esc(shortT(x.ext))}${vu?" "+esc(x.sExt)+" – "+esc(x.sDom)+" ":" – "}${esc(shortT(x.dom))}<small>${vu?esc(longDate(x.dateParis)):ICO.cadenas+" Score masqué · Safe Zone · Voir"}</small></span>`;
    L.push(vu?`<div class="mdv-l">${corps}</div>`:`<button type="button" class="mdv-l" data-sz="${esc(k)}" aria-label="Voir le score : ${esc(shortT(x.ext))} – ${esc(shortT(x.dom))}">${corps}<i aria-hidden="true">›</i></button>`)}
  /* les performances révèlent le match : seulement sans Safe Zone */
  if(!nsOn()&&FEUok){const pv=PG.refParis().slice(0,10);for(const n of MON.players){const A=jMatchs(n).filter(g=>!enCoulisses(g.d)),g=A[0];if(!g||g.d<pv)continue;const av=A.slice(1),m=av.length>=8?av.reduce((s,x)=>s+(+x.j.pts||0),0)/av.length:null,dbl=["pts","trb","ast","stl","blk"].filter(k=>g.j[k]>=10).length;
    if(dbl>=3||+g.j.pts>=30||m!=null&&+g.j.pts>=20&&+g.j.pts>=m+8)L.push(`<button type="button" class="mdv-l" data-player="${esc(n)}"><span class="mnv">${avatar(n,teamOfPlayer(n),48)}</span><span><b class="mbadge ma">Perf</b>${esc(n)} : ${dbl>=3?"triple-double, ":""}${esc(g.j.pts)} points${m!=null?` (${virg(m)} d'habitude)`:""}</span><i aria-hidden="true">›</i></button>`)}}
  const reste=Math.max(0,N.length-4)+Math.max(0,M.length-3),total=N.length+M.length+V.length;
  if(!L.length&&!CALKO)return"";
  return`<h3 class="msec">Depuis ta dernière visite<small>${total?compte(total,"nouveauté"):esc(ago(new Date(PG.ref()).toISOString()))}</small></h3><div class="mdv">${L.join("")}${CALKO?'<p class="fpn">Résultats momentanément indisponibles.</p>':""}${reste?`<p class="fpn">Et ${reste} autre${reste>1?"s":""} : voir l'onglet Actus et Le fil.</p>`:""}</div>`}
function monForme(t){if(!CAL)return"";const sz=nsOn()&&!RV.has("team|"+t),R=[];
  for(const d of Object.keys(CAL.jours).sort()){if(sz&&szProt(d)||enCoulisses(d))continue;for(const x of CAL.jours[d])if((x.ext==t||x.dom==t)&&x.sExt!=null&&x.sDom!=null)R.push((x.ext==t)==(+x.sExt>+x.sDom))}
  const L=R.slice(-5);if(!L.length)return"";
  return`<div class="mtl fo"><small>Forme · 5 derniers matchs</small><span class="mforme" role="img" aria-label="${L.map(v=>v?"victoire":"défaite").join(", ")}">${L.map(v=>`<i class="${v?"v":"d"}">${v?"V":"D"}</i>`).join("")}</span>${sz?`<button type="button" class="mchip" data-sz="${esc("team|"+t)}" aria-label="Inclure les soirées masquées dans la forme">+ récents</button>`:""}</div>`}
function monNouvelles(t){const L=items.filter(o=>!isGrand(o)&&(o.equipes||[]).includes(t)&&dkey(o.date)>=ilya(7)).sort(byDate),b=L.find(o=>catsOf(o).includes("blessures")),r=L.find(o=>o!==b&&o.rumeur&&catsOf(o).includes("mercato"));
  return(b?ligne("Blessure",b):"")+(r?ligne(typeNouv(r),r):"")}
function monStatut(n){const a=(Array.isArray(J.absences)?J.absences:[]).filter(q=>q&&nrm(q.joueur)==nrm(n)&&dkey(q.date_match)>=ilya(1)&&/^https:\/\//.test(q.url||"")).sort((x,y)=>String(x.date_match).localeCompare(String(y.date_match)))[0];
  if(a)return`<p class="mst-d off">Forfait annoncé · <a href="${esc(okUrl(a.url))}" target="_blank" rel="noopener">${esc(a.source||"source")}</a></p>`;
  /* liste officielle, puis à défaut l'actu santé */
  const x=anBles(()=>{if(view=="mon")monKeep()})&&!anPerime()&&BLES.joueurs[canon(n)];
  if(x)return`<p class="mst-d off">${anStatut(x)}${x.retour?` · retour annoncé le ${esc(anJour(x.retour))}`:""} <small>(BALLDONTLIE, ${esc(anJour(x.depuis))})</small></p>`;
  const o=santeDe(n);
  return o?ligne("Santé",o):'<p class="mst-d">Disponibilité : aucune information vérifiée</p>'}
/* tendance : 5 derniers matchs contre la saison, à partir de 10 matchs joués */
function monTendance(n){const L=jMatchs(n).filter(g=>!enCoulisses(g.d));if(L.length<10)return"";const min=g=>+String(g.j.mp).split(":")[0]+(+String(g.j.mp).split(":")[1]||0)/60,moy=(A,f)=>A.reduce((s,g)=>s+f(g),0)/A.length,R=L.slice(0,5),
  p=moy(R,g=>+g.j.pts||0),dp=p-moy(L,g=>+g.j.pts||0),dm=moy(R,min)-moy(L,min),sg=v=>(Math.round(v*10)>0?"+":"")+virg(v);
  return`<p class="mst-d mtd">Tendance : <b class="${dp<0?"":"up"}">${virg(p)} pts</b> <b class="${dm<0?"":"up"}">· ${sg(dm)} min</b><small>5 derniers matchs · ${sg(dp)} pts vs saison</small></p>`}
function monVideo(g){const i=videoFor({dom:g.ext?g.adv:g.eq,ext:g.ext?g.eq:g.adv},g.d);return i>=0?`<button type="button" class="mchip" data-vp="${i}">Résumé du match ›</button>`:""}
let monFeu=false;
const monStVu=new Set(),SURNOM={"Victor Wembanyama":"Wemby","Ausar Thompson":"Ausar","Amen Thompson":"Amen"};
const jourCourt=d=>new Date(d+"T12:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"}).replace(J1,"1er "),heureC=x=>String(x.heure||"").replace(":","h");
const monNom=s=>s.id.startsWith("p:")?SURNOM[s.id.slice(2)]||s.t:s.t;
/* portrait en hauteur : le recadrage prévu pour les ronds coupe le front ; ici on agrandit autour du visage, sans jamais rogner le haut */
function monPortrait(n,t,p){const h=avatar(n,t,110),c=p&&p.cadre;return c?h.replace(/style="transform:[^"]*"/,`style="object-position:${+c.x}% 0;transform-origin:${+c.x}% ${+c.y}%;transform:scale(${Math.min(+c.zoom,1.5)})"`):h}
function monProchain(t){if(!CAL||!t)return"<span></span>";for(const d of Object.keys(CAL.jours).sort())for(const x of CAL.jours[d])if((x.ext==t||x.dom==t)&&aSuivre(x))return`<span>${etatMatch(x)=="encours"?"Match en cours":"Prochain match"} · <b>${esc(heureC(x))}</b> · vs ${esc(shortT(x.ext==t?x.dom:x.ext))}</span>`;return"<span></span>"}
/* aujourd'hui : les matchs de mes équipes et de mes joueurs jusqu'à demain midi, avant tout le reste */
const monMatch=({x,d})=>`<button type="button" class="mnm" data-fm="${esc(d+"|"+x.dom)}" aria-label="Avant-match : ${esc(shortT(x.ext))} – ${esc(shortT(x.dom))}">${ecu(x.ext,52)}<span><b>${etatMatch(x)=="encours"?"En cours":esc(heureC(x))}</b><small>${esc(fdate(x).split(" · ")[0])} · ${esc(shortT(x.ext))} – ${esc(shortT(x.dom))}</small></span>${ecu(x.dom,52)}</button>`;
/* hors favoris : les affiches de la prochaine soirée qui ont au moins une raison de se regarder, tirée des bilans */
function monAffiches(max){const S=soiree();if(!S)return"";const B=bilans(),haut=top4(B),L=S.L.map(x=>soirMatch(S.d,x,B,haut)).map(m=>({m,q:m.R.filter(r=>!/^Français/.test(r)&&!/^[^:]+ : \d+ victoires/.test(r))})).filter(z=>!z.m.fav&&z.q.length).sort((a,b)=>b.q.length-a.q.length||a.m.t-b.m.t).slice(0,max);
  return L.length?`<h3 class="msec">Les affiches de la soirée</h3>${L.map(z=>monMatch({x:z.m.x,d:S.d})+`<p class="mon-s mnr">${esc(z.q[0])}.</p>`).join("")}`:""}
/* matchs gardés depuis leur fiche : ceux qui restent à lire d'abord ; aucun score ici */
const monGardeMatch=g=>{const [d]=g.k.split("|"),vu=PG.etat("fm:"+g.k)=="fini";return`<button type="button" class="dp-ligne" data-fm="${esc(g.k)}">${duo(g.ext,g.dom)}<span><b>${esc(shortT(g.ext))} – ${esc(shortT(g.dom))}</b><small>${esc(nightLabel(d))} · ${vu?"feuille consultée":"à consulter"}</small></span><span aria-hidden="true">›</span></button>`};
const monArticlesAlire=L=>L.filter(o=>PG.etat("a:"+o.id)!="fini");
function monAConsulter(){const M=typeof MG!="undefined"?MG.liste().filter(g=>g.ext&&g.dom):[],A=M.filter(g=>PG.etat("fm:"+g.k)!="fini");
  return A.length?`<h3 class="msec">À consulter<small>${compte(A.length,"match")}</small></h3>${A.slice(0,3).map(monGardeMatch).join("")}`:""}
/* joueurs placés sous observation dans NBA Scout : suivis ici sans devenir des favoris */
function monObserves(){if(typeof scEtat=="undefined")return"";const O=Object.entries(scEtat().obs).filter(([n])=>!MON.players.includes(n)).sort((a,b)=>String(b[1].le).localeCompare(String(a[1].le)));if(!O.length)return"";
  const ev=!scVoile()&&FEUok?scEvolutions():[];
  return`<h3 class="msec">Tes joueurs observés<small>NBA Scout</small></h3>`+O.slice(0,3).map(([n,o])=>{const t=teamOfPlayer(n),e=ev.find(x=>x.n==n);return`<button type="button" class="dp-ligne" data-player="${esc(n)}">${avatar(n,t,44)}<span><b>${esc(n)}</b><small>${scVoile()?"Sous observation":esc(scStatut(o)[1])} · ${o.matchs.length}/${o.duree} matchs</small>${e?`<small>${esc(e.t)}</small>`:""}<small>${monProchain(t).replace(/<\/?(span|b)>/g,"")}</small></span><span aria-hidden="true">›</span></button>`}).join("")}
/* tout ce que le lecteur a gardé, voté ou joué, au même endroit ; rien ne s'affiche tant qu'il n'y a rien */
function monEspace(){const F=items.concat(ARCH).filter((o,i,L)=>favs.has(o.id)&&L.findIndex(x=>x.id==o.id)==i).sort(byDate),J_=window.CUM?CUM.historique():"",V=window.cuGardesN?cuGardesN():0,G=typeof MG!="undefined"?MG.liste().filter(g=>g.ext&&g.dom):[],R=monArticlesAlire(F).length;if(!F.length&&!J_&&!V&&!G.length)return"";
  return`<h3 class="msec">Mon espace</h3>`+(G.length?`<details class="med-s mesp"><summary><span>Matchs gardés</span><small>${G.length}</small></summary><div>${G.slice(0,10).map(monGardeMatch).join("")}</div></details>`:"")+(F.length?`<details class="med-s mesp"><summary><span>Articles gardés</span><small>${F.length}${R?` · ${R} à lire`:""}</small></summary><div class="mnl">${F.slice(0,5).map(monArt).join("")}</div>${F.length>5?'<button type="button" class="mnplus" data-cat="fav">Tout voir ›</button>':""}</details>`:"")
    +(V?`<button type="button" class="dp-ligne" data-go="videos"><span><b>Gardés depuis My Catch Up</b><small>${compte(V,"contenu")}, dans À revoir</small></span><span aria-hidden="true">›</span></button>`:"")
    +(J_?`<details class="med-s mesp"><summary><span>Mes votes MVP et mes jeux</span><small>résultats</small></summary>${J_.replace(/class="wrap cum-hist"/g,'class="cum-hist"')}</details>`:"")}
function monResume(G,N){let h="";
  const vus=new Set(),P=[];for(const t of monEquipes())for(const d of Object.keys((CAL||{}).jours||{}).sort()){const x=CAL.jours[d].find(x=>(x.ext==t||x.dom==t)&&aSuivre(x));if(x){const k=d+x.dom;if(!vus.has(k)){vus.add(k);P.push({t,x,d})}break}}
  P.sort((a,b)=>MON.teams.includes(b.t)-MON.teams.includes(a.t)||String(a.x.dateParis+a.x.heure).localeCompare(String(b.x.dateParis+b.x.heure)));
  const auj=ilya(0),dem=ilya(-1),ici=P.filter(p=>p.x.dateParis<=auj||p.x.dateParis==dem&&String(p.x.heure||"")<"12").slice(0,3);
  if(ici.length)h+=`<h3 class="msec">Aujourd'hui pour toi</h3>${ici.map(monMatch).join("")}`;
  h+=monAConsulter();
  if(PG.ref())h+=monDepuis(G,N);else monVus=new Set();
  /* un fait majeur de ces trois jours passe devant un article plus récent mais secondaire */
  const gros=o=>dkey(o.date)>=ilya(3)&&RECO.essentiel(o);
  const L=seuls(items.filter(o=>!isGrand(o)&&!monVus.has(o.id)&&monAutour(o)).sort(byDate)).sort((a,b)=>gros(b)-gros(a)||monSujet(b)-monSujet(a)).slice(0,3);
  h+=monBloc("Mes actualités",L,"Rien de neuf autour de tes favoris.",tout("actus"));
  const S=P.filter(p=>!ici.includes(p));
  if(S.length)h+=`<h3 class="msec">Prochains matchs</h3>${S.slice(0,3).map(monMatch).join("")}`;
  h+=monObserves();
  if(MON.players.length||MON.teams.length)h+=pulseZone({n:MON.players,e:MON.teams,max:3});
  h+=monAffiches(ici.length?1:2);
  h+=radarLignes(MON.players,MON.teams,"Mes dossiers Radar",tout0);
  return h}
/* dossiers du Radar liés à des joueurs ou équipes : même présentation dans Mon NBA et les pages équipe */
const tout0='<button type="button" class="mnplus" data-go="radar">Tout voir ›</button>';
function radarLignes(P,T,titre,plus,complet){const L=window.radarSuivis?radarSuivis(P,T,complet).slice(0,3):[];if(!L.length)return"";
  return`<h3 class="${plus?"msec":"tsec"}">${titre}${plus||""}</h3>`+L.map(r=>`<button type="button" class="dp-ligne" data-dossier="${esc(r.id)}"><span><b>${esc(r.nom)}</b><small>${esc(r.st)} · ${esc(r.degre)} · ${esc(r.quand)}</small></span>${r.neuf?'<b class="pg maj">Actualisé</b>':""}<span aria-hidden="true">›</span></button>`).join("")}
/* sans favori : de quoi lire tout de suite, et des suggestions tirées de l'actu (aucun compte, rien d'obligatoire) */
function monDepart(){const lim=ilya(7),n={};items.filter(o=>dkey(o.date)>=lim).forEach(o=>(o.joueurs||[]).slice(0,1).forEach(j=>{if(hasPlayer(j)&&!NONJ.has(nrm(j)))n[j]=(n[j]||0)+1}));
  const S=Object.keys(n).sort((a,b)=>n[b]-n[a]||a.localeCompare(b)).slice(0,6),L=seuls(items.filter(o=>!isGrand(o)&&(o._t===undefined||o.titre===o._t)).sort((a,b)=>!!b.une-!!a.une||byDate(a,b))).slice(0,3),p=prochainMatch();
  return monAConsulter()+monObserves()+(S.length?`<h3 class="msec">Les plus cités cette semaine</h3><p class="mon-s">Touche un nom pour le suivre.</p><div class="mchips">${S.map(j=>`<button type="button" class="mchip" data-mpick="${esc(j)}">+ ${esc(j)}</button>`).join("")}</div>`:"")
    +(L.length?monBloc("À lire maintenant",L,""):"")+(monAffiches(2)||(p?`<p class="fpn">${esc(p)}.</p>`:""))}
function monJoueurs(){if(!MON.players.length)return`<p class="empty">Tu ne suis pas encore de joueur.</p><button type="button" class="mchip on" data-madd>+ Suivre un joueur</button>`;
  let h=`<h3 class="msec">Mes joueurs</h3>`+(MON.players.length>3?`<input class="in" id="monQ" type="search" autocomplete="off" placeholder="Rechercher mes joueurs" aria-label="Rechercher mes joueurs" value="${esc(monQ)}">`:"");
  h+=MON.players.map(n=>{const k="player|"+n,cache=nsOn()&&!RV.has(k),t=teamOfPlayer(n),p=portraitOf(n);let r,tend="";
    if(cache)r=`<div class="mjm lock"><span>${ICO.cadenas} Dernier match masqué</span><button type="button" class="mnplus" data-sz="${esc(k)}">Voir le match ›</button></div>`;
    else if(!FEUok){r='<small>Chargement…</small>';if(!monFeu){monFeu=true;ensureFeu().then(()=>{if(FEUok&&view=="mon")monKeep()})}}
    else{const g=jMatchs(n).find(g=>!enCoulisses(g.d));if(g){r=`<div class="mjm"><span><b class="mbadge">Dernier match</b>vs ${esc(AB[g.adv]||shortT(g.adv))} · ${esc(jourCourt(g.d))}</span><span class="mjl">${[[g.j.pts,"pts"],[g.j.trb,"reb"],[g.j.ast,"pd"]].map(([v,l])=>`<span><b>${v==null?"–":esc(v)}</b> ${l}</span>`).join("")}</span></div>`;tend=monTendance(n)+monVideo(g)}else r='<small>Aucun match trouvé cette saison.</small>'}
    return`<article class="mjou" data-mnom="${esc(nrm(n))}"><button type="button" class="mjph" data-player="${esc(n)}" aria-label="Fiche de ${esc(n)}">${monPortrait(n,t,p)}${p&&p.credit?`<small>${esc(p.auteur||p.credit)}</small>`:""}</button><div class="mjc"><button type="button" class="mth" data-player="${esc(n)}"><b>${esc(n)}</b><i aria-hidden="true">›</i></button>${t?`<p class="mjt">${ecu(t,20)}${esc(t)}</p>`:""}${monStatut(n)}${r}${tend}</div><div class="mjf">${monProchain(t)}<button type="button" class="mnplus" data-player="${esc(n)}">Fiche joueur ›</button></div></article>`}).join("");
  const A=seuls(items.filter(o=>!isGrand(o)&&monSujet(o)).sort(byDate)).slice(0,3);
  return h+monBloc("Actu de mes joueurs",A,"Pas d'actu récente dont ils soient le sujet.",tout("actus","joueurs"))}
function monTeams(G){if(!MON.teams.length)return`<p class="empty">Tu ne suis pas encore d'équipe.</p><button type="button" class="mchip on" data-madd>+ Suivre une équipe</button>`;
  let h=`<h3 class="msec">Mes équipes</h3>`+MON.teams.map(t=>{const nx=G.next.find(x=>x[0]==t),lt=G.last.find(x=>x[0]==t);let d="",p="";
    if(lt){const x=lt[1],ext=x.ext==t,adv=ext?x.dom:x.ext,k=cleMatch(x.d,x.dom),pour=ext?x.sExt:x.sDom,contre=ext?x.sDom:x.sExt,cache=matchMasque(k);
      d=`<div class="mtl der"><small>Dernier match</small><span>vs ${esc(AB[adv]||shortT(adv))} · ${esc(jourCourt(x.dateParis))}</span>${cache?`<button type="button" class="mscore" data-sz="${esc(k)}">${ICO.cadenas} Score masqué<em>Voir</em></button>`:`<b class="${pour>contre?"v":"d"}">${pour} – ${contre}<em>${pour>contre?"Victoire":"Défaite"}</em></b>`}</div>`}
    if(nx){const x=nx[1],adv=x.ext==t?x.dom:x.ext;p=`<div class="mtl nx"><small>${etatMatch(x)=="encours"?"En cours":"Prochain match"}</small>${ecu(adv,34)}<span>vs ${esc(shortT(adv))}<small>${esc(adv.replace(" "+shortT(adv),"").replace(/ Trail$/,""))}</small></span><em>${esc(heureC(x))}<small>${esc(fdate(x).split(" · ")[0])}</small></em></div>`}
    return`<article class="mteam"><button type="button" class="mth" data-team="${esc(t)}"><span class="mec">${ecu(t,46)}</span><b>${esc(shortT(t))}<small>${esc(t)}</small></b><i aria-hidden="true">›</i></button><div class="mtrow">${monForme(t)}${d}</div>${p}${monNouvelles(t)}<button type="button" class="mnplus fin" data-team="${esc(t)}">Page de l'équipe ›</button></article>`}).join("");
  const A=seuls(items.filter(o=>!isGrand(o)&&(o.equipes||[]).some(x=>MON.teams.includes(x))).sort(byDate)).slice(0,3);
  return h+monBloc("Actualités de mes équipes",A,"Rien de récent sur tes équipes.",tout("actus","equipes"))}
function monActus(){const qui=[["tout","Tout"],["joueurs","Joueurs"],["equipes","Équipes"]],cats=[["matchs","Matchs"],["mercato","Mercato"],["blessures","Blessures"],["grands","Grands formats"]],
    deJ=o=>monSujet(o),deE=o=>(o.equipes||[]).some(t=>MON.teams.includes(t)),
    tous=seuls(items.filter(o=>monAutour(o)&&(!monCat||catsOf(o).includes(monCat))&&(monQui=="tout"||(monQui=="joueurs"?(o.joueurs||[]).some(p=>MON.players.includes(p)):deE(o)))).sort(byDate)),
    A=monQui=="equipes"?[]:tous.filter(o=>!isGrand(o)&&deJ(o)),B=tous.filter(o=>!A.includes(o)),n=5+monPlus;
  let h=`<h3 class="msec">Mes actualités</h3><div class="mnf" role="group" aria-label="Filtrer par favori">${qui.map(([k,l])=>`<button type="button" data-mqui="${k}" aria-pressed="${monQui==k}">${l}</button>`).join("")}</div><div class="mnf petit" role="group" aria-label="Filtrer par rubrique">${cats.map(([k,l])=>`<button type="button" data-mcat="${k}" aria-pressed="${monCat==k}">${l}</button>`).join("")}</div>`;
  if(A.length)h+=monBloc("Actu de mes joueurs",monAvecPhoto(A.slice(0,n)),"","",1);
  if(B.length)h+=monBloc(monQui=="equipes"?"L'actu de mes équipes":MON.players.length?"Autour de mes joueurs et équipes":"L'actu de mes équipes",B.slice(0,n),"");
  if(!A.length&&!B.length)h+=`<p class="empty">Aucune actu avec ce filtre.</p>`;
  if(A.length>n||B.length>n)h+=`<button type="button" class="mchip mnmore" data-mplus>Voir plus d'actus</button>`;
  if(!monCat||monCat=="matchs"){const V=vids.map((v,i)=>[v,i]).filter(([v])=>MON.teams.some(t=>String(v.match||"").includes(t))).slice(0,2);
    if(V.length&&monQui!="joueurs")h+=`<h3 class="msec">Vidéos de mes équipes</h3><div class="mnvids">${V.map(([v,i])=>`<div class="vc"><button class="vplay" type="button" data-vp="${i}" aria-label="Lire la vidéo : ${vt(v)}" ${vth(v)}></button><p>${vt(v)}</p><small>${vm(v)}</small></div>`).join("")}</div>`}
  return h}
const monSec={j:true,e:false,s:false};
document.addEventListener("toggle",e=>{const k=e.target&&e.target.dataset&&e.target.dataset.meds;if(k)monSec[k]=e.target.open},true);
function monPage(){const el=$("vMon");if(!el)return;monVus=new Set();const G=monGames(),N=monNew(),MS=monStories(),on=monOn(),
    cats=[["mercato","Mercato"],["blessures","Blessures"],["francais","Français"],["draft","Rookies"]],teams=Object.keys(COL).sort((a,b)=>shortT(a).localeCompare(shortT(b),"fr"));
  const suivis=[compte(MON.teams.length,"équipe"),compte(MON.players.length,"joueur")].filter(Boolean).join(" · ");
  let h=`<div class="wrap mon"><div class="monh"><div><h2>Mon <span>NBA</span></h2><p>${suivis?suivis+" suivi"+(MON.players.length?"":"e")+(MON.teams.length+MON.players.length>1?"s":""):"Ton NBA, à ta façon."}</p></div>${on?`<button type="button" class="mnico" data-medit aria-label="Modifier mes favoris">${ICO.roue}</button>`:""}<button type="button" class="mnadd" data-madd>+ Suivre</button></div>`;
  if(!on)h+=`<div class="mon-in"><b>Choisis tes équipes et tes joueurs</b><p>Tu retrouves ici leurs stories, leurs prochains matchs, leurs infos et ce qui s'est passé pendant ton absence. Rien n'est envoyé : tout reste sur ton appareil.</p><button type="button" class="mchip on" data-madd>Choisir mes favoris</button></div>`+monDepart();
  if(MS.length)h+=`<div class="strail mst" role="list" aria-label="Stories de mes favoris">${MS.map((s,i)=>{const t=s.id.startsWith("t:")?s.id.slice(2):"";return`<div role="listitem"><button type="button" class="sb${monStVu.has(s.id)?" seen":""}" data-mst="${i}" aria-label="Story ${esc(s.t)}, ${s.sl.length} écran${s.sl.length>1?"s":""}"><span class="ring"><span class="in${t?" eqp":""}" style="${t?"":s.ic.s}">${t?ecu(t,40):`${esc(s.ic.ab||"")}${s.ic.img?`<img src="${esc(vign(s.ic.img.url,250))}" loading="lazy" alt="" onerror="this.remove()">`:""}`}</span></span>${esc(monNom(s))}</button></div>`}).join("")}</div>`;
  if(on){h+=`<div class="mntabs" role="tablist" aria-label="Mon NBA">${[["resume","Résumé"],["joueurs","Joueurs"],["equipes","Équipes"],["actus","Actus"]].map(([k,l])=>`<button type="button" role="tab" data-mtab="${k}" aria-selected="${monTab==k}">${l}</button>`).join("")}</div>`;
    const d=CAL&&Object.keys(CAL.jours).sort().find(d=>CAL.jours[d].some(x=>x.sExt!=null)&&enCoulisses(d));
    if(d)h+=`<p class="fpn" role="status">${esc(nightLabel(d))} en cours : ses résultats s'afficheront quand tous les matchs seront complets.</p>`;
    h+=`<div class="mnpan" role="tabpanel" data-t="${monTab}">${monTab=="joueurs"?monJoueurs():monTab=="equipes"?monTeams(G):monTab=="actus"?monActus():monResume(G,N)}${monTab=="resume"?stZone("liste",{n:MON.players,e:MON.teams,max:3,neuf:1})+oaZone("mon",{}):""}</div>`}
  h+=monEspace();
  /* favoris : fermés par défaut, chaque partie se déplie à part ; le résumé dit déjà ce qui est suivi */
  const sect=(k,t,n,c)=>`<details class="med-s" data-meds="${k}"${monSec[k]?" open":""}><summary><span>${t}</span><small>${esc(n)}</small></summary>${c}</details>`,liste=(L,f)=>L.length>3?L.slice(0,3).map(f).join(", ")+" +"+(L.length-3):L.map(f).join(", ")||"aucun";
  h+=`<details class="med" id="monEd"><summary>${on?"Modifier mes favoris":"Choisir mes favoris"}</summary>
  ${sect("j","Mes joueurs",liste(MON.players,n=>n),`<div class="mpl"><input class="in" id="monIn" type="search" autocomplete="off" placeholder="Joueur : steph, wemby…" aria-label="Ajouter un joueur"><button type="button" class="mchip" data-mpa>Ajouter</button></div><p class="merr" id="monErr" hidden></p><div id="monSug"></div>
  <div class="mchips">${MON.players.map(n=>`<button type="button" class="mchip on" data-mpr="${esc(n)}" aria-label="Retirer ${esc(n)}">${esc(n)} ✕</button>`).join("")}</div>`)}
  ${sect("e","Mes équipes",liste(MON.teams,shortT).replace("aucun","aucune"),`<div class="eqg" role="group" aria-label="Mes équipes">${teams.map(t=>`<label class="eqc"><input type="checkbox" data-mtc="${esc(t)}"${MON.teams.includes(t)?" checked":""} aria-label="${esc(t)}">${ecu(t,34)}<span>${esc(shortT(t))}</span></label>`).join("")}</div>`)}
  ${sect("s","Mes sujets",liste(cats.filter(([c])=>MON.cats.includes(c)),x=>x[1]),`<div class="mchips">${cats.map(([c,t])=>`<button type="button" class="mchip${MON.cats.includes(c)?" on":""}" data-mc="${c}" aria-pressed="${MON.cats.includes(c)}">${t}</button>`).join("")}</div>`)}
  ${on?'<button type="button" class="mrst" data-mreset>Tout effacer</button>':""}</details>`;
  h+='<div class="pg-raz"><p>Le site se souvient, sur cet appareil seulement, de ce que tu as consulté.</p><button type="button" class="mrst" data-pgraz>Effacer mon historique de consultation</button></div></div>';
  el.innerHTML=h;monFiltre();
  {const n=Object.keys(scEtat().obs).length;if(n){if(FEUok)scSuivre();const ev=scVoile()?[]:scEvolutions().slice(0,3);(on&&monTab=="resume"&&el.querySelector(".mnpan")||el).insertAdjacentHTML("beforeend",`<div class="${on&&monTab=="resume"?"":"wrap "}sc"><button type="button" class="dp-ligne" data-scvue="coll" data-sconglet="observes"><span><b>NBA Scout</b><small>${n} joueur${n>1?"s":""} sous observation</small></span><span aria-hidden="true">›</span></button>${ev.length?scListeEv(ev):""}</div>`)}}}
function monFiltre(){const q=nrm(monQ||"");document.querySelectorAll("#vMon [data-mnom]").forEach(e=>e.hidden=!!q&&!e.dataset.mnom.includes(q))}
function monOnglet(t){monTab=t;monPlus=0;monKeep();const b=document.querySelector("#vMon .mntabs");if(b){const p=document.querySelector("#vMon .mnpan"),haut=b.offsetHeight+($("vMon").ownerDocument.querySelector(".mast")||{}).offsetHeight;if(p&&p.getBoundingClientRect().top<haut-4)scrollBy(0,p.getBoundingClientRect().top-haut)}}
function monEditer(focus){const d=$("monEd");if(!d)return;d.open=focus||!d.open;if(d.open){if(focus)d.querySelector('[data-meds="j"]').open=true;d.scrollIntoView({behavior:"smooth",block:"start"});if(focus)$("monIn").focus({preventScroll:true})}}
function monToggle(k,v){const a=MON[k],i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);monSave();monKeep();monCard()}
function monKeep(){const y=scrollY,o=$("monEd")&&$("monEd").open;monPage();if(o&&$("monEd"))$("monEd").open=true;scrollTo(0,y)}
document.addEventListener("click",e=>{const g=t=>e.target.closest(t);let b;
  if(b=g("[data-mtc]"))return monToggle("teams",b.dataset.mtc);
  if(b=g("[data-mc]"))return monToggle("cats",b.dataset.mc);if(b=g("[data-mpr]"))return monToggle("players",b.dataset.mpr);
  if(g("[data-pgraz]")){if(confirm("Effacer ton historique de consultation ? Tes favoris, tes articles gardés et tes réglages restent.")){PG.effacer();rerender();monKeep();monCard()}return}
  if(g("[data-mreset]")){MON.teams=[];MON.players=[];MON.cats=[];monSave();monKeep();return monCard()}
  if(b=g("[data-mst]")){ST=monStories();const i=+b.dataset.mst;if(ST[i])monStVu.add(ST[i].id);b.classList.add("seen");return stOpen(i)}
  if(g("[data-medit]"))return monEditer();if(g("[data-madd]"))return monEditer(true);
  if(b=g("[data-mtab]")){if(b.dataset.mqui){monQui=b.dataset.mqui;monCat=""}return monOnglet(b.dataset.mtab)}
  if(b=g("#vMon [data-mqui]")){monQui=b.dataset.mqui;monPlus=0;return monKeep()}
  if(b=g("[data-mcat]")){monCat=monCat==b.dataset.mcat?"":b.dataset.mcat;monPlus=0;return monKeep()}
  if(g("[data-mplus]")){monPlus+=10;return monKeep()}
  if(b=g("[data-mfav]")){const id=b.dataset.mfav;favs.has(id)?favs.delete(id):favs.add(id);try{localStorage.setItem("nba:fav",JSON.stringify([...favs]))}catch(x){}gardes();return monKeep()}
  if(b=g("[data-mpick]")){const n=b.dataset.mpick;if(!MON.players.includes(n)){MON.players.push(n);monSave()}monKeep();monCard();return}
  if(g("[data-mpa]"))monAdd()});
document.addEventListener("input",e=>{if(e.target&&e.target.id=="monQ"){monQ=e.target.value;monFiltre()}});
document.addEventListener("input",e=>{if(e.target&&e.target.id=="monIn"){const R=sgFind(e.target.value);$("monSug").innerHTML=R.q?(R.p.length?`<div class="sgl" role="listbox" aria-label="Suggestions">${sgRows(R,"data-mpick")}</div>`:`<p class="mon-s">Aucun joueur ne correspond. Essaie le nom de famille.</p>`):"";const er=$("monErr");if(er)er.hidden=true}});
document.addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target&&e.target.id=="monIn"){e.preventDefault();monAdd()}});
function monAdd(){const i=$("monIn"),v=(i.value||"").trim(),er=$("monErr"),R=sgFind(v),c=R.p,f=c.length&&(c.length==1||nrm(c[0])==R.q)?c[0]:null;
  if(!f){er.textContent=!v?"Entre un nom de joueur.":(c.length>1?"Plusieurs joueurs correspondent. Précise le nom ou choisis dans la liste.":"Nom introuvable. Choisis un joueur dans la liste.");er.hidden=false;return}
  if(!MON.players.includes(f)){MON.players.push(f);monSave()}monKeep();monCard()}
function buildStories(){return szRaw(buildStories0)}
function buildStories0(){const L=[...items].sort(byDate),S=[];const sc=J.scores||{};
  const G=(sc.matchs||[]).filter(m=>m&&m.dom&&m.ext&&m.sExt!=null&&m.sDom!=null);
  if(G.length)S.push({id:"nuit",t:"La nuit",ic:colOf([G[0].ext,G[0].dom]),sl:G.map(m=>gameSlide(m,sc))});
  const B=(J.retenir||[]).filter(x=>typeof x=="string"&&x);
  if(B.length)S.push({id:"essentiel",t:"L'essentiel",ic:{s:"--t1:#ff5a1f",d:0,ab:"4"},sl:B.map((x,i)=>({c:{s:"--t1:#16171a",d:0,ab:""},k:"L'essentiel",h:`<p class="num">${i+1}</p><p class="k">L'essentiel de la nuit · ${i+1} sur ${B.length}</p><h2 style="font-size:clamp(30px,8.6vw,40px);text-transform:none">${esc(x)}</h2><p class="ai">Rédigé par Claude (IA) à partir des fiches du jour.</p>`}))});
  for(const [c,t] of [["mercato","Mercato"],["blessures","Blessures"],["francais","Français"],["draft","Rookies"]]){const A=seuls(L.filter(o=>!isGrand(o)&&catsOf(o).includes(c)&&o.fiche)).slice(0,5);if(!A.length)continue;
    const j=A.flatMap(o=>o.joueurs||[]).find(n=>portraitOf(n));S.push({id:c,t,ic:Object.assign(colOf(A[0].equipes),{img:j&&portraitOf(j)}),sl:A.map(o=>newsSlide(o,t))})}
  const GF=L.filter(isGrand);if(GF.length)S.push({id:"grands",t:"Grands formats",ic:{s:"--t1:#0f1012",d:0,ab:"GF"},sl:GF.map(g=>{const s=keyStat(g),sl=newsSlide(g,GENRES[g.genre]||"Grand format");if(s)sl.h=`<p class="big">${esc(s.n)}</p><p class="rs" style="-webkit-line-clamp:2">${esc(s.t)}</p>`+sl.h;return sl})});
  {const BR=briefStory(L,G);if(BR.length)S.unshift({id:"brief",t:"Brief",ic:{s:"--t1:#ff5a1f",d:0,ab:String(BR.length)},sl:BR})}
  S.forEach(g=>g.sl.forEach((x,i)=>{if(g.id=="nuit"&&G[i])x.tm=[G[i].ext,G[i].dom];x.sp=!!x.sz||(g.id=="brief"?!!x.sp:g.id=="nuit"||(g.id=="essentiel"?spT(String(x.h).replace(/<[^>]*>/g," ")):SPN.test(String(x.h).replace(/<[^>]*>/g," "))))}));
  return S}
