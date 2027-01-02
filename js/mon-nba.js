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
/* ---- cinq onglets : Pour moi, Favoris, Mon fil, Médias, Mon espace. Un seul est dessiné à la fois. ---- */
let monTab="moi",monQui="tout",monCat="",monPlus=0,monLf="nonlus",monMf="tout",monPret={};
const monOuvert=new Set(),MNT=[["moi","Pour moi"],["favoris","Favoris"],["fil","Mon fil"],["medias","Médias"],["espace","Mon espace"]];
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
const monEquipes=()=>new Set([...MON.teams,...MON.players.map(teamOfPlayer).filter(Boolean)]);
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
/* joueurs placés sous observation dans NBA Scout : suivis ici sans devenir des favoris */
function monObserves(){if(typeof scEtat=="undefined")return"";const O=Object.entries(scEtat().obs).filter(([n])=>!MON.players.includes(n)).sort((a,b)=>String(b[1].le).localeCompare(String(a[1].le)));if(!O.length)return"";
  const ev=!scVoile()&&FEUok?scEvolutions():[];
  return`<h3 class="msec">Tes joueurs observés<small>NBA Scout</small></h3>`+O.slice(0,3).map(([n,o])=>{const t=teamOfPlayer(n),e=ev.find(x=>x.n==n);return`<button type="button" class="dp-ligne" data-player="${esc(n)}">${avatar(n,t,44)}<span><b>${esc(n)}</b><small>${scVoile()?"Sous observation":esc(scStatut(o)[1])} · ${o.matchs.length}/${o.duree} matchs</small>${e?`<small>${esc(e.t)}</small>`:""}<small>${monProchain(t).replace(/<\/?(span|b)>/g,"")}</small></span><span aria-hidden="true">›</span></button>`}).join("")}
/* dossiers du Radar liés à des joueurs ou équipes : même présentation dans Mon NBA et les pages équipe */
const tout0='<button type="button" class="mnplus" data-go="radar">Tout voir ›</button>';
function radarLignes(P,T,titre,plus,complet){const L=window.radarSuivis?radarSuivis(P,T,complet).slice(0,3):[];if(!L.length)return"";
  return`<h3 class="${plus?"msec":"tsec"}">${titre}${plus||""}</h3>`+L.map(r=>`<button type="button" class="dp-ligne" data-dossier="${esc(r.id)}"><span><b>${esc(r.nom)}</b><small>${r.suivi?"★ Suivi · ":""}${esc(r.st)} · ${esc(r.degre)} · ${esc(r.quand)}</small></span>${r.neuf?'<b class="pg maj">Actualisé</b>':""}<span aria-hidden="true">›</span></button>`).join("")}
/* ---- ce que Mon NBA partage entre ses onglets ---- */
const monQuiListe=()=>[...MON.teams.map(t=>["t:"+t,shortT(t)]),...MON.players.map(n=>["p:"+n,n])];
/* la sélection « Tous / Joueurs / Équipes / un favori » donne les noms visés */
function monCible(){if(monQui.startsWith("p:"))return{J:[monQui.slice(2)],T:[]};if(monQui.startsWith("t:"))return{J:[],T:[monQui.slice(2)]};
  return{J:monQui=="equipes"?[]:MON.players,T:monQui=="joueurs"?[]:MON.teams}}
const monVise=o=>{if(monQui=="tout")return true;const c=monCible();return(o.joueurs||[]).some(p=>c.J.includes(p))||(o.equipes||[]).some(t=>c.T.includes(t))};
/* pourquoi c'est là : les favoris cités, jamais devinés */
const monRaison=o=>[...(o.joueurs||[]).filter(p=>MON.players.includes(p)).slice(0,2),...(o.equipes||[]).filter(t=>MON.teams.includes(t)).slice(0,2).map(shortT)].join(" · ");
const monSeg=(attr,actif,L)=>`<div class="mnf" role="group">${L.map(([k,l])=>`<button type="button" ${attr}="${k}" aria-pressed="${actif==k}">${l}</button>`).join("")}</div>`;
const monSz=()=>`<button type="button" class="mnsafe" data-msz aria-pressed="${nsOn()}">${ICO.cadenas} Safe Zone ${nsOn()?"ON":"OFF"}</button>`;
const monQuiChoix=()=>monSeg("data-mqui",monQui,[["tout","Tous mes favoris"],["joueurs","Joueurs"],["equipes","Équipes"]])+(monQuiListe().length>1?`<select class="in mnqui" aria-label="Un favori en particulier"><option value="">Un favori en particulier…</option>${monQuiListe().map(([k,l])=>`<option value="${esc(k)}"${monQui==k?" selected":""}>${esc(l)}</option>`).join("")}</select>`:"");
const monVoirTout=(texte,attrs)=>`<button type="button" class="mnplus" ${attrs}>${texte} ›</button>`;
/* une ligne d'article : non-lu signalé, bouton pour changer l'état, sauvegarde à part */
const monLigne=(o,action)=>{const lu=estLu(o.id),r=monRaison(o);return`<div class="mnart${lu?" lu":""}" data-mart="${esc(o.id)}"><button type="button" class="mna-o" data-o="${esc(o.id)}">${monVis(o)}<span class="mna-t"><b>${lu?"":'<i class="mnpt" title="Non lu"></i>'}${esc(o.titre)}</b>${r?`<em>${esc(r)}</em>`:""}<small>${PG.etiquette("a:"+o.id)}${esc(isGrand(o)?"Grand format":o.source||"")} · ${mins(o)} min</small>${monCache(o)}</span></button>${action?`${monGarde(o)}<button type="button" class="mnlu" data-mlu="${esc(o.id)}" data-v="${lu?0:1}">${lu?"↺ Marquer comme non lu":"✓ Marquer comme lu"}</button>`:""}</div>`};
const monSujetM=(x,d)=>MON.players.filter(n=>{const t=teamOfPlayer(n);return t==x.ext||t==x.dom}).map(n=>SURNOM[n]||n.split(" ").slice(-1)[0]);
/* les prochains matchs des équipes suivies et de celles de mes joueurs */
function monAVenir(){const vus=new Set(),P=[];for(const t of monEquipes())for(const d of Object.keys((CAL||{}).jours||{}).sort()){const x=CAL.jours[d].find(x=>(x.ext==t||x.dom==t)&&aSuivre(x));if(x){const k=d+x.dom;if(!vus.has(k)){vus.add(k);P.push({t,x,d})}break}}
  return P.sort((a,b)=>String(a.x.dateParis+a.x.heure).localeCompare(String(b.x.dateParis+b.x.heure))||MON.teams.includes(b.t)-MON.teams.includes(a.t))}
/* ---- Pour moi ---- */
function monNuit(){const e=sur(matinee);if(!e||!e.d)return"";const d=e.d,att=!!sur(attente),eq=monEquipes();
  const M=((CAL||{}).jours||{})[d]||[],nm=M.filter(x=>eq.has(x.ext)||eq.has(x.dom)).length,na=monNonLus().filter(o=>dkey(o.date)>=d).length,nv=STA.filter(v=>v.evenement==d&&(MON.players.some(n=>stA(v,n))||stSujet(v).some(t=>MON.teams.includes(t)))).length;
  const T=att?"Ta nuit arrive, vers 9 h.":{prete:"Ta nuit est prête.",actu:"Ta nuit se complète.",encours:"Matchs en cours.",retard:"Mise à jour retardée.",sans:"Pas de match cette nuit."}[e.etat];
  const c=(n,un,pl)=>`<span><b>${n}</b> ${n>1?pl:un}</span>`;
  return`<section class="mnnuit" aria-label="Ma nuit"><div class="mnnh"><small>${esc(nightLabel(d))}</small>${monSz()}</div><h3>${T}</h3><p>Le meilleur de tes favoris, sans spoiler.</p><div class="mnnc">${c(nm,"match","matchs")}${c(na,"article non lu","articles non lus")}${c(nv,"vidéo","vidéos")}</div><button type="button" class="mnngo" data-cu="open"${att?" disabled":""}>${att?"Bientôt prête":"Rattraper ma nuit →"}</button></section>`}
function monFavorisRail(){const S=monStories(),L=[...MON.teams.map(t=>["t:"+t,shortT(t),"data-team",t]),...MON.players.map(n=>["p:"+n,SURNOM[n]||n.split(" ").slice(-1)[0],"data-player",n])];
  return`<h3 class="msec">Mes favoris${monVoirTout("Gérer",'data-mtab="favoris"')}</h3><div class="strail mst" role="list" aria-label="Stories de mes favoris">${L.map(([id,nom,attr,v])=>{const i=S.findIndex(s=>s.id==id),s=S[i],t=id[0]=="t"?id.slice(2):"",ph=!t&&portraitOf(v);
    return`<div role="listitem"><button type="button" class="sb${!s||monStVu.has(id)?" seen":""}" ${s?`data-mst="${i}"`:`${attr}="${esc(v)}"`} aria-label="${s?`Story ${esc(nom)}, ${s.sl.length} écran${s.sl.length>1?"s":""}`:esc(v)}"><span class="ring"><span class="in${t?" eqp":""}" style="${t?"":colOf([teamOfPlayer(v)]).s}">${t?ecu(t,40):`${esc(v.split(" ").slice(0,2).map(w=>w[0]).join(""))}${ph?`<img src="${esc(vign(ph.url,250))}" loading="lazy" alt="" onerror="this.remove()">`:""}`}</span></span>${esc(nom)}</button></div>`}).join("")}<div role="listitem"><button type="button" class="sb mnaj" data-madd><span class="ring"><span class="in">+</span></span>Ajouter</button></div></div>`}
function monPourMoi(){if(!monOn())return`<div class="mon-in"><b>Choisis tes équipes et tes joueurs</b><p>Tu retrouves ici ta nuit, leurs articles non lus, leurs matchs, leurs vidéos et leurs podcasts. Rien n'est envoyé : tout reste sur ton appareil.</p><button type="button" class="mchip on" data-madd>Choisir mes favoris</button></div>`+radarLignes([],[],"Mes dossiers Radar",tout0,0)+monDepart();
  const N=monNonLus(),P=monAVenir(),auj=ilya(0),dem=ilya(-1),ici=P.filter(p=>p.x.dateParis<=auj||p.x.dateParis==dem&&String(p.x.heure||"")<"12").slice(0,3),M=ici.length?ici:P.slice(0,1);
  let h=monNuit()+monFavorisRail();
  h+=`<h3 class="msec">Mes articles non lus${N.length?monVoirTout(N.length>3?"Voir les "+N.length:"Mon fil",'data-mtab="fil" data-mlf="nonlus"'):""}</h3>`+(N.length?`<div class="mnl">${N.slice(0,3).map(o=>monLigne(o)).join("")}</div>`:'<p class="empty">Tout est lu. Les prochains articles de tes favoris apparaîtront ici.</p>');
  if(M.length)h+=`<h3 class="msec">${ici.length?"Aujourd'hui pour toi":"Mon prochain match"}${monVoirTout("Calendrier","data-mcal")}</h3>`+M.map(p=>{const q=monSujetM(p.x,p.d);return monMatch(p)+(q.length?`<p class="mon-s mnr">${esc(q.join(" et "))}</p>`:"")}).join("");
  h+=pulseZone({n:MON.players,e:MON.teams,max:3})+monAffiches(ici.length?1:2)+radarLignes(MON.players,MON.teams,"Mes dossiers Radar",tout0,0);
  return h}
/* sans favori : de quoi lire tout de suite, et des suggestions tirées de l'actu (aucun compte, rien d'obligatoire) */
function monDepart(){const lim=ilya(7),n={};items.filter(o=>dkey(o.date)>=lim).forEach(o=>(o.joueurs||[]).slice(0,1).forEach(j=>{if(hasPlayer(j)&&!NONJ.has(nrm(j)))n[j]=(n[j]||0)+1}));
  const S=Object.keys(n).sort((a,b)=>n[b]-n[a]||a.localeCompare(b)).slice(0,6),L=seuls(items.filter(o=>!isGrand(o)&&(o._t===undefined||o.titre===o._t)).sort((a,b)=>!!b.une-!!a.une||byDate(a,b))).slice(0,3),p=prochainMatch();
  return(S.length?`<h3 class="msec">Les plus cités cette semaine</h3><p class="mon-s">Touche un nom pour le suivre.</p><div class="mchips">${S.map(j=>`<button type="button" class="mchip" data-mpick="${esc(j)}">+ ${esc(j)}</button>`).join("")}</div>`:"")
    +(L.length?`<h3 class="msec">À lire maintenant</h3><div class="mnl">${L.map(monArt).join("")}</div>`:"")+(monAffiches(2)||(p?`<p class="fpn">${esc(p)}.</p>`:""))}
/* ---- Favoris ---- */
const monSuiviB=(attr,v)=>`<button type="button" class="mnsuivi" ${attr}="${esc(v)}" data-mconf aria-label="Ne plus suivre ${esc(v)}">✓ Suivi</button>`;
function monDernier(n){if(nsOn()&&!RV.has("player|"+n))return`<div class="mjm lock"><span>${ICO.cadenas} Dernier match masqué</span><button type="button" class="mnplus" data-sz="${esc("player|"+n)}">Voir le match ›</button></div>`;
  if(!FEUok){if(!monPret.feu){monPret.feu=true;ensureFeu().then(()=>{if(FEUok&&view=="mon")monKeep()})}return'<small>Chargement…</small>'}
  const g=jMatchs(n).find(g=>!enCoulisses(g.d));if(!g)return'<small>Aucun match trouvé cette saison.</small>';
  return`<div class="mjm"><span><b class="mbadge">Dernier match</b>vs ${esc(AB[g.adv]||shortT(g.adv))} · ${esc(jourCourt(g.d))}</span><span class="mjl">${[[g.j.pts,"pts"],[g.j.trb,"reb"],[g.j.ast,"pd"]].map(([v,l])=>`<span><b>${v==null?"–":esc(v)}</b> ${l}</span>`).join("")}</span></div>`+monTendance(n)+monVideo(g)}
const monPli=(k,cls,tete,corps)=>`<details class="${cls}" data-mpli="${esc(k)}"${monOuvert.has(k)?" open":""}><summary>${tete}</summary><div class="mnpc">${corps}</div></details>`;
function monJoueur(n){const t=teamOfPlayer(n),nx=monProchain(t).replace(/<\/?(span|b)>/g,"");
  return monPli("p:"+n,"mjou",`${avatar(n,t,48)}<span class="mnfn"><b>${esc(n)}</b>${t?`<small>${esc(t)}</small>`:""}<em>${nx||"Voir son actualité"}</em></span>${monSuiviB("data-mpr",n)}`,
    monStatut(n)+monDernier(n)+`<button type="button" class="mnplus" data-player="${esc(n)}">Fiche joueur ›</button>`)}
function monEquipe(t,i,G){const nx=G.next.find(x=>x[0]==t),lt=G.last.find(x=>x[0]==t);let d="",p="";
  if(lt){const x=lt[1],ext=x.ext==t,adv=ext?x.dom:x.ext,k=cleMatch(x.d,x.dom),pour=ext?x.sExt:x.sDom,contre=ext?x.sDom:x.sExt,cache=matchMasque(k);
    d=`<div class="mtl der"><small>Dernier match</small><span>vs ${esc(AB[adv]||shortT(adv))} · ${esc(jourCourt(x.dateParis))}</span>${cache?`<button type="button" class="mscore" data-sz="${esc(k)}">${ICO.cadenas} Score masqué<em>Voir</em></button>`:`<b class="${pour>contre?"v":"d"}">${pour} – ${contre}<em>${pour>contre?"Victoire":"Défaite"}</em></b>`}</div>`}
  if(nx){const x=nx[1],adv=x.ext==t?x.dom:x.ext;p=`<div class="mtl nx"><small>${etatMatch(x)=="encours"?"En cours":"Prochain match"}</small>${ecu(adv,34)}<span>vs ${esc(shortT(adv))}<small>${esc(adv.replace(" "+shortT(adv),"").replace(/ Trail$/,""))}</small></span><em>${esc(heureC(x))}<small>${esc(fdate(x).split(" · ")[0])}</small></em></div>`}
  return monPli("t:"+t,"mteam",`${ecu(t,44)}<span class="mnfn"><b>${esc(shortT(t))}</b><small>${esc(t)}</small><em>${i?"Équipe suivie":"Équipe de cœur"}</em></span><button type="button" class="mncoeur" data-mcoeur="${esc(t)}" aria-pressed="${!i}" aria-label="${i?"Choisir comme équipe de cœur":"Équipe de cœur"}">${i?"♡":"♥"}</button>${monSuiviB("data-mtc",t)}`,
    `<div class="mtrow">${monForme(t)}${d}</div>${p}${monNouvelles(t)}<button type="button" class="mnplus fin" data-team="${esc(t)}">Page de l'équipe ›</button>`)}
function monFavoris(){const G=monGames(),cats=[["mercato","Mercato"],["blessures","Blessures"],["francais","Français"],["draft","Rookies"]],teams=Object.keys(COL).sort((a,b)=>shortT(a).localeCompare(shortT(b),"fr"));
  let h=`<h3 class="msec">Mes joueurs<small>${MON.players.length} suivi${MON.players.length>1?"s":""}</small></h3>`+(MON.players.length?MON.players.map(monJoueur).join(""):'<p class="empty">Tu ne suis pas encore de joueur.</p>');
  h+=`<h3 class="msec">Mes équipes<small>${MON.teams.length} suivie${MON.teams.length>1?"s":""}</small></h3>`+(MON.teams.length?MON.teams.map((t,i)=>monEquipe(t,i,G)).join(""):'<p class="empty">Tu ne suis pas encore d’équipe.</p>');
  h+=`<h3 class="msec" id="monAj">Ajouter un favori</h3><div class="mpl"><input class="in" id="monIn" type="search" autocomplete="off" placeholder="Rechercher un joueur ou une équipe" aria-label="Rechercher un joueur ou une équipe"><button type="button" class="mchip" data-mpa>Ajouter</button></div><p class="merr" id="monErr" hidden></p><div id="monSug"></div><button type="button" class="mnlarge" data-go="daily">+ Découvrir des joueurs</button>
  <details class="med-s" data-meds="e"${monSec.e?" open":""}><summary><span>Toutes les équipes</span></summary><div class="eqg" role="group" aria-label="Mes équipes">${teams.map(t=>`<label class="eqc"><input type="checkbox" data-mtc="${esc(t)}"${MON.teams.includes(t)?" checked":""} aria-label="${esc(t)}">${ecu(t,34)}<span>${esc(shortT(t))}</span></label>`).join("")}</div></details>
  <details class="med-s" data-meds="s"${monSec.s?" open":""}><summary><span>Mes sujets</span></summary><div class="mchips">${cats.map(([c,t])=>`<button type="button" class="mchip${MON.cats.includes(c)?" on":""}" data-mc="${c}" aria-pressed="${MON.cats.includes(c)}">${t}</button>`).join("")}</div></details>`;
  h+=monObserves();
  const n=Object.keys(scEtat().obs).length;if(n){if(FEUok)scSuivre();const ev=scVoile()?[]:scEvolutions().slice(0,3);h+=`<div class="sc"><button type="button" class="dp-ligne" data-scvue="coll" data-sconglet="observes"><span><b>NBA Scout</b><small>${n} joueur${n>1?"s":""} sous observation</small></span><span aria-hidden="true">›</span></button>${ev.length?scListeEv(ev):""}</div>`}
  return h}
/* ---- Mon fil ---- */
function monFil(){const N=monNonLus(),garde=items.concat(ARCH).filter((o,i,L)=>favs.has(o.id)&&L.findIndex(x=>x.id==o.id)==i);
  const base=monLf=="gardes"?garde:monLf=="nonlus"?N:monSuivisArticles(),L=base.filter(o=>(!monCat||catsOf(o).includes(monCat))&&monVise(o)).sort(byDate),n=20+monPlus;
  let h=`<h3 class="msec">Mon fil personnalisé${monSz()}</h3>`+monSeg("data-mlf",monLf,[["nonlus","Non lus "+N.length],["tout","Tout"],["gardes","Sauvegardés"]])+monSeg("data-mcat",monCat,[["","Tous"],["matchs","Matchs"],["mercato","Mercato"],["blessures","Blessures"],["grands","Grands formats"]])+(monQuiListe().length>1?monQuiChoix().replace(/<div class="mnf".*?<\/div>/,""):"");
  let jour="";
  h+=L.slice(0,n).map(o=>{const d=dkey(o.date),t=d!=jour?`<h4 class="mnj">${esc(jourCourt(d))}</h4>`:"";jour=d;return t+monLigne(o,1)}).join("");
  if(!L.length)h+=`<p class="empty">${monLf=="gardes"?"Aucun article sauvegardé pour l'instant : le marque-page garde un article, lu ou non.":!monOn()?"Suis un joueur ou une équipe pour remplir ton fil.":monCat||monQui!="tout"?"Aucun article avec ce filtre.":monLf=="nonlus"?"Tout est lu.":"Rien de récent autour de tes favoris."}</p>`;
  if(L.length>n)h+=`<button type="button" class="mchip mnmore" data-mplus>Voir plus d'articles</button>`;
  return h}
/* ---- Médias : les vidéos et les podcasts des favoris, avec les lecteurs du site ---- */
const MVK="nba:vgardes",monVg=()=>{try{const L=JSON.parse(localStorage.getItem(MVK));return Array.isArray(L)?L:[]}catch(e){return[]}};
const monVideoC=v=>{const j=monCible().J.find(n=>stA(v,n)),t=monCible().T.find(t=>stSujet(v).includes(t)),on=monVg().includes(v.youtubeId);
  return`<div class="mnmed">${stCarte(v,false,j?"Parce que tu suis "+j:t?"Parce que tu suis les "+shortT(t):"",j)}<button type="button" class="mnsv" data-mvs="${esc(v.youtubeId)}" aria-pressed="${on}">${ICO.garde}<span>${on?"Sauvegardée":"Sauvegarder"}</span></button></div>`};
function monCharge(k,p){if(monPret[k])return;monPret[k]=true;p().then(()=>{monPret[k+"ok"]=true;if(view=="mon")monKeep()}).catch(()=>{monPret[k]=false})}
function monMedias(){monCharge("v",stPrep);monCharge("o",oaCharger);
  const c=monCible(),vg=monVg(),V=monMf=="sauves"?STA.filter(v=>vg.includes(v.youtubeId)):STA.filter(v=>c.J.some(n=>stA(v,n))||stSujet(v).some(t=>c.T.includes(t))).sort((a,b)=>String(b.publie).localeCompare(String(a.publie))),
    E=!OA?[]:monMf=="sauves"?OA.L.filter(e=>oaSauve(e.id)):OA.L.filter(e=>c.J.some(n=>oaEst(e.joueurs,n))||c.T.some(t=>e.equipes.includes(t))).sort((a,b)=>b.publie.localeCompare(a.publie));
  const max=(monMf=="tout"?4:12)+monPlus;
  let h=`<h3 class="msec">Mes médias${monSz()}</h3><p class="mon-s">Vidéos et podcasts liés à tes favoris.</p>`+monSeg("data-mmf",monMf,[["tout","Tout"],["videos","Vidéos"],["podcasts","Podcasts"],["sauves","Sauvegardés"]])+(monMf=="sauves"?"":monQuiChoix());
  if(!monOn()&&monMf!="sauves")return h+'<p class="empty">Suis un joueur ou une équipe : leurs vidéos et podcasts arrivent ici.</p><button type="button" class="mchip on" data-madd>Choisir mes favoris</button>';
  const plus=L=>L.length>max?`<button type="button" class="mchip mnmore" data-mplus>Voir plus</button>`:"";
  if(monMf!="podcasts")h+=`<h3 class="msec">À regarder${monMf=="tout"&&V.length>max?monVoirTout("Tout voir",'data-mmf="videos"'):""}</h3>`+(V.length?V.slice(0,max).map(monVideoC).join("")+(monMf=="tout"?"":plus(V)):`<p class="empty">${monMf=="sauves"?"Aucune vidéo sauvegardée.":"Aucune vidéo récente sur cette sélection."}</p>`);
  if(monMf!="videos")h+=`<h3 class="msec">À écouter<small>en français</small></h3>`+(!OA?`<p class="fpn">${monPret.ook?"Podcasts momentanément indisponibles.":"Chargement des podcasts…"}</p>`:E.length?E.slice(0,max).map(e=>oaCarte(e,{ctx:"mon",n:{fj:c.J.find(n=>oaEst(e.joueurs,n)),ft:c.T.find(t=>e.equipes.includes(t))}})).join("")+(monMf=="tout"&&E.length>max?monVoirTout("Tout voir",'data-mmf="podcasts"'):plus(E)):`<p class="empty">${monMf=="sauves"?"Aucun épisode sauvegardé.":"Aucun épisode récent sur cette sélection."}</p>`);
  return h}
/* ---- Mon espace ---- */
const monLigneE=(k,titre,detail,corps)=>monPli("e:"+k,"mnacc",`<span class="mnfn"><b>${titre}</b><small>${detail}</small></span><i aria-hidden="true">›</i>`,corps);
const monInter=(attr,on,titre,detail,off)=>`<button type="button" class="mninter" ${attr} role="switch" aria-checked="${on}"${off?" disabled":""}><span><b>${titre}</b><small>${detail}</small></span><i aria-hidden="true"></i></button>`;
function monMatchVu(x){const k=cleMatch(x.d,x.dom),vu=!matchMasque(k),corps=`${duo(x.ext,x.dom)}<span><b>${esc(shortT(x.ext))}${vu?" "+esc(x.sExt)+" – "+esc(x.sDom)+" ":" – "}${esc(shortT(x.dom))}</b><small>${vu?esc(longDate(x.dateParis)):ICO.cadenas+" Score masqué · Safe Zone · Voir"}</small></span>`;
  return vu?`<div class="mdv-l">${corps}</div>`:`<button type="button" class="mdv-l" data-sz="${esc(k)}" aria-label="Voir le score : ${esc(shortT(x.ext))} – ${esc(shortT(x.dom))}">${corps}<i aria-hidden="true">›</i></button>`}
function monEspace(){monCharge("v",stPrep);monCharge("o",oaCharger);
  const F=items.concat(ARCH).filter((o,i,L)=>favs.has(o.id)&&L.findIndex(x=>x.id==o.id)==i).sort(byDate),vg=monVg(),V=STA.filter(v=>vg.includes(v.youtubeId)),E=OA?OA.L.filter(e=>oaSauve(e.id)):[],C=window.cuGardesN?cuGardesN():0;
  const G=typeof MG!="undefined"?MG.liste().filter(g=>g.ext&&g.dom):[],GA=G.filter(g=>PG.etat("fm:"+g.k)!="fini"),M=monGames().manques.filter(x=>!PG.connu("sc:"+cleMatch(x.d,x.dom),1)).sort((a,b)=>String(b.dateParis).localeCompare(String(a.dateParis))).slice(0,5);
  const cours=items.filter(o=>PG.etat("a:"+o.id)=="partiel"&&!estLu(o.id)).sort(byDate).slice(0,5),vus=STA.filter(v=>vueVideo(v.youtubeId)).slice(0,5),J_=window.CUM?CUM.historique():"",ns=F.length+V.length+E.length+C;
  let h=`<h3 class="msec">Mon activité</h3>`;
  h+=monLigneE("s","Mes sauvegardes",ns?compte(ns,"contenu")+" · articles, vidéos, podcasts":"Rien de sauvegardé pour l'instant",(F.length?`<div class="mnl">${F.slice(0,5).map(monArt).join("")}</div>${F.length>5?monVoirTout("Tous mes articles",'data-mtab="fil" data-mlf="gardes"'):""}`:"")+(V.length+E.length?monVoirTout("Mes vidéos et podcasts sauvegardés",'data-mtab="medias" data-mmf="sauves"'):"")+(C?`<button type="button" class="dp-ligne" data-go="videos"><span><b>Gardés depuis My Catch Up</b><small>${compte(C,"contenu")}, dans À revoir</small></span><span aria-hidden="true">›</span></button>`:"")||'<p class="fpn">Le marque-page garde un article, une vidéo ou un épisode.</p>');
  h+=monLigneE("m","Mes matchs à regarder",GA.length+M.length?compte(GA.length+M.length,"match")+" à consulter":"Aucun match en attente",GA.slice(0,5).map(monGardeMatch).join("")+(M.length?`<div class="mdv">${M.map(monMatchVu).join("")}</div>`:"")+(G.length>GA.length?`<h4 class="mnj">Matchs gardés déjà vus</h4>${G.filter(g=>!GA.includes(g)).slice(0,5).map(monGardeMatch).join("")}`:"")||'<p class="fpn">Garde un match depuis sa fiche pour le retrouver ici.</p>');
  h+=monLigneE("h","Mon historique","Reprendre ma lecture et mes vidéos",(cours.length?`<h4 class="mnj">Lecture commencée</h4><div class="mnl">${cours.map(monArt).join("")}</div>`:"")+(vus.length?`<h4 class="mnj">Vidéos vues</h4>${vus.map(monVideoC).join("")}`:"")||'<p class="fpn">Rien à reprendre.</p>');
  h+=monLigneE("j","Mes votes et jeux","Mes votes MVP, Daily Pick et NBA Scout",(J_?J_.replace(/class="wrap cum-hist"/g,'class="cum-hist"'):'<p class="fpn">Pas encore de vote.</p>')+`<button type="button" class="dp-ligne" data-go="daily"><span><b>Daily Pick et NBA Scout</b><small>Un joueur à découvrir par jour</small></span><span aria-hidden="true">›</span></button>`);
  const A=window.mnAlertes?mnAlertes.etat():{dispo:false,actif:{}},al=(k,t,d)=>monInter(`data-malerte="${k}"`,!!A.actif[k],t,d,!A.dispo);
  h+=`<h3 class="msec">Mes préférences</h3><div class="mnl mnprefs">${monInter("data-msz",nsOn(),"Safe Zone","Masquer les résultats et les spoilers")}${al("nuit","Ma nuit est prête","Notification le matin")}${al("moi","Alertes de mes favoris","Quand un article en parle")}${al("fin","Fin de mes matchs","Sans le score ; ceux de la nuit à 7 h")}${al("articles","Nouveaux articles","3 par jour au maximum")}</div>`;
  if(!A.dispo)h+=`<p class="fpn">${A.iphone?"Sur iPhone, les alertes demandent d'installer le site sur l'écran d'accueil.":"Les alertes ne sont pas disponibles sur ce navigateur."}</p>`;else if(A.avis)h+=`<p class="merr" role="status">${esc(A.avis)}</p>`;
  h+=`<h3 class="msec">Mon profil de fan</h3><p class="mon-s">${compte(MON.players.length,"joueur")||"Aucun joueur"} · ${compte(MON.teams.length,"équipe")||"aucune équipe"}. Préférences gardées sur cet appareil seulement.</p>${monVoirTout("Modifier mes favoris",'data-mtab="favoris"')}
  <div class="pg-raz"><button type="button" class="mrst" data-pgraz>Effacer mon historique de consultation</button>${monOn()?'<button type="button" class="mrst" data-mreset>Tout effacer mes favoris</button>':""}</div>`;
  return h}
const monSec={e:false,s:false};
document.addEventListener("toggle",e=>{const d=e.target&&e.target.dataset;if(!d)return;if(d.meds)monSec[d.meds]=e.target.open;if(d.mpli)e.target.open?monOuvert.add(d.mpli):monOuvert.delete(d.mpli)},true);
function monPage(){const el=$("vMon");if(!el)return;
  const suivis=[compte(MON.players.length,"joueur"),compte(MON.teams.length,"équipe")].filter(Boolean).join(" · ");
  let h=`<div class="wrap mon"><div class="monh"><span class="mnav" aria-hidden="true">★</span><div><h2>Mon <span>NBA</span></h2><p>${suivis?suivis+" suivi"+(MON.players.length?"":"e")+(MON.teams.length+MON.players.length>1?"s":""):"Ton NBA, à ta façon."}</p></div><button type="button" class="mnadd" data-madd>+ Suivre</button></div>
  <div class="mntabs" role="tablist" aria-label="Mon NBA">${MNT.map(([k,l])=>`<button type="button" role="tab" data-mtab="${k}" aria-selected="${monTab==k}">${l}</button>`).join("")}</div>`;
  const d=monTab=="moi"&&CAL&&Object.keys(CAL.jours).sort().find(d=>CAL.jours[d].some(x=>x.sExt!=null)&&enCoulisses(d));
  if(d)h+=`<p class="fpn" role="status">${esc(nightLabel(d))} en cours : ses résultats s'afficheront quand tous les matchs seront complets.</p>`;
  h+=`<div class="mnpan" role="tabpanel" data-t="${monTab}">${({moi:monPourMoi,favoris:monFavoris,fil:monFil,medias:monMedias,espace:monEspace})[monTab]()}</div></div>`;
  el.innerHTML=h;
  if(monTab=="moi"&&monOn())monCharge("v",stPrep)}
function monOnglet(t){monTab=t;monPlus=0;monKeep();const b=document.querySelector("#vMon .mntabs");if(b){const p=document.querySelector("#vMon .mnpan"),haut=b.offsetHeight+(document.querySelector(".mast")||{}).offsetHeight;if(p&&p.getBoundingClientRect().top<haut-4)scrollBy(0,p.getBoundingClientRect().top-haut)}}
function monEditer(){monTab="favoris";monKeep();const i=$("monIn");if(i){$("monAj").scrollIntoView({block:"start"});scrollBy(0,-120);i.focus({preventScroll:true})}}
function monToggle(k,v){const a=MON[k],i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);monPret.vide=true;monSave();monKeep();monCard()}
/* redessiner sans perdre la place, la saisie en cours ni le curseur */
function monKeep(){const y=scrollY,i=$("monIn"),v=i?i.value:"",f=!!i&&document.activeElement===i;monPage();const n=$("monIn");if(n&&v&&!monPret.vide){n.value=v;n.dispatchEvent(new Event("input",{bubbles:true}))}if(n&&f)n.focus({preventScroll:true});monPret.vide=false;scrollTo(0,y)}
/* un article lu dans le lecteur sort des non-lus */
function lecturePrise(id){const L=lcLire();if(L.lu[id]&&!L.non[id])return;lcMarquer(id,true)}
document.addEventListener("mn-alertes",()=>{if(view=="mon"&&monTab=="espace")monKeep()});
document.addEventListener("click",e=>{const g=t=>e.target.closest&&e.target.closest(t);let b;
  if(b=g("#vMon [data-mconf]")){e.preventDefault();const v=b.dataset.mpr||b.dataset.mtc;if(confirm("Ne plus suivre "+v+" ?"))monToggle(b.dataset.mpr?"players":"teams",v);return}
  if(b=g("[data-mcoeur]")){e.preventDefault();const t=b.dataset.mcoeur;MON.teams=[t,...MON.teams.filter(x=>x!=t)];monSave();return monKeep()}
  if(b=g("[data-mtc]"))return monToggle("teams",b.dataset.mtc);
  if(b=g("[data-mc]"))return monToggle("cats",b.dataset.mc);if(b=g("[data-mpr]"))return monToggle("players",b.dataset.mpr);
  if(g("[data-pgraz]")){if(confirm("Effacer ton historique de consultation, dont les articles lus ? Tes favoris, tes contenus sauvegardés et tes réglages restent.")){PG.effacer();rerender();monKeep();monCard()}return}
  if(g("[data-mreset]")){if(!confirm("Ne plus suivre aucun joueur ni aucune équipe ?"))return;MON.teams=[];MON.players=[];MON.cats=[];monQui="tout";monSave();monKeep();return monCard()}
  if(b=g("[data-mst]")){ST=monStories();const i=+b.dataset.mst;if(ST[i])monStVu.add(ST[i].id);b.classList.add("seen");return stOpen(i)}
  if(g("[data-madd]"))return monEditer();
  if(b=g("#vMon [data-mtab]")){if(b.dataset.mlf)monLf=b.dataset.mlf;if(b.dataset.mmf)monMf=b.dataset.mmf;return monOnglet(b.dataset.mtab)}
  if(b=g("#vMon [data-mlf]")){monLf=b.dataset.mlf;monPlus=0;return monKeep()}
  if(b=g("#vMon [data-mmf]")){monMf=b.dataset.mmf;monPlus=0;return monKeep()}
  if(b=g("#vMon [data-mqui]")){monQui=b.dataset.mqui;monPlus=0;return monKeep()}
  if(b=g("#vMon [data-mcat]")){monCat=b.dataset.mcat;monPlus=0;return monKeep()}
  if(g("#vMon [data-mplus]")){monPlus+=10;return monKeep()}
  if(b=g("[data-mlu]"))return lcMarquer(b.dataset.mlu,b.dataset.v=="1");
  if(g("[data-msz]")){$("nsp").click();return setTimeout(monKeep)}
  if(b=g("[data-malerte]")){if(window.mnAlertes)mnAlertes.regler(b.dataset.malerte,b.getAttribute("aria-checked")!="true");return}
  if(g("[data-mcal]")){stTab="k";return go("stats")}
  if(b=g("[data-mvs]")){const id=b.dataset.mvs,L=monVg();try{localStorage.setItem(MVK,JSON.stringify(L.includes(id)?L.filter(x=>x!=id):[id,...L].slice(0,100)))}catch(x){}return monKeep()}
  if(b=g("[data-mfav]")){const id=b.dataset.mfav;favs.has(id)?favs.delete(id):favs.add(id);try{localStorage.setItem("nba:fav",JSON.stringify([...favs]))}catch(x){}gardes();return monKeep()}
  if(b=g("[data-mpick]")){const n=b.dataset.mpick;if(!MON.players.includes(n)){MON.players.push(n);monSave()}monPret.vide=true;monKeep();monCard();return}
  if(g("[data-mpa]"))monAdd()});
document.addEventListener("change",e=>{if(e.target&&e.target.classList&&e.target.classList.contains("mnqui")){monQui=e.target.value||"tout";monPlus=0;monKeep()}});
const monEqCherche=q=>q.length<2?[]:TEAMS.filter(t=>!MON.teams.includes(t)&&nrm(t).includes(q)).slice(0,4);
document.addEventListener("input",e=>{if(e.target&&e.target.id=="monIn"){const R=sgFind(e.target.value),T=monEqCherche(nrm(e.target.value));$("monSug").innerHTML=(T.length?`<div class="mchips">${T.map(t=>`<button type="button" class="mchip" data-mtc="${esc(t)}">+ ${esc(t)}</button>`).join("")}</div>`:"")+(R.q?(R.p.length?`<div class="sgl" role="listbox" aria-label="Suggestions">${sgRows(R,"data-mpick")}</div>`:T.length?"":`<p class="mon-s">Aucun joueur ni équipe ne correspond.</p>`):"");const er=$("monErr");if(er)er.hidden=true}});
document.addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target&&e.target.id=="monIn"){e.preventDefault();monAdd()}});
function monAdd(){const i=$("monIn"),v=(i.value||"").trim(),er=$("monErr"),R=sgFind(v),c=R.p,f=c.length&&(c.length==1||nrm(c[0])==R.q)?c[0]:null,T=monEqCherche(nrm(v));
  if(!f&&!c.length&&T.length==1)return monToggle("teams",T[0]);
  if(!f){er.textContent=!v?"Entre un nom de joueur ou d'équipe.":(c.length>1||T.length>1?"Plusieurs résultats. Précise le nom ou choisis dans la liste.":"Nom introuvable. Choisis dans la liste.");er.hidden=false;return}
  if(!MON.players.includes(f)){MON.players.push(f);monSave()}monPret.vide=true;monKeep();monCard()}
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
