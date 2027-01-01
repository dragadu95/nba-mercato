/* Pick & Scroll · Radar : évolution des dossiers */
/* Règles de l'évolution, sans affichage ni donnée inventée (testées par scripts/test_radar.js).
   Un « état » est ce que le Radar disait à un instant donné : { degre, vieux, dest, sources }. */
const EVO=(()=>{
const RANG={"pourrait":1,"intéressé":2,"attendu":3,"officiel":4};
const ferme=s=>s=="abandonnée"||s=="contredite";
const NON=/^source non précisée$/i;
/* des reprises d'un même insider ne comptent qu'une fois */
const sources=noms=>[...new Set(noms.filter(n=>n&&!NON.test(n)).map(n=>String(n).trim().toLowerCase()))].length;
/* ce qui s'est passé entre l'état passé P et l'état actuel N ; neufs = rumeurs publiées entre les deux.
   Un recul n'est annoncé que s'il est écrit : démenti, abandon, ou degré plus faible sur la même destination. */
function mouvement(P,N,neufs){
  if(!N)return"aucun";
  if(N.degre=="officiel"&&!ferme(N.vieux))return!P||P.degre!="officiel"?"officiel":"stable";
  if(!P)return neufs.length?"nouveau":"stable";
  if(ferme(N.vieux))return ferme(P.vieux)?"stable":"recul";
  const a=RANG[P.degre],b=RANG[N.degre];
  if(b>a)return neufs.length?"progression":"stable";
  if(b<a){const ecrit=neufs.some(x=>x.statut=="abandonnee"||x.statut=="contredite"||RANG[x.degre]<a&&(P.dest.length?(x.equipes||[]).some(t=>P.dest.includes(t)):(x.equipes||[]).length<2));
    if(ecrit)return"recul"}
  /* même niveau : on ne signale que du nouveau, pas une simple reprise */
  const neuf=neufs.length&&(sources(N.sources)>sources(P.sources)||N.dest.some(t=>!P.dest.includes(t)));
  return neuf?"info":"stable"}
/* ---- Placement stable : un angle par dossier, choisi d'après son nom, conservé tant qu'il reste libre ---- */
const ANNEAU={"pourrait":{r:45,a:[290,70,250,110,320,40,220,140,200,160]},"intéressé":{r:33,a:[300,60,240,120,270,90,210,150,330,30]},"attendu":{r:19,a:[310,50,230,130,270,90]}};
const hache=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const xy=(r,a)=>[50+r*Math.sin(a*Math.PI/180),50-r*Math.cos(a*Math.PI/180)];
/* nodes : [{cle, degre, rang}] déjà triés par priorité ; memo : {cle: angle} ; W : largeur en pixels.
   Rend les positions sans recouvrement et, par anneau, ce qui ne tient pas (jamais perdu : ouvert en liste). */
function placer(nodes,W,memo,max,obstacles){const pos=[],reste={},n={};
  const libre=(x,y)=>pos.every(p=>Math.hypot((p.x-x)*W/100,(p.y-y)*W/100)>=46)&&(obstacles||[]).every(p=>Math.hypot((p.x-x)*W/100,(p.y-y)*W/100)>=34);
  const garde=nodes.filter(d=>d.degre!="officiel").filter(d=>{n[d.degre]=(n[d.degre]||0)+1;if(n[d.degre]<=(max[d.degre]||99))return true;(reste[d.degre]=reste[d.degre]||[]).push(d);return false});
  /* les places déjà connues d'abord, pour que rien ne bouge d'une actualisation à l'autre */
  for(const d of [...garde].sort((a,b)=>(memo[b.cle]!=null)-(memo[a.cle]!=null)||a.cle.localeCompare(b.cle))){
    const A=ANNEAU[d.degre],i0=hache(d.cle)%A.a.length,essais=(memo[d.cle]!=null&&A.a.includes(memo[d.cle])?[memo[d.cle]]:[]).concat(A.a.map((_,i)=>A.a[(i0+i)%A.a.length]));
    const a=essais.find(a=>libre(...xy(A.r,a)));
    if(a==null){(reste[d.degre]=reste[d.degre]||[]).push(d);continue}
    memo[d.cle]=a;const [x,y]=xy(A.r,a);pos.push({d,x,y,a,r:A.r})}
  return{pos,reste}}
return{RANG,ANNEAU,sources,mouvement,placer,xy,ferme}})();
if(typeof module!="undefined")module.exports=EVO;
