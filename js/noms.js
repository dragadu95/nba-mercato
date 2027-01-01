/* Pick & Scroll · Référentiel des joueurs : une personne = un seul nom dans toute l'application.
   Écriture de référence : celle des feuilles de match (effectifs), sinon le catalogue Découvrir, sinon la photothèque. */
/* « 1 janvier » s'écrit « 1er janvier » : appliqué à toutes les dates affichées */
const J1=/\b1 (?=[a-zéû])/;
const NOM_ALIAS={"alex sarr":"Alexandre Sarr","yang hansen":"Hansen Yang","cam johnson":"Cameron Johnson","lu dort":"Luguentz Dort","nic claxton":"Nicolas Claxton",
  "ace bailey":"Airious Bailey","ron holland":"Ronald Holland II","sviatoslav mykhailiuk":"Svi Mykhailiuk","bub carrington":"Carlton Carrington","bones hyland":"Nah'Shon Hyland"};
const nomCle=n=>String(n||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[.'’,]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\b([a-z]) (?=[a-z]\b)/g,"$1").replace(/ (jr|sr|ii|iii|iv)$/,"");
const NOM_SRC={eff:new Map(),cat:new Map(),pt:new Map(),vu:new Map()};
/* change dès qu'un nom est réécrit : les calculs gardés en mémoire sont alors refaits */
let NOMS_V=0;
/* sans référentiel, la première écriture rencontrée fait foi : « Porziņģis » et « Porzingis » restent une seule personne */
function canon(n){let k=nomCle(n);const a=NOM_ALIAS[k];if(a)k=nomCle(a);const r=NOM_SRC.eff.get(k)||NOM_SRC.cat.get(k)||NOM_SRC.pt.get(k)||NOM_SRC.vu.get(k);if(r)return r;if(k)NOM_SRC.vu.set(k,a||n);return a||n}
const nomsNoter=(src,L)=>{for(const n of L){const k=nomCle(n);if(k&&!NOM_SRC[src].has(k))NOM_SRC[src].set(k,n)}};
/* réécrit sur place une liste de noms, sans doublon */
function nomsListe(L){if(!Array.isArray(L))return L;const R=[...new Set(L.map(canon))];if(R.join("|")!==L.join("|"))NOMS_V++;L.splice(0,L.length,...R);return L}
function nomsArticles(A){for(const a of A||[]){if(!a)continue;nomsListe(a.joueurs);for(const r of [].concat(a.rumeur||[]))if(r)nomsListe(r.joueurs)}}
/* photos rangées sous plusieurs écritures : on les réunit sous le nom de référence, la fiche la plus fournie gagne */
function nomsCles(T){const poids=v=>v?(v.portrait?4:0)+(v.url&&!v.aucune?2:0)+((v.autres||[]).length?1:0):0;
  for(const n of Object.keys(T||{})){const c=canon(n);if(c===n)continue;if(!T[c]||poids(T[n])>poids(T[c]))T[c]=T[n];delete T[n]}}
/* à rappeler à chaque nouvelle source de noms (l'ordre d'arrivée des fichiers n'est pas garanti) */
function nomsUnifier(){const avantV=NOMS_V;if(typeof PT=="object"){nomsNoter("pt",Object.keys(PT));nomsCles(PT)}
  if(typeof CHOIX=="object")nomsCles(CHOIX);
  if(typeof items!="undefined")nomsArticles(items);
  if(typeof MON!="undefined"&&Array.isArray(MON.players)){const avant=MON.players.join("|");nomsListe(MON.players);if(avant!==MON.players.join("|"))try{localStorage.setItem(MONK,JSON.stringify(MON))}catch(e){}}
  if(NOMS_V!==avantV&&typeof window!="undefined"&&window.radarRefresh)radarRefresh()}
