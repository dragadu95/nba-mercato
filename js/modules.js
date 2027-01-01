/* Pick & Scroll · My Catch Up : les modules (NBA Ripple, NBA Pulse, NBA Spotlight, My MVP, NBA Mystery).
   Règles fixes et calculs expliqués, à partir des scores, du classement et des feuilles de match déjà sur le site.
   Aucune donnée manquante n'est remplacée par zéro ; un module sans données suffisantes n'est pas proposé. */
(function(){
const KEY="nba:modules";
const obj=x=>x&&typeof x=="object"&&!Array.isArray(x)?x:{};
const lire=()=>{const e=lsObj(KEY);return{votes:obj(e.votes),mystere:obj(e.mystere),calls:obj(e.calls),iq:obj(e.iq),sujets:obj(e.sujets),debats:obj(e.debats),cinqs:obj(e.cinqs)}};
/* une saison ou un joueur déjà raconté ne revient pas avant 7 jours ; la nuit même, la carte reste la même */
const sujet=i=>i.mod=="story"?"story:"+i.d.t:i.mod=="time"?"time:"+i.d.n:i.mod=="debat"?"debat:"+i.d.id:"";
const raconte=(k,fin)=>{const d=lire().sujets[k];if(!d)return false;const j=nDaysM(fin,d);return j>0&&j<7};
const ecrire=e=>{for(const k of["votes","mystere","calls","debats","cinqs"]){const K=Object.keys(e[k]).sort();while(K.length>60)delete e[k][K.shift()]}try{localStorage.setItem(KEY,JSON.stringify(e))}catch(x){}};
const nb=v=>v==null||v===""||isNaN(+v)?null:+v;
const fr=v=>v==null?"–":String(Math.round(v*10)/10).replace(".",",");
const pl=(n,un,des)=>n+" "+(n>1?des:un);
const hache=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const fiche=n=>`<button type="button" class="cu-fiche" data-cu="fiche" data-v="${esc(n)}">Fiche joueur →</button>`;
const initiales=n=>n.split(" ").map(w=>w[0]).slice(0,2).join("");
const photo=(n,cl)=>{const p=sur(()=>portraitOf(n));return p?`<img class="${cl}" src="${esc(vign(p.url,250))}" alt="" data-i="${esc(initiales(n))}" onerror="const s=document.createElement('span');s.className=this.className+' cum-ini';s.textContent=this.dataset.i;this.replaceWith(s)">`:`<span class="${cl} cum-ini" aria-hidden="true">${esc(initiales(n))}</span>`};
const credit=n=>{const p=sur(()=>portraitOf(n));return p&&p.credit?`<a href="${esc(okUrl(p.lien))}" target="_blank" rel="noopener">${esc(n)} : ${esc(p.credit)}</a>`:""};

/* ---- les résultats de la saison, équipe par équipe, jusqu'à la nuit d incluse ---- */
function saison(d){const T={},cup={};if(!CAL||!CAL.jours)return T;
  /* la finale de la NBA Cup ne compte pas dans le bilan : c'est le seul match « NBA Cup » de sa date en décembre */
  const estCup=x=>x.note=="NBA Cup"&&String(x.dateParis).slice(5,7)=="12";for(const L of Object.values(CAL.jours))for(const x of L)if(estCup(x))cup[x.dateParis]=(cup[x.dateParis]||0)+1;
  for(const j of Object.keys(CAL.jours).sort()){if(j>d)break;for(const x of CAL.jours[j]){if(estCup(x)&&cup[x.dateParis]==1)continue;const e=nb(x.sExt),h=nb(x.sDom);if(e==null||h==null||e==h)continue;
    (T[x.ext]=T[x.ext]||[]).push({d:j,v:e>h,ecart:e-h,adv:x.dom,dom:false});(T[x.dom]=T[x.dom]||[]).push({d:j,v:h>e,ecart:h-e,adv:x.ext,dom:true})}}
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
function pulse(N,sauf=new Set()){const T=saison(N[N.length-1]),L=[];
  for(const [t,M] of Object.entries(T)){if(M.length<20||sauf.has(t))continue;const a=M.slice(-10),b=M.slice(-20,-10),moy=x=>x.reduce((s,m)=>s+m.ecart,0)/x.length;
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
/* le même score, poste par poste : il sert à expliquer le verdict, jamais à le changer */
const POSTES=[["la marque",m=>{const g=k=>nb(m.j[k]),rate=(a,b,c)=>g(a)==null||g(b)==null?0:(g(b)-g(a))*c;return(g("pts")||0)-rate("fg","fga",.7)-rate("ft","fta",.4)}],["le rebond",m=>1.2*(nb(m.j.trb)||0)],["la création",m=>1.5*(nb(m.j.ast)||0)],["la défense",m=>3*((nb(m.j.stl)||0)+(nb(m.j.blk)||0))],["le soin du ballon",m=>-(nb(m.j.tov)||0)],["la victoire",m=>m.gagne?5:0]];
const parts=p=>POSTES.map(([n,f])=>[n,p.M.reduce((a,m)=>a+f(m),0)/p.M.length]);
function verdict(a,b){const A=parts(a),B=parts(b),D=A.map(([n,v],i)=>[n,v-B[i][1]]),dit=([n,v])=>`${n} (+${fr(Math.abs(v))})`,
  plus=D.filter(x=>x[1]>=1).sort((x,y)=>y[1]-x[1]).slice(0,2),moins=D.filter(x=>x[1]<=-1).sort((x,y)=>x[1]-y[1])[0];
  return`Face à ${b.n} : ${plus.length?"l’avantage vient de "+plus.map(dit).join(" et de "):"l’écart est très mince"}${moins?` ; ${b.n} garde le dessus sur ${dit(moins)}`:""}.`.replace(/de le /g,"du ")}
/* l'argument de chaque candidat avant le vote : ce qu'il a fait de mieux que les deux autres, sans score ni préférence */
function argument(p,D){const ecarts=p=>{const A=parts(p),R=D.filter(q=>q!=p).map(parts);return A.map(([n,v],i)=>[n,v-R.reduce((a,q)=>a+q[i][1],0)/R.length]).sort((x,y)=>y[1]-x[1])};
  /* deux candidats n'ont pas le même atout : il revient à celui qui y domine le plus, l'autre garde son suivant */
  const E=new Map(D.map(q=>[q,ecarts(q)])),pris=new Map(),reste=new Set(D);
  while(reste.size){let best=null;for(const q of reste){const e=E.get(q).find(x=>x[1]>=1&&![...pris.values()].some(y=>y&&y[0]==x[0]));if(e&&(!best||e[1]>best[1][1]))best=[q,e]}
    if(!best){reste.forEach(q=>pris.set(q,null));break}pris.set(best[0],best[1]);reste.delete(best[0])}
  const b=pris.get(p);return b?"Son atout face aux deux autres : "+b[0]+".":"Son atout : un profil équilibré, au niveau des deux autres."}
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

/* ---- My Starting Five : deux arrières, deux ailiers, un pivot. Les fiches ne distinguent pas meneur et ailier fort de façon fiable.
   Jusqu'à trois candidats par place (six arrières, six ailiers, trois pivots), au meilleur score moyen de la période. ---- */
const POSTE={Meneur:"Arrière",Arrière:"Arrière",Ailier:"Ailier","Ailier fort":"Ailier",Pivot:"Pivot"},CINQ=["Arrière","Arrière","Ailier","Ailier","Pivot"],PLURIEL={Arrière:"Arrières",Ailier:"Ailiers",Pivot:"Pivot"};
function cinq(N){if(!DPD)return null;const F=new Map(DPD.joueurs.map(f=>[canon(f.nom),[...new Set((f.postes||[]).map(p=>POSTE[p]).filter(Boolean))]]));
  let L=performances(N).map(p=>({n:p.n,eq:p.eq,M:p.M,s:p.M.reduce((a,m)=>a+m.s,0)/p.M.length,postes:F.get(p.n)||[]})).filter(p=>p.postes.length);
  const min=N.length>1?minimum(N,L):1;L=L.filter(p=>p.M.length>=min).sort((a,b)=>b.s-a.s||a.n.localeCompare(b.n));
  const G={};for(const p of["Arrière","Ailier","Pivot"])G[p]=L.filter(x=>x.postes.includes(p)).slice(0,p=="Pivot"?3:6);
  /* sans vrai choix à chaque poste, pas de module */
  if(G.Arrière.length<3||G.Ailier.length<3||G.Pivot.length<2)return null;
  /* le cinq de Pick & Scroll : la meilleure somme, un joueur ne comptant qu'une fois même s'il a deux postes */
  let best=null,bs=-1e9;const paires=A=>A.flatMap((x,i)=>A.slice(i+1).map(y=>[x,y]));
  for(const a of paires(G.Arrière))for(const b of paires(G.Ailier))for(const c of G.Pivot){const T=[...a,...b,c];if(new Set(T.map(x=>x.n)).size<5)continue;const t=T.reduce((q,x)=>q+x.s,0);if(t>bs){bs=t;best=T}}
  return best?{G,algo:best,min}:null}
const titreCinq=N=>N.length==1?"Ton cinq de la nuit":N.length>=6?"Ton cinq de la semaine":"Ton cinq des "+N.length+" nuits";
/* la composition en cours : gardée sur l'appareil dès le premier choix, donc retrouvée après une interruption */
const compo=i=>{const c=lire().cinqs[cleVote(i.N)];if(c&&Array.isArray(c.choix)){/* un joueur sorti des candidats (données corrigées) libère sa place */const P=new Set(Object.values(i.d.G).flat().map(p=>p.n)),choix=CINQ.map((_,k)=>P.has(c.choix[k])?c.choix[k]:"");return{choix,ok:!!c.ok&&choix.every(Boolean)}}return{choix:CINQ.map(()=>""),ok:false}};
const ONGLET={};

/* plusieurs nuits : un minimum de matchs, plus élevé sur une semaine, et toujours affiché sur la carte */
const minimum=(N,L)=>N.length>=6&&L.filter(p=>p.M.length>=3).length>=3?3:2;
/* ---- My MVP : trois candidats, sur le score complet et non sur les seuls points ---- */
function candidatsMVP(N){const multi=N.length>1;
  let L=performances(N).map(p=>({n:p.n,eq:p.eq,M:p.M,s:p.M.reduce((a,m)=>a+m.s,0)/p.M.length}));
  if(multi){const min=minimum(N,L);L=L.filter(p=>p.M.length>=min)}
  L.sort((a,b)=>b.s-a.s||a.n.localeCompare(b.n));
  const out=[];for(const p of L){if(out.length==3)break;if(out.filter(q=>q.eq==p.eq).length<2)out.push(p)}
  return out.length==3?out:null}
const stats=p=>{const M=p.M;if(M.length==1){const j=M[0].j,t=tirs(j);return{l:ligne_(j),t:t==null?"":Math.round(t)+" % d’efficacité au tir",c:(M[0].gagne?"Victoire":"Défaite")+" contre les "+shortT(M[0].adv)}}
  const J_=M.map(m=>m.j),v=M.filter(m=>m.gagne).length;return{l:["pts","trb","ast"].map((k,i)=>moyenne(J_,k)==null?"":fr(moyenne(J_,k))+" "+["pts","reb","pd"][i]).filter(Boolean).join(" · ")+" de moyenne",t:"",c:pl(v,"victoire","victoires")+" en "+M.length+" matchs"}};
const cleVote=N=>N[0]+"_"+N[N.length-1];
const titreMVP=N=>N.length==1?"Ton MVP de la nuit":N.length>=6?"Ton joueur de la semaine":"Ton MVP des "+N.length+" nuits";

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

/* ==== Phase 3 et 4 ==== */
/* ---- Le chiffre de la nuit (format express) : la ligne la plus forte, rapportée à ce qui est rare à chaque poste de statistique ---- */
const CHIFFRES=[["pts","points",40],["trb","rebonds",18],["ast","passes décisives",15],["fg3","paniers à 3 points",8]];
function chiffre(N){let best=null;for(const p of performances(N))for(const m of p.M)for(const[k,nom,rare]of CHIFFRES){const v=nb(m.j[k]);if(v==null)continue;const s=v/rare;if(!best||s>best.s||s==best.s&&p.n<best.n)best={n:p.n,eq:p.eq,m,v,nom,s}}
  return best&&best.s>=.6?best:null}

/* ---- NBA Turning Point : la bascule, lue dans les scores par quart-temps (jamais action par action) ---- */
const PER=(i,n)=>i<4?["1er","2e","3e","4e"][i]+" quart-temps":n>5?(i-3)+"e prolongation":"prolongation";
function bascule(d,x){const c=(CAL.jours[d]||[]).find(y=>y.dom==x.dom&&y.ext==x.ext)||{},f=FEU[feuilleKey(d,x)]||{},Q=[f.quarts,c.quarts].find(q=>q&&q.equipes&&Array.isArray(q.equipes[x.ext])&&Array.isArray(q.equipes[x.dom]));if(!Q)return null;
  const E=Q.equipes[x.ext].map(nb),H=Q.equipes[x.dom].map(nb),e=nb(x.sExt),h=nb(x.sDom),som=L=>L.reduce((a,b)=>a+b,0);
  if(E.length<4||E.length!=H.length||E.concat(H).some(v=>v==null)||e==null||h==null||e==h||som(E)!=e||som(H)!=h)return null;
  const g=e>h,A=g?E:H,B=g?H:E;let a=0,b=0;const M=A.map((v,i)=>{a+=v;b+=B[i];return a-b}),S=[];a=b=0;A.forEach((v,i)=>{a+=v;b+=B[i];S.push([a,b])});
  let k=-1;M.forEach((m,i)=>{if(m<=0)k=i});if(k<0||k>=M.length-1)return null;
  const rem=Math.max(0,...M.map(m=>-m)),q=k+1,gain=M[q]-M[k];if(rem<8&&gain<12)return null;
  return{d,x,win:g?x.ext:x.dom,los:g?x.dom:x.ext,M,S,q,rem,ou:M.indexOf(-rem),part:[A[q],B[q]],p:rem+gain/2}}
function tournant(N){let best=null;for(const d of N)for(const x of((INT&&INT.nuits&&INT.nuits[d])||[])){const t=bascule(d,x);if(t&&(!best||t.p>best.p))best=t}return best}

/* ---- NBA Anomaly : une ligne statistique hors norme pour ce joueur-là, sur un historique suffisant ---- */
const ANO=[["pts","points",18,4],["trb","rebonds",10,2],["ast","passes",8,1.5],["stl","interceptions",4,.8],["blk","contres",4,.8],["fg3","paniers à 3 points",5,1]];
function anomalie(N,hors){let best=null;
  for(const p of performances(N)){if(hors.has(p.n))continue;const T=sur(()=>scMatchs(p.n))||[];
    for(const m of p.M){const H=T.filter(z=>z.d<m.d);if(H.length<10)continue;const mp=moyenne(H,"pts");if(mp==null||mp>=16)continue;
      for(const[k,nom,min,plancher]of ANO){const v=nb(m.j[k]),V=H.map(z=>nb(z[k])).filter(y=>y!=null);if(v==null||v<min||V.length<10)continue;
        const h=V.reduce((a,b)=>a+b,0)/V.length,et=Math.sqrt(V.reduce((a,b)=>a+(b-h)**2,0)/V.length),max=Math.max(...V),z=(v-h)/Math.max(et,plancher);
        if(z<2.5||v<=max)continue;if(!best||z>best.z)best={n:p.n,eq:p.eq,m,k,nom,v,h,max,z,base:V.length,min:nb(String(m.j.mp).split(":")[0]),hmin:moyenne(H,"min")}}}}
  return best}

/* ---- NBA Stock Watch : cinq derniers matchs contre les dix précédents, production et temps de jeu ---- */
function bourse(N,hors){const idx=sur(()=>scIndex().j)||{},fin=N[N.length-1],L=[];
  for(const[n,T]of Object.entries(idx)){if(hors.has(n))continue;const H=T.filter(z=>z.d<=fin);if(H.length<15||nDaysM(fin,H[H.length-1].d)>4)continue;
    const a=H.slice(-5),b=H.slice(-15,-5),r=X=>{const o={};for(const k of["pts","trb","ast","min"]){o[k]=moyenne(X,k);if(o[k]==null)return null}o.v=o.pts+1.2*o.trb+1.5*o.ast;return o},A=r(a),B=r(b);
    if(!A||!B||Math.max(A.min,B.min)<20)continue;const e=A.v-B.v;if(Math.abs(e)<6||Math.abs(e)<.25*B.v)continue;L.push({n,eq:H[H.length-1].e,A,B,e})}
  L.sort((x,y)=>y.e-x.e||x.n.localeCompare(y.n));const h=L.filter(x=>x.e>0).slice(0,2),b=L.filter(x=>x.e<0).slice(-2).reverse();
  return h.length+b.length>=2?h.concat(b):null}
const nDaysM=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/864e5);

/* ---- NBA Storyline : la saison d'une équipe en dates, seulement si la période y ajoute quelque chose ---- */
function recit(N,favT,sauf=new Set()){const fin=N[N.length-1],T=saison(fin),L=[];
  for(const[t,M]of Object.entries(T)){if(M.length<15||sauf.has(t))continue;const S=[];for(const m of M){const s=S[S.length-1];if(s&&s.v==m.v){s.n++;s.a=m.d}else S.push({v:m.v,n:1,de:m.d,a:m.d})}
    const E=[];S.forEach((s,i)=>{if(s.n<4)return;const cours=i==S.length-1,apres=S[i+1];E.push({d:s.a,n:s.n,v:s.v,neuf:cours&&s.a>=N[0]||!!apres&&apres.de>=N[0],
      txt:`${s.n} ${s.v?"victoires":"défaites"} de suite`+(cours?", série en cours":""),de:s.de})});
    const g=M.reduce((a,m)=>m.ecart>a.ecart?m:a),p=M.reduce((a,m)=>m.ecart<a.ecart?m:a);
    if(g.ecart>=20)E.push({d:g.d,n:0,neuf:g.d>=N[0],txt:`Plus large victoire : ${g.ecart} points d’écart`});if(p.ecart<=-20)E.push({d:p.d,n:0,neuf:p.d>=N[0],txt:`Plus lourde défaite : ${-p.ecart} points d’écart`});
    if(E.length<3||!E.some(e=>e.neuf))continue;
    const garde=E.slice().sort((a,b)=>b.neuf-a.neuf||(b.n?b.n:3)-(a.n?a.n:3)).slice(0,5).sort((a,b)=>a.d.localeCompare(b.d)),v=M.filter(m=>m.v).length;
    if(raconte("story:"+t,fin))continue;
    L.push({t,E:garde,v,d:M.length-v,p:(favT(t)?100:0)+Math.max(...E.filter(e=>e.neuf).map(e=>e.n||3))})}
  return L.sort((a,b)=>b.p-a.p||a.t.localeCompare(b.t))[0]||null}

/* ---- NBA Time Machine : un joueur face à ses propres saisons (moyennes BALLDONTLIE). Rien si l'historique est trop court ---- */
const TM=[["pts","points",15,1.5],["reb","rebonds",8,.8],["ast","passes",6,.8]];
function machine(N){if(!DPD||!DPS26.c.length)return null;const fin=N[N.length-1],an=+fin.slice(0,4)-(+fin.slice(5,7)<9?1:0),L=[];
  for(const p of performances([fin])){const f=scFiche(p.n);if(!f||raconte("time:"+p.n,fin))continue;const S=sur(()=>dpSaisons(f))||[],c=S.find(s=>s.an==an),A=S.filter(s=>s.an<an&&s.gp>=30);if(!c||c.gp<15||A.length<3)continue;
    for(const[k,nom,min,ec]of TM){if(c[k]==null||c[k]<min)continue;const R=A.filter(s=>s[k]!=null).sort((a,b)=>b[k]-a[k]);if(R.length<3||c[k]-R[0][k]<ec)continue;L.push({n:p.n,eq:p.eq,k,nom,c,R:R.slice(0,3),nbs:R.length,de:Math.min(...R.map(s=>s.an)),e:(c[k]-R[0][k])/R[0][k]})}}
  L.sort((a,b)=>b.e-a.e||a.n.localeCompare(b.n));return L.length?L[hache("tm"+fin)%Math.min(5,L.length)]:null}

/* ---- NBA IQ : une capsule de la bibliothèque, liée à l'actu quand c'est possible. Celle de la nuit reste la même. ---- */
function capsule(N){if(typeof IQ=="undefined")return null;const fin=N[N.length-1],V=lire().iq,fait=IQ.find(c=>V[c.id]&&V[c.id].d==fin);
  const rec=(typeof items=="undefined"?[]:items).filter(o=>dkey(o.date)>=N[0]&&dkey(o.date)<=isoPlus(fin,1)),lien=c=>c.m?rec.find(o=>c.m.test(o._t+" "+o._r+" "+((o.fiche||{}).quoi||"")+" "+((o.fiche||{}).contexte||""))):null;
  if(fait)return{c:fait,o:lien(fait)||null};
  const libres=IQ.filter(c=>!V[c.id]),P=libres.length?libres:IQ.slice().sort((a,b)=>V[a.id].d.localeCompare(V[b.id].d)).slice(0,3),lie=P.map(c=>({c,o:lien(c)})).filter(x=>x.o);
  return lie.length?lie[hache("iq"+fin)%lie.length]:{c:P[hache("iq"+fin)%P.length],o:null}}
const isoPlus=(d,n)=>new Date(Date.parse(d+"T12:00:00Z")+n*864e5).toISOString().slice(0,10);

/* ---- NBA Call : une prédiction personnelle, enregistrée avant le coup d'envoi. Ni argent, ni cote. ---- */
const matchDe=k=>{const[d,dom]=k.split("|");return((CAL&&CAL.jours[d])||[]).find(x=>x.dom==dom)};
const resolu=k=>{const x=matchDe(k);if(!x)return null;const e=nb(x.sExt),h=nb(x.sDom);return e==null||h==null||e==h?null:{x,g:e>h?x.ext:x.dom}};
function appel(N,favT){const fin=N[N.length-1],C=lire().calls,now=maintenantParis(),deja=Object.entries(C).find(([k,c])=>c.nuit==fin&&matchDe(k));
  const B=sur(()=>bilans())||{},fait=x=>{const a=B[x.ext],b=B[x.dom];return{B:[a,b]}};
  if(deja){const x=matchDe(deja[0]);return Object.assign({k:deja[0],x,t:deja[1].t},fait(x))}
  const S=sur(()=>soiree());if(!S)return null;const L=S.L.filter(x=>x.t>now&&!C[S.d+"|"+x.dom]&&B[x.ext]&&B[x.dom]&&B[x.ext].v+B[x.ext].d>=8&&B[x.dom].v+B[x.dom].d>=8);if(!L.length)return null;
  const pc=t=>B[t].v/(B[t].v+B[t].d),note=x=>(favT(x.ext)||favT(x.dom)?1:0)+pc(x.ext)+pc(x.dom)-Math.abs(pc(x.ext)-pc(x.dom)),x=L.sort((a,b)=>note(b)-note(a)||a.t-b.t)[0];
  return Object.assign({k:S.d+"|"+x.dom,x,t:x.t},fait(x))}
function resultatsAppels(N){const fin=N[N.length-1],L=Object.entries(lire().calls).filter(([k,c])=>k.split("|")[0]<=fin&&(!c.vu||c.vu==fin)).map(([k,c])=>Object.assign({k,c},resolu(k))).filter(y=>y.x);return L.length?L.slice(-4):null}
/* bilan des prédictions ; en Safe Zone, une soirée protégée n'y entre pas tant que son résultat n'a pas été affiché */
function reussite(tout){const L=Object.entries(lire().calls).filter(([k,c])=>tout||!szProt(k.split("|")[0])||c.vu).map(([k,c])=>({c,r:resolu(k)})).filter(y=>y.r);return{n:L.length,ok:L.filter(y=>y.r.g==y.c.choix).length}}

const nomFamille=n=>{const M=n.split(" "),suf=/^(jr|sr|ii|iii|iv|v)\.?$/i;let k=M.length-1;while(k>1&&suf.test(M[k]))k--;return M.slice(k).join(" ")};
const PLACES=[[27,77],[73,77],[18,44],[82,44],[50,20]]; /* dans l'ordre de CINQ */
/* le demi-terrain : panier en haut, le pivot dessous, les ailiers sur les côtés, les arrières derrière la ligne à trois points.
   L contient cinq joueurs ou des places vides ; quoi() donne les attributs du bouton. */
const LIGNES_T='<svg viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true"><path d="M3 2H97V118H3Z M33 2V47H67V2 M7 2V22C7 92 93 92 93 22V2 M43 8H57 M33 118a17 17 0 0 1 34 0"/><circle cx="50" cy="47" r="17"/><circle cx="50" cy="12" r="3"/></svg>';
const pts_=p=>p.M.length==1?p.M[0].j.pts:fr(moyenne(p.M.map(m=>m.j),"pts"));
function terrain(L,quoi,marque=()=>""){return`<div class="cum-terrain">${LIGNES_T}${L.map((p,n)=>`<button type="button" class="cum-pion${p?"":" vide"} ${marque(p,n)}" ${quoi(p,n)} style="left:${PLACES[n][0]}%;top:${PLACES[n][1]}%;--a:${p?(COL[p.eq]||["#ff5a1f"])[0]:"#2a2c31"}"><span class="cum-tetes">${p?photo(p.n,"cum-med")+`<em>${pts_(p)}</em>`:'<span class="cum-med cum-plus" aria-hidden="true">+</span>'}</span><b>${p?esc(nomFamille(p.n)):CINQ[n]}</b><small>${p?CINQ[n]:"à choisir"}</small></button>`).join("")}</div>`}
/* cinq facettes, additionnées sur le cinq : elles expliquent le score, elles n'en sont pas un autre */
const FACETTES=[["Points","pts"],["Rebonds","trb"],["Passes","ast"],["Interceptions + contres","def"],["Efficacité","ts"]];
const facette=(L,k)=>{const v=k=="def"?L.map(p=>(moyenne(p.M.map(m=>m.j),"stl")||0)+(moyenne(p.M.map(m=>m.j),"blk")||0)):k=="ts"?L.map(p=>{const V=p.M.map(m=>tirs(m.j)).filter(x=>x!=null);return V.length?V.reduce((a,b)=>a+b,0)/V.length:null}).filter(x=>x!=null):L.map(p=>moyenne(p.M.map(m=>m.j),k)||0);
  return v.length?v.reduce((a,b)=>a+b,0)/(k=="ts"?v.length:1):null};
function corpsCinq(i,k){const c=compo(i),{G,algo,min}=i.d,tous=new Map([...G.Arrière,...G.Ailier,...G.Pivot].map(p=>[p.n,p])),L=c.choix.map(n=>tous.get(n)||null),reste=L.filter(p=>!p).length,note=i.N.length>1?`<p class="cu-s">Moyennes par match, au moins ${pl(min,"match joué","matchs joués")} sur les ${i.N.length} nuits de la période.</p>`:"";
  if(!c.ok||reste){const vide=L.findIndex(p=>!p),n=Math.min(4,ONGLET[i.id]??(vide<0?0:vide)),poste=CINQ[n];
    return k+`<h2>${titreCinq(i.N)}</h2><p>Touche une place, puis choisis ton joueur. Tu peux changer d’avis jusqu’à la validation.</p>${terrain(L,(p,m)=>`data-cum="place" data-id="${esc(i.id)}" data-v="${m}" aria-pressed="${m==n}" aria-label="${esc(CINQ[m]+" : "+(p?p.n+", changer":"à choisir"))}"`,(p,m)=>m==n?"ici":"")}
      <p class="cu-k" id="cumPoste">${n<4?PLURIEL[poste]+" · place "+(n%2+1)+" sur 2":PLURIEL[poste]}</p>${G[poste].map(p=>{const a=c.choix.indexOf(p.n),ici=a==n,ailleurs=a>=0&&!ici,s=stats(p);return`<button type="button" class="cum-cand cum-pick${ici?" on":""}" data-cum="prend" data-id="${esc(i.id)}" data-n="${n}" data-v="${esc(p.n)}" aria-pressed="${ici}"${ailleurs?" disabled":""} style="--a:${(COL[p.eq]||["#ff5a1f"])[0]}">${photo(p.n,"cum-ph")}<span><b>${esc(p.n)}</b> <small>${esc(shortT(p.eq))}</small><strong>${esc(s.l)}</strong><small>${esc([s.t||(x=>x==null?"":Math.round(x)+" % d’efficacité au tir")(facette([p],"ts")),s.c].filter(Boolean).join(" · "))}</small></span><i aria-hidden="true">${ici?"✓":ailleurs?"Déjà pris":"+"}</i></button>`}).join("")}${note}
      <p><button type="button" class="cu-cta" data-cum="valide" data-id="${esc(i.id)}" style="width:100%"${reste?" disabled":""}>${reste?"Encore "+pl(reste,"place à remplir","places à remplir"):"Valider mon cinq"}</button></p><p class="cu-s">Le cinq de Pick &amp; Scroll apparaît après ta validation. Tu peux aussi passer cette carte.</p><p class="cu-s">${G[poste].map(p=>credit(p.n)).filter(Boolean).join(" · ")}</p>`}
  const A=new Set(algo.map(p=>p.n)),M=new Set(L.map(p=>p.n)),commun=L.filter(p=>A.has(p.n)).length,vue=ONGLET[i.id]=="algo"?algo:L,moi=vue==L,
    groupes=[["Arrière",[0,1]],["Ailier",[2,3]],["Pivot",[4]]].map(([p,I])=>{const a=I.map(x=>algo[x]).filter(x=>!M.has(x.n)),b=I.map(x=>L[x]).filter(x=>!A.has(x.n));return a.map((x,z)=>b[z]?[x,b[z]]:null).filter(Boolean)}).flat();
  return k+`<h2>${titreCinq(i.N)}</h2><p class="cum-gros cum-revele"><b>${commun}/5</b> ${commun==5?"exactement le même cinq":commun>1?"joueurs en commun":commun?"joueur en commun":"joueur en commun : deux équipes différentes"}</p>
    <div class="cum-onglets" role="group" aria-label="Cinq affiché"><button type="button" data-cum="vue" data-id="${esc(i.id)}" data-v="moi" aria-pressed="${moi}">Ton cinq</button><button type="button" data-cum="vue" data-id="${esc(i.id)}" data-v="algo" aria-pressed="${!moi}">Pick &amp; Scroll</button></div>
    ${terrain(vue,p=>`data-cu="fiche" data-v="${esc(p.n)}" aria-label="${esc(p.n+". Ouvrir la fiche")}"`,p=>(moi?A:M).has(p.n)?"commun":"")}<p class="cu-s">Cercle orange : joueur présent dans les deux cinq. Touche un joueur pour ouvrir sa fiche.</p>
    <table class="cum-tab"><thead><tr><th></th><th scope="col">Toi</th><th scope="col">Pick &amp; Scroll</th></tr></thead><tbody>${FACETTES.map(([n,f])=>{const a=facette(L,f),b=facette(algo,f),z=x=>x==null?"–":f=="ts"?Math.round(x)+" %":fr(x);return`<tr><th scope="row">${n}</th><td${a>=b?' class="on"':""}>${z(a)}</td><td${b>=a?' class="on"':""}>${z(b)}</td></tr>`}).join("")}</tbody></table>
    ${groupes.length?`<p class="cu-k">Là où vous n’êtes pas d’accord</p>${groupes.map(([a,b])=>`<p><b>${esc(a.n)} plutôt que ${esc(b.n)}.</b> ${esc(a.s-b.s<1?"Ça se joue à presque rien : les deux choix se défendent.":verdict(a,b))}</p>`).join("")}`:""}${note}${calcul()}<p class="cu-s">${vue.map(p=>credit(p.n)).filter(Boolean).join(" · ")}</p>`}

/* la bascule d’un match : la phrase, l’avant/après et l’écart à chaque pause */
function dessinBascule(t){const k0=t.q-1,max=Math.max(...t.M.map(Math.abs)),W=300/t.M.length,etat=m=>m>0?"+"+m:String(m),n=t.M.length;
  return`<p class="cu-lead">${t.M[k0]==0?"À égalité":"Menés de "+pl(-t.M[k0],"point","points")} après ${t.q>4?"la "+PER(k0,n):k0==3?"le temps réglementaire":"le "+PER(k0,n)}, les ${esc(shortT(t.win))} gagnent ${t.q>3&&n>4?"la "+PER(t.q,n):"le "+PER(t.q,n)} ${t.part[0]}-${t.part[1]} ${t.q==n-1?"et l’emportent":"et restent devant à chaque pause"}.</p>
      <div class="cum-avap"><div><small>Avant</small><b>${t.S[k0][0]} – ${t.S[k0][1]}</b></div><span aria-hidden="true">→</span><div class="on"><small>Après</small><b>${t.S[t.q][0]} – ${t.S[t.q][1]}</b></div></div>
      <svg class="cum-marge" viewBox="0 0 300 150" role="img" aria-label="Écart des ${esc(shortT(t.win))} à la fin de chaque période : ${t.M.map(etat).join(", ")}"><path d="M0 70H300" stroke="#ffffff40"/>${t.M.map((m,j)=>{const h=Math.max(2,Math.abs(m)/max*46);return`<rect x="${(j*W+W*.2).toFixed(1)}" y="${m>=0?70-h:70}" width="${(W*.6).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${j==t.q?"#ff5a1f":m>0?"#ff5a1f88":"#6b7079"}"/><text x="${j*W+W/2}" y="${m>=0?70-h-6:70+h+16}">${etat(m)}</text><text class="p" x="${j*W+W/2}" y="146">${j<4?"Q"+(j+1):"Prol."}</text>`}).join("")}</svg>
      <p class="cu-s">Écart des ${esc(shortT(t.win))} à la fin de chaque période${t.rem&&t.ou!=k0?` ; ils ont compté jusqu’à ${t.rem} points de retard`:""}. On ne connaît pas le détail des actions entre deux pauses.</p>`}
const calcul=()=>`<details class="cum-calc"><summary>Comment ce score est calculé</summary><p class="cu-s">${FORMULE}</p></details>`;

/* ---- les cartes du programme ---- */
/* tous les modules possibles sont calculés ; c'est le conducteur (js/catch-up.js) qui choisit, chapitre par chapitre */
const FAITS={2:1,5:2,15:3,25:4};
/* durée d'une carte : le texte réellement affiché à 200 mots par minute, plus le temps de regarder un graphique ou de répondre */
const GESTE={mvp:20,mystery:20,iq:8,call:10,callr:2,turning:10,spotlight:14,cinq:0,time:8,pulse:4,stock:4,story:4,ripple:5,anomaly:6,chiffre:5,mercato:2};
const mesure=i=>{if(i.mod=="debat")return DEBAT.duree(i.d);if(i.mod=="cinq")return 45+7*new Set(Object.values(i.d.G).flat().map(p=>p.n)).size; /* lire les candidats, composer, comparer */
  const t=String(sur(()=>corps(i,false))||"").replace(/<details[\s\S]*?<\/details>|<svg[\s\S]*?<\/svg>|<button[^>]*class="cu-fiche"[\s\S]*?<\/button>|<p class="cu-s">[\s\S]*?<\/p>/g," ").replace(/<[^>]+>/g," ");
  return Math.max(15,Math.round(t.split(/\s+/).filter(x=>/[\wÀ-ÿ]/.test(x)).length/200*60+(GESTE[i.mod]||0)+(i.mod=="mvp"&&i.m>=15?15:0)))};
const OUTILS={saison,serie,nb,fr,pl,hache,photo,credit,fiche,nomFamille,nDaysM,lire};
function candidats(m,N,favT){if(!N.length||!CAL)return[];const fin=N[N.length-1],out=[],carte=(mod,d,p)=>{const i={id:"mod-"+mod+"-"+N[0]+"_"+fin,type:"mod",mod,nuit:fin,N,m,d,p,grp:NOMS[mod]};i.sec=mesure(i);out.push(i)};
  const c=sur(()=>chiffre(N));if(c)carte("chiffre",c,c.s);
  const ca=sur(()=>resultatsAppels(N));if(ca)carte("callr",ca,100);
  const R=(sur(()=>ripple(N))||[]).sort((a,b)=>b.p+(favT(b.t)?15:0)-a.p-(favT(a.t)?15:0)).slice(0,FAITS[m]),deja=new Set(R.map(x=>x.t));if(R.length)carte("ripple",R,R[0].p);
  /* en express il n'y a pas de vote : la performance la plus singulière peut être celle d'un candidat */
  const mv=sur(()=>candidatsMVP(N)),hors=new Set(m<5?[]:(mv||[]).map(p=>p.n)),sp=sur(()=>spotlight(N,hors));if(sp){carte("spotlight",sp,sp.gain);hors.add(sp.n)}
  if(mv)carte("mvp",mv,90);
  const an=sur(()=>anomalie(N,hors));if(an){carte("anomaly",an,an.z);hors.add(an.n)}
  if(m>=25){const c5=sur(()=>cinq(N));if(c5)sur(()=>carte("cinq",c5,60))}
  if(m>=15&&window.DEBAT){const de=sur(()=>DEBAT.choisir(OUTILS,N,m,favT));if(de)sur(()=>carte("debat",de,de.p))}
  const cl=sur(()=>appel(N,favT));if(cl)carte("call",cl,80);
  const tp=sur(()=>tournant(N));if(tp)carte("turning",tp,tp.p);
  const me=sur(()=>window.radarEvolution?radarEvolution(N[0]):[])||[];if(me.length){const L=me.slice(0,m<15?2:m==15?3:5);carte("mercato",L,L[0].p)}
  /* une équipe déjà racontée par Ripple n'est pas reprise par Pulse ni par Storyline */
  const P=sur(()=>pulse(N,deja))||[];if(P.length>=2)carte("pulse",P.slice(0,m<25?3:5),50);
  const y=sur(()=>mystere(fin));if(y)carte("mystery",y,50);
  const iq=sur(()=>capsule(N));if(iq)carte("iq",iq,iq.o?62:50);
  if(m>=15){const b=sur(()=>bourse(N,hors));if(b)carte("stock",b,40);const h=sur(()=>recit(N,favT,deja));if(h)carte("story",h,45);const t=sur(()=>machine(N));if(t)carte("time",t,42)}
  return out}
/* la suite du programme : les séries remises en jeu et les joueurs à suivre lors de la prochaine soirée */
function aSuivre(L,N,suivis){const T=saison(N[N.length-1]),j=new Set(L.flatMap(x=>[x.ext,x.dom])),S=[...j].map(t=>({t,n:serie(T[t]||[])})).filter(x=>Math.abs(x.n)>=4).sort((a,b)=>Math.abs(b.n)-Math.abs(a.n)).slice(0,3);
  const F=performances(N).filter(p=>j.has(p.eq)).map(p=>({n:p.n,eq:p.eq,s:p.M.reduce((a,m)=>a+m.s,0)/p.M.length+(suivis(p.n)?100:0)})).sort((a,b)=>b.s-a.s||a.n.localeCompare(b.n)).slice(0,3);
  return{series:S,joueurs:F}}
const NOMS={chiffre:"Le chiffre de la nuit",callr:"NBA Call : ton résultat",call:"NBA Call",turning:"NBA Turning Point",anomaly:"NBA Anomaly",mercato:"Mercato Evolution",iq:"NBA IQ",stock:"NBA Stock Watch",story:"NBA Storyline",time:"NBA Time Machine",debat:"NBA Debate",cinq:"My Starting Five",ripple:"NBA Ripple",pulse:"NBA Pulse",spotlight:"NBA Spotlight",mvp:"My MVP",mystery:"NBA Mystery"};
/* ces cartes ne disent rien d'un résultat récent ; toutes les autres sont masquées par la Safe Zone */
const NEUTRES=new Set(["mystery","iq","call","mercato"]),sensible=i=>!NEUTRES.has(i.mod);
const LIGNES={chiffre:["🔢","Le chiffre marquant",i=>i.d.v+" "+i.d.nom+" · "+i.d.n],callr:["🎯","Ta prédiction et le résultat",i=>pl(i.d.length,"match terminé","matchs terminés")],turning:["🔄","Le quart-temps qui a tout changé",i=>shortT(i.d.x.ext)+" – "+shortT(i.d.x.dom)],anomaly:["🧪","Le chiffre insolite",i=>i.d.n],stock:["💹","Qui monte, qui baisse",()=>"5 derniers matchs contre les 10 précédents"],story:["🧵","Le fil d’une saison",i=>shortT(i.d.t)],time:["🕰","Face à ses propres saisons",i=>i.d.n]};
function ligne(i,cache){const N=i.N,z=LIGNES[i.mod];
  if(z)return[z[0],z[1],cache?"Masqué, à révéler":z[2](i)];
  if(i.mod=="call")return["🎯","Qui va gagner ?",shortT(i.d.x.ext)+" – "+shortT(i.d.x.dom)+" · "+(lire().calls[i.d.k]?"prédiction enregistrée":"à toi de choisir")];
  if(i.mod=="iq")return["🧠",i.d.c.t,i.d.o?"En lien avec l’actu":"Comprendre le jeu en une minute"];
  if(i.mod=="mercato")return["🔁","Ce qui a vraiment changé",pl(i.d.length,"dossier a bougé","dossiers ont bougé")];
  if(i.mod=="cinq")return["🖐",cache?"Ton cinq majeur":titreCinq(N),cache?"Masqué, à révéler":"Compose, valide, compare"];
  if(i.mod=="debat")return["⚖️","Le débat du jour",cache?"Masqué, à révéler":i.d.q];
  if(i.mod=="ripple")return["🌊","Ce que ça change",cache?"Masqué, à révéler":pl(i.d.length,"conséquence constatée","conséquences constatées")];
  if(i.mod=="pulse")return["📈","La forme des équipes",cache?"Masqué, à révéler":"10 derniers matchs comparés aux 10 précédents"];
  if(i.mod=="spotlight")return["🔦","Une performance à la loupe",cache?"Masquée, à révéler":i.d.n];
  if(i.mod=="mvp")return["🏆",titreMVP(N),cache?"Masqué, à révéler":"Trois candidats, un vote"];
  return["❓","Qui est ce joueur ?","Trois indices, trois réponses possibles"]}
/* les trois candidats côte à côte, une fois le vote fait */
function duelMVP(D){const L=[["Points","pts"],["Rebonds","trb"],["Passes","ast"],["Interceptions","stl"],["Contres","blk"]].map(([n,k])=>[n,D.map(p=>moyenne(p.M.map(m=>m.j),k))]).concat([["Efficacité",D.map(p=>{const V=p.M.map(m=>tirs(m.j)).filter(v=>v!=null);return V.length?V.reduce((a,b)=>a+b,0)/V.length:null}),"%"]]).filter(x=>x[1].some(v=>v!=null));
  return`<table class="cum-tab"><thead><tr><th></th>${D.map(p=>`<th scope="col">${esc(nomFamille(p.n))}</th>`).join("")}</tr></thead><tbody>${L.map(([n,V,u])=>{const mx=Math.max(...V.filter(v=>v!=null));return`<tr><th scope="row">${n}</th>${V.map(v=>`<td${v===mx?' class="on"':""}>${v==null?"–":u?Math.round(v)+" %":fr(v)}</td>`).join("")}</tr>`}).join("")}</tbody></table>`}
function corps(i,cache){const k=`<p class="cu-k">${NOMS[i.mod]}</p>`;
  if(cache)return k+`<h2>${ligne(i,true)[1]}</h2><p>Cette carte révèle des résultats. Ta Safe Zone la garde masquée tant que tu ne l’as pas demandée.</p><button type="button" class="cu-rev" data-cu="reveal" data-v="${esc(i.id)}">Afficher la carte</button>`;
  if(i.mod=="chiffre"){const s=i.d;return k+`<p class="cum-gros"><b>${s.v}</b> ${esc(s.nom)}</p><div class="cum-tete">${photo(s.n,"cum-ph")}<div><h2>${esc(s.n)}</h2><p class="cu-s">${esc(shortT(s.eq))} · ${s.m.gagne?"victoire":"défaite"} contre les ${esc(shortT(s.m.adv))}${i.N.length>1?" · "+esc(nightLabel(s.m.d)):""}</p></div></div><p>${esc(ligne_(s.m.j))}.</p><p>${fiche(s.n)}</p><p class="cu-s">${credit(s.n)}</p>`}
  if(i.mod=="ripple")return k+`<h2>Ce que ça change</h2>${i.d.map(x=>`<div class="cu-perf" style="--a:${(COL[x.t]||["#ff5a1f"])[0]}">${ecu(x.t,40)}<div style="flex:1"><b>${esc(x.txt)}</b><p class="cu-s" style="margin:3px 0 0">${esc(x.fait)}</p></div></div>`).join("")}<p class="cu-s">Uniquement des faits constatés, calculés sur les scores de la saison. Aucune projection.</p>`;
  if(i.mod=="pulse")return k+`<h2>La forme des équipes</h2>${i.d.map(x=>`<div class="cu-perf" style="--a:${(COL[x.t]||["#ff5a1f"])[0]}">${ecu(x.t,40)}<div style="flex:1"><i class="cu-cat">${esc(x.titre)}</i><b>${esc(shortT(x.t))} : ${pl(x.v,"victoire","victoires")} sur 10</b><p class="cu-s" style="margin:3px 0 0">Écart moyen ${x.ec>0?"+":""}${fr(x.ec)} pts · avant : ${x.vp} sur 10</p></div></div>`).join("")}<p class="cu-s">10 derniers matchs de chaque équipe, comparés aux 10 précédents.</p>`;
  if(i.mod=="callr"){const b=reussite(true);return k+`<h2>Ta prédiction et le résultat</h2>${i.d.map(y=>{const ok=y.g==y.c.choix;return`<div class="cu-perf" style="--a:${ok?"#3ddc84":"#ff5252"}">${ecu(y.g,40)}<div style="flex:1"><b>${esc(shortT(y.x.ext))} ${esc(y.x.sExt)} – ${esc(y.x.sDom)} ${esc(shortT(y.x.dom))}</b><p class="cu-s" style="margin:3px 0 0">Tu avais choisi les ${esc(shortT(y.c.choix))} : ${ok?"bien vu.":"manqué."}</p></div></div>`}).join("")}<p class="cu-lead">${pl(b.ok,"bonne prédiction","bonnes prédictions")} sur ${b.n}.</p>`}
  if(i.mod=="call"){const c=lire().calls[i.d.k],x=i.d.x,L=[x.ext,x.dom],ferme=!c&&maintenantParis()>=i.d.t,T=nsOn()?null:saison(i.nuit);
    return k+`<h2>Qui va gagner ?</h2><p class="cu-s">${esc(nightLabel(i.d.k.split("|")[0]))} · ${esc(x.h||x.heure||"")}, heure de Paris</p><div class="cum-duel">${L.map((t,n)=>{const b=i.d.B[n],f=T&&T[t]?T[t].slice(-5):[];return`<div class="cum-camp${c&&c.choix==t?" on":""}" style="--a:${(COL[t]||["#ff5a1f"])[0]}">${ecu(t,64)}<b>${esc(shortT(t))}</b><small>${n?"à domicile":"à l’extérieur"}</small>${b?`<p>${b.v} v. – ${b.d} d.</p>`:""}${f.length?`<span class="cum-forme" aria-label="5 derniers matchs : ${f.map(m=>m.v?"victoire":"défaite").join(", ")}">${f.map(m=>`<i class="${m.v?"v":"d"}">${m.v?"V":"D"}</i>`).join("")}</span>`:""}${c||ferme?"":`<button type="button" class="cu-gh" data-cum="appel" data-id="${esc(i.id)}" data-v="${esc(t)}">Je choisis</button>`}</div>`}).join("")}</div>
      ${c?`<p class="cu-lead">C’est noté : les ${esc(shortT(c.choix))}.</p><p>Le résultat t’attendra dans ton prochain My Catch Up.</p>`:ferme?`<p class="cu-warn">Le match a commencé : les prédictions sont fermées.</p>`:`<p class="cu-s">Ta prédiction reste sur ton appareil. C’est pour le plaisir : ni argent, ni cote.</p>`}${nsOn()?`<p class="cu-s">Bilans avant les soirées masquées ; la forme récente est cachée par ta Safe Zone.</p>`:""}`}
  if(i.mod=="turning"){const t=i.d;return k+`<h2>Le quart-temps qui a tout changé</h2><p class="cu-s">${esc(shortT(t.x.ext))} ${esc(t.x.sExt)} – ${esc(t.x.sDom)} ${esc(shortT(t.x.dom))} · ${esc(nightLabel(t.d))}</p>`+dessinBascule(t)}
  if(i.mod=="anomaly"){const s=i.d;return k+`<div class="cum-tete">${photo(s.n,"cum-ph")}<div><h2>${esc(s.n)}</h2><p class="cu-s">${esc(shortT(s.eq))} · contre les ${esc(shortT(s.m.adv))}${i.N.length>1?" · "+esc(nightLabel(s.m.d)):""}</p></div></div>
    <p class="cum-gros"><b>${s.v}</b> ${esc(s.nom)}</p><p class="cu-lead">D’habitude ${fr(s.h)}. Il n’avait jamais dépassé ${s.max} cette saison.</p><p>${esc(ligne_(s.m.j))}${s.min!=null&&s.hmin!=null?` en ${s.min} minutes (${Math.round(s.hmin)} en moyenne)`:""}.</p><p>${fiche(s.n)}</p><p class="cu-s">Comparé à ses ${s.base} matchs précédents connus cette saison.</p><p class="cu-s">${credit(s.n)}</p>`}
  if(i.mod=="stock")return k+`<h2>Qui monte, qui baisse</h2>${i.d.map(p=>`<div class="cum-cand" style="--a:${p.e>0?"#3ddc84":"#ff5252"}">${photo(p.n,"cum-ph")}<div style="flex:1"><i class="cu-cat">${p.e>0?"▲ En hausse":"▼ En baisse"}</i><b>${esc(p.n)}</b> <span class="cu-s">${esc(shortT(p.eq))}</span><p class="cum-l">${fr(p.A.pts)} pts · ${fr(p.A.trb)} reb · ${fr(p.A.ast)} pd</p><p class="cu-s">Avant : ${fr(p.B.pts)} pts · ${fr(p.B.trb)} reb · ${fr(p.B.ast)} pd${Math.abs(p.A.min-p.B.min)>=3?` · temps de jeu ${Math.round(p.B.min)} → ${Math.round(p.A.min)} min`:""}</p>${fiche(p.n)}</div></div>`).join("")}<p class="cu-s">Moyennes de leurs 5 derniers matchs, comparées aux 10 précédents.</p><p class="cu-s">${i.d.map(p=>credit(p.n)).filter(Boolean).join(" · ")}</p>`;
  if(i.mod=="story"){const s=i.d;return k+`<div class="cum-tete">${ecu(s.t,56)}<div><h2>La saison des ${esc(shortT(s.t))}</h2><p class="cu-s">${pl(s.v,"victoire","victoires")}, ${pl(s.d,"défaite","défaites")}</p></div></div><ol class="cum-fil">${s.E.map(e=>`<li class="${e.neuf?"neuf":""}"><small>${esc(jour(e.de&&e.de!=e.d?e.de:e.d))}${e.de&&e.de!=e.d?" au "+esc(jour(e.d)):""}</small><b>${esc(e.txt)}</b>${e.neuf?"<em>Nouveau</em>":""}</li>`).join("")}</ol><p class="cu-s">Séries d’au moins 4 matchs et écarts records, d’après tous les scores de la saison.</p>`}
  if(i.mod=="time"){const s=i.d,mx=s.c[s.k],B=[s.c,...s.R];return k+`<div class="cum-tete">${photo(s.n,"cum-ph")}<div><h2>${esc(s.n)}</h2><p class="cu-s">${esc(shortT(s.eq))}</p></div></div><p class="cu-lead">${fr(s.c[s.k])} ${esc(s.nom)} par match : au-dessus de sa meilleure saison (${fr(s.R[0][s.k])} en ${dpAn(s.R[0].an)}).</p><div class="cum-barres">${B.map((x,n)=>`<div class="${n?"":"on"}"><span>${dpAn(x.an)}</span><i style="width:${Math.round(68*x[s.k]/mx)}%"></i><b>${fr(x[s.k])}</b></div>`).join("")}</div><p>${fiche(s.n)}</p><p class="cu-s">Saison en cours : ${s.c.gp} matchs seulement. Comparée à ses saisons d’au moins 30 matchs dans nos données (depuis ${dpAn(s.de)}).</p><p class="cu-s">${credit(s.n)}</p>`}
  if(i.mod=="mercato")return k+`<h2>Ce qui a vraiment changé</h2>${i.d.map(e=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(e.aid)}" style="--a:${(COL[e.club]||["#ff5a1f"])[0]}"><span class="cu-ic">${ecu(e.club,28)||"🔁"}</span><span><i class="cu-cat">${esc(e.type)}</i><b>${esc(e.joueur)}</b><span class="cu-s">${esc(e.txt)} · ${esc(e.media)}</span></span></button>`).join("")}<p class="cu-s">Seulement les dossiers dont l’état a changé, comparés aux articles encore en ligne. Touche un dossier pour lire la source.</p>`;
  if(i.mod=="iq"){const c=i.d.c,r=lire().iq[c.id],rep=r&&r.r!=null;return k+`<h2>${esc(c.t).replace(/ ([:?])/g,"\u00a0$1")}</h2>${c.x.map(t=>`<p>${esc(t)}</p>`).join("")}${i.d.o?`<p><button type="button" class="cu-gh" data-cu="read" data-v="${esc(i.d.o.id)}">Dans l’actu : lire l’article →</button></p>`:""}<p class="cu-lead">${esc(c.q)}</p>${c.r.map((t,n)=>`<button type="button" class="cum-rep${rep?n==c.b?" bon":n==r.r?" faux":"":""}" data-cum="iq" data-id="${esc(i.id)}" data-v="${n}"${rep?" disabled":""}>${esc(t)}</button>`).join("")}${rep?`<p>${r.r==c.b?"<b>Exact.</b> ":"<b>Pas tout à fait.</b> "}${esc(c.e)}</p>`:""}${c.s?`<p class="cu-s">Pour aller plus loin : <a href="${esc(okUrl(c.s[1]))}" target="_blank" rel="noopener">${esc(c.s[0])}</a></p>`:""}`}
  if(i.mod=="cinq")return corpsCinq(i,k);
  if(i.mod=="debat")return k+DEBAT.corps(i);
  if(i.mod=="spotlight"){const s=i.d,j=s.m.j,L=[["Points",j.pts,s.h.pts],["Rebonds",j.trb,s.h.trb],["Passes",j.ast,s.h.ast],["Interceptions",j.stl,s.h.stl],["Contres",j.blk,s.h.blk],["Minutes",j.mp?Math.round(+String(j.mp).split(":")[0]):null,s.h.min]].filter(([,v,h])=>nb(v)!=null&&h!=null).slice(0,i.m==2?3:6),t=tirs(j);
    return k+`<div class="cum-tete">${photo(s.n,"cum-ph")}<div><h2>${esc(s.n)}</h2><p class="cu-s">${esc(shortT(s.eq))} · ${s.m.gagne?"victoire":"défaite"} contre les ${esc(shortT(s.m.adv))}${i.N.length>1?" · "+esc(nightLabel(s.m.d)):""}</p></div></div><div class="cu-card cum-cmp"><div class="cu-st"><small>Ce match</small><span></span><small>D’habitude</small></div>${L.map(([n,v,h])=>`<div class="cu-st"><b>${v}</b><span>${n}</span><b>${fr(h)}</b></div>`).join("")}</div>${t==null||i.m==2?"":`<p>Efficacité au tir : <b>${Math.round(t)} %</b>.</p>`}<p>${fiche(s.n)}</p><p class="cu-s">« D’habitude » : moyenne de ses ${s.base} matchs précédents connus.</p><p class="cu-s">${credit(s.n)}</p>`}
  if(i.mod=="mvp"){const v=lire().votes[cleVote(i.N)],algo=i.d[0],c=i.d.slice().sort((a,b)=>hache(i.id+a.n)-hache(i.id+b.n));
    return k+`<h2>${titreMVP(i.N)}</h2>${i.N.length>1?`<p class="cu-warn">Échantillon : au moins ${Math.min(...i.d.map(p=>p.M.length))>=3?3:2} matchs joués sur les ${i.N.length} nuits de la période. Moyennes par match.</p>`:""}${c.map(p=>{const s=stats(p),moi=v&&v.choix==p.n;return`<div class="cum-cand${moi?" on":""}" style="--a:${(COL[p.eq]||["#ff5a1f"])[0]}">${photo(p.n,"cum-ph")}<div style="flex:1"><b>${esc(p.n)}</b> <span class="cu-s">${esc(shortT(p.eq))}</span><p class="cum-l">${esc(s.l)}</p><p class="cu-s">${esc([s.t,s.c].filter(Boolean).join(" · "))}</p>${i.m>=5?`<p class="cum-arg">${esc(argument(p,i.d))}</p>`:""}${v?`<p class="cu-s">Score : ${Math.round(p.s)}${p.n==algo.n?" · ★ choix de Pick & Scroll":""}${moi?" · ton vote":""}</p>${fiche(p.n)}`:`<button type="button" class="cu-gh" data-cum="vote" data-id="${esc(i.id)}" data-v="${esc(p.n)}">Je vote pour lui</button>`}</div></div>`}).join("")}
      ${v?`<p class="cu-lead">${v.choix==algo.n?"Même choix que Pick & Scroll.":"Pick & Scroll choisit "+esc(algo.n)+"."}</p><p>${esc(algo.n)} : ${esc(stats(algo).l)}, ${esc(stats(algo).c.toLowerCase())}. Il a le meilleur score des trois (${Math.round(algo.s)}).</p>${i.d.slice(1).map(p=>`<p>${esc(verdict(algo,p))}</p>`).join("")}${i.m>=15?duelMVP(i.d):""}${calcul()}`:`<p class="cu-s">Choisis d’abord : la réponse de Pick &amp; Scroll apparaît ensuite. Aucun vote d’autres lecteurs n’est affiché.</p>`}<p class="cu-s">${c.map(p=>credit(p.n)).filter(Boolean).join(" · ")}</p>`}
  const {p,choix}=i.d,r=lire().mystere[i.nuit],indices=[`${fr(p.pts)} points de moyenne sur ${p.H.length} matchs connus`,p.trb==null||p.ast==null?"":`${fr(p.trb)} rebonds et ${fr(p.ast)} passes par match`,`${EST.has(p.eq)?"Conférence Est":"Conférence Ouest"}`].filter(Boolean),vus=r?indices.length:Math.min(indices.length,(VUS[i.id]||1));
  return k+`<h2>Qui est ce joueur ?</h2><ol class="cum-ind">${indices.slice(0,vus).map(t=>`<li>${esc(t)}</li>`).join("")}</ol>${!r&&vus<indices.length?`<p><button type="button" class="cu-t" data-cum="indice" data-id="${esc(i.id)}">Un indice de plus</button></p>`:""}
    ${choix.map(n=>`<button type="button" class="cum-rep${r?n==p.n?" bon":n==r.choix?" faux":"":""}" data-cum="repond" data-id="${esc(i.id)}" data-v="${esc(n)}"${r?" disabled":""}>${esc(n)}</button>`).join("")}
    ${r?`<p class="cu-lead">${r.bon?"Bien vu !":"Raté."} C’était ${esc(p.n)}, des ${esc(shortT(p.eq))}.</p><p>${fiche(p.n)}</p>`:""}`}
const jour=d=>new Date(d+"T12:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"}).replace(J1,"1er ");
const VUS={};let EST=new Set();
/* une carte passée avec « Vu, suivant » : la capsule est découverte, le résultat d'une prédiction est connu */
function vu(i){const e=lire(),s=sujet(i);if(s){for(const k in e.sujets)if(nDaysM(i.nuit,e.sujets[k])>21)delete e.sujets[k];e.sujets[s]=i.nuit;ecrire(e)}if(i.mod=="iq"){const c=i.d.c.id;if(!e.iq[c]||e.iq[c].d!=i.nuit){e.iq[c]=Object.assign({},e.iq[c],{d:i.nuit});ecrire(e)}}else if(i.mod=="callr"){i.d.forEach(y=>{if(e.calls[y.k]&&!e.calls[y.k].vu)e.calls[y.k].vu=i.nuit});ecrire(e)}}
/* ce que le joueur a fait pendant ce programme, pour le bilan */
function bilan(prog){const e=lire(),L=[];
  for(const i of prog){if(i.type!="mod")continue;
    if(i.mod=="mvp"){const v=e.votes[cleVote(i.N)];if(v)L.push("Ton MVP : "+v.choix)}
    if(i.mod=="mystery"){const r=e.mystere[i.nuit];if(r)L.push("NBA Mystery : "+(r.bon?"trouvé":"manqué"))}
    if(i.mod=="call"){const c=e.calls[i.d.k];if(c)L.push("Ta prédiction : "+shortT(c.choix)+" ("+shortT(i.d.x.ext)+" – "+shortT(i.d.x.dom)+")")}
    if(i.mod=="debat"){const v=e.debats[DEBAT.cle(i.N,i.d)];if(v)L.push("Ton avis : "+v.q+" "+v.lab)}
    if(i.mod=="cinq"){const c=e.cinqs[cleVote(i.N)];if(c&&c.ok)L.push("Ton cinq : "+c.choix.map(nomFamille).join(", "))}
    if(i.mod=="iq"&&e.iq[i.d.c.id])L.push("Capsule découverte : "+i.d.c.t)}
  return L.length?`<h3>Tes choix</h3><ul class="cu-ess">${L.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}
/* l'historique des votes, dans Mon NBA ; un vote ne nomme que des joueurs choisis par le lecteur */
const periode=k=>{const[a,b]=k.split("_");return a==b?nightLabel(a):"Du "+nightLabel(a).replace(/^Nuit du /,"")+" au "+nightLabel(b).replace(/^Nuit du /,"")};
function historique(){const e=lire(),V=e.votes,K=Object.keys(V).sort().reverse().slice(0,10),b=reussite(false),at=Object.keys(e.calls).filter(k=>!resolu(k)&&matchDe(k)).length,cap=Object.keys(e.iq).length,my=Object.values(e.mystere);
  const L=[b.n||at?["NBA Call",(b.n?pl(b.ok,"bonne prédiction","bonnes prédictions")+" sur "+b.n:"")+(b.n&&at?" · ":"")+(at?at+" en attente":"")]:0,my.length?["NBA Mystery",pl(my.filter(r=>r.bon).length,"joueur trouvé","joueurs trouvés")+" sur "+my.length]:0,cap&&typeof IQ!="undefined"?["NBA IQ",pl(Math.min(cap,IQ.length),"capsule découverte","capsules découvertes")+" sur "+IQ.length]:0].filter(Boolean);
  return(L.length?`<div class="wrap cum-hist"><h3>Tes jeux</h3><ul>${L.map(([n,t])=>`<li><span>${n}</span><b>${esc(t)}</b></li>`).join("")}</ul></div>`:"")+(K.length?`<div class="wrap cum-hist"><h3>Tes MVP</h3><ul>${K.map(k=>{const[a,b]=k.split("_");return`<li><span>${esc(a==b?nightLabel(a):"Du "+nightLabel(a).replace(/^Nuit du /,"")+" au "+nightLabel(b).replace(/^Nuit du /,""))}</span><b>${esc(V[k].choix)}</b></li>`}).join("")}</ul></div>`:"")+(Q=>Q.length?`<div class="wrap cum-hist"><h3>Tes cinq majeurs</h3><ul>${Q.map(([k,c])=>`<li><span>${esc(periode(k))}</span><b>${esc(c.choix.map(nomFamille).join(", "))}</b></li>`).join("")}</ul></div>`:"")(Object.entries(e.cinqs).filter(([,c])=>c&&c.ok&&Array.isArray(c.choix)).sort().reverse().slice(0,10))
  +(Q=>Q.length?`<div class="wrap cum-hist"><h3>Tes prises de position</h3><ul>${Q.map(v=>`<li><span>${esc(v.q)}</span><b>${esc(v.lab)}</b></li>`).join("")}</ul></div>`:"")(Object.entries(e.debats).filter(([,v])=>v&&v.q&&v.lab).sort().reverse().slice(0,10).map(x=>x[1]))}

document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-cum]");if(!b)return;const a=b.dataset.cum,i=window.cuCarte&&cuCarte(b.dataset.id);if(!i)return;const e=lire();
  if(a=="vote"){if(!e.votes[cleVote(i.N)]){e.votes[cleVote(i.N)]={choix:b.dataset.v,algo:i.d[0].n};ecrire(e);cuPing("mvp-vote")}}
  else if(a=="indice")VUS[i.id]=(VUS[i.id]||1)+1;
  else if(a=="repond"){if(!e.mystere[i.nuit]){e.mystere[i.nuit]={choix:b.dataset.v,bon:b.dataset.v==i.d.p.n};ecrire(e);cuPing("mystere-reponse")}}
  else if(a=="appel"){if(!e.calls[i.d.k]&&maintenantParis()<i.d.t){e.calls[i.d.k]={choix:b.dataset.v,t:i.d.t,nuit:i.nuit};ecrire(e);cuPing("call-prediction")}}
  else if(a=="iq"){const c=i.d.c.id;if(!e.iq[c]||e.iq[c].r==null){e.iq[c]={d:i.nuit,r:+b.dataset.v};ecrire(e);cuPing("iq-reponse")}}
  else if(a=="debat"){const k=DEBAT.cle(i.N,i.d),C=i.d.camps[+b.dataset.v];if(!e.debats[k]&&C){e.debats[k]={choix:+b.dataset.v,q:i.d.q,lab:C.court,id:i.d.id,type:i.d.type};e.sujets["debat:"+i.d.id]=i.nuit;ecrire(e);cuPing("debat-vote")}}
  else if(a=="place")ONGLET[i.id]=+b.dataset.v;
  else if(a=="vue")ONGLET[i.id]=b.dataset.v;
  else if(a=="prend"){const c=compo(i),n=+b.dataset.n,v=b.dataset.v;if(c.ok)return;if(c.choix[n]==v)c.choix[n]="";else if(!c.choix.includes(v))c.choix[n]=v;
    e.cinqs[cleVote(i.N)]={choix:c.choix};ecrire(e);const libre=c.choix.findIndex(x=>!x);ONGLET[i.id]=c.choix[n]&&libre>=0?libre:n}
  else if(a=="valide"){const c=compo(i);if(c.ok||new Set(c.choix.filter(Boolean)).size<5)return;e.cinqs[cleVote(i.N)]={choix:c.choix,ok:1};ecrire(e);ONGLET[i.id]="moi";cuPing("cinq-valide")}
  cuRedessine();const S_=document.querySelector("#cu .cu-sc");if(S_&&["debat","valide"].includes(a)){S_.scrollTop=0;const R_=S_.querySelector(".cum-revele");if(R_){R_.classList.add("go");if(a=="debat")R_.scrollIntoView({block:"start"})}}});

/* la carte Ripple sans les équipes déjà racontées ailleurs, ou réduite à celles d'un programme repris */
const rippleSans=(i,favT,sauf,seules)=>{const L=(sur(()=>ripple(i.N))||[]).filter(x=>seules?seules.includes(x.t):!sauf.has(x.t)).sort((a,b)=>b.p+(favT(b.t)?15:0)-a.p-(favT(a.t)?15:0)).slice(0,FAITS[i.m]);if(!L.length)return null;const c=Object.assign({},i,{d:L,p:L[0].p,compo:L.map(x=>x.t)});c.sec=mesure(c);return c};
window.CUM={saison,serie,rippleSans,vu,candidats(m,N,favT){EST=new Set(((J.classement||{}).est||[]).map(t=>t.equipe));return candidats(m,N,favT)},bascule,dessinBascule,aSuivre,ligne,corps,sensible,bilan,historique,NOMS};
})();
