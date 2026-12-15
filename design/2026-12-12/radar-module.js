/* Radar des rumeurs : module de données prêt à intégrer (proposition de la designer, à appliquer par l'éditeur).
   Entrée : la liste des brèves de data.json. Sortie : la liste DATA attendue par la maquette
   2026-12-12-p3-radar-lisible-et-liste.html (id, joueurs, origine, visees, insider, media, degre, texte, histo, a, maj, ang).
   Champ attendu sur chaque brève de rumeur :
     rumeur = { degre: "pourrait"|"intéressé"|"attendu"|"officiel", insider: "Nom", media: "Média",
                equipes: ["origine", "visée 1", ...], joueurs: ["Nom", ...], dossier: "identifiant-commun" }
   Une brève sans rumeur est ignorée. Les brèves qui partagent le même dossier forment une seule carte :
   la plus récente donne l'état actuel, les autres l'historique (histo). */
const ORDRE_DEGRES=["pourrait","intéressé","attendu","officiel"];
const RAYON_BANDE={"pourrait":45,"intéressé":33,"attendu":18.5,"officiel":0}; // % de la largeur du radar, comme la maquette
function construireRumeurs(articles,opts){
  opts=opts||{};const max=opts.max||12;
  const groupes={};
  for(const a of articles){const r=a.rumeur;if(!r||!ORDRE_DEGRES.includes(r.degre))continue;
    const cle=r.dossier||a.id;(groupes[cle]=groupes[cle]||[]).push(a)}
  const liste=Object.entries(groupes).map(([cle,L])=>{
    L.sort((x,y)=>String(x.ajouteLe||x.date).localeCompare(String(y.ajouteLe||y.date)));
    const der=L[L.length-1],r=der.rumeur,eq=r.equipes||[];
    const histo=[];for(const b of L){const d=b.rumeur.degre;if(!histo.length||histo[histo.length-1].degre!==d)histo.push({d:b.date,degre:d,note:b.resume})}
    return {id:cle,joueurs:r.joueurs||[],origine:eq[0]||"",visees:eq.slice(1),insider:r.insider,media:r.media||der.source,
      degre:r.degre,texte:der.resume,histo:histo.length>1?histo:[],maj:(der.ajouteLe||der.date)+"+01:00",
      a:{titre:der.titre,source:der.source,url:der.url,date:der.date,resume:der.resume,quoi:(der.fiche&&der.fiche.quoi)||"",contexte:(der.fiche&&der.fiche.contexte)||"",sources:(der.fiche&&der.fiche.sources)||[]},articleId:der.id}});
  liste.sort((x,y)=>y.maj.localeCompare(x.maj));
  const gardees=liste.slice(0,max);
  placerAngles(gardees);
  return gardees}
/* Angle de chaque rond : on évite le haut du radar (étiquettes des bandes) et on maximise la distance entre ronds,
   « fantômes » du chemin parcouru compris. W = largeur supposée du radar en pixels. */
function placerAngles(L,W){
  W=W||358;const pts=[],cand=[];for(let a=70;a<=290;a+=5)cand.push(a);
  const xy=(deg,ang)=>{const r=RAYON_BANDE[deg]/100*W,t=ang*Math.PI/180;return [W/2+r*Math.sin(t),W/2-r*Math.cos(t)]};
  const etapes=r=>[...new Set([r.degre,...r.histo.map(h=>h.degre)])];
  [...L].sort((a,b)=>etapes(b).length-etapes(a).length).forEach(r=>{
    let best=cand[0],bs=-1;
    for(const a of cand){let m=1e9;for(const d of etapes(r)){const p=xy(d,a);for(const q of pts)m=Math.min(m,Math.hypot(p[0]-q[0],p[1]-q[1]))}
      if(m>bs){bs=m;best=a}}
    r.ang=best;etapes(r).forEach(d=>pts.push(xy(d,best)))})}
if(typeof module!=="undefined")module.exports={construireRumeurs,placerAngles,ORDRE_DEGRES};
