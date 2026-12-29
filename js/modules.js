/* Pick & Scroll · My Catch Up : les modules (NBA Ripple, NBA Pulse, NBA Spotlight, My MVP, NBA Mystery).
   Règles fixes et calculs expliqués, à partir des scores, du classement et des feuilles de match déjà sur le site.
   Aucune donnée manquante n'est remplacée par zéro ; un module sans données suffisantes n'est pas proposé. */
(function(){
const KEY="nba:modules";
const lire=()=>{const e=lsObj(KEY);return{votes:e.votes&&typeof e.votes=="object"?e.votes:{},mystere:e.mystere&&typeof e.mystere=="object"?e.mystere:{}}};
const ecrire=e=>{for(const k of["votes","mystere"]){const K=Object.keys(e[k]).sort();while(K.length>60)delete e[k][K.shift()]}try{localStorage.setItem(KEY,JSON.stringify(e))}catch(x){}};
const nb=v=>v==null||v===""||isNaN(+v)?null:+v;
const fr=v=>v==null?"–":String(Math.round(v*10)/10).replace(".",",");
const pl=(n,un,des)=>n+" "+(n>1?des:un);
const hache=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const fiche=n=>`<button type="button" class="cu-fiche" data-cu="fiche" data-v="${esc(n)}">Fiche joueur →</button>`;
const initiales=n=>n.split(" ").map(w=>w[0]).slice(0,2).join("");
const photo=(n,cl)=>{const p=sur(()=>portraitOf(n));return p?`<img class="${cl}" src="${esc(vign(p.url,250))}" alt="" data-i="${esc(initiales(n))}" onerror="const s=document.createElement('span');s.className=this.className+' cum-ini';s.textContent=this.dataset.i;this.replaceWith(s)">`:`<span class="${cl} cum-ini" aria-hidden="true">${esc(initiales(n))}</span>`};
const credit=n=>{const p=sur(()=>portraitOf(n));return p&&p.credit?`<a href="${esc(okUrl(p.lien))}" target="_blank" rel="noopener">${esc(n)} : ${esc(p.credit)}</a>`:""};

/* ---- les résultats de la saison, équipe par équipe, jusqu'à la nuit d incluse ---- */
function saison(d){const T={};if(!CAL||!CAL.jours)return T;
  for(const j of Object.keys(CAL.jours).sort()){if(j>d)break;for(const x of CAL.jours[j]){const e=nb(x.sExt),h=nb(x.sDom);if(e==null||h==null||e==h)continue;
    (T[x.ext]=T[x.ext]||[]).push({d:j,v:e>h,ecart:e-h});(T[x.dom]=T[x.dom]||[]).push({d:j,v:h>e,ecart:h-e})}}
  return T}
/* série en cours à la fin de la liste : positive pour des victoires, négative pour des défaites */
const serie=L=>{if(!L.length)return 0;const v=L[L.length-1].v;let n=0;for(let i=L.length-1;i>=0&&L[i].v==v;i--)n++;return v?n:-n};

/* ---- NBA Ripple : ce que la période a changé, uniquement du constaté ---- */
function rangs(L){const o={};[...L].sort((a,b)=>b.v/(b.v+b.d||1)-a.v/(a.v+a.d||1)||b.v-a.v).forEach((t,i,S)=>{const p=S[i-1];o[t.equipe]=p&&p.v==t.v&&p.d==t.d?o[p.equipe]:i+1});return o}
function ripple(N){const fin=N[N.length-1],debut=N[0],T=saison(fin),out=[];
  for(const [t,L] of Object.entries(T)){const dans=L.filter(m=>m.d>=debut);if(!dans.length)continue;
    const avant=L.filter(m=>m.d<debut),a=serie(avant),b=serie(L);
    if(a>=3&&b<0)out.push({t,p:30+a,txt:`La série de ${a} victoires des ${shortT(t)} s’arrête.`,fait:`${a} victoires de suite avant, ${pl(-b,"défaite","défaites")} depuis`});
    else if(a<=-3&&b>0)out.push({t,p:28-a,txt:`Les ${shortT(t)} mettent fin à ${-a} défaites de suite.`,fait:`${-a} défaites de suite avant, ${pl(b,"victoire","victoires")} depuis`});
    else if(b>=4)out.push({t,p:20+b,txt:`Les ${shortT(t)} en sont à ${b} victoires de suite.`,fait:`série portée de ${Math.max(0,a)} à ${b}`});
    else if(b<=-4)out.push({t,p:18-b,txt:`Les ${shortT(t)} en sont à ${-b} défaites de suite.`,fait:`série portée de ${Math.max(0,-a)} à ${-b}`})}
  /* classement : seulement si le classement officiel et le calendrier comptent les mêmes matchs */
  const C=J.classement||{};
  for(const [k,nom] of [["est","Est"],["ouest","Ouest"]]){const L=(C[k]||[]).filter(t=>nb(t.v)!=null&&nb(t.d)!=null);
    if(L.length<10||!L.every(t=>(T[t.equipe]||[]).length==+t.v+ +t.d))continue;
    const av=L.map(t=>{const n=(T[t.equipe]||[]).filter(m=>m.d>=debut);return{equipe:t.equipe,v:+t.v-n.filter(m=>m.v).length,d:+t.d-n.filter(m=>!m.v).length}});
    const r0=rangs(av),r1=rangs(L.map(t=>({equipe:t.equipe,v:+t.v,d:+t.d})));
    for(const t of L){const x=r0[t.equipe],y=r1[t.equipe];if(x==y||!(T[t.equipe]||[]).some(m=>m.d>=debut))continue;
      const seuil=[6,10].find(s=>(x<=s)!=(y<=s));
      if(!seuil&&Math.abs(x-y)<2)continue;
      const zone=seuil?(y<=seuil?` et entrent dans le top ${seuil}`:` et sortent du top ${seuil}`):"";
      out.push({t:t.equipe,p:(seuil?40:12)+Math.abs(x-y),txt:`Les ${shortT(t.equipe)} passent de la ${x}ᵉ à la ${y}ᵉ place à l’${nom}${zone}.`,fait:`bilan : ${t.v} victoires, ${t.d} défaites (égalités non départagées)`})}}
  const vus=new Set();return out.sort((a,b)=>b.p-a.p||a.t.localeCompare(b.t)).filter(x=>!vus.has(x.t)&&vus.add(x.t))}

/* ---- NBA Pulse : la forme sur les 10 derniers matchs, comparée aux 10 précédents ---- */
function pulse(N){const T=saison(N[N.length-1]),L=[];
  for(const [t,M] of Object.entries(T)){if(M.length<20)continue;const a=M.slice(-10),b=M.slice(-20,-10),moy=x=>x.reduce((s,m)=>s+m.ecart,0)/x.length;
    L.push({t,v:a.filter(m=>m.v).length,vp:b.filter(m=>m.v).length,ec:moy(a),ecp:moy(b)})}
  if(L.length<4)return[];
  const out=[],pris=new Set(),met=(x,titre)=>{if(x&&!pris.has(x.t)){pris.add(x.t);out.push(Object.assign({titre},x))}};
  const par=f=>[...L].sort((a,b)=>f(b)-f(a)||a.t.localeCompare(b.t));
  const haut=par(x=>x.v*100+x.ec),bas=par(x=>-x.v*100-x.ec),monte=par(x=>x.v-x.vp),chute=par(x=>x.vp-x.v);
  met(haut[0],"En pleine forme");met(bas[0],"En difficulté");
  if(monte[0]&&monte[0].v-monte[0].vp>=3)met(monte[0],"En nette hausse");
  if(chute[0]&&chute[0].vp-chute[0].v>=3)met(chute[0],"En nette baisse");
  met(haut[1],"Aussi en forme");met(bas[1],"Aussi en difficulté");
  return out}

/* ---- les performances : un score transparent, et la moyenne du joueur sur ses matchs connus ---- */
function score(j,gagne){const g=k=>nb(j[k]),pts=g("pts");if(pts==null)return null;
  const plus=(k,c)=>g(k)==null?0:g(k)*c,rate=(a,b,c)=>g(a)==null||g(b)==null?0:(g(b)-g(a))*c;
  return pts+plus("trb",1.2)+plus("ast",1.5)+plus("stl",3)+plus("blk",3)-plus("tov",1)-rate("fg","fga",.7)-rate("ft","fta",.4)+(gagne?5:0)}
const FORMULE="Score Pick & Scroll : points + 1,2 × rebonds + 1,5 × passes + 3 × (interceptions + contres) − balles perdues − 0,7 × tirs manqués − 0,4 × lancers manqués, + 5 en cas de victoire. Ce n’est pas une statistique officielle.";
function performances(N){const P={};
  for(const d of N)for(const x of((INT&&INT.nuits&&INT.nuits[d])||[])){const f=FEU[feuilleKey(d,x)];if(!f||!f.equipes)continue;
    const e=nb(f.sExt!=null?f.sExt:x.sExt),h=nb(f.sDom!=null?f.sDom:x.sDom);
    for(const E of f.equipes){const gagne=e!=null&&h!=null&&(E.equipe==x.ext?e>h:h>e);
      for(const j of E.joueurs||[]){if(!j.mp||j.mp=="0:00")continue;const s=score(j,gagne);if(s==null)continue;const n=canon(j.joueur);
        (P[n]=P[n]||{n,eq:E.equipe,M:[]}).M.push({d,x,j,s,gagne,adv:E.equipe==x.ext?x.dom:x.ext})}}}
  return Object.values(P)}
const moyenne=(L,k)=>{const V=L.map(m=>nb(m[k])).filter(v=>v!=null);return V.length?V.reduce((a,b)=>a+b,0)/V.length:null};
const tirs=j=>nb(j.fga)==null||nb(j.fta)==null||!(+j.fga+.44*j.fta)?null:100*j.pts/(2*(+j.fga+.44*j.fta));
const ligne_=j=>[["pts","pts"],["trb","reb"],["ast","pd"],["stl","int"],["blk","ctr"]].filter(([k])=>nb(j[k])!=null&&(k=="pts"||k=="trb"||k=="ast"||+j[k]>0)).map(([k,u])=>`${j[k]} ${u}`).join(" · ");

function spotlight(N,hors){let best=null,autre=null;
  for(const p of performances(N))for(const m of p.M){const av=sur(()=>scMatchs(p.n))||[];const H=av.filter(z=>z.d<m.d);if(H.length<5||nb(m.j.pts)==null)continue;
    const h={pts:moyenne(H,"pts"),trb:moyenne(H,"trb"),ast:moyenne(H,"ast"),min:moyenne(H,"min"),stl:moyenne(H,"stl"),blk:moyenne(H,"blk")};if(h.pts==null)continue;
    const gain=(+m.j.pts-h.pts)+1.2*((nb(m.j.trb)??h.trb??0)-(h.trb??0))+1.5*((nb(m.j.ast)??h.ast??0)-(h.ast??0));
    if(m.s<30||gain<8)continue;const c={n:p.n,eq:p.eq,m,h,gain,base:H.length};
      if(!best||gain>best.gain)best=c;if(!hors.has(p.n)&&(!autre||gain>autre.gain))autre=c}
  return autre||best}

/* ---- Le cinq de la nuit : deux arrières, deux ailiers, un pivot. Les fiches ne distinguent pas meneur et ailier fort de façon fiable. ---- */
const POSTE={Meneur:"Arrière",Arrière:"Arrière",Ailier:"Ailier","Ailier fort":"Ailier",Pivot:"Pivot"},CINQ=["Arrière","Arrière","Ailier","Ailier","Pivot"];
function cinq(d){if(!DPD)return null;const F=new Map(DPD.joueurs.map(f=>[canon(f.nom),POSTE[(f.postes||[])[0]]]));
  const L=performances([d]).filter(p=>F.get(p.n)).map(p=>({n:p.n,eq:p.eq,m:p.M[0],poste:F.get(p.n)})).sort((a,b)=>b.m.s-a.m.s||a.n.localeCompare(b.n));
  const pris=new Set(),out=CINQ.map(poste=>{const p=L.find(p=>p.poste==poste&&!pris.has(p.n));if(p)pris.add(p.n);return p});
  return out.every(Boolean)?out:null}

/* ---- My MVP : trois candidats, sur le score complet et non sur les seuls points ---- */
function candidatsMVP(N){const multi=N.length>1;
  let L=performances(N).map(p=>({n:p.n,eq:p.eq,M:p.M,s:p.M.reduce((a,m)=>a+m.s,0)/p.M.length}));
  if(multi)L=L.filter(p=>p.M.length>=2);
  L.sort((a,b)=>b.s-a.s||a.n.localeCompare(b.n));
  const out=[];for(const p of L){if(out.length==3)break;if(out.filter(q=>q.eq==p.eq).length<2)out.push(p)}
  return out.length==3?out:null}
const stats=p=>{const M=p.M;if(M.length==1){const j=M[0].j,t=tirs(j);return{l:ligne_(j),t:t==null?"":Math.round(t)+" % d’efficacité au tir",c:(M[0].gagne?"Victoire":"Défaite")+" contre les "+shortT(M[0].adv)}}
  const J_=M.map(m=>m.j),v=M.filter(m=>m.gagne).length;return{l:["pts","trb","ast"].map((k,i)=>moyenne(J_,k)==null?"":fr(moyenne(J_,k))+" "+["pts","reb","pd"][i]).filter(Boolean).join(" · ")+" de moyenne",t:"",c:pl(v,"victoire","victoires")+" en "+M.length+" matchs"}};
const cleVote=N=>N[0]+"_"+N[N.length-1];
const titreMVP=N=>N.length==1?"Ton MVP de la nuit":"Ton MVP des "+N.length+" nuits";

/* ---- NBA Mystery : un joueur régulier, tiré au sort pour la date, sans rapport avec sa soirée ---- */
function mystere(d){const reg=[];const idx=sur(()=>scIndex().j)||{};
  for(const [n,L] of Object.entries(idx)){const H=L.filter(m=>m.d<=d);if(H.length<8)continue;const pts=moyenne(H,"pts");if(pts!=null&&pts>=12)reg.push({n,H,pts,trb:moyenne(H,"trb"),ast:moyenne(H,"ast"),eq:H[H.length-1].e||""})}
  if(reg.length<6)return null;reg.sort((a,b)=>a.n.localeCompare(b.n));
  const k=hache("mystere"+d)%reg.length,p=reg[k];if(!p.eq)return null;
  /* deux autres joueurs au profil de marqueur proche, et d'équipes différentes */
  const proches=reg.filter(q=>q.n!=p.n&&q.eq&&q.eq!=p.eq).sort((a,b)=>Math.abs(a.pts-p.pts)-Math.abs(b.pts-p.pts)||a.n.localeCompare(b.n)).slice(0,6);
  if(proches.length<2)return null;
  const a=proches[hache("a"+d)%proches.length],autres=proches.filter(q=>q.n!=a.n),b=autres[hache("b"+d)%autres.length];
  const choix=[p,a,b].sort((x,y)=>hache(d+x.n)-hache(d+y.n)).map(x=>x.n);
  return{p,choix}}

/* le demi-terrain : panier en haut, le pivot dessous, les ailiers sur les côtés, les arrières derrière la ligne à trois points */
const nomFamille=n=>{const M=n.split(" "),suf=/^(jr|sr|ii|iii|iv|v)\.?$/i;let k=M.length-1;while(k>1&&suf.test(M[k]))k--;return M.slice(k).join(" ")};
const PLACES=[[27,77],[73,77],[18,44],[82,44],[50,20]]; /* dans l'ordre de CINQ */
function terrain(L){return`<div class="cum-terrain"><svg viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true"><path d="M3 2H97V118H3Z M33 2V47H67V2 M7 2V22C7 92 93 92 93 22V2 M43 8H57 M33 118a17 17 0 0 1 34 0"/><circle cx="50" cy="47" r="17"/><circle cx="50" cy="12" r="3"/></svg>${L.map((p,n)=>{const j=p.m.j;return`<button type="button" class="cum-pion" data-cu="fiche" data-v="${esc(p.n)}" aria-label="${esc(p.n+", "+p.poste+", "+ligne_(j)+". Ouvrir la fiche")}" style="left:${PLACES[n][0]}%;top:${PLACES[n][1]}%;--a:${(COL[p.eq]||["#ff5a1f"])[0]}"><span class="cum-tetes">${photo(p.n,"cum-med")}<em>${j.pts}</em></span><b>${esc(nomFamille(p.n))}</b><small>${esc([nb(j.trb)==null?"":j.trb+" reb",nb(j.ast)==null?"":j.ast+" pd"].filter(Boolean).join(" · "))}</small></button>`}).join("")}</div>`}

/* ---- les cartes du programme ---- */
const FAITS={2:0,5:2,15:3,30:5};
function candidats(m,N,favT){if(m<5||!N.length||!CAL)return[];const fin=N[N.length-1],out=[],carte=(mod,sec,d)=>out.push({id:"mod-"+mod+"-"+N[0]+"_"+fin,type:"mod",mod,nuit:fin,N,sec,d,grp:NOMS[mod]});
  const R=(sur(()=>ripple(N))||[]).sort((a,b)=>b.p+(favT(b.t)?15:0)-a.p-(favT(a.t)?15:0));if(R.length){const L=R.slice(0,FAITS[m]);carte("ripple",8+8*L.length,L)}
  const mv=sur(()=>candidatsMVP(N));
  const sp=sur(()=>spotlight(N,new Set((mv||[]).map(p=>p.n))));if(sp)carte("spotlight",m==5?20:30,sp);
  if(mv)carte("mvp",m==5?20:30,mv);
  if(m>=15){const c5=sur(()=>cinq(fin));if(c5)carte("cinq",35,c5);
    const P=sur(()=>pulse(N))||[];if(P.length>=2){const L=P.slice(0,m==15?3:5);carte("pulse",8+8*L.length,L)}
    const y=sur(()=>mystere(fin));if(y)carte("mystery",30,y)}
  return out}
const NOMS={cinq:"Le cinq de la nuit",ripple:"NBA Ripple",pulse:"NBA Pulse",spotlight:"NBA Spotlight",mvp:"My MVP",mystery:"NBA Mystery"};
/* la carte mystère ne révèle aucun résultat de la nuit ; toutes les autres, si */
const sensible=i=>i.mod!="mystery";
function ligne(i,cache){const N=i.N;
  if(i.mod=="cinq")return["🖐","Le meilleur par poste",cache?"Masqué, à révéler":"Deux arrières, deux ailiers, un pivot"];
  if(i.mod=="ripple")return["🌊","Ce que ça change",cache?"Masqué, à révéler":pl(i.d.length,"conséquence constatée","conséquences constatées")];
  if(i.mod=="pulse")return["📈","La forme des équipes",cache?"Masqué, à révéler":"10 derniers matchs comparés aux 10 précédents"];
  if(i.mod=="spotlight")return["🔦","Une performance à la loupe",cache?"Masquée, à révéler":i.d.n];
  if(i.mod=="mvp")return["🏆",titreMVP(N),cache?"Masqué, à révéler":"Trois candidats, un vote"];
  return["❓","Qui est ce joueur ?","Trois indices, trois réponses possibles"]}
function corps(i,cache){const k=`<p class="cu-k">${NOMS[i.mod]}</p>`;
  if(cache)return k+`<h2>${ligne(i,true)[1]}</h2><p>Cette carte révèle des résultats. Ta Safe Zone la garde masquée tant que tu ne l’as pas demandée.</p><button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(i.id)}">Afficher la carte</button>`;
  if(i.mod=="ripple")return k+`<h2>Ce que ça change</h2>${i.d.map(x=>`<div class="cu-perf" style="--a:${(COL[x.t]||["#ff5a1f"])[0]}">${ecu(x.t,40)}<div style="flex:1"><b>${esc(x.txt)}</b><p class="cu-s" style="margin:3px 0 0">${esc(x.fait)}</p></div></div>`).join("")}<p class="cu-s">Uniquement des faits constatés, calculés sur les scores de la saison. Aucune projection.</p>`;
  if(i.mod=="pulse")return k+`<h2>La forme des équipes</h2>${i.d.map(x=>`<div class="cu-perf" style="--a:${(COL[x.t]||["#ff5a1f"])[0]}">${ecu(x.t,40)}<div style="flex:1"><i class="cu-cat">${esc(x.titre)}</i><b>${esc(shortT(x.t))} : ${pl(x.v,"victoire","victoires")} sur 10</b><p class="cu-s" style="margin:3px 0 0">Écart moyen ${x.ec>0?"+":""}${fr(x.ec)} pts · avant : ${x.vp} sur 10</p></div></div>`).join("")}<p class="cu-s">10 derniers matchs de chaque équipe, comparés aux 10 précédents.</p>`;
  if(i.mod=="cinq")return k+`<h2>Le meilleur par poste</h2><p class="cu-s">${esc(nightLabel(i.nuit))}</p>${terrain(i.d)}<p class="cu-s">Touche un joueur pour ouvrir sa fiche.</p><p class="cu-s">${FORMULE}</p><p class="cu-s">${i.d.map(p=>credit(p.n)).filter(Boolean).join(" · ")}</p>`;
  if(i.mod=="spotlight"){const s=i.d,j=s.m.j,L=[["Points",j.pts,s.h.pts],["Rebonds",j.trb,s.h.trb],["Passes",j.ast,s.h.ast],["Interceptions",j.stl,s.h.stl],["Contres",j.blk,s.h.blk],["Minutes",j.mp?Math.round(+String(j.mp).split(":")[0]):null,s.h.min]].filter(([,v,h])=>nb(v)!=null&&h!=null),t=tirs(j);
    return k+`<div class="cum-tete">${photo(s.n,"cum-ph")}<div><h2>${esc(s.n)}</h2><p class="cu-s">${esc(shortT(s.eq))} · ${s.m.gagne?"victoire":"défaite"} contre les ${esc(shortT(s.m.adv))}${i.N.length>1?" · "+esc(nightLabel(s.m.d)):""}</p></div></div><div class="cu-card cum-cmp"><div class="cu-st"><small>Ce match</small><span></span><small>D’habitude</small></div>${L.map(([n,v,h])=>`<div class="cu-st"><b>${v}</b><span>${n}</span><b>${fr(h)}</b></div>`).join("")}</div>${t==null?"":`<p>Efficacité au tir : <b>${Math.round(t)} %</b>.</p>`}<p>${fiche(s.n)}</p><p class="cu-s">« D’habitude » : moyenne de ses ${s.base} matchs précédents connus.</p><p class="cu-s">${credit(s.n)}</p>`}
  if(i.mod=="mvp"){const v=lire().votes[cleVote(i.N)],algo=i.d[0],c=i.d.slice().sort((a,b)=>hache(i.id+a.n)-hache(i.id+b.n));
    return k+`<h2>${titreMVP(i.N)}</h2>${c.map(p=>{const s=stats(p),moi=v&&v.choix==p.n;return`<div class="cum-cand${moi?" on":""}" style="--a:${(COL[p.eq]||["#ff5a1f"])[0]}">${photo(p.n,"cum-ph")}<div style="flex:1"><b>${esc(p.n)}</b> <span class="cu-s">${esc(shortT(p.eq))}</span><p class="cum-l">${esc(s.l)}</p><p class="cu-s">${esc([s.t,s.c].filter(Boolean).join(" · "))}</p>${v?`<p class="cu-s">Score : ${Math.round(p.s)}${p.n==algo.n?" · ★ choix de Pick & Scroll":""}${moi?" · ton vote":""}</p>${fiche(p.n)}`:`<button type="button" class="cu-gh" data-cum="vote" data-id="${esc(i.id)}" data-v="${esc(p.n)}">Je vote pour lui</button>`}</div></div>`}).join("")}
      ${v?`<p class="cu-lead">${v.choix==algo.n?"Même choix que Pick & Scroll.":"Pick & Scroll choisit "+esc(algo.n)+"."}</p><p>${esc(algo.n)} : ${esc(stats(algo).l)}, ${esc(stats(algo).c.toLowerCase())}. Il a le meilleur score des trois (${Math.round(algo.s)}).</p><p class="cu-s">${FORMULE}</p>`:`<p class="cu-s">Choisis d’abord : la réponse de Pick &amp; Scroll apparaît ensuite. Aucun vote d’autres lecteurs n’est affiché.</p>`}<p class="cu-s">${c.map(p=>credit(p.n)).filter(Boolean).join(" · ")}</p>`}
  const {p,choix}=i.d,r=lire().mystere[i.nuit],indices=[`${fr(p.pts)} points de moyenne sur ${p.H.length} matchs connus`,p.trb==null||p.ast==null?"":`${fr(p.trb)} rebonds et ${fr(p.ast)} passes par match`,`${EST.has(p.eq)?"Conférence Est":"Conférence Ouest"}`].filter(Boolean),vus=r?indices.length:Math.min(indices.length,(VUS[i.id]||1));
  return k+`<h2>Qui est ce joueur ?</h2><ol class="cum-ind">${indices.slice(0,vus).map(t=>`<li>${esc(t)}</li>`).join("")}</ol>${!r&&vus<indices.length?`<p><button type="button" class="cu-t" data-cum="indice" data-id="${esc(i.id)}">Un indice de plus</button></p>`:""}
    ${choix.map(n=>`<button type="button" class="cum-rep${r?n==p.n?" bon":n==r.choix?" faux":"":""}" data-cum="repond" data-id="${esc(i.id)}" data-v="${esc(n)}"${r?" disabled":""}>${esc(n)}</button>`).join("")}
    ${r?`<p class="cu-lead">${r.bon?"Bien vu !":"Raté."} C’était ${esc(p.n)}, des ${esc(shortT(p.eq))}.</p><p>${fiche(p.n)}</p>`:""}`}
const VUS={};let EST=new Set();
/* ce que le joueur a fait pendant ce programme, pour le bilan */
function bilan(prog){const e=lire(),L=[];
  for(const i of prog){if(i.type!="mod")continue;
    if(i.mod=="mvp"){const v=e.votes[cleVote(i.N)];if(v)L.push("Ton MVP : "+v.choix)}
    if(i.mod=="mystery"){const r=e.mystere[i.nuit];if(r)L.push("NBA Mystery : "+(r.bon?"trouvé":"manqué"))}}
  return L.length?`<h3>Tes choix</h3><ul class="cu-ess">${L.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}
/* l'historique des votes, dans Mon NBA ; un vote ne nomme que des joueurs choisis par le lecteur */
function historique(){const V=lire().votes,K=Object.keys(V).sort().reverse().slice(0,10);
  return K.length?`<div class="wrap cum-hist"><h3>Tes MVP</h3><ul>${K.map(k=>{const[a,b]=k.split("_");return`<li><span>${esc(a==b?nightLabel(a):"Du "+nightLabel(a).replace(/^Nuit du /,"")+" au "+nightLabel(b).replace(/^Nuit du /,""))}</span><b>${esc(V[k].choix)}</b></li>`}).join("")}</ul></div>`:""}

document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-cum]");if(!b)return;const a=b.dataset.cum,i=window.cuCarte&&cuCarte(b.dataset.id);if(!i)return;const e=lire();
  if(a=="vote"){if(!e.votes[cleVote(i.N)]){e.votes[cleVote(i.N)]={choix:b.dataset.v,algo:i.d[0].n};ecrire(e);cuPing("mvp-vote")}}
  else if(a=="indice")VUS[i.id]=(VUS[i.id]||1)+1;
  else if(a=="repond"){if(!e.mystere[i.nuit]){e.mystere[i.nuit]={choix:b.dataset.v,bon:b.dataset.v==i.d.p.n};ecrire(e);cuPing("mystere-reponse")}}
  cuRedessine()});

window.CUM={candidats(m,N,favT){EST=new Set(((J.classement||{}).est||[]).map(t=>t.equipe));return candidats(m,N,favT)},ligne,corps,sensible,bilan,historique,NOMS};
})();
