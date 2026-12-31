/* Pick & Scroll · NBA Debate : le débat du jour de My Catch Up.
   Les questions sont des gabarits ; chaque argument est un fait calculé sur les scores, les feuilles de match, les fiches ou le Radar.
   Aucun texte généré, aucun vote d'autres lecteurs. Moins de deux arguments solides de chaque côté : pas de débat. */
window.DEBAT=(function(){
let O,FIN,T;const CACHE=new Map();
const SING=new Set(["Miami Heat","Orlando Magic","Oklahoma City Thunder","Utah Jazz"]);
const les=t=>(SING.has(t)?"le ":"les ")+shortT(t),Les=t=>(SING.has(t)?"Le ":"Les ")+shortT(t),des=t=>(SING.has(t)?"du ":"des ")+shortT(t),aux=t=>(SING.has(t)?"au ":"aux ")+shortT(t),vb=(t,s,p)=>SING.has(t)?s:p;
const moy=L=>L.length?L.reduce((a,b)=>a+b,0)/L.length:null,pc=L=>L.length?L.filter(m=>m.v).length/L.length:null,vd=L=>{const v=L.filter(m=>m.v).length;return v+"-"+(L.length-v)};
const f1=v=>O.fr(v),jours=(a,b)=>O.nDaysM(a,b),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
/* un fait : camp 0 ou 1, poids, chiffre mis en avant, phrase */
const fait=(c,w,n,t)=>({c,w,n:String(n),t});

/* ---- mesures d'un joueur : matchs connus jusqu'à la dernière nuit du programme ---- */
const lignes=n=>(sur(()=>scMatchs(n))||[]).filter(z=>z.d<=FIN);
const ts=L=>{const V=L.filter(x=>x.pts!=null&&x.fga!=null&&x.fta!=null),t=V.reduce((a,x)=>a+x.fga+.44*x.fta,0);return t>=15?100*V.reduce((a,x)=>a+x.pts,0)/(2*t):null};
const mj=(L,k)=>{const V=L.map(x=>x[k]).filter(v=>v!=null);return V.length>=.6*L.length&&V.length?moy(V):null};
const valeur=L=>{const g=k=>mj(L,k)||0;return g("pts")+1.2*g("trb")+1.5*g("ast")+3*(g("stl")+g("blk"))-g("tov")};
const fiche=n=>DPD&&DPD.joueurs.find(f=>canon(f.nom)==n)||null;
const age=n=>{const f=fiche(n);if(!f||!/^\d{4}-\d\d-\d\d$/.test(f.naissance||""))return null;const a=+FIN.slice(0,4)-+f.naissance.slice(0,4);return FIN.slice(5)<f.naissance.slice(5)?a-1:a};
const equipeDe=L=>L.length?L[L.length-1].e:"";
/* présence : seulement si les feuilles de l'équipe sont presque toutes là, sinon une absence serait une donnée manquante */
function presence(n,t){const M=T[t]||[],L=lignes(n).filter(z=>z.e==t);if(!L.length)return null;const F=new Set(Object.values(FEU||{}).filter(f=>f.equipes&&f.equipes.some(E=>E.equipe==t)).map(f=>f.date)),connus=M.filter(m=>m.d>=L[0].d&&F.has(m.d)).length,tot=M.filter(m=>m.d>=L[0].d).length;
  return connus>=10&&connus>=.9*tot?{j:L.length,m:connus}:null}

/* ---- faits d'équipe : le camp « oui » reçoit ce qui va bien (ou mal, si sens vaut -1) ---- */
function faitsEquipe(t,sens=1){const M=T[t]||[],out=[],met=(bien,w,n,x)=>out.push(fait(bien==(sens>0)?0:1,w,n,x));if(M.length<15)return out;
  const p=pc(M),forts=M.filter(m=>pc(T[m.adv]||[])>=.5),serres=M.filter(m=>Math.abs(m.ecart)<=5),d10=M.slice(-10),ext=M.filter(m=>!m.dom),ec=moy(M.map(m=>m.ecart)),s=O.serie(M);
  if(forts.length>=6){const q=pc(forts);if(q>=.55)met(true,3,vd(forts),"contre les équipes qui ont au moins autant de victoires que de défaites.");else if(q<.48)met(false,3,vd(forts),"seulement, contre les équipes qui ont au moins autant de victoires que de défaites.")}
  if(ec>=4)met(true,2.6,"+"+f1(ec),"points d’écart moyen par match sur la saison.");else if(ec<=2)met(false,2.4,(ec>0?"+":"")+f1(ec),"point"+(Math.abs(ec)>=2?"s":"")+" d’écart moyen : "+(ec>0?"peu de marge.":"plus encaissé que marqué."));
  if(pc(d10)>=.7)met(true,2.2,vd(d10),"sur les 10 derniers matchs.");else if(pc(d10)<=.4)met(false,2.4,vd(d10),"sur les 10 derniers matchs.");
  if(serres.length>=6){const q=pc(serres);if(q>=.6)met(true,1.7,vd(serres),"dans les matchs décidés par 5 points ou moins.");else if(q<.45)met(false,1.7,vd(serres),"dans les matchs décidés par 5 points ou moins.")}
  if(ext.length>=8){const q=pc(ext);if(q>=.58)met(true,1.5,vd(ext),"à l’extérieur.");else if(q<.45)met(false,1.5,vd(ext),"à l’extérieur.")}
  if(p>=.62)met(true,2,vd(M),"depuis le début de la saison.");else if(p<.45)met(false,2,vd(M),"depuis le début de la saison.");
  let pire=0,n=0;for(const m of M){n=m.v?0:n+1;pire=Math.max(pire,n)}if(pire>=4)met(false,1.2,pire,"défaites de suite déjà connues cette saison.");
  if(s>=4)met(true,1.6,s,"victoires de suite en ce moment.");else if(s<=-3)met(false,1.8,-s,"défaites de suite en ce moment.");
  return out}
const DOUTE_EQ="Les absents, le calendrier à venir et l’état physique ne sont pas dans ces chiffres : ils peuvent tout changer.";

/* ---- les cinq familles de débats ---- */
function ambitions(){const out=[];for(const t in T){const M=T[t];if(M.length<20)continue;const p=pc(M),p10=pc(M.slice(-10));let q="",a,b,sens=1,v=0;
    if(p>=.62){q=`${Les(t)} : ${vb(t,"vrai prétendant","vrais prétendants")} au titre ?`;a=["Oui, dès cette saison","Oui"];b=["Pas encore","Pas encore"];v=8*p+(p10>=.7?3:p10<=.4?4:0)}
    else if(p10<=.3&&p>=.42){q=`Faut-il s’inquiéter pour ${les(t)} ?`;a=["Oui, le problème est réel","Oui"];b=["Non, un simple passage à vide","Non"];sens=-1;v=9}
    else if(p10>=.7){q=`La remontée ${des(t)} peut-elle durer ?`;a=["Oui, c’est solide","Oui"];b=["Non, ça va se tasser","Non"];v=9}
    if(!q)continue;const d10=M.slice(-10);
    out.push({id:"ambition:"+t,type:"Ambitions",q,camps:[a,b],eq:[t],js:[],p:v,ctx:`${Les(t)} : ${vd(M)} depuis le début de la saison, ${vd(d10)} sur les 10 derniers matchs.`,F:faitsEquipe(t,sens),doutes:[DOUTE_EQ]})}return out}

const COMP=[["pts","points",1.5,2.6],["trb","rebonds",1.2,1.8],["ast","passes",1,2],["def","interceptions et contres",.4,1.7]];
function duel(A,B,q,type,id,extra){const F=[],x=[A,B],L=x.map(p=>p.L);
  for(const[k,nom,min,w]of COMP){const v=L.map(l=>mj(l,k));if(v.some(z=>z==null)||Math.abs(v[0]-v[1])<min)continue;const c=v[0]>v[1]?0:1;F.push(fait(c,w+Math.min(1,Math.abs(v[0]-v[1])/min/6),f1(v[c]),`${nom} par match, contre ${f1(v[1-c])} pour ${O.nomFamille(x[1-c].n)}.`))}
  const e=L.map(ts);if(e.every(z=>z!=null)&&Math.abs(e[0]-e[1])>=2){const c=e[0]>e[1]?0:1;F.push(fait(c,2.2,Math.round(e[c])+" %",`d’efficacité au tir, contre ${Math.round(e[1-c])} %.`))}
  const b=x.map(p=>T[p.eq]||[]);if(b.every(z=>z.length>=10)&&Math.abs(pc(b[0])-pc(b[1]))>=.06){const c=pc(b[0])>pc(b[1])?0:1;F.push(fait(c,2.3,vd(b[c]),`pour ${les(x[c].eq)}, contre ${vd(b[1-c])} pour ${les(x[1-c].eq)}.`))}
  if(Math.abs(L[0].length-L[1].length)>=4){const c=L[0].length>L[1].length?0:1;F.push(fait(c,1.4,L[c].length,`matchs joués, contre ${L[1-c].length} : plus présent.`))}
  const r=x.map(p=>valeur(p.L.slice(-5))-valeur(p.L.slice(0,-5)));if(Math.abs(r[0]-r[1])>=5){const c=r[0]>r[1]?0:1;if(r[c]>=2)F.push(fait(c,1.3,f1(mj(L[c].slice(-5),"pts")),"points par match sur ses 5 derniers matchs : il monte en puissance."))}
  return Object.assign({id,type,q,camps:x.map(p=>[p.n,O.nomFamille(p.n)]),duo:x,eq:x.map(p=>p.eq),js:x.map(p=>p.n),F,ctx:x.map(p=>`${p.n} (${shortT(p.eq)}) : ${f1(mj(p.L,"pts"))} points, ${f1(mj(p.L,"trb"))} rebonds et ${f1(mj(p.L,"ast"))} passes en ${p.L.length} matchs.`).join(" ")},extra)}
function recompenses(){const idx=sur(()=>scIndex().j)||{},J_=[];let mx=0;for(const n in idx){const L=lignes(n);mx=Math.max(mx,L.length);if(L.length>=12&&O.nDaysM(FIN,L[L.length-1].d)<=10)J_.push({n,L,eq:equipeDe(L),s:valeur(L)})}
  const ok=J_.filter(p=>p.L.length>=.6*mx).sort((a,b)=>b.s-a.s||a.n.localeCompare(b.n)),out=[],doutes=["Une récompense se joue sur toute la saison et sur le vote de journalistes, pas sur une formule.","La défense n’est mesurée ici que par les interceptions et les contres."];
  const M=ok.filter(p=>pc(T[p.eq]||[])>=.5);if(M[1])for(const k of[1,2])if(M[k])out.push(duel(M[0],M[k],`MVP de la saison, à ce stade : ${O.nomFamille(M[0].n)} ou ${O.nomFamille(M[k].n)} ?`,"Récompenses","mvp:"+[M[0].n,M[k].n].sort().join("~"),{p:8-k,doutes}));
  const an=+FIN.slice(0,4)-(+FIN.slice(5,7)<9?1:0),R=ok.filter(p=>{const f=fiche(p.n);return f&&f.draft&&f.draft.annee==an});if(R[1])out.push(duel(R[0],R[1],`Rookie de l’année, à ce stade : ${O.nomFamille(R[0].n)} ou ${O.nomFamille(R[1].n)} ?`,"Récompenses","roy:"+[R[0].n,R[1].n].sort().join("~"),{p:6.5,doutes}));
  return out}

function performances(){const idx=sur(()=>scIndex().j)||{},out=[];
  for(const n in idx){const L=lignes(n);if(L.length<15||O.nDaysM(FIN,L[L.length-1].d)>3)continue;const a=L.slice(-5),b=L.slice(-15,-5),e=valeur(a)-valeur(b);if(e<6||e<.25*valeur(b)||mj(a,"min")<22)continue;const eq=equipeDe(L),F=[],M=(T[eq]||[]).filter(m=>a.some(z=>z.d==m.d));
    const dm=mj(a,"min")-mj(b,"min");if(dm>=3)F.push(fait(0,2.6,"+"+Math.round(dm),`minutes par match : son rôle a vraiment grandi (${Math.round(mj(b,"min"))} → ${Math.round(mj(a,"min"))}).`));else if(dm<1.5)F.push(fait(1,1.6,Math.round(mj(a,"min"))+" min","par match, comme avant : son rôle n’a pas changé."));
    const da=(mj(a,"fga")||0)-(mj(b,"fga")||0);if(da>=2.5)F.push(fait(0,1.9,"+"+f1(da),"tirs tentés par match : son équipe le cherche davantage."));
    const mb=mj(b,"pts"),n5=a.filter(z=>z.pts>mb).length;if(n5>=4)F.push(fait(0,2,n5+"/5",`matchs au-dessus de sa moyenne précédente (${f1(mb)} points).`));else if(n5<=3)F.push(fait(1,1.9,n5+"/5",`matchs seulement au-dessus de sa moyenne précédente (${f1(mb)} points).`));
    const autres=[["trb","rebonds",1.5],["ast","passes",1.2]].filter(([k,,s])=>mj(a,k)-mj(b,k)>=s);if(autres[0])F.push(fait(0,1.5,"+"+f1(mj(a,autres[0][0])-mj(b,autres[0][0])),autres[0][1]+" par match aussi : il ne fait pas que marquer."));
    const x=ts(a),y=ts(b);if(x!=null&&y!=null){if(x-y>=7)F.push(fait(1,2.8,Math.round(x)+" %",`d’efficacité au tir, contre ${Math.round(y)} % avant : difficile à tenir longtemps.`));else if(x>=y-1&&x>=57)F.push(fait(0,1.6,Math.round(x)+" %","d’efficacité au tir, sans surchauffe par rapport à avant."))}
    const faibles=M.filter(m=>pc(T[m.adv]||[])<.5).length;if(M.length>=4){if(faibles>=3)F.push(fait(1,1.8,faibles+"/"+M.length,"de ces matchs contre des équipes au bilan négatif."));else if(faibles<=1)F.push(fait(0,1.7,(M.length-faibles)+"/"+M.length,"de ces matchs contre des équipes à l’équilibre ou mieux."));
      if(pc(M)<=.4)F.push(fait(1,1.3,vd(M),`pour ${les(eq)} pendant cette série : ses chiffres ne suffisent pas à gagner.`));else if(pc(M)>=.8)F.push(fait(0,1.4,vd(M),`pour ${les(eq)} pendant cette série.`))}
    out.push({id:"forme:"+n,type:"Joueurs",q:`${n} : le vrai niveau, ou une bonne passe ?`,camps:[["C’est son vrai niveau","Son vrai niveau"],["C’est une bonne passe","Une bonne passe"]],eq:[eq],js:[n],p:5+Math.min(3,e/5),F,
      ctx:`${n} (${shortT(eq)}) tourne à ${f1(mj(a,"pts"))} points, ${f1(mj(a,"trb"))} rebonds et ${f1(mj(a,"ast"))} passes sur ses 5 derniers matchs. Avant : ${f1(mb)}, ${f1(mj(b,"trb"))} et ${f1(mj(b,"ast"))} sur 10 matchs.`,doutes:["Cinq matchs, c’est peu : deux mauvaises soirées suffisent à inverser la tendance."]})}
  return out}

/* un dossier du Radar : le club en tête du nom de dossier veut le joueur, ou l'a déjà et pourrait s'en séparer */
function mercato(N){const vus=new Set(),out=[],DEG={officiel:4,attendu:3.5,"intéressé":2,pourrait:1};
  const A=items.filter(o=>!isGrand(o)&&o.rumeur&&dkey(o.date)>=N[0]&&O.nDaysM(FIN,dkey(o.date))>=-1).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  /* un accord annoncé pour un joueur rend caduques toutes ses autres pistes */
  const scelle={};items.forEach(o=>{if(o.rumeur&&O.nDaysM(FIN,dkey(o.date))<=30&&O.nDaysM(FIN,dkey(o.date))>=-1)[].concat(o.rumeur).forEach(r=>{if(DEG[r.degre]>=3.5&&["transfert","agent_libre","signature","prolongation","rachat"].includes(r.type))(r.joueurs||[]).forEach(j=>(scelle[canon(j)]=scelle[canon(j)]||new Set()).add(r.dossier))})});
  for(const o of A)for(const r of [].concat(o.rumeur)){if(!["transfert","rachat","agent_libre","signature"].includes(r.type)||(r.joueurs||[]).length!=1||!DEG[r.degre]||vus.has(r.dossier))continue;vus.add(r.dossier);
    const n=canon(r.joueurs[0]),L=lignes(n);if(L.length<10||scelle[n]&&!scelle[n].has(r.dossier))continue;const eq=equipeDe(L),club=Object.keys(COL).find(t=>String(r.dossier||"").startsWith(slugD(shortT(t))+"-"));if(!club||(T[club]||[]).length<15)continue;
    const F=[],M=T[club],g=k=>mj(L,k),e=ts(L),a=age(n),pr=presence(n,eq),vend=club==eq,sur_=r.degre=="officiel",d10=M.slice(-10),venir=vend?1:0,non=1-venir;
    if(vend&&sur_)continue;
    if(g("pts")>=17)F.push(fait(venir,2.4,f1(g("pts")),"points par match cette saison."));if(g("trb")>=8.5)F.push(fait(venir,1.9,f1(g("trb")),"rebonds par match."));if(g("ast")>=6)F.push(fait(venir,1.9,f1(g("ast")),"passes par match."));
    if((g("stl")||0)+(g("blk")||0)>=2)F.push(fait(venir,1.8,f1(g("stl")+g("blk")),"interceptions et contres par match : un vrai défenseur."));
    if(e!=null&&e>=60)F.push(fait(venir,1.6,Math.round(e)+" %","d’efficacité au tir."));else if(e!=null&&e<54)F.push(fait(non,1.9,Math.round(e)+" %","d’efficacité au tir seulement."));
    if(g("pts")<10)F.push(fait(non,1.5,f1(g("pts")),"points par match : un rôle limité."));
    if(pr&&pr.j<=.75*pr.m)F.push(fait(non,2.7,pr.j+"/"+pr.m,`matchs joués avec ${les(eq)} : sa disponibilité pose question.`));else if(pr&&pr.j>=.94*pr.m)F.push(fait(venir,1.3,pr.j+"/"+pr.m,"matchs joués : il est toujours là."));
    if(a!=null&&a>=32)F.push(fait(non,2.2,a+" ans","à ce stade de sa carrière, le pari est à court terme."));else if(a!=null&&a<=24)F.push(fait(venir,2.1,a+" ans","seulement : il a encore de la marge."));
    if((g("tov")||0)>=3.2)F.push(fait(non,1.3,f1(g("tov")),"ballons perdus par match."));
    if(vend){if(pc(M)<.45)F.push(fait(0,2.4,vd(M),"cette saison : le moment de reconstruire."));if(pc(d10)<=.4)F.push(fait(0,1.8,vd(d10),"sur les 10 derniers matchs."));if(pc(M)>=.55)F.push(fait(1,2.4,vd(M),"cette saison : pourquoi casser ce qui marche ?"))}
    else{if(pc(d10)<=.5)F.push(fait(0,2,vd(d10),`sur les 10 derniers matchs ${des(club)} : il faut du renfort.`));if(pc(M)>=.6)F.push(fait(1,2.2,vd(M),`cette saison pour ${les(club)} : pourquoi toucher à l’équilibre ?`));else if(pc(M)<.4)F.push(fait(1,1.6,vd(M),`cette saison pour ${les(club)} : un joueur ne suffira peut-être pas.`))}
    const mot=O.nomFamille(n),q=vend?`${Les(club)} ${vb(club,"doit-il","doivent-ils")} se séparer de ${n} ?`:DEG[r.degre]>=3?`${n} ${aux(club)} : le bon pari ?`:`${Les(club)} ${vb(club,"doit-il","doivent-ils")} miser sur ${n} ?`;
    out.push({id:"mercato:"+r.dossier,type:"Mercato",q,camps:vend?[["Oui, il faut le laisser partir","Oui"],["Non, il faut le garder","Non"]]:[[`Oui, ${mot} change la donne`,"Oui"],["Non, le risque est trop grand","Non"]],eq:[...new Set([club,eq])],js:[n],p:5+2.2*DEG[r.degre]+Math.min(3,(g("pts")||0)/10),F,o,
      ctx:String(r.resume||""),rumeur:!sur_,doutes:[sur_?"L’opération est officielle ; son effet sur le terrain, lui, reste à voir.":`Rien n’est officiel : l’information vient de ${[r.insider,r.media].filter(Boolean).join(" ("+"")||"la presse"}${r.insider&&r.media?")":""}.`,"Le salaire et les contreparties demandées ne sont pas pesés ici, faute de données complètes sur le site."]})}
  return out}

/* le tir à trois points : l'équipe qui en prend la plus grande part, face à ses résultats */
function strategies(){const P={};for(const f of Object.values(FEU||{})){if(!f||f.partiel||f.date>FIN||enCoulisses(f.date))continue;for(const E of f.equipes||[]){const s=k=>(E.joueurs||[]).reduce((a,j)=>a+(+j[k]||0),0),fga=s("fga"),a3=s("fg3a");if(fga<50||!a3)continue;(P[E.equipe]=P[E.equipe]||{})[f.date]={part:a3/fga,a3,m3:s("fg3")}}}
  const L=Object.keys(P).map(t=>{const M=(T[t]||[]).filter(m=>P[t][m.d]).map(m=>Object.assign({},m,P[t][m.d]));return{t,M,part:M.length?M.reduce((a,m)=>a+m.part,0)/M.length:0,ad:M.length?M.reduce((a,m)=>a+m.m3,0)/M.reduce((a,m)=>a+m.a3,0):0}}).filter(x=>x.M.length>=15);if(L.length<20)return[];
  const lg=moy(L.map(x=>x.part)),la=moy(L.map(x=>x.ad)),out=[];
  for(const x of L.sort((a,b)=>b.part-a.part).slice(0,3)){const F=[],V=x.M.slice().sort((a,b)=>b.part-a.part),h=Math.floor(V.length/2),H=V.slice(0,h),B=V.slice(-h),c=100*x.ad,ec=moy(x.M.map(m=>m.ecart)),maladroits=x.M.filter(m=>m.m3/m.a3<x.ad-.03);
    if(x.ad<la-.004)F.push(fait(0,2.4,f1(c)+" %",`de réussite à 3 points, sous la moyenne de la ligue (${f1(100*la)} %).`));else if(x.ad>la+.004)F.push(fait(1,2.4,f1(c)+" %",`de réussite à 3 points, au-dessus de la moyenne de la ligue (${f1(100*la)} %).`));
    if(pc(H)-pc(B)>=.12)F.push(fait(1,2.6,vd(H),`quand la part de tirs à 3 points est la plus forte, contre ${vd(B)} quand elle est plus faible.`));else if(pc(B)-pc(H)>=.12)F.push(fait(0,2.6,vd(H),`quand la part de tirs à 3 points est la plus forte, contre ${vd(B)} quand elle est plus faible.`));
    if(maladroits.length>=5&&pc(maladroits)<.45)F.push(fait(0,2,vd(maladroits),"les soirs où l’adresse n’est pas là."));
    F.push(fait(0,1.4,Math.round(100*x.part)+" %",`de ses tirs pris à 3 points, contre ${Math.round(100*lg)} % en moyenne dans la ligue.`));
    if(pc(x.M)>=.58)F.push(fait(1,2.2,vd(x.M),"dans les matchs étudiés : le style gagne."));else if(pc(x.M)<.45)F.push(fait(0,1.9,vd(x.M),"dans les matchs étudiés."));
    if(ec>=3)F.push(fait(1,1.8,"+"+f1(ec),"points d’écart moyen dans ces matchs."));
    out.push({id:"trois:"+x.t,type:"Stratégie",q:`${Les(x.t)} ${vb(x.t,"tire-t-il","tirent-ils")} trop à 3 points ?`,camps:[["Oui, c’est trop risqué","Oui"],["Non, c’est sa force".replace("sa",SING.has(x.t)?"sa":"leur"),"Non"]],eq:[x.t],js:[],p:6,F,ctx:`${Les(x.t)} ${vb(x.t,"fait","font")} partie des trois équipes qui prennent la plus grande part de leurs tirs à 3 points.`,doutes:["La qualité des tirs (ouverts ou contestés) n’apparaît pas dans les feuilles de match.",DOUTE_EQ]})}
  return out}

/* le dossier en chiffres, en Immersion : deux joueurs côte à côte, un joueur avant et maintenant, ou une équipe selon ses matchs */
function tableau(d){const R=[["Points","pts"],["Rebonds","trb"],["Passes","ast"],["Interceptions + contres","def"],["Balles perdues","tov"],["Minutes","min"]],col=(A,B)=>R.map(([n,k])=>[n,mj(A,k),mj(B,k)]).filter(x=>x[1]!=null&&x[2]!=null).map(x=>[x[0],f1(x[1]),f1(x[2])]).concat([ts(A),ts(B)].every(z=>z!=null)?[["Efficacité au tir",Math.round(ts(A))+" %",Math.round(ts(B))+" %"]]:[]);
  if(d.duo)return{tete:d.duo.map(p=>O.nomFamille(p.n)),L:col(d.duo[0].L,d.duo[1].L)};
  if(d.js[0]){const L=lignes(d.js[0]);return L.length<10?null:{tete:["5 derniers","Saison"],L:col(L.slice(-5),L)}}
  const M=T[d.eq[0]]||[],S=[["À domicile",M.filter(m=>m.dom)],["À l’extérieur",M.filter(m=>!m.dom)],["Écart de 5 points ou moins",M.filter(m=>Math.abs(m.ecart)<=5)],["Contre un bilan positif ou nul",M.filter(m=>pc(T[m.adv]||[])>=.5)],["Contre un bilan négatif",M.filter(m=>pc(T[m.adv]||[])<.5)]].filter(x=>x[1].length>=3);
  return{tete:["Bilan","Écart moyen"],L:S.map(([n,X])=>[n,vd(X),(moy(X.map(m=>m.ecart))>0?"+":"")+f1(moy(X.map(m=>m.ecart)))]),forme:M.slice(-10).map(m=>m.v)}}

/* ---- le choix : intérêt, actualité de la période, favoris un peu, variété des sujets ---- */
function choisir(o,N,m,favT){O=o;FIN=N[N.length-1];const e=O.lire(),k=[N.join(),m,items.length,Object.keys(FEU||{}).length,!!DPD,JSON.stringify(e.debats).length,JSON.stringify(e.sujets),MON.teams.join(),!!(window.cuBoost&&cuBoost())].join("|");
  const C0=CACHE.get(k);if(C0&&C0.feu==FEU&&C0.cal==CAL)return C0.v;T=O.saison(FIN);const nArg=m>=25?3:2,rec=items.filter(a=>dkey(a.date)>=N[0]&&O.nDaysM(FIN,dkey(a.date))>=-1),jo=new Set(((INT&&INT.nuits)?N.flatMap(d=>INT.nuits[d]||[]):[]).flatMap(x=>[x.ext,x.dom]));
  const L=[];for(const f of[ambitions,recompenses,performances,()=>mercato(N),strategies])L.push(...(sur(f)||[]));
  const dernier=Object.entries(e.debats).filter(([c,v])=>v&&v.type&&c.split("|")[0].split("_")[1]<FIN).sort().pop();
  const C=L.filter(x=>{const n=c=>x.F.filter(y=>y.c==c).length;return n(0)>=2&&n(1)>=2}).map(x=>{
    const lies=rec.filter(a=>(a.joueurs||[]).some(j=>x.js.includes(canon(j)))||!x.js.length&&(a.equipes||[]).some(t=>x.eq.includes(t))).sort((a,b)=>(b.id==(x.o||{}).id)-(a.id==(x.o||{}).id)||RECO.importance(b)-RECO.importance(a)||String(b.date).localeCompare(String(a.date)));
    const vu=e.sujets["debat:"+x.id],j=vu?O.nDaysM(FIN,vu):null,G=[0,1].map(c=>x.F.filter(y=>y.c==c).sort((a,b)=>b.w-a.w));
    /* un sujet sans aucun lien avec la période n'est pas proposé ; déjà débattu, il attend trois semaines */
    if(!lies.length&&!x.eq.some(t=>jo.has(t))||j!=null&&j>0&&j<21)return null;
    return Object.assign(x,{lies,G,nArg:Math.min(nArg,G[0].length,G[1].length),long:m>=25,p:x.p+Math.min(5,lies.length?1.5+RECO.importance(lies[0])/12:0)+(x.eq.some(favT)?1:0)-(dernier&&dernier[1].type==x.type?4:0)-Math.min(2,Math.abs(G[0].length-G[1].length)*.4)+(j===0?100:0)})}).filter(Boolean).sort((a,b)=>b.p-a.p||a.id.localeCompare(b.id));
  const d=C[0]||null,v=d?Object.assign(d,{camps:d.camps.map(([t,court])=>({t,court}))}):null;if(v&&m>=25)v.tab=sur(()=>tableau(v))||null;if(CACHE.size>7)CACHE.clear();CACHE.set(k,{feu:FEU,cal:CAL,v});return v}

/* ---- l'affichage ---- */
const ins=t=>esc(t).replace(/ ([:;?!»%])/g,"\u00a0$1").replace(/« /g,"«\u00a0");
const cle=(N,d)=>N[0]+"_"+N[N.length-1]+"|"+d.id;
const bloc=a=>`<li><b>${ins(a.n)}</b><span>${ins(a.t)}</span></li>`;
/* la lecture de Pick & Scroll : la somme des poids de tous les faits, y compris ceux gardés pour après le vote */
function lecture(d){const s=[0,1].map(c=>d.G[c].reduce((a,y)=>a+y.w,0)),t=s[0]+s[1],c=s[0]>=s[1]?0:1,e=Math.abs(s[0]-s[1])/t;return{c,e,part:cl(Math.round(100*s[0]/t),5,95),mot:e<.1?"Aucun camp ne s’impose":e<.28?"Léger avantage : ":"Avantage net : "}}
const phrase=a=>a.n+" "+a.t.replace(/\.$/,"");
function apres(d,choix){const l=lecture(d),h=d.G[l.c][0],b=d.G[1-l.c][0],plus=[0,1].map(c=>d.G[c].slice(d.nArg,d.nArg+2)),A=d.lies.slice(0,2);
  return`<div class="cum-revele"><p class="cu-k">L’analyse de Pick &amp; Scroll</p><h3 class="cum-verdict">${ins(l.e<.1?l.mot:l.mot+"« "+d.camps[l.c].court+" »")}</h3>
    <div class="cum-balance" role="img" aria-label="${esc(`Poids des faits : ${l.part} % pour ${d.camps[0].court}, ${100-l.part} % pour ${d.camps[1].court}`)}"><i style="width:${l.part}%"></i></div><p class="cum-bal"><span>${esc(d.camps[0].court)}</span><span>${esc(d.camps[1].court)}</span></p>
    <p>${l.e<.1?"Tu as pris position, et les deux camps se défendent.":choix==l.c?"Tu es du même avis que la majorité des faits retenus.":"Tu prends le contre-pied de la majorité des faits retenus : ta position garde des arguments."}</p>
    <p><b>Ce qui pèse le plus</b> : ${ins(phrase(h))}. <b>Ce qui oblige à nuancer</b> : ${ins(phrase(b))}.</p>
    ${plus[0].length+plus[1].length?`<p class="cu-k">Les arguments complémentaires</p>${plus.map((L,c)=>L.length?`<p class="cu-s">${ins("Pour « "+d.camps[c].court+" »")}</p><ul class="cum-args c${c}">${L.map(bloc).join("")}</ul>`:"").join("")}`:""}
    ${d.tab?`<p class="cu-k">Le dossier en chiffres</p>${d.tab.forme?`<p class="cu-s">Les 10 derniers matchs, du plus ancien au plus récent</p><span class="cum-forme" aria-label="${d.tab.forme.map(v=>v?"victoire":"défaite").join(", ")}">${d.tab.forme.map(v=>`<i class="${v?"v":"d"}">${v?"V":"D"}</i>`).join("")}</span>`:""}<table class="cum-tab"><thead><tr><th></th>${d.tab.tete.map(t=>`<th scope="col">${esc(t)}</th>`).join("")}</tr></thead><tbody>${d.tab.L.map(l=>`<tr><th scope="row">${esc(l[0])}</th><td>${esc(l[1])}</td><td>${esc(l[2])}</td></tr>`).join("")}</tbody></table>`:""}
    <p class="cu-k">Ce qu’on ne sait pas</p>${d.doutes.slice(0,d.long?2:1).map(t=>`<p>${ins(t)}</p>`).join("")}
    <details class="cum-calc"><summary>Comment cette lecture est calculée</summary><p class="cu-s">Chaque fait a un poids fixe, le même pour toutes les équipes et tous les joueurs. La barre montre la part de chaque camp. Ce n’est ni un sondage, ni une prédiction.</p></details>
    ${A.length?`<p class="cu-k">Pour aller plus loin</p>${A.map(o=>`<button type="button" class="cu-row" data-cu="read" data-v="${esc(o.id)}"><span class="cu-ic">${ecu((o.equipes||[])[0],28)||"📰"}</span><span><b>${esc(window.cuTitre?cuTitre(o):o.titre)}</b><span class="cu-s">${esc(o.source||"Pick & Scroll")}</span></span></button>`).join("")}`:""}</div>`}
function corps(i,force){const d=i.d,v=force==null?O.lire().debats[cle(i.N,d)]:{choix:force},duo=d.duo;
  const liens=`<p>${d.js.map(n=>`<button type="button" class="cu-fiche" data-cu="fiche" data-v="${esc(n)}">Fiche de ${esc(n)} →</button>`).join(" ")} ${d.js.length>1?"":d.eq.map(t=>`<button type="button" class="cu-fiche" data-cu="equipe" data-v="${esc(t)}">Page ${esc(des(t))} →</button>`).join(" ")}</p>`;
  return`<h2>${ins(d.q)}</h2><p class="cum-type"><span>${esc(d.type)}</span>${d.rumeur?"<span>Rumeur</span>":""}</p><p>${ins(d.ctx)}</p>
    <div class="cum-debat">${d.camps.map((c,n)=>`<section class="cum-pos c${n}${v&&v.choix==n?" on":""}">${duo?`<div class="cum-tete">${O.photo(duo[n].n,"cum-ph")}<div><h3>${esc(c.t)}</h3><p class="cu-s">${esc(shortT(duo[n].eq))}</p></div></div>`:`<h3>${esc(c.t)}</h3>`}<ul class="cum-args c${n}">${d.G[n].slice(0,d.nArg).map(bloc).join("")}</ul>${v&&v.choix==n?'<p class="cum-moi">✓ Ta position</p>':""}</section>`).join("")}</div>
    ${v?apres(d,v.choix):`<p class="cu-lead">Et toi, tu penches de quel côté ?</p><div class="cum-votes">${d.camps.map((c,n)=>`<button type="button" class="c${n}" data-cum="debat" data-id="${esc(i.id)}" data-v="${n}">${esc(c.court)}</button>`).join("")}</div><p class="cu-s">L’analyse de Pick &amp; Scroll apparaît après ton choix. Il reste sur ton appareil ; aucun vote d’autres lecteurs n’est affiché.</p>`}
    ${liens}${duo?`<p class="cu-s">${duo.map(p=>O.credit(p.n)).filter(Boolean).join(" · ")}</p>`:""}<p class="cu-s">Chiffres calculés sur les matchs connus de la saison (BALLDONTLIE, non officiels).</p>`}
/* durée : les deux temps de la carte, avant et après le choix, plus le temps de réfléchir */
function duree(d){const t=corps({id:"",N:["",""],d},0).replace(/<details[\s\S]*?<\/details>|<p class="cu-s">[\s\S]*?<\/p>|<button[\s\S]*?<\/button>/g," ").replace(/<[^>]+>/g," ");return Math.round(t.split(/\s+/).filter(x=>/[\wÀ-ÿ]/.test(x)).length/200*60+20+(d.tab?12:0))}
return{choisir,corps,duree,cle}})();
