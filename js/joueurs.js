/* Pick & Scroll · Joueurs : noms, recherche, statistiques d'une fiche */
/* noms écrits autrement dans les articles que dans les feuilles de match ; entraîneurs, dirigeants et légendes cités dans « joueurs » : jamais proposés comme joueurs */
const NONJ=new Set(["adam silver","magic johnson","oscar robertson","brad stevens","ime udoka","jamahl mosley","erik spoelstra","adam caporn","steve kerr","charles lee","j.b. bickerstaff","jb bickerstaff","taylor jenkins","doug christie","rick carlisle","freddy fauthoux","joe mazzulla","rodrigue beaubois"]);
const kn=n=>nrm(canon(n));
/* équipe actuelle = équipe de la dernière feuille de match (stats/effectifs.json) ; à défaut seulement, l'équipe la plus citée avec lui */
const teamOfPlayer=n=>{const e=EFF[kn(n)];if(e&&COL[e])return e;const c={};items.forEach(o=>{if((o.joueurs||[]).includes(n)&&(o.equipes||[]).length==1)c[o.equipes[0]]=(c[o.equipes[0]]||0)+1});return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||""};
/* suggestions de recherche : sans accents ni casse, préfixes du prénom ou du nom, surnoms courants, tolérance aux fautes */
const nrm=t=>String(t||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[’']/g,"'"),
  SUF=/^(jr|sr|ii|iii|iv)\.?$/,
  ALIAS={wemby:"Victor Wembanyama",kd:"Kevin Durant",bron:"LeBron James","king james":"LeBron James",lbj:"LeBron James","greek freak":"Giannis Antetokounmpo",sga:"Shai Gilgeous-Alexander",cp3:"Chris Paul",ad:"Anthony Davis",dame:"Damian Lillard",ant:"Anthony Edwards",jokic:"Nikola Jokic",luka:"Luka Doncic",cavs:"Cleveland Cavaliers",wolves:"Minnesota Timberwolves",mavs:"Dallas Mavericks",sixers:"Philadelphia 76ers",blazers:"Portland Trail Blazers",knicks:"New York Knicks"};
let SGN=null,SGK=-1;
function sgNames(){if(SGN&&SGK==items.length)return SGN;const c={};items.forEach(o=>(o.joueurs||[]).forEach(n=>c[n]=(c[n]||0)+1));
  const M={};[...new Set([...Object.keys(c),...Object.keys(PT)])].filter(n=>hasPlayer(n)&&!NONJ.has(nrm(n))).forEach(n=>{const k=kn(n),x={n,k,w:k.split(/[\s-]+/),c:c[n]||0};if(!M[k]||x.c>M[k].c)M[k]=x});SGN=Object.values(M);SGK=items.length;return SGN}
function sgScore(q,x){const nn=x.k,w=x.w,ws=w.filter(t=>!SUF.test(t)),last=ws[ws.length-1]||"";if(nn==q)return 100;if(nn.startsWith(q))return 90;if(last.startsWith(q))return 85;if(w[0].startsWith(q))return 80;
  const qt=q.split(/\s+/);if(qt.length>1&&qt.every(t=>w.some(y=>y.startsWith(t))))return 88;if(w.some(y=>y.startsWith(q)))return 70;return q.length>=3&&nn.includes(q)?40:0}
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]==b[j-1]?0:1)):j}return d[a.length][b.length]}
function sgTeams(q){const al=ALIAS[q];return(typeof TEAMS!="undefined"?TEAMS:Object.keys(COL)).filter(n=>{const k=nrm(n),sh=nrm(shortT(n));return(al&&al==n)||k.split(" ").some(w=>w.startsWith(q))||sh.startsWith(q)||k.startsWith(q)})}
function sgFind(raw){const q=nrm(raw).trim().replace(/\s+/g," ");if(!q)return{p:[],t:[],fz:false};const N=sgNames(),al=ALIAS[q];
  let p=N.map(x=>({x,s:(al&&x.n==al)?95:sgScore(q,x)})).filter(r=>r.s>0).sort((a,b)=>b.s-a.s||b.x.c-a.x.c||a.x.n.localeCompare(b.x.n)).map(r=>r.x.n);
  const t=sgTeams(q).slice(0,3);
  let fz=false;if(!p.length&&!t.length&&q.length>=4){const tol=q.length>=7?2:1;p=N.map(x=>({x,d:Math.min(...x.w.map(w=>lev(q,w.slice(0,q.length+1))),lev(q,x.k))})).filter(r=>r.d<=tol).sort((a,b)=>a.d-b.d||b.x.c-a.x.c).map(r=>r.x.n);fz=p.length>0}
  return{p:p.slice(0,6),t,fz,q}}
function sgHl(name,q){const nn=nrm(name),i=q?nn.indexOf(q.split(" ").sort((a,b)=>b.length-a.length)[0]):-1;if(i<0)return esc(name);const L=q.split(" ").sort((a,b)=>b.length-a.length)[0].length;return esc(name.slice(0,i))+"<mark>"+esc(name.slice(i,i+L))+"</mark>"+esc(name.slice(i+L))}
function sgRows(R,attr){const rows=R.p.map(n=>{const t=teamOfPlayer(n);return`<button type="button" class="sg" role="option" ${attr}="${esc(n)}">${avatar(n,t,36)}<span class="sgt"><b>${sgHl(n,R.q)}</b><small>${esc(t?shortT(t):"Joueur")}</small></span><span aria-hidden="true">›</span></button>`}).join("");return rows}
function sgHtml(raw){const R=sgFind(raw);if(!R.q)return"";
  if(!R.p.length&&!R.t.length)return`<p class="sgh">Aucun joueur ne correspond à « ${esc(raw.trim())} »</p><p class="mon-s">Essaie le nom de famille, ou seulement le début du prénom.</p>`;
  return`<div class="sgl" role="listbox" aria-label="Suggestions">${R.p.length?`<p class="sgh">${R.fz?"Tu cherchais peut-être":"Joueurs"}</p>`+sgRows(R,"data-player"):""}${R.t.length?'<p class="sgh">Équipes</p>'+R.t.map(t=>`<button type="button" class="sg" role="option" data-team="${esc(t)}">${ecu(t,30)}<span class="sgt"><b>${sgHl(t,R.q)}</b><small>Équipe</small></span><span aria-hidden="true">›</span></button>`).join(""):""}</div>`}
const eqChips=L=>{const T=[...new Set(L||[])].filter(t=>COL[t]).slice(0,4);return T.length?`<p class="rdmeta">Les équipes</p><div class="jchips">${T.map(t=>`<button type="button" class="jchip" data-team="${esc(t)}">${ecu(t,34)}${esc(shortT(t))}</button>`).join("")}</div>`:""};
const jChips=L=>L.length?`<div class="jchips">${L.map(n=>`<button type="button" class="jchip" data-player="${esc(n)}">${avatar(n,teamOfPlayer(n),34)}${esc(n)}</button>`).join("")}</div>`:"";
let curPlayer="",prevView="home",FJ={onglet:"actu",cat:"",n:""};
/* ---- Fiche joueur : percentiles calculés dans le navigateur sur les feuilles de match (aucune note inventée) ---- */
const FPMIN={g:8,mn:15};
const FPM=[["pts","Points","pts/m",1],["trb","Rebonds","reb/m",1],["ast","Passes","pd/m",1],["stl","Interceptions","int/m",1],["blk","Contres","ct/m",1],["t3","Adresse à 3 points","%",0],["t2","Adresse à 2 points","%",0]];
let MOY=null,MOYp=null;
function ensureMoy(){if(MOY)return Promise.resolve();if(!MOYp)MOYp=fetch("stats/moyennes.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.joueurs)MOY=j}).catch(()=>{}).finally(()=>{MOYp=null});return MOYp}
async function fpRender(n){const box=$("fpr");if(!box)return;await ensureMoy();if(curPlayer!=n||!$("fpr"))return;
  if(!MOY){box.innerHTML='<p class="fpn">Statistiques indisponibles pour le moment.</p>';return}
  if(nsOn()&&!RV.has("player|"+n)){box.innerHTML=szBox("player|"+n,"","Les statistiques sont");box.hidden=false;return}
  const c=MOY.joueurs[kn(n)],pool=Object.values(MOY.joueurs).filter(x=>x.g>=FPMIN.g&&x.mn>=FPMIN.mn);
  if(!c){box.hidden=true;return}
  if(!pool.includes(c)){box.innerHTML=`<h3 class="tsec">Fiche joueur</h3><p class="fpn">Pas assez de matchs pour une comparaison fiable : il faut au moins ${FPMIN.g} matchs et ${FPMIN.mn} minutes de jeu en moyenne (${c.g} match${c.g>1?"s":""} joué${c.g>1?"s":""} pour l'instant).</p>`;box.hidden=false;return}
  const rows=FPM.map(([k,l,u,d])=>{const v=c.v[k];if(v==null)return"";const lo=pool.filter(x=>x.v[k]!=null&&x.v[k]<v).length,eq=pool.filter(x=>x.v[k]!=null&&x.v[k]==v).length,tot=pool.filter(x=>x.v[k]!=null).length,pc=Math.round(100*(lo+eq/2)/tot),top=Math.max(1,100-pc);
    return `<div class="fpr"><span class="fl">${l}</span><span class="fv">${v.toFixed(d?1:1).replace(".",",")}<small>${u}</small></span><span class="fb" role="img" aria-label="${l} : mieux que ${pc} % des joueurs"><i style="width:${Math.max(3,pc)}%"></i></span><span class="fo">${pc>=50?"Top "+top+" %":"Mieux que "+pc+" %"}</span></div>`}).join("");
  box.innerHTML=`<h3 class="tsec">Fiche joueur</h3><div class="fp">${rows}</div><p class="fpn">${MOY.depuis?"Depuis le "+esc(longDate(MOY.depuis)):"Saison 2026-27"} · ${c.g} matchs · ${Math.round(c.mn)} min par match · matchs jusqu'au ${esc(longDate(MOY.maj))}. Comparé à ${pool.length} joueurs de rotation.</p><details class="fpm"><summary>Comment c'est calculé</summary><p>Moyennes par match de la saison régulière (la finale de la NBA Cup ne compte pas), les mêmes que dans les Leaders (source : ${esc(MOY.source||"Basketball-Reference")}). Chaque barre indique la part des ${pool.length} joueurs comparés qui font moins bien que lui. Sont comparés les joueurs ayant disputé au moins ${FPMIN.g} matchs à ${FPMIN.mn} minutes de moyenne ou plus. Le poste n'est pas disponible dans nos données : la comparaison se fait donc sur l'ensemble de la ligue, un pivot est naturellement devant aux rebonds et aux contres. L'adresse à 3 points est le pourcentage de tirs à trois points réussis (au moins 25 tentés sur la saison pour être comparé) et l'adresse à 2 points celui des tirs à deux points (au moins 40 tentés). Les lancers francs ne sont pas comptés. Aucune note globale n'est calculée.</p></details>`;box.hidden=false}
/* derniers matchs joués, tirés des feuilles de match (rien d'estimé) */
function jMatchs(n){const k=kn(n),L=[];Object.values(FEU||{}).forEach(m=>(m.equipes||[]).forEach(E=>{const j=(E.joueurs||[]).find(x=>kn(x.joueur)==k);if(!j||!j.mp||j.mp=="0:00")return;
  const ext=E.equipe==m.ext;L.push({d:m.date,eq:E.equipe,j,adv:ext?m.dom:m.ext,ext,pour:ext?m.sExt:m.sDom,contre:ext?m.sDom:m.sExt})}));return L.sort((a,b)=>b.d.localeCompare(a.d))}
const jNb=(v,l)=>`<div><b>${v==null?"–":esc(v)}</b><small>${l}</small></div>`;
async function jmRender(n){if(!$("jm"))return;const cle="player|"+n;
  if(nsOn()&&!RV.has(cle)){$("jm").innerHTML=szBox(cle,"","La forme et les statistiques sont");return}
  await ensureFeu();const box=$("jm");if(!box||curPlayer!=n)return;const L=jMatchs(n).slice(0,5);
  if(!L.length){box.innerHTML='<h3 class="tsec">Dernier match</h3><p class="fpn">Aucun match joué trouvé dans les feuilles de la saison.</p>';return}
  const x=L[0],ou=g=>(g.ext?"chez les ":"contre les ")+esc(shortT(g.adv)),res=g=>`${g.pour>g.contre?"Victoire":"Défaite"} ${g.pour} – ${g.contre}`;
  box.innerHTML=`<h3 class="tsec">Dernier match</h3><div class="jlast"><p><b>${ou(x)}</b><span>${esc(longDate(x.d))} · ${res(x)}</span></p><div class="jnb">${jNb(x.j.pts,"points")}${jNb(x.j.trb,"rebonds")}${jNb(x.j.ast,"passes")}${jNb(x.j.mp,"minutes")}</div></div>`
   +(L.length>1?`<h3 class="tsec">Forme · ${L.length} derniers matchs joués</h3><table class="jform"><thead><tr><th>Match</th><th>Pts</th><th>Reb</th><th>Pd</th></tr></thead><tbody>${L.map(g=>`<tr><td><i class="${g.pour>g.contre?"v":"d"}">${g.pour>g.contre?"V":"D"}</i>${ou(g)}<small>${esc(longDate(g.d))}</small></td><td>${g.j.pts}</td><td>${g.j.trb}</td><td>${g.j.ast}</td></tr>`).join("")}</tbody></table>`:"")}
function prochain(t){if(!CAL||!t)return"";for(const d of Object.keys(CAL.jours).sort())for(const x of CAL.jours[d])if((x.ext==t||x.dom==t)&&aSuivre(x))return`<div class="mtl pm"><small>${etatMatch(x)=="encours"?"En cours":"Prochain match"}</small><span>${x.ext==t?"chez les "+esc(shortT(x.dom)):"contre les "+esc(shortT(x.ext))}</span><em>${esc(fdate(x))}</em></div>`;return""}
/* la fiche unique : même visuel partout ; un joueur hors du catalogue Découvrir garde l'en-tête simple, sans les onglets biographiques */
function playerPage(){const n=curPlayer;if(!n)return;if(!DPD)dpCharger();if(FJ.n!==n)FJ={onglet:"actu",cat:"",n};const t=teamOfPlayer(n),P=photosOf(n),A=seuls(items.filter(o=>(o.joueurs||[]).includes(n)).sort(byDate)),suivi=MON.players.includes(n);
  const nom=n.split(" ").filter(w=>!/^(jr|sr|ii|iii|iv)\.?$/i.test(w)).pop(),perso=o=>(o.joueurs||[])[0]==n||String(o._t||o.titre).includes(nom),
    R=A.filter(o=>!isGrand(o)&&catsOf(o).some(c=>c=="mercato"||c=="blessures")),N=A.filter(o=>!R.includes(o)&&perso(o)),C=A.filter(o=>!R.includes(o)&&!perso(o)),
    rad=R.some(o=>[].concat(o.rumeur||[]).some(r=>(r.joueurs||[]).includes(n)&&r.type!="sanction")),
    bloc=(titre,L,vide)=>`<h3 class="tsec">${titre}</h3>`+(L.length?`<div class="list">${L.slice(0,3).map(mini).join("")}</div>${L.length>3?`<details class="jplus"><summary>Voir les ${L.length-3} autres</summary><div class="list">${grouped(L.slice(3))}</div></details>`:""}`:`<p class="fpn">${vide}</p>`);
  const cache=nsOn()&&!RV.has("player|"+n),fig=p=>`<figure>${jImg(p,500,n)}<figcaption>${credit(p,true)}</figcaption></figure>`;
  const actu=prochain(t)+'<div id="jm"><p class="fpn">Chargement des matchs…</p></div>'
    +bloc("Actus",N,"Pas encore d'actu dont il soit le sujet.")+bloc("Rumeurs & blessures",R,"Rien à signaler sur ce joueur.")
    +(rad?`<p><button type="button" class="teamgo" data-dossier="${esc(slugD(n))}">Voir son dossier au Radar →</button></p>`:"")
    +(C.length?bloc("Aussi cité dans",C,""):"")
    +(cache?"":'<div id="fpr" class="fprw"><p class="fpn">Calcul de la fiche…</p></div>')
    +(P.length?`<h3 class="tsec">Photos · ${P.length}</h3><div class="jgal">${P.slice(0,2).map(fig).join("")}</div>${P.length>2?`<details class="jplus"><summary>Voir les ${P.length-2} autres photos</summary><div class="jgal">${P.slice(2).map(fig).join("")}</div></details>`:""}`:"");
  const retour=`<button type="button" class="jback" data-jback>← Retour</button>`,f=DPD&&DPD.joueurs.find(x=>x.nom==n);
  $("jC").innerHTML=f?`<div class="dp">${retour}${ficheHTML(f,FJ.cat,FJ.onglet,actu)}</div>`
    :retour+`<div class="jhead">${avatar(n,t,84)}<div><h2 tabindex="-1">${esc(n)}</h2>${t?`<p><button type="button" class="ecu-t" data-team="${esc(t)}">${ecu(t,20)}${esc(t)}</button></p>`:""}</div></div>`
    +`<div class="jact"><button type="button" class="jsuivre" data-follow="${esc(n)}" aria-pressed="${suivi}">${suivi?"★ Suivi":"☆ Suivre"}</button><button type="button" class="shb" data-share="joueur">↗ Partager</button></div>`+actu;
  jmRender(n);fpRender(n)}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-tsuivre]");if(!b)return;const t=b.dataset.tsuivre,i=MON.teams.indexOf(t);if(i<0&&window.umami)try{window.umami.track("suivre_equipe")}catch(x){}i<0?MON.teams.push(t):MON.teams.splice(i,1);monSave();monCard();b.setAttribute("aria-pressed",i<0);b.textContent=i<0?"★ Équipe suivie":"☆ Suivre cette équipe"});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-follow]");if(!b)return;const n=b.dataset.follow,i=MON.players.indexOf(n);if(i<0&&window.umami)try{window.umami.track("suivre_joueur")}catch(x){}i<0?MON.players.push(n):MON.players.splice(i,1);monSave();monCard();b.setAttribute("aria-pressed",i<0);b.textContent=i<0?"★ Suivi":b.closest(".dp-fiche")?"☆ Ajouter à Mon NBA":"☆ Suivre"});
/* actu santé récente dont le joueur est le sujet : même règle dans Mon NBA et le Programme du soir */
function santeDe(n){const nom=n.split(" ").filter(w=>!/^(jr|sr|ii|iii|iv)\.?$/i.test(w)).pop();return items.filter(o=>catsOf(o).includes("blessures")&&(o.joueurs||[]).includes(n)&&((o.joueurs||[])[0]==n||String(o._t||o.titre).includes(nom))&&dkey(o.date)>=ilya(7)).sort(byDate)[0]}
