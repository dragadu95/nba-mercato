/* Pick & Scroll · NBA Watch */
/* ---- NBA Watch : des signaux calculés à partir des feuilles de match, sans IA ni note inventée ; jamais un seul match ---- */
const WCAT=[["explosion","En explosion"],["role","Nouveau rôle"],["revelation","Révélations"],["retour","Retour en forme"],["radar","Sous les radars"],["special","Spécialistes"]];
let WCH=null;
function ageDe(n){const d=Date.parse(((PT||{})[n]||{}).ne);return d?Math.floor((Date.now()-d)/31557600000):null}
function watchCalc(){if(WCH&&WCH.f===FEU)return WCH.l;const M=Object.values(FEU||{}),cup={};M.forEach(m=>{if(m.note=="NBA Cup"&&String(m.date).slice(5,7)=="12")cup[m.date]=(cup[m.date]||0)+1});
  const G={};let fin="";M.forEach(m=>{if(m.note=="NBA Cup"&&cup[m.date]==1||m.partiel||CAL&&enCoulisses(m.date))return;if(m.date>fin)fin=m.date;(m.equipes||[]).forEach(E=>(E.joueurs||[]).forEach(j=>{if(!j.mp||j.mp=="0:00")return;const t=String(j.mp).split(":");
    /* un match sans points, rebonds ou passes n'entre pas dans le calcul ; les autres données absentes restent absentes */
    const v=x=>x==null||x===""?NaN:+x;if([j.pts,j.trb,j.ast].some(x=>isNaN(v(x))))return;
    (G[j.joueur]=G[j.joueur]||[]).push({d:m.date,e:E.equipe,mn:+t[0]+(+t[1]||0)/60,pts:v(j.pts),trb:v(j.trb),ast:v(j.ast),def:v(j.stl)+v(j.blk),fga:v(j.fga),fta:v(j.fta),f3:v(j.fg3),f3a:v(j.fg3a)})}))});
  /* NaN quand la donnée manque : aucune comparaison n'est alors vraie */
  const lim=fin?new Date(Date.parse(fin)-10*864e5).toISOString().slice(0,10):"",som=(L,f)=>L.reduce((a,x)=>a+f(x),0),
    connus=(L,...K)=>{const V=L.filter(x=>K.every(k=>!isNaN(x[k])));return V.length>=Math.max(1,.6*L.length)?V:[]},
    moy=(L,k)=>{const V=connus(L,k);return V.length?som(V,x=>x[k])/V.length:NaN},
    st=L=>{const n=L.length,mn=som(L,x=>x.mn),pra=som(L,x=>x.pts+x.trb+x.ast),T=connus(L,"fga","fta"),tirs=som(T,x=>x.fga+.44*x.fta),F=connus(L,"f3","f3a"),f3a=F.length?som(F,x=>x.f3a)/F.length:NaN,f3=F.length?som(F,x=>x.f3)/F.length:NaN,p36=v=>mn>=40?v*36/mn:NaN;
      return{n,min:mn/n,pts:som(L,x=>x.pts)/n,trb:som(L,x=>x.trb)/n,ast:som(L,x=>x.ast)/n,def:moy(L,"def"),pra:pra/n,p36:p36(pra),ts:tirs>=15?som(T,x=>x.pts)/(2*tirs):null,f3,f3a,r36:p36(som(L,x=>x.trb)),a36:p36(som(L,x=>x.ast))}};
  const f=v=>v.toFixed(1).replace(".",","),sg=v=>(v>0?"+":"")+f(v),out=[];
  for(const [n,L] of Object.entries(G)){L.sort((a,b)=>a.d.localeCompare(b.d));const N=L.length,d=L[N-1];if(N<8||d.d<lim)continue;const S=st(L);if(S.pts>=20||S.min<18&&N<13)continue;
    const age=ageDe(n),base={n,e:d.e,age};let c=null;
    const k=N>=20?10:5;
    if(N-k>=8){const R=L.slice(-k),r=st(R),a=st(L.slice(0,-k)),dm=r.min-a.min,dp=r.pts-a.pts,dpra=a.pra?r.pra/a.pra-1:0,d36=a.p36?r.p36/a.p36-1:0,nb=R.filter(x=>x.pts+x.trb+x.ast>a.pra).length,reg=nb/k>=.6;
      const quoi=(dm>=3?d36>=.1?"Plus de temps de jeu et plus productif à chaque minute":"Surtout plus de temps de jeu":"Plus productif à temps de jeu comparable")+` : ${sg(dm)} min, ${sg(dp)} pts, ${sg(r.trb-a.trb)} reb, ${sg(r.ast-a.ast)} pd.`+(r.ts!=null&&a.ts!=null&&Math.abs(r.ts-a.ts)>=.05?` Efficacité au tir ${r.ts>a.ts?"en hausse":"en baisse"} (${Math.round(a.ts*100)} → ${Math.round(r.ts*100)} %).`:"");
      const carte=(cat,score)=>Object.assign({},base,{cat,score,val:sg(dp),lib:"points par match",cadre:`${k} derniers matchs contre les ${N-k} précédents`,quoi,pourquoi:`Au-dessus de son niveau précédent (points + rebonds + passes) dans ${nb} des ${k} derniers matchs.`});
      if(age!=null&&age<=23&&r.min>=18&&dpra>=.25&&dp>=3&&reg)c=carte("revelation",dpra);
      else if(dm>=6&&r.min>=24&&dpra>=.25&&reg)c=carte("role",dm);
      else if(r.min>=18&&dpra>=.3&&dp>=5&&reg)c=carte("explosion",dpra);
      if(!c&&N>=18){const E=st(L.slice(0,-10)),C=st(L.slice(-10,-5)),F=st(L.slice(-5));
        if(F.min>=18&&C.p36<=.8*E.p36&&F.p36>=.95*E.p36&&F.p36>=1.2*C.p36)c=Object.assign({},base,{cat:"retour",score:F.p36/C.p36,val:sg(F.pts-C.pts),lib:"points par match",cadre:"5 derniers matchs contre les 5 d'avant",quoi:`Après un passage en dessous de son niveau, sa production par minute est revenue à celle du début de saison (${f(C.p36)} → ${f(F.p36)} points + rebonds + passes sur 36 min).`,pourquoi:`Sur les 5 derniers matchs : ${f(F.pts)} pts en ${f(F.min)} min.`})}}
    if(!c&&S.pts<15&&S.min>=18){const cad=`sur ses ${N} matchs joués`,sp=S.def>=2.5?["interceptions + contres",f(S.def),"Pèse en défense",S.def/2.5]:S.f3a>=4&&S.f3/S.f3a>=.4?["à 3 points",Math.round(100*S.f3/S.f3a)+" %",`Tireur précis : ${f(S.f3)} tirs à 3 points réussis sur ${f(S.f3a)} tentés par match`,S.f3/S.f3a/.4]:S.r36>=12?["rebonds sur 36 min",f(S.r36),"Domine au rebond",S.r36/12]:S.a36>=8?["passes sur 36 min",f(S.a36),"Organise le jeu",S.a36/8]:null;
      if(S.min<=28&&S.p36>=28&&N>=15)c=Object.assign({},base,{cat:"radar",score:S.p36,val:f(S.p36),lib:"pts + reb + pd sur 36 min",cadre:cad,quoi:`Produit beaucoup en peu de temps : ${f(S.pts)} pts, ${f(S.trb)} reb, ${f(S.ast)} pd en ${f(S.min)} min.`,pourquoi:"Son temps de jeu peut encore monter."});
      else if(sp)c=Object.assign({},base,{cat:"special",score:sp[3],val:sp[1],lib:sp[0],cadre:cad,quoi:sp[2]+".",pourquoi:`Un rôle précis, tenu ${f(S.min)} min par match.`})}
    if(c)out.push(c)}
  WCH={f:FEU,l:out.sort((a,b)=>b.score-a.score)};return WCH.l}
function watchCarte(x){const p=portraitOf(x.n),suivi=MON.players.includes(x.n);
  return`<article class="wc"><header>${avatar(x.n,x.e,56)}<div><h4>${esc(x.n)}</h4><p>${esc(shortT(x.e))}${x.age?` · ${x.age} ans`:""}</p></div><p class="wv"><b>${esc(x.val)}</b><small>${esc(x.lib)}</small></p></header><p class="wq">${esc(x.cadre)}</p><p><b>Ce qui le distingue :</b> ${esc(x.quoi)}</p><p><b>Pourquoi le suivre :</b> ${esc(x.pourquoi)}</p><div class="wb"><button type="button" class="mchip" data-follow="${esc(x.n)}" aria-pressed="${suivi}">${suivi?"★ Suivi":"☆ Suivre"}</button><button type="button" class="mchip" data-player="${esc(x.n)}">Fiche joueur →</button></div>${p&&p.credit?`<p class="wcr"><a href="${esc(okUrl(p.lien))}" target="_blank" rel="noopener">${esc(p.credit)}</a></p>`:""}</article>`}
/* aperçu sur l'accueil : les feuilles ne sont chargées qu'à l'approche de la section, jamais en Safe Zone */
function watchApercu(){const box=$("wat");if(!box)return;if(nsOn()){box.hidden=true;return}
  const L=FEUok?watchCalc().slice(0,8):null;if(L&&!L.length){box.hidden=true;return}box.hidden=false;
  box.innerHTML=`<div class="sec-h"><h2 id="watH">NBA <span>Scout</span></h2><button class="all" type="button" data-watch>Tout voir →</button></div><div class="wap hs">${L?L.map(x=>`<button type="button" data-player="${esc(x.n)}">${avatar(x.n,x.e,40)}<span><b>${esc(x.n)}</b><small>${esc(WCAT.find(c=>c[0]==x.cat)[1])}</small></span><em>${esc(x.val)}<small>${esc(x.lib)}</small></em></button>`).join(""):'<p class="fpn">Les joueurs qui montent…</p>'}</div>`;
  if(!L&&!box.dataset.obs&&"IntersectionObserver" in window){box.dataset.obs=1;const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();ensureFeu().then(()=>{if(FEUok)watchApercu();else box.hidden=true})}},{rootMargin:"300px"});o.observe(box)}}
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-watch]")){if(window.umami)try{window.umami.track("watch_ouvrir")}catch(x){}go("daily");scAller("choisir")}});
function renderLd(){progRender();const l=J.leaders;if(!l||!Array.isArray(l.cats))return;
  const C=l.cats.filter(c=>c&&Array.isArray(c.top)&&c.top.length);if(!C.length)return;if(ldCat>=C.length)ldCat=0;
  $("ldK").innerHTML=C.map((c,i)=>`<button type="button" class="chip" role="tab" data-k="${i}" aria-selected="${i==ldCat}" tabindex="${i==ldCat?0:-1}" aria-label="${esc(c.libelle||c.nom)}">${esc(c.nom)}</button>`).join("");
  if(nsOn()&&!RV.has("leaders")){$("ldB").innerHTML=szBox("leaders","","Les statistiques sont");$("ldM").textContent="";return}
  const c=C[ldCat],u=esc(c.unite||""),CL={pts:"pts",reb:"trb",pd:"ast",ct:"blk",int:"stl","3pts":"fg3"}[c.id||c.cle||""]||{Points:"pts",Rebonds:"trb",Passes:"ast",Contres:"blk",Interceptions:"stl","3 pts":"fg3"}[c.nom];
  /* sans filtre : le classement officiel de la saison ; avec filtre : calculé sur les feuilles */
  const filtre=(ldP!="s"||ldC)&&CL;if(filtre&&!anFeu(renderLd)){$("ldB").innerHTML=anFiltres()+'<p class="fpn" role="status">Chargement des feuilles de match…</p>';return}
  const T=filtre?anLeaders(CL):c.top.slice(0,5),h=T[0];
  if(!h){$("ldB").innerHTML=anFiltres()+'<p class="fpn">Aucun joueur n\'atteint le seuil de participation.</p>';$("ldM").textContent="";return}
  const fr=p=>p.fr?`<span class="frb" aria-label="Joueur français">FR</span>`:"";
  $("ldB").innerHTML=(CL?anFiltres():"")+`<div class="lcard"><div class="lhero"><div class="who">${avatar(h.joueur,h.equipe,58)}<div><p class="rk">N°1 · ${esc(c.libelle||c.nom)}</p><p class="nm">${esc(h.joueur)}${fr(h)}</p><p class="tm">${esc(shortT(h.equipe))}${h.code?` (${esc(h.code)})`:""}</p></div></div><p class="vl" aria-label="${fmt(h.val)} ${u}">${fmt(h.val)}<small>${u}</small></p></div>${T.slice(1).map((p,i)=>`<div class="lrow"><span class="rk">${i+2}</span>${avatar(p.joueur,p.equipe,32)}<span class="nm">${esc(p.joueur)}${fr(p)}<small>${esc(p.code||shortT(p.equipe))}</small></span><span class="vl">${fmt(p.val)}</span></div>`).join("")}</div>`;
  if(filtre){$("ldM").textContent=(ldP=="r"?"10 derniers matchs de chaque équipe, au moins 7 joués":"Saison, au moins 70 % des matchs de l'équipe joués")+" · saison régulière, calculé sur les feuilles de match · Portraits : voir Crédits photos";return}
  $("ldM").textContent=(l.maj?"Matchs jusqu'au "+longDate(l.maj)+" · ":"")+(l.note||"moyenne par match")+(l.source?" · Source : "+l.source:"")+" · Portraits : voir Crédits photos"}
$("tbC").addEventListener("click",()=>setTab("c"));$("tbL").addEventListener("click",()=>setTab("l"));$("tbK").addEventListener("click",()=>setTab("k"));
document.querySelector(".sttabs").addEventListener("keydown",e=>{if(e.key!="ArrowRight"&&e.key!="ArrowLeft")return;const T=[["c","tbC"],["l","tbL"],["k","tbK"]].filter(([k,b])=>!$(b).hidden);let i=T.findIndex(x=>x[0]==stTab);i=(i+(e.key=="ArrowRight"?1:T.length-1))%T.length;setTab(T[i][0]);$(T[i][1]).focus()});
$("ldK").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(!b)return;ldCat=+b.dataset.k;renderLd();const n=$("ldK").querySelector(`[data-k="${ldCat}"]`);if(n){n.focus();n.scrollIntoView({block:"nearest",inline:"nearest"})}});
$("ldK").addEventListener("keydown",e=>{if(e.key!="ArrowRight"&&e.key!="ArrowLeft")return;const n=$("ldK").children.length;ldCat=(ldCat+(e.key=="ArrowRight"?1:n-1))%n;renderLd();$("ldK").children[ldCat].focus()});
