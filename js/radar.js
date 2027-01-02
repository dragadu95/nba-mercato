/* Pick & Scroll · Radar des rumeurs */
/* Radar des rumeurs : écran et données (voir design/2026-12-12/handoff-radar.md) */
/* Radar des rumeurs (variante C de la maquette 2026-12-12). Utilise les données du site : items (data.json),
   COL, AB, esc, shortT, ecu. Chaque brève de rumeur porte un champ rumeur = {degre, insider, media, equipes, joueurs, dossier}. */
(function(){
const q=id=>document.getElementById(id);
const LV={"pourrait":{n:1,l:"Pourrait",d:"Hypothèse"},"intéressé":{n:2,l:"Intéressé",d:"Intérêt rapporté"},"attendu":{n:3,l:"Attendu",d:"Présenté comme probable par un insider"},"officiel":{n:4,l:"Officiel",d:"Annoncé par l'équipe"}};
const ORDER=["pourrait","intéressé","attendu","officiel"];
const BAND={"pourrait":[40,50,45],"intéressé":[26,40,33],"attendu":[9.5,26,18.5],"officiel":[0,9.5,0]};
let DATA=[],fd="all",ft="all",sel=null,vue="radar",per=7,focus="";
const PLUS=new Set();
/* --- données : une fiche par joueur, une piste par mouvement et destination --- */
const TY={transfert:"Transfert",prolongation:"Prolongation",signature:"Signature",agent_libre:"Agent libre",rachat:"Rachat de contrat",interet:"Intérêt d'une franchise",autre:"Mouvement non précisé"};
/* Sans type écrit par la rédaction, on lit les phrases qui parlent du joueur ; rien de sûr = « non précisé », jamais « transfert » par défaut. */
const TXT_R=(a,r,j)=>{const nom=j?nomF(j):"",t=[r.resume,a._t||a.titre,a._r||a.resume,a.fiche&&a.fiche.quoi].filter(Boolean).join(". ").split(/(?<=[.!?])\s+/);const L=nom?t.filter(x=>x.includes(nom)):t;return(r.resume&&(r.joueurs||[]).length<2?r.resume:L.join(" "))||""};
const typeDe=(r,a,j)=>{if(r.type)return r.type;if(!(r.joueurs||[]).length)return"interet";const t=TXT_R(a,r,j),d=r.dossier||"";
  if(/rachat|rachet|buyout/i.test(t))return"rachat";
  if(/prolong(ation|er|é|erait)\b|nouveau contrat|extension/i.test(t)&&!/en prolongation|après prolongation/i.test(t)||/prolongation/.test(d))return"prolongation";
  if(/agent libre|\bsign(er|erait|ature)\b|s.engag/i.test(t))return"signature";
  if(/transf[eé]r|[ée]chang|\btrade|destination|acqu[ée]rir|recrut|int[ée]ress|int[ée]r[êe]t|appels|renseign|pr[ée]tendant|piste|contrepartie|accueillir|courtis/i.test(t)||(r.equipes||[]).length>1)return"transfert";
  return"autre"};
/* piste ancienne ou abandonnée : écrite par la rédaction (statut), sinon une date clairement passée dans le texte */
const faitDe=r=>/^\d{4}-\d\d-\d\d$/.test(r.date_fait||"")?r.date_fait:"";
const vieuxFait=(r,a)=>!!faitDe(r)&&r.degre!="officiel"&&Date.parse(String(a.date).slice(0,10))-Date.parse(faitDe(r))>30*864e5;
const etatDe=(r,a,j)=>r.statut=="abandonnee"?"abandonnée":r.statut=="contredite"?"contredite":r.statut=="ancienne"||(!r.statut&&vieuxFait(r,a))||(!r.statut&&r.degre!="officiel"&&/avant (le d[ée]but de )?la saison|la saison (derni[èe]re|pass[ée]e)|l.an (dernier|pass[ée])|l.[ée]t[ée] dernier|à l.intersaison/i.test(TXT_R(a,r,j)))?"ancienne":"";
/* accord rapporté mais pas encore annoncé par les équipes : il reste « attendu », et le dossier le dit en clair */
const ACCORD=/\baccord\b|se serai(en)?t entendus?|s'est entendu|trouvé un terrain|d'un commun accord|s'apprêt/i,
  conclut=(r,a)=>r.degre=="officiel"||r.degre=="attendu"&&!r.statut&&ACCORD.test([r.resume,a._t||a.titre].join(" ")),
  /* une prolongation ne ferme que les bruits de prolongation ; un départ ferme les autres destinations */
  ferme=(t,u)=>t=="prolongation"?u=="prolongation":u!="prolongation"&&u!="interet";
const arrivee=t=>t=="agent_libre"||t=="signature";
const nomF=n=>{const p=String(n||"").replace(/\s+(Jr\.|Sr\.|II|III|IV)$/,"").split(" ");return p[p.length-1]};
const et=L=>L.length>1?L.slice(0,-1).join(", ")+" et "+L[L.length-1]:L[0]||"";
/* résumé propre au joueur et au mouvement : celui de la rédaction, sinon une phrase de l'article qui ne parle que de lui, sinon les faits classés, sans rien ajouter */
const leT=t=>(/^(Heat|Magic|Thunder|Jazz)$/.test(t)?"le ":"les ")+t;
function resumeDe(p,joueur,type){const a=p.a,r=p.r,origine=shortT((r.equipes||[])[0]||""),dest=(r.equipes||[]).slice(1).map(shortT);
  if(r.resume&&(r.joueurs||[]).length<2)return r.resume;
  if(joueur){const nom=nomF(joueur),autres=(Array.isArray(a.joueurs)?a.joueurs:[]).filter(x=>x!=joueur).map(nomF),f=a.fiche||{};
    const P=[a._r||a.resume,f.quoi,f.contexte].filter(Boolean).join(" ").split(/(?<=[.!?])\s+(?=[A-ZÉÀ«])/).filter(x=>x.includes(nom)&&!autres.some(n=>x.includes(n)));
    const mieux=P.find(x=>dest.some(d=>x.includes(d)))||(dest.length?null:P[0]);if(mieux)return mieux}
  if(r.degre=="officiel"&&joueur)return joueur+(type=="prolongation"?" : prolongation officielle avec "+leT(origine)+".":dest.length?" : arrivée officielle chez "+et(dest.map(leT))+".":" : mouvement officiel, annoncé par l'équipe.");
  if(type=="interet")return origine+" : intérêt général sur le marché, sans joueur nommé.";
  if(type=="prolongation")return joueur+" : une prolongation avec "+origine+" est évoquée.";
  if(arrivee(type))return joueur+" : une signature chez "+et((dest.length?dest:[origine]).map(leT))+" est évoquée.";
  if(type=="rachat")return joueur+" ("+origine+") : un rachat de contrat est évoqué"+(dest.length?", avec "+et(dest.map(leT))+" comme suite possible.":".");
  if(type=="autre")return joueur+" ("+origine+") : son nom circule, sans mouvement précisé.";
  return joueur+" ("+origine+") : "+(dest.length?"un transfert vers "+et(dest.map(leT))+" est évoqué.":"son nom circule sur le marché, sans destination citée.")}
/* attribution : l'article réellement lu vient-il du média crédité ? Sinon on le dit (« repris par ») et on y renvoie */
function origine(a,media){const n=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/^the\s+/,"").replace(/[^a-z0-9]/g,"");
  const m=n(media),hote=u=>{try{return n(new URL(u).hostname.replace(/^www\./,""))}catch(e){return""}},est=(nom,url)=>!!m&&(n(nom).includes(m)||hote(url).includes(m));
  if(!m||/^nonprecise/.test(m)||est(a.source,a.url))return{url:a.url,via:""};
  const f=((a.fiche&&a.fiche.sources)||a.sources||[]).find(x=>x&&est(x.nom,x.url));
  return f?{url:f.url,via:""}:{url:a.url,via:a.source||""}}
/* insider affiché : jamais un nom que le contrôle automatique n'a pas pu rattacher au texte */
const attribue=(aid,r)=>r.attribution=="incertaine"||(typeof ATQ=="object"&&ATQ[aid]&&(r.insider||"") in ATQ[aid])?"":r.insider||"";
function build(articles,max){const g={};
  /* une brève peut porter une rumeur (objet) ou plusieurs (tableau) */
  for(const a of articles){for(const r of [].concat((a&&a.rumeur)||[])){if(!r||!LV[r.degre])continue;if(r.type&&!TY[r.type])continue; /* sanction, blessure : pas un mouvement */
    const J2=(r.joueurs||[]).length?r.joueurs:[""];for(const j of J2){const t=typeDe(r,a,j);const k=j?slugD(j):(r.dossier||codeA(a.id)),G=g[k]||(g[k]={joueur:j,P:{}});
      const pk=t+"|"+(r.equipes||[]).join(">");(G.P[pk]=G.P[pk]||[]).push({a:a,r:r,t:t})}}}
  const quand=p=>String(p.a.date)+String(p.a.ajouteLe||"");
  const L=Object.entries(g).map(([id,G])=>{const pistes=Object.values(G.P).map(P=>{P.sort((x,y)=>quand(x).localeCompare(quand(y)));
      const d=P[P.length-1],r=d.r,eq=r.equipes||[],h=[];P.forEach(p=>{const dg=p.r.degre,e={d:p.a.date,degre:dg,note:resumeDe(p,G.joueur,p.t),par:attribue(p.a.id,p.r),media:p.r.media||p.a.source||""};if(h.length&&h[h.length-1].d===e.d)h.pop();if(!h.length||h[h.length-1].degre!==dg)h.push(e)});
      const src=[],vu=new Map();P.slice().reverse().forEach(p=>{const n=attribue(p.a.id,p.r),k=n?slugD(n):"?"+p.a.id,x=vu.get(k);if(x){if(x.aid!=p.a.id&&!x.plus.includes(p.a.id))x.plus.push(p.a.id);return}const o={insider:n||"Source non précisée",media:p.r.media||p.a.source||"",lu:origine(p.a,p.r.media),date:p.a.date,fait:faitDe(p.r),aid:p.a.id,titre:p.a.titre,plus:[]};vu.set(k,o);src.push(o)});
      return{vieux:etatDe(r,d.a,G.joueur),accord:r.degre=="attendu"&&conclut(r,d.a),conclu:conclut(r,d.a),aid:d.a.id,arts:P.map(p=>[p.a.id,p.r.degre]),type:d.t,origine:arrivee(d.t)||d.t=="interet"?"":eq[0]||"",visees:arrivee(d.t)||d.t=="interet"?(eq.length>1?eq.slice(1):eq):eq.slice(1),club:eq[0]||"",
        degre:r.degre,texte:resumeDe(d,G.joueur,d.t),histo:h.length>1?h:[],etapes:h,infos:P.map(p=>({d:p.a.date,degre:p.r.degre,note:resumeDe(p,G.joueur,p.t),par:attribue(p.a.id,p.r)})),src,insider:src[0].insider,media:src[0].media,maj:String(d.a.ajouteLe||d.a.date)}});
    /* une piste devient « dépassée » quand un accord ou une annonce plus récents ont conclu autre chose pour ce joueur ; elle reste dans la chronologie */
    {const c=pistes.filter(p=>p.conclu&&!p.vieux).sort((x,y)=>y.maj.localeCompare(x.maj))[0];
      if(c)pistes.forEach(p=>{if(p!=c&&!p.vieux&&p.maj.slice(0,10)<=c.maj.slice(0,10)&&ferme(c.type,p.type)&&!(p.degre=="officiel"&&c.degre!="officiel")){p.vieux="dépassée";p.par=c.aid}})}
    /* niveau d'un dossier : le degré le plus ferme parmi les pistes actives, c'est-à-dire mises à jour dans les 7 jours précédant sa dernière information */
    const jr=p=>Date.parse(p.maj.slice(0,10)),fin=Math.max(...pistes.map(jr)),actif=p=>!p.vieux&&fin-jr(p)<=7*864e5;
    pistes.sort((x,y)=>actif(y)-actif(x)||(actif(x)?LV[y.degre].n-LV[x.degre].n:0)||y.maj.localeCompare(x.maj));
    const m=pistes[0],vieux=m.vieux,visees=[...new Set(pistes.flatMap(p=>p.visees))];
    return{id,vieux,accord:m.accord,joueurs:G.joueur?[G.joueur]:[],pistes,type:m.type,origine:m.origine||m.club,visees:visees.filter(t=>t!=(m.origine||"")),insider:m.insider,media:m.media,degre:m.degre,texte:m.texte,histo:m.histo,maj:pistes.map(p=>p.maj).sort().pop()}});
  L.sort((x,y)=>y.maj.localeCompare(x.maj));return L.slice(0,max||12)}
const parse=s=>new Date(s.length==10?s+"T12:00:00+01:00":(/(Z|[+-]\d\d:\d\d)$/.test(s)?s:s+"+01:00"));
const rel=s=>{const m=Math.round((Date.now()-parse(s).getTime())/60000);if(m<1)return"à l'instant";if(m<60)return`il y a ${m} min`;const h=Math.round(m/60);if(h<24)return`il y a ${h} h`;return`il y a ${Math.round(h/24)} j`};
const fmtD=d=>new Date(d+"T12:00:00+01:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short",timeZone:"Europe/Paris"}).replace(J1,"1er ").replace(".","");
const jours=(y,mo,d)=>{const t=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"}).split("-").map(Number);return Math.round((Date.UTC(y,mo-1,d)-Date.UTC(t[0],t[1]-1,t[2]))/864e5)};
const names=r=>r.joueurs.length?r.joueurs.join(" · "):shortT(r.origine)+" : joueur non cité";
const lastN=r=>{if(!r.joueurs.length)return shortT(r.origine);const n=(r.joueurs[0]||"").replace(/\s+(Jr\.|Sr\.|II|III|IV)$/,"").split(" ");return n[n.length-1]+(r.joueurs.length>1?" +"+(r.joueurs.length-1):"")};
function gauge(deg,w){const n=LV[deg].n,H=[9,14,19,25],s=w||46,k=s/46;let o=`<svg class="rr-gauge rr-d${n}" width="${s}" height="${Math.round(27*k)}" viewBox="0 0 46 27" aria-hidden="true">`;
  for(let i=0;i<4;i++)o+=`<rect x="${1+i*11.5}" y="${26-H[i]}" width="8.5" height="${H[i]-0.5}" rx="2.2" ${i<n?'fill="var(--dg)" stroke="var(--dg)"':'fill="none" stroke="var(--mut)" stroke-dasharray="2.5 2"'}/>`;return o+"</svg>"}
/* « agent libre » avec une seule équipe : si le texte parle d'une libération, c'est l'équipe quittée, pas une destination */
const libere=p=>p.type=="agent_libre"&&p.visees.length<=1&&/lib[ée]r|waivers|\bcoup[ée]\b/i.test(p.texte||"");
const leQ=t=>leT(shortT(t||"")),maj1=x=>x.charAt(0).toUpperCase()+x.slice(1),plur=t=>!/^(Heat|Magic|Thunder|Jazz)$/.test(shortT(t||""));
const de=t=>plur(t)?"des "+shortT(t):"du "+shortT(t),parT=t=>"par "+leQ(t),chez=t=>(plur(t)?"aux ":"au ")+shortT(t);
function teamLine(r){const tt=t=>`<span class="rr-tt">${ecu(t,24)}${esc(shortT(t))}</span>`;
  if(libere(r))return tt(r.club||r.visees[0])+`<span class="rr-nov">libération</span>`;
  if(r.type=="prolongation"||r.type=="interet")return tt(r.club||r.origine)+`<span class="rr-nov">${r.type=="prolongation"?"prolongation":"sur le marché"}</span>`;
  if(r.type=="autre"&&!r.visees.length)return tt(r.club||r.origine)+`<span class="rr-nov">à préciser</span>`;
  if(arrivee(r.type))return`<span class="rr-ar" aria-hidden="true">→</span>`+r.visees.map(tt).join("");
  return tt(r.club||r.origine)+(r.visees.length?`<span class="rr-ar" aria-label="vers">→</span>`+r.visees.map(tt).join(""):`<span class="rr-ar" aria-hidden="true">→</span><span class="rr-nov">destination non citée</span>`)}
const piste=p=>`<li class="rr-pi rr-d${LV[p.degre].n}"><span class="rr-ty">${esc(TY[p.type])}</span><span class="rr-rt">${teamLine(p)}</span><span class="rr-st">${esc(p.vieux?"piste "+p.vieux:p.degre)}</span></li>`;
/* fraîcheur : âge de la dernière information du dossier ; ce n'est ni un degré ni une probabilité */
const age=r=>Math.max(0,-jours(...String(r.maj).slice(0,10).split("-").map(Number)));
const fraicheur=r=>{const n=age(r);return n>7?"Sans nouvelle depuis "+n+" jours":"Dernière info "+(n==0?"aujourd’hui":n==1?"hier":"il y a "+n+" jours")};
/* où en est le dossier : lu dans son statut écrit, son degré et son âge ; aucune probabilité */
const statutD=r=>r.vieux=="contredite"?["Démenti","ko"]:r.vieux=="abandonnée"?["Abandonné","ko"]:r.degre=="officiel"?age(r)>7?["Terminé","ok"]:["Confirmé","ok"]:r.vieux?["Obsolète","ko"]:r.accord?["Accord rapporté","ok"]:age(r)>7?["Sans nouvelle","att"]:["Actif","act"];
const puceD=r=>{const[t,c]=statutD(r);return`<span class="rr-sd ${c}">${t}</span>`};
/* ce qui est arrivé depuis la dernière consultation de ce dossier */
function depuisD(r){const x=PG.historique()["r:"+r.id];if(!x||!x.t)return"";const q=parisOf(new Date(x.t).toISOString()),N=[...new Set(r.pistes.flatMap(p=>p.src.flatMap(s=>[s.aid,...s.plus])))].map(i=>items.find(o=>o.id==i)).filter(o=>o&&String(o.ajouteLe||o.date)>q);
  return`<p class="rr-dep"><b>Depuis ta dernière consultation, le ${esc(fmtD(q.slice(0,10)))} :</b> ${N.length?N.length+(N.length>1?" nouveaux articles":" nouvel article"):"rien de nouveau"}.</p>`}
/* ce que la dernière information laisse attendre : la partie « La suite » de l'article, seulement si elle nomme le joueur */
function suiteD(r){const o=items.find(x=>x.id==r.pistes[0].src[0].aid),t=o&&o.fiche&&o.fiche.suite;if(!t||!r.joueurs.length||!t.includes(nomF(r.joueurs[0]))||szProt(o.date)&&(szSens(o)||szCorps(o)))return"";
  return`<div class="rr-box"><h3>Ce qui peut suivre</h3><p class="rr-t">${esc(t)}</p><p class="rr-foot">D'après ${esc(o.source||"l'article cité")}.</p></div>`}
/* Opérations à plusieurs joueurs : un même article rapporte des départs croisés entre les deux mêmes franchises, à un degré ferme.
   Des pistes ou des cibles alternatives ne sont jamais réunies, et aucun joueur ni choix de draft n'est ajouté à ce que l'article rapporte. */
const CHOIX=/\b(?:(?:un|deux|trois|des) )?(?:premiers?|seconds?|deuxièmes?) tours?(?: de (?:la )?draft)? (?:de )?20\d\d(?: non protégés?| protégés?)?/gi;
let OPL=null,OPC=[],OPV=0;
function operations(){if(OPL===items&&OPV===NOMS_V)return OPC;const G=[],q=a=>String(a.date)+String(a.ajouteLe||"");
  for(const a of [...items].sort((x,y)=>q(x).localeCompare(q(y)))){const par={};
    for(const r of [].concat(a.rumeur||[])){if(!r||!LV[r.degre]||r.type&&r.type!="transfert"||(r.equipes||[]).length!=2||!(r.joueurs||[]).length)continue;(par[[...r.equipes].sort().join("|")]=par[[...r.equipes].sort().join("|")]||[]).push(r)}
    for(const [k,R] of Object.entries(par)){const J=R.flatMap(r=>r.joueurs),faux=R.some(r=>r.statut=="abandonnee"||r.statut=="contredite");let o=G.find(o=>o.k==k&&J.some(j=>o.joueurs.has(j)));
      if(faux){if(o){o.abandon=true;o.arts.push(a)}continue}
      const ferme_=R.filter(r=>r.degre=="attendu"||r.degre=="officiel");if(!ferme_.length)continue;
      if(!o){if(new Set(ferme_.map(r=>r.equipes[1])).size<2)continue;o={k,id:k+"|"+a.id,joueurs:new Set(),vers:{},choix:{},arts:[],officiels:new Set(),abandon:false};G.push(o)}
      for(const r of ferme_){const d=r.equipes[1];for(const j of r.joueurs){for(const t in o.vers)if(t!=d)o.vers[t].delete(j);(o.vers[d]=o.vers[d]||new Set()).add(j);o.joueurs.add(j);if(r.degre=="officiel")o.officiels.add(j)}
        for(const c of String(r.resume||"").match(CHOIX)||[])(o.choix[d]=o.choix[d]||new Set()).add(c.toLowerCase())}
      o.arts.push(a);o.abandon=false}}
  OPL=items;OPV=NOMS_V;return OPC=G.reverse()}
/* confirmée seulement quand chaque joueur de l'opération a son annonce officielle */
const statutOp=o=>o.abandon?["Abandonnée","ko"]:[...o.joueurs].every(j=>o.officiels.has(j))?["Confirmée","ok"]:["Rapportée, pas officielle","att"];
const nomOp=o=>o.k.split("|").map(shortT).join(" – ");
function opBloc(o){const[,c]=statutOp(o);
  return`<div class="rr-op ${c}"><p class="rr-opt">${c=="ko"?"Échange abandonné":c=="ok"?"Échange officiel":"Échange annoncé, pas encore officiel"}</p>${Object.entries(o.vers).filter(([,J])=>J.size).map(([e,J])=>`<div class="rr-opv">${ecu(e,34)}<div><small>${esc(maj1(leQ(e)))} ${plur(e)?"reçoivent":"reçoit"}</small><ul>${[...J].map(j=>`<li><button type="button" data-rr-open="${esc(slugD(j))}">${esc(j)}</button></li>`).join("")}</ul>${[...o.choix[e]||[]].map(x=>`<small>+ ${esc(x)}</small>`).join("")}</div></div>`).join("")}</div>`}
window.radarOperations=()=>operations().map(o=>({nom:nomOp(o),statut:statutOp(o)[0],joueurs:[...o.joueurs],choix:Object.values(o.choix).flatMap(x=>[...x])}));
/* --- une réponse simple par dossier --- */
const touche=r=>ft=="all"||r.origine==ft||r.pistes.some(p=>p.club==ft||p.visees.includes(ft));
const equipeDe=r=>{const p=r.pistes[0];return p.visees.length==1?p.visees[0]:p.club||p.origine||r.origine||p.visees[0]};
/* la ligne de la liste : qui, d'où, vers où ; le degré est donné par le titre du groupe */
function phrase(r){const p=r.pistes[0],o=p.club||r.origine,V=p.visees;
  if(libere(p))return(p.degre=="officiel"?"Libéré ":"Libération évoquée ")+parT(o||V[0]);
  if(p.type=="prolongation")return"Prolongation avec "+leQ(o);
  if(p.type=="interet")return"Cherche"+(plur(o)?"nt":"")+" un renfort";
  if(arrivee(p.type))return V.length==1?"Libre → "+shortT(V[0]):V.length?"Libre · "+V.length+" clubs cités":"Signature évoquée";
  if(p.type=="rachat")return V.length==1?"Rachat évoqué → "+shortT(V[0]):"Rachat de contrat évoqué";
  if(p.type=="autre"&&!V.length)return"Son nom circule ("+shortT(o)+")";
  if(V.length)return shortT(o)+" → "+(V.length>2?V.length+" clubs cités":V.map(shortT).join(" ou "));
  return(p.degre=="officiel"?"Quitte ":"Pourrait quitter ")+leQ(o)}
/* la réponse en tête du dossier, et l'étape atteinte : 1 bruits, 2 ça se précise, 3 officiel */
function reponse(r){const p=r.pistes[0],o=p.club||r.origine,V=p.visees,un=V.length==1?V[0]:"",pas=r.degre=="officiel"?3:r.degre=="attendu"?2:1;
  if(statutD(r)[1]=="ko")return{t:r.vieux=="contredite"?"Rumeur démentie":r.vieux=="abandonnée"?"Piste abandonnée":"Information dépassée",pas:0};
  let t;
  if(libere(p))t=(pas==3?"Libéré ":"Libération évoquée ")+parT(o||un);
  else if(p.type=="prolongation")t=(pas==3?"Il prolonge avec ":pas==2?"Prolongation probable avec ":"Prolongation évoquée avec ")+leQ(o);
  else if(p.type=="interet")t=pas==1?"Un renfort est recherché":"Un renfort est activement recherché";
  else if(pas==3)t=un?"Il rejoint "+leQ(un):"Son départ est officiel";
  else if(r.accord)t=un?"Accord annoncé : direction "+leQ(un):"Accord annoncé";
  else if(pas==2)t=un?"Départ probable vers "+leQ(un):"Un mouvement est jugé probable";
  else if(r.degre=="intéressé")t=un?maj1(leQ(un))+(plur(un)?" sont intéressés":" est intéressé"):V.length?V.length+" clubs intéressés":"Des clubs sont attentifs";
  else t="Rien de concret pour l'instant";
  return{t,pas}}
function ligneD(r){const p=r.pistes[0],eq=equipeDe(r),[st,c]=statutD(r),nom=r.joueurs.length?names(r):maj1(leQ(r.origine));
  return`<button type="button" class="rr-l${c=="ko"?" off":""}" data-rr-open="${esc(r.id)}">${ecu(eq,34)}<span><b>${esc(nom)}</b><small>${esc(phrase(r))}</small><span class="rr-tags">${r.accord&&r.degre!="officiel"&&c!="ko"?'<em class="rr-sd ok">Accord rapporté</em>':""}${c=="ko"?`<em class="rr-sd ko">${st}</em>`:""}${PG.etat("r:"+r.id,empR(r))=="fini"?'<b class="pg">✓ Consulté</b>':PG.etiquette("r:"+r.id,empR(r))}${suivis()[r.id]?'<b class="suivi">★ Suivi</b>':repereSuivi([r.origine,...r.visees],r.joueurs)}</span></span><i aria-hidden="true">›</i></button>`}
const GRP=[["off","C'est officiel","annoncé par l'équipe",r=>r.degre=="officiel"],["att","Ça se précise","jugé probable",r=>r.degre=="attendu"],["bru","Simples bruits","rien de concret",()=>true]];
function teamsList(L){return[...new Set(L.flatMap(r=>[r.origine,...r.visees]))].filter(Boolean).sort((a,b)=>shortT(a).localeCompare(shortT(b)))}
/* --- écran : la liste d'abord, le radar en second onglet --- */
let TOUS=[];
function shell(){const a=jours(2027,2,11);
  q("vRadar").innerHTML=`<div class="rr-wrap rr-tete"><h1>Radar des <span>rumeurs</span></h1>
  <p class="rr-sub">${a>0?`<b>${a} jour${a>1?"s":""}</b> avant la fin des échanges (11 février).`:"La date limite des échanges (11 février 2027) est passée."}</p>
  <details class="rr-aide"><summary>Comment lire ce radar</summary><p>Rien n'est fait tant que ce n'est pas officiel. Chaque rumeur est attribuée à l'insider qui l'a rapportée, ou marquée « source non précisée » quand la page lue ne le dit pas. Le degré (pourrait, intéressé, attendu, officiel) est attribué par Claude, une IA, d'après la formulation de la source ; les textes sont rédigés par Claude à partir des sources citées. « Simples bruits » réunit « pourrait » et « intéressé », « Ça se précise » correspond à « attendu ». Le radar ne montre ni cote ni pari.</p><p>Plus un rond est près du centre, plus l'information est ferme ; son angle ne veut rien dire. Les flèches comparent avec le niveau d'il y a 24 h, 3 jours ou 7 jours. Un recul n'est tracé que s'il est écrit : démenti, abandon ou formulation plus faible sur la même destination. Les reprises d'un même insider comptent pour une seule source.</p></details></div>
  <div class="rr-wrap" id="rrMain"></div>`}
function body(){const M=q("rrMain");TOUS=build(items,999);
  if(!TOUS.length){M.innerHTML=`<p class="rr-empty"><b>Pas de rumeur classée pour le moment.</b>Le radar se remplit dès que les rumeurs mercato reçoivent leur degré de certitude.</p>`;return}
  const T=teamsList(TOUS);if(ft!="all"&&!T.includes(ft))ft="all";if(focus&&!TOUS.some(r=>r.id==focus))focus="";
  M.classList.toggle("rr-deux",vue=="radar");
  M.innerHTML=`<section class="rr-suivis" id="rrSuivis" aria-label="Mes dossiers suivis" hidden></section><div class="rr-vues"><button type="button" data-rr-vue="radar" aria-pressed="${vue=="radar"}">Radar</button><button type="button" data-rr-vue="liste" aria-pressed="${vue=="liste"}">Liste</button><select id="rrEq" aria-label="Filtrer par équipe"><option value="all">Équipes</option>${T.map(t=>`<option value="${esc(t)}"${ft==t?" selected":""}>${esc(shortT(t))}</option>`).join("")}</select></div>
  ${vue=="liste"?'<div id="rrCards"></div>':`<div class="rr-per"><b>${focus?"Évolution des pistes":"Évolution du marché"}</b><span role="group" aria-label="Période">${[[1,"24 h"],[3,"3 j"],[7,"7 j"]].map(([n,l])=>`<button type="button" data-rr-per="${n}" aria-pressed="${per==n}">${l}</button>`).join("")}</span></div>
  <div class="rr-som" id="rrSom"></div><div class="rr-tit" id="rrTit"></div>
  <div class="rr-radc" id="rrRad" role="group"></div>
  <p class="rr-leg"><span><i class="o"></i>Position passée</span><span class="p">↗ Progression</span><span class="r">↘ Recul</span><span class="n">● Nouvelle info</span></p>
  <div class="rr-prev" id="rrPrev" aria-live="polite"></div>`}`;
  render()}
/* ---- le temps : l'état d'un dossier à une date est ce que le Radar aurait dit avec les seuls articles déjà publiés ---- */
const quandA=o=>String(o.ajouteLe||String(o.date).slice(0,10)+"T12:00").slice(0,16);
const ilya=j=>parisOf(new Date(Date.now()-j*864e5).toISOString()).slice(0,16);
let MEM={L:null,m:new Map()};
function etatA(t){if(MEM.L!==items||MEM.v!==NOMS_V)MEM={L:items,v:NOMS_V,m:new Map()};const A=t?items.filter(o=>quandA(o)<=t):items,k=A.length+"|"+(t||"");
  if(!MEM.m.has(k))MEM.m.set(k,new Map(build(A,999).map(r=>[r.id,r])));return MEM.m.get(k)}
const cleR=(r,a,j)=>j?slugD(j):(r.dossier||codeA(a.id));
/* les rumeurs d'un dossier publiées après une date */
function neufsDe(id,t){const out=[];for(const a of items){if(quandA(a)<=t)continue;for(const r of [].concat(a.rumeur||[])){if(!r||!LV[r.degre]||r.type&&!TY[r.type])continue;
    if(((r.joueurs||[]).length?r.joueurs:[""]).some(j=>cleR(r,a,j)==id))out.push(Object.assign({a},r))}}return out}
const insiders=P=>P.flatMap(p=>p.src.map(x=>x.insider));
const etatD=r=>r&&{degre:r.degre,vieux:r.vieux,dest:r.pistes[0].visees,sources:insiders(r.pistes)};
const etatF=(r,t)=>{if(!r)return null;const P=r.pistes.filter(p=>p.visees.includes(t));return P.length?{degre:P[0].degre,vieux:P[0].vieux,dest:[t],sources:insiders(P),p:P[0],P}:null};
/* point de comparaison : l'état au début de la période ; un dossier né pendant la période se compare à son premier état */
function mvt(r,equipe){const t=ilya(per),tout=neufsDe(r.id,t).filter(x=>!equipe||(x.equipes||[]).includes(equipe)),lit=q=>equipe?etatF(etatA(q).get(r.id),equipe):etatD(etatA(q).get(r.id)),N=equipe?etatF(r,equipe):etatD(r);
  let P=lit(t),neufs=tout;
  if(!P){const H=[...new Set(tout.map(x=>quandA(x.a)))].sort();
    for(const q of H){const Q=lit(q);if(!Q)continue;const apres=tout.filter(x=>quandA(x.a)>q);if(apres.length&&!(Q.degre=="officiel")){P=Q;neufs=apres}break}}
  return{m:EVO.mouvement(P,N,neufs),P,N}}
const DYN={progression:["↗ En progression","p"],recul:["↘ En recul","r"],info:["● Nouvelle info","n"],nouveau:["● Nouveau","n"],officiel:["✓ Officialisé","p"],stable:["Stable","s"],aucun:["Stable","s"]};
const NIV_D={"officiel":"Officiel","attendu":"Ça se précise","intéressé":"Intérêt rapporté","pourrait":"Simple rumeur"};
const puces=(e,m)=>{const ko=EVO.ferme(e.vieux);return`<span class="rr-pu"><em class="d${ko?0:LV[e.degre].n}">${ko?"Piste "+e.vieux:NIV_D[e.degre]}</em><em class="${DYN[m][1]}">${DYN[m][0]}</em></span>`};
const nbSrc=L=>{const n=EVO.sources(L);return n?n+" insider"+(n>1?"s cités":" cité"):"Source non précisée"};
/* les paliers du dossier, article après article : rien entre deux publications n'est supposé */
function paliers(id){const T=[...new Set(items.filter(a=>[].concat(a.rumeur||[]).some(r=>r&&LV[r.degre]&&((r.joueurs||[]).length?r.joueurs:[""]).some(j=>cleR(r,a,j)==id))).map(quandA))].sort(),out=[];
  for(const t of T){const r=etatA(t).get(id);if(!r)continue;const l=out[out.length-1];if(!l||l.degre!=r.degre||EVO.ferme(l.vieux)!=EVO.ferme(r.vieux))out.push({t,degre:r.degre,vieux:r.vieux,note:r.texte,insider:r.insider})}
  return{L:out,premier:T[0]||""}}
const dernierPas=id=>{const L=paliers(id).L;return L.length?L[L.length-1].t.slice(0,10):""};
const quandDit=d=>{if(!d)return"date inconnue";const n=Math.max(0,-jours(...d.split("-").map(Number)));return n==0?"aujourd’hui":n==1?"hier":"le "+fmtD(d)};
/* trois dates distinctes : le niveau a changé, une information est arrivée, sa source a été publiée */
const derniere=r=>r.pistes.reduce((a,p)=>p.maj>a.maj?p:a);
const datesL=(evo,p)=>`<dl class="rr-dates"><div><dt>Évolution</dt><dd>${esc(quandDit(String(evo||"").slice(0,10)))}</dd></div><div><dt>Dernière info</dt><dd>${esc(quandDit(p.maj.slice(0,10)))}</dd></div><div><dt>Source publiée</dt><dd>${esc(quandDit(String(p.src[0].date||"").slice(0,10)))}</dd></div></dl>`;
/* officialisations : une opération compte une fois, quel que soit son nombre de joueurs */
const opDe=r=>operations().find(o=>r.joueurs.some(j=>Object.entries(o.vers).some(([t,J])=>J.has(j)&&r.pistes[0].visees.includes(t))));
function unites(L){const ops=new Set(),seuls_=[];L.forEach(r=>{const o=opDe(r);o?ops.add(o):seuls_.push(r)});return{ops:[...ops],seuls:seuls_,n:ops.size+seuls_.length}}
const vivant=r=>statutD(r)[1]!="ko"&&age(r)<=7;
function lire(){try{return JSON.parse(localStorage.getItem("nba:radar:angles"))||{}}catch(e){return{}}}
const ecrire=m=>{try{localStorage.setItem("nba:radar:angles",JSON.stringify(m))}catch(e){}};
const MAXI={"pourrait":5,"intéressé":5,"attendu":4},BULLE={"pourrait":45,"intéressé":33,"attendu":19};
/* équipe actuelle : la nouvelle une fois officiel, sinon celle que quitterait le joueur */
const equipeClub=r=>r.degre=="officiel"?equipeDe(r):r.pistes[0].club||r.origine;
/* ---- dossiers suivis un par un : gardés sur l'appareil, avec ce qu'on en savait à la dernière consultation ---- */
const SUIVIS="nba:dossiers";
const suivis=()=>{try{const m=JSON.parse(localStorage.getItem(SUIVIS));return m&&typeof m=="object"&&!Array.isArray(m)?m:{}}catch(e){return{}}};
const noterSuivis=m=>{try{localStorage.setItem(SUIVIS,JSON.stringify(m))}catch(e){}};
const photo=r=>({nom:names(r),equipe:equipeClub(r)||"",degre:r.degre,vieux:r.vieux||"",dest:[...new Set(r.pistes.flatMap(p=>p.visees))].filter(Boolean),sig:empR(r),maj:r.maj});
const dossierDe=id=>TOUS.find(r=>r.id==id)||build(items,999).find(r=>r.id==id);
/* ce qui a changé depuis la dernière consultation ; rien n'est supposé quand le dossier a quitté les articles en ligne */
function depuisSuivi(m,r){if(!r)return["Plus dans les articles en ligne",""];
  if(EVO.ferme(r.vieux)&&!EVO.ferme(m.vieux))return[r.vieux=="contredite"?"Démenti":"Abandonné","r"];
  if(r.degre!=m.degre)return["Passe de « "+NIV_D[m.degre]+" » à « "+NIV_D[r.degre]+" »",LV[r.degre].n>LV[m.degre].n?"p":"r"];
  const neuves=photo(r).dest.filter(t=>!(m.dest||[]).includes(t));
  if(neuves.length)return["Nouvelle destination citée : "+neuves.map(shortT).join(", "),"n"];
  return empR(r)!=m.sig?["Nouvelle information","n"]:["Rien de neuf · "+NIV_D[r.degre],""]}
const boutonSuivi=id=>{const on=!!suivis()[id];return`<button type="button" class="rr-suivre" data-rr-suivre="${esc(id)}" aria-pressed="${on}">${on?"★ Dossier suivi":"☆ Suivre ce dossier"}</button>`};
function basculerSuivi(id){const m=suivis();if(m[id])delete m[id];else{const r=dossierDe(id);if(!r)return;m[id]=Object.assign(photo(r),{le:Date.now()});
    const k=Object.keys(m).sort((a,b)=>m[b].le-m[a].le).slice(30);k.forEach(x=>delete m[x]);if(window.umami)try{window.umami.track("radar-suivre")}catch(e){}}
  noterSuivis(m)}
/* consulter un dossier suivi remet son repère à jour */
function vuSuivi(r){const m=suivis();if(!m[r.id])return;m[r.id]=Object.assign(photo(r),{le:m[r.id].le});noterSuivis(m)}
function mesSuivis(){const el=q("rrSuivis");if(!el)return;const m=suivis(),ids=Object.keys(m).sort((a,b)=>m[b].le-m[a].le);
  if(!ids.length){el.hidden=true;el.innerHTML="";return}
  const L=ids.map(id=>{const r=TOUS.find(x=>x.id==id),[t,c]=depuisSuivi(m[id],r);return{id,r,t,c,m:m[id]}}).sort((a,b)=>!!b.c-!!a.c);
  const neufs=L.filter(x=>x.c).length,plie=el.dataset.tout!="1"&&L.length>3;el.hidden=false;
  /* du nouveau : en tête. Sinon sous le dossier affiché, pour laisser le cercle au premier écran */
  el.classList.toggle("calme",!neufs);const p=q("rrPrev");
  if(!neufs&&p){if(p.nextElementSibling!=el)p.after(el)}else if(el.parentNode.firstElementChild!=el)el.parentNode.prepend(el);
  el.innerHTML=`<h2>Mes dossiers suivis<small>${neufs?neufs+" avec du nouveau":L.length+" suivi"+(L.length>1?"s":"")}</small></h2><ul>${(plie?L.slice(0,3):L).map(x=>`<li>${ecu(x.m.equipe,30)}<button type="button" class="rr-sn" ${x.r?`data-rr-open="${esc(x.id)}"`:"disabled"}><b>${esc(x.m.nom)}</b><small class="${x.c}">${esc(x.t)}</small></button><button type="button" class="rr-st" data-rr-suivre="${esc(x.id)}" aria-label="Ne plus suivre ${esc(x.m.nom)}">★</button></li>`).join("")}</ul>${plie?`<button type="button" class="rr-voir" data-rr-tout>Voir les ${L.length} dossiers</button>`:""}`}
/* ---- le cercle : soit les dossiers du marché, soit les franchises d'un joueur ---- */
let VU={};
function radar(){const el=q("rrRad");if(!el)return;const W=el.clientWidth||358,F=focus&&TOUS.find(r=>r.id==focus);
  let N=[],officiels=[],reste={},som={progression:[],recul:[],officiel:[]};
  if(F){const equipes=[...new Set(F.pistes.flatMap(p=>p.visees))].filter(Boolean);
    N=equipes.map(t=>{const e=etatF(F,t),x=mvt(F,t),froid=!!e.vieux||Date.now()-Date.parse(e.p.maj.slice(0,10))>8*864e5;return{cle:F.id+"|"+t,equipe:t,degre:e.degre,e,m:x.m,P:x.P,dim:froid&&e.degre!="officiel",nom:shortT(t),r:F}});
    N.sort((a,b)=>a.dim-b.dim||(b.m!="stable")-(a.m!="stable")||LV[b.degre].n-LV[a.degre].n||a.cle.localeCompare(b.cle));
    officiels=N.filter(x=>x.degre=="officiel"&&!EVO.ferme(x.e.vieux));
    N.forEach(x=>{if(som[x.m])som[x.m].push(x)})}
  else{const L=TOUS.filter(touche);
    L.forEach(r=>{const x=mvt(r);r._m=x.m;r._P=x.P;if(som[x.m]&&(x.m!="progression"||vivant(r)))som[x.m].push(r)});
    const V=L.filter(vivant);officiels=V.filter(r=>r.degre=="officiel");
    N=V.filter(r=>r.degre!="officiel").sort((a,b)=>(b._m!="stable")-(a._m!="stable")||b.maj.localeCompare(a.maj)||a.id.localeCompare(b.id)).map(r=>({cle:r.id,degre:r.degre,e:r,m:r._m,P:r._P,nom:lastN(r),r,equipe:r.origine}))}
  const memo=lire(),bulles=Object.entries(BULLE).map(([d,r])=>{const [x,y]=EVO.xy(r,180);return{d,x,y}}),
    P=EVO.placer(N.filter(x=>x.degre!="officiel"),W,memo,F?{}:MAXI,bulles);ecrire(memo);reste=P.reste;
  /* filtre de niveau : les compteurs ne portent que sur le niveau choisi */
  if(fd!="all"&&!F)for(const k in som)som[k]=som[k].filter(r=>r.degre==fd);
  const compte=k=>F?som[k].length:unites(som[k]).n,nOff=F?officiels.length:unites(officiels).n;
  VU={N,officiels,reste,som,F};
  /* résumé de la période */
  const s=(k,c,ic,un,des)=>{const n=compte(k);return`<button type="button" class="${c}" data-rr-sel="#${k}"${n?"":" disabled"}>${ic} ${n} ${n>1?des:un}</button>`};
  q("rrSom").innerHTML=s("progression","p","↗","progression","progressions")+s("recul","r","↘","recul","reculs")+s("officiel","o","✓","officiel","officiels")+(fd!="all"?`<button type="button" class="rr-fd" data-rr-d="${fd}" aria-label="Retirer le filtre ${LV[fd].l}">${LV[fd].l} ✕</button>`:"");
  /* sélection par défaut : ce qui a bougé, sinon le dossier le plus avancé */
  const groupe=k=>k=="centre"?officiels.length:((reste[k]||som[k]||[]).length),voulu=x=>fd=="all"||x.degre==fd,
    existe=sel&&(sel[0]=="#"?groupe(sel.slice(1))&&(fd=="all"||sel.slice(1)==fd||!LV[sel.slice(1)]):N.some(x=>x.cle==sel&&voulu(x)));
  if(!existe){const b=F&&officiels.length&&fd=="all"?{d:officiels[0]}:P.pos.filter(p=>voulu(p.d)).sort((a,b)=>(b.d.m=="progression")-(a.d.m=="progression")||LV[b.d.degre].n-LV[a.d.degre].n)[0];sel=b?b.d.cle:fd!="all"&&(reste[fd]||[]).length?"#"+fd:fd=="all"&&officiels.length?"#centre":""}
  const choisi=N.find(x=>x.cle==sel);
  q("rrTit").innerHTML=F?`<h2>Pistes de ${esc(lastN(F))}</h2><button type="button" data-rr-focus="">← Marché NBA</button>`
    :`<h2>Marché NBA</h2>${choisi&&choisi.r.joueurs.length&&choisi.r.pistes.some(p=>p.visees.length)?`<button type="button" data-rr-focus="${esc(choisi.r.id)}">Pistes de ${esc(lastN(choisi.r))} ›</button>`:""}`;
  el.setAttribute("aria-label",F?"Radar des franchises évoquées pour "+names(F):"Radar : chaque rond est un dossier, placé selon son niveau");
  const col={"pourrait":"var(--g1)","intéressé":"var(--g2)","attendu":"var(--g3)","officiel":"var(--g4)"},C={progression:"var(--g4)",officiel:"var(--g4)",recul:"#6cc4ff"};
  let h=`<svg class="rr-bg" viewBox="0 0 100 100" aria-hidden="true">`;
  const suivi=suivis();
  [["pourrait",49.7,12],["intéressé",40,16],["attendu",26,20],["officiel",9.5,30]].forEach(([d,r,o])=>{h+=`<circle cx="50" cy="50" r="${r}" fill="color-mix(in srgb,${col[d]} ${o}%,var(--bg))" stroke="${col[d]}" stroke-width=".4"/>`});
  /* trajectoires : seulement quand le niveau a réellement changé */
  const vieux=[];
  const trace=(x,X,Y,a,bord)=>{if(!x.P||!["progression","recul","officiel"].includes(x.m)||x.P.degre==x.degre)return;const ro=x.P.degre=="officiel"?0:EVO.ANNEAU[x.P.degre].r,[ox,oy]=EVO.xy(ro,a),dx=X-ox,dy=Y-oy,d=Math.hypot(dx,dy);
    if(d<bord+2)return;const ex=X-dx/d*bord,ey=Y-dy/d*bord,c=C[x.m],ux=dx/d,uy=dy/d;vieux.push({x:ox*W/100,y:oy*W/100});
    h+=`<g class="rr-traj ${x.m}" data-cle="${esc(x.cle)}"><path d="M${ox.toFixed(2)} ${oy.toFixed(2)} L${ex.toFixed(2)} ${ey.toFixed(2)}" fill="none" stroke="${c}" stroke-width=".7" stroke-dasharray="1.4 1.2"/><path d="M${(ex-ux*2.4-uy*1.5).toFixed(2)} ${(ey-uy*2.4+ux*1.5).toFixed(2)} L${ex.toFixed(2)} ${ey.toFixed(2)} L${(ex-ux*2.4+uy*1.5).toFixed(2)} ${(ey-uy*2.4-ux*1.5).toFixed(2)}" fill="none" stroke="${c}" stroke-width=".7"/><circle cx="${ox.toFixed(2)}" cy="${oy.toFixed(2)}" r="1.5" fill="var(--bg)" stroke="${c}" stroke-width=".5"/></g>`};
  P.pos.forEach(p=>trace(p.d,p.x,p.y,p.a,6.6));
  officiels.filter(x=>F?true:x._m=="officiel").slice(0,3).forEach((x,i)=>{const o=F?x:{cle:x.id,m:x._m,P:x._P,degre:"officiel"};trace(o,50,50,[45,315,270][i],9.8)});
  h+="</svg>";
  ["pourrait","intéressé","attendu"].forEach(d=>{h+=`<button class="rr-bn rr-d${LV[d].n}" type="button" data-rr-d="${d}" aria-pressed="${fd==d}" style="top:${50-(BAND[d][1]-2)}%" aria-label="Filtrer : ${LV[d].l}">${LV[d].l}</button>`});
  const pale=x=>x.dim||fd!="all"&&x.degre!=fd;
  P.pos.forEach(p=>{const x=p.d,ko=F&&EVO.ferme(x.e.vieux);
    h+=`<button class="rr-dot rr-d${LV[x.degre].n}${pale(x)?F&&fd=="all"?" rr-froid":" rr-off":""}" type="button" data-rr-sel="${esc(x.cle)}" aria-pressed="${x.cle==sel}" aria-label="${esc(F?x.equipe:names(x.r))}, ${!F&&suivi[x.cle]?"dossier suivi, ":""}${LV[x.degre].l}, ${LV[x.degre].n} sur 4, ${ko?"piste "+x.e.vieux:x.dim?"piste refroidie":DYN[x.m][0].replace(/^\S /,"")}" style="left:${p.x}%;top:${p.y}%"><span>${ecu(x.equipe,24)}</span>${x.m=="info"||x.m=="nouveau"&&per==1?'<i class="rr-neuf" aria-hidden="true"></i>':""}${ko?'<b class="rr-x" aria-hidden="true">✕</b>':""}${!F&&suivi[x.cle]?'<b class="rr-et" aria-hidden="true">★</b>':""}</button>`});
  /* ce qui ne tient pas reste à un toucher */
  bulles.forEach(b=>{const R=reste[b.d];if(R&&R.length)h+=`<button class="rr-gr rr-d${LV[b.d].n}${fd!="all"&&fd!=b.d?" rr-off":""}" type="button" data-rr-sel="#${b.d}" aria-pressed="${sel=="#"+b.d}" aria-label="${R.length} autres dossiers au niveau ${LV[b.d].l}" style="left:${b.x}%;top:${b.y}%">+${R.length}</button>`});
  if(officiels.length){const U=F?null:unites(officiels),t=F?officiels.map(x=>x.nom).join(", "):U.ops.length&&!U.seuls.length?U.n+" échange"+(U.n>1?"s":"")+" officiel"+(U.n>1?"s":""):nOff+" officialisation"+(nOff>1?"s":"");
    const tc=t+(!F&&per!=7?" · 7 j":"");
    h+=`<button class="rr-dot rr-d4 rr-centre${fd!="all"?" rr-off":""}" type="button" data-rr-sel="${F?esc(officiels[0].cle):"#centre"}" aria-pressed="${F?officiels.some(x=>x.cle==sel):sel=="#centre"}" aria-label="${esc(t)}" style="left:50%;top:50%"><span>${F?ecu(officiels[0].equipe,24):"✓"}</span></button><button type="button" class="rr-lb rr-lc" data-rr-sel="${F?esc(officiels[0].cle):"#centre"}" tabindex="-1" aria-hidden="true" style="left:50%;top:calc(50% + 32px)">${esc(tc)}</button>`}
  else h+=`<span class="rr-vide"><b>Officiel</b>${F?"aucune piste":"aucun"}</span>`;
  /* les noms : placés là où ils ne recouvrent rien ; sans place libre, le rond et sa fiche suffisent */
  const boxes=[],ronds=P.pos.map(p=>[p.x*W/100,p.y*W/100,23]).concat(bulles.filter(b=>reste[b.d]).map(b=>[b.x*W/100,b.y*W/100,17]),[[W/2,W/2,officiels.length?26:24]]);
  ["pourrait","intéressé","attendu"].forEach(d=>{const w=LV[d].l.length*8+20,y=(50-(BAND[d][1]-2))/100*W;boxes.push([W/2-w/2,y-12,w,24])});
  if(officiels.length)boxes.push([W/2-75,W/2+21,150,22]);
  vieux.forEach(v=>boxes.push([v.x-7,v.y-7,14,14]));
  const fois={};P.pos.forEach(p=>fois[p.d.nom]=(fois[p.d.nom]||0)+1);
  const court=x=>fois[x.nom]>1&&x.r&&x.r.joueurs.length?x.r.joueurs[0].charAt(0)+". "+x.nom:x.nom;
  const ov=(a,b)=>!(a[0]+a[2]<=b[0]||b[0]+b[2]<=a[0]||a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1]);
  [...P.pos].sort((a,b)=>(b.d.cle==sel)-(a.d.cle==sel)||(b.d.m!="stable")-(a.d.m!="stable")).forEach(p=>{const x=p.d,fl=x.m=="progression"?" ↗":x.m=="recul"?" ↘":"",nom=court(x),t=nom+fl,petit=W<340,w=t.length*(petit?6.3:7.4)+(petit?10:16),hh=petit?19:22,X=p.x*W/100,Y=p.y*W/100;
    const c=[[X,Y+33],[X,Y-33],[X,Y+31],[X,Y-31],[X+25+w/2,Y],[X-25-w/2,Y],[X+w/2+4,Y+29],[X-w/2-4,Y+29],[X+w/2+4,Y-29],[X-w/2-4,Y-29],[X+w/3,Y+34],[X-w/3,Y+34],[X+w/3,Y-34],[X-w/3,Y-34],[X+23+w/2,Y+14],[X-23-w/2,Y+14],[X+23+w/2,Y-14],[X-23-w/2,Y-14]];
    const ok=c.map(([cx,cy])=>[cx,cy,[cx-w/2,cy-hh/2,w,hh]]).find(([,,b])=>b[0]>=0&&b[0]+w<=W&&b[1]>=0&&b[1]+hh<=W&&!boxes.some(o=>ov(b,o))&&!ronds.some(([rx,ry,rr])=>rx!=X&&ov(b,[rx-rr+3,ry-rr+3,2*rr-6,2*rr-6])));
    if(!ok)return;boxes.push(ok[2]);
    h+=`<button type="button" class="rr-lb${pale(x)?F&&fd=="all"?" rr-froid":" rr-off":""}${x.cle==sel?" sel":""}" data-rr-sel="${esc(x.cle)}" tabindex="-1" aria-hidden="true" style="left:${ok[0]}px;top:${ok[1]}px">${esc(nom)}${fl?`<i class="${x.m=="recul"?"r":"p"}">${fl}</i>`:""}</button>`});
  el.innerHTML=h;el.classList.toggle("rr-petit",W<340);apercu()}
/* sous le cercle : le dossier, la franchise ou le groupe touché */
function apercu(){const P=q("rrPrev"),{N,officiels,reste,som,F}=VU,x=N.find(x=>x.cle==sel),titre=t=>`<p class="rr-hint">${t}</p>`;
  const franchise=x=>titre("Piste de "+esc(names(F)))+`<div class="rr-fc">${ecu(x.equipe,48)}<div><b>${esc(x.equipe)}</b>${puces(x.e,x.m)}<small>${nbSrc(x.e.sources)}</small></div>${datesL(x.e.p.etapes.length?x.e.p.etapes[x.e.p.etapes.length-1].d:"",x.e.p)}<p>${esc(x.e.p.texte)}</p><button type="button" data-rr-open="${esc(F.id)}">Consulter l’analyse du dossier</button></div>`;
  const concurrence=()=>{if(N.length<2)return"";const actives=N.filter(y=>!y.dim&&!EVO.ferme(y.e.vieux)).length;
    return`<section class="rr-conc"><h3>${actives>1?actives+" pistes en concurrence":actives?"Une piste active":"Aucune piste active"}<small>${N.length} destinations citées</small></h3>${N.map(y=>{const ko=!!y.e.vieux,n=LV[y.e.degre].n,m=y.m=="progression"?"↗":y.m=="recul"?"↘":y.m=="info"?"●":"";
      return`<button type="button" data-rr-sel="${esc(y.cle)}" aria-pressed="${y.cle==sel}" class="${y.e.vieux||y.dim?"froid":""}">${ecu(y.equipe,28)}<b>${esc(shortT(y.equipe))}${m?` <em class="${y.m=="recul"?"r":y.m=="info"?"n":"p"}">${m}</em>`:""}</b><small>${y.e.vieux?"Piste "+y.e.vieux:NIV_D[y.e.degre]+(y.dim?" · refroidie":"")} · ${quandDit(y.e.p.maj.slice(0,10))}</small><span role="img" aria-label="${n} sur 4">${[1,2,3,4].map(i=>`<i${i<=n?' class="on"':""}></i>`).join("")}</span></button>`}).join("")}</section>`};
  const sans=F?F.pistes.filter(p=>!p.visees.length).length:0,note=F&&sans?titre(sans+(sans>1?" pistes sans destination citée":" piste sans destination citée")+" : visible"+(sans>1?"s":"")+" dans l’analyse."):"";
  if(x){const r=x.r;P.innerHTML=(F?concurrence()+franchise(x):`<div class="rr-fc">${r.joueurs.length?avatar(r.joueurs[0],equipeClub(r),48):ecu(equipeClub(r),48)}<div><b>${esc(names(r))}</b><small>${esc(equipeClub(r)||"")}</small>${puces(r,x.m)}<small>${nbSrc(insiders(r.pistes))}</small></div>${datesL(dernierPas(r.id),derniere(r))}<button type="button" data-rr-open="${esc(r.id)}">Consulter l’analyse du dossier</button>${boutonSuivi(r.id)}${PG.etat("r:"+r.id,empR(r))=="fini"?'<b class="pg">✓ Consulté</b>':PG.etiquette("r:"+r.id,empR(r))}</div>`)+note;return}
  if(!F&&sel=="#centre"&&officiels.length){const U=unites(officiels);P.innerHTML=titre("Officialisations des 7 derniers jours")+U.ops.map(opBloc).join("")+U.seuls.map(ligneD).join("");return}
  const k=sel.slice(1),L=reste[k]||som[k]||[];
  if(!F&&sel[0]=="#"&&som[k]&&L.length){const U=unites(L);P.innerHTML=titre(k=="progression"?"En progression sur la période":k=="recul"?"En recul sur la période":"Devenus officiels sur la période")+U.ops.map(opBloc).join("")+U.seuls.map(ligneD).join("");return}
  if(sel[0]=="#"&&L.length){P.innerHTML=titre(k=="progression"?"En progression sur la période":k=="recul"?"En recul sur la période":"Aussi au niveau « "+LV[k].l+" »")+L.map(y=>F?franchise(y):ligneD(y.pistes?y:y.r)).join("");return}
  P.innerHTML=(N.length||officiels.length?"":titre(F?"Aucune franchise citée pour ce joueur.":"Aucun dossier actif pour ce filtre."))+note}
function list(){const C=q("rrCards");if(!C)return;
  /* un échange récent à plusieurs joueurs se lit d'un bloc ; ses joueurs ne sont pas répétés en dessous */
  const ops=operations().filter(o=>(ft=="all"||o.k.includes(ft))&&o.arts.some(a=>Date.now()-Date.parse(String(a.date).slice(0,10))<8*864e5)).slice(0,2);
  const dansOp=r=>r.joueurs.some(j=>ops.some(o=>o.joueurs.has(j)&&[r.pistes[0].club,...r.pistes[0].visees].filter(Boolean).every(t=>o.k.includes(t))));
  const L=TOUS.filter(r=>touche(r)&&!dansOp(r)),actif=r=>statutD(r)[1]!="ko"&&age(r)<=7;
  const bloc=(k,titre,sous,X)=>{if(!X.length)return"";const tout=PLUS.has(k);return`<h2 class="rr-grp ${k}">${titre}<small>${sous}</small></h2>${(tout?X:X.slice(0,5)).map(ligneD).join("")}${!tout&&X.length>5?`<button type="button" class="rr-voir" data-rr-plus="${k}">Voir les ${X.length-5} autres</button>`:""}`};
  let reste=L.filter(actif);
  const h=GRP.map(([k,titre,sous,f])=>{const X=reste.filter(f);reste=reste.filter(r=>!f(r));return bloc(k,titre,sous,X)}).join("");
  const vieux=L.filter(r=>!actif(r));
  C.innerHTML=ops.map(opBloc).join("")+h+(vieux.length?`<details class="rr-vieux"><summary>Plus d'actualité (${vieux.length})</summary>${vieux.slice(0,30).map(ligneD).join("")}</details>`:"")||`<p class="rr-empty"><b>Aucun dossier pour cette équipe.</b></p>`}
function render(){mesSuivis();list();radar()}
const choisir=k=>{sel=k;radar();const p=q("rrPrev");if(p&&p.firstElementChild)p.scrollIntoView({block:"nearest",behavior:"smooth"})};
/* --- fiche de la brève (avec encadré rumeur) --- */
function ensureOv(){if(q("rrOv"))return;const d=document.createElement("div");d.id="rrOv";d.className="rr-rd";d.hidden=true;d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-labelledby","rrT");
  d.innerHTML=`<div class="rr-rdbar"><button id="rrX" type="button">← Retour au radar</button></div><article class="rr-rdbody" id="rrC"></article>`;document.body.appendChild(d)}
function graphe(r){const{L,premier}=paliers(r.id);if(!L.length)return"";const t0=ilya(7),t1=ilya(0),ms=t=>Date.parse(t+":00"),x=t=>86+262*Math.min(1,Math.max(0,(ms(t)-ms(t0))/(ms(t1)-ms(t0)))),y=d=>118-(LV[d].n-1)*32;
  const avant=L.filter(p=>p.t<=t0).pop(),P=(avant?[{...avant,t:t0}]:[]).concat(L.filter(p=>p.t>t0));if(!P.length)return"";
  let d=`M${x(P[0].t).toFixed(1)} ${y(P[0].degre)}`;P.slice(1).forEach(p=>d+=` H${x(p.t).toFixed(1)} V${y(p.degre)}`);d+=" H348";const f=P[P.length-1];
  return`<section class="rr-gr7"><h3>Évolution du dossier</h3><svg viewBox="0 0 360 148" role="img" aria-label="Niveau sur 7 jours : ${esc(P.map(p=>fmtD(p.t.slice(0,10))+" "+p.degre).join(", "))}">${ORDER.map(o=>`<text x="74" y="${y(o)+4}" text-anchor="end">${LV[o].l}</text><line x1="86" x2="348" y1="${y(o)}" y2="${y(o)}"/>`).join("")}<path d="${d}"/><circle cx="348" cy="${y(f.degre)}" r="5"/><text x="86" y="142">J-7</text><text x="348" y="142" text-anchor="end">Aujourd’hui</text></svg>${premier>t0?`<p class="fpn">Avant le ${esc(fmtD(premier.slice(0,10)))} : le Radar ne suivait aucune rumeur, rien n'est tracé avant.</p>`:""}</section>`}
function destinations(r){const T=[...new Set(r.pistes.flatMap(p=>p.visees))].filter(Boolean);if(!T.length)return"";
  const L=T.map(t=>{const e=etatF(r,t);return{t,e,froid:!!e.vieux||Date.now()-Date.parse(e.p.maj.slice(0,10))>8*864e5}}).sort((a,b)=>a.froid-b.froid||LV[b.e.degre].n-LV[a.e.degre].n);
  const LIB={"officiel":"Officiel","attendu":"Arrivée attendue","intéressé":"Intérêt rapporté","pourrait":"Piste évoquée"};
  const ligne=({t,e,froid})=>`<li class="${froid&&e.degre!="officiel"?"froid":""}"><b>${esc(t)}</b><small>${EVO.ferme(e.vieux)?"Piste "+e.vieux:LIB[e.degre]+(froid&&e.degre!="officiel"?" · refroidie":"")}</small><span role="img" aria-label="${LV[e.degre].n} sur 4">${[1,2,3,4].map(i=>`<i${i<=LV[e.degre].n?' class="on"':""}></i>`).join("")}</span></li>`;
  return`<section class="rr-dest"><h3>Destinations évoquées</h3><ul>${L.slice(0,4).map(ligne).join("")}</ul>${L.length>4?`<details><summary>${L.length-4} autres destinations</summary><ul>${L.slice(4).map(ligne).join("")}</ul></details>`:""}<button type="button" class="rr-cmp" data-rr-focus="${esc(r.id)}">Comparer les destinations sur le radar ›</button></section>`}
function pourquoi(r){const L=paliers(r.id).L,f=L[L.length-1],a=L[L.length-2],t=f&&f.t.slice(0,10);
  const txt=a?`Le ${fmtD(t)}, le dossier est passé de « ${LV[a.degre].l} » à « ${LV[f.degre].l} »${EVO.ferme(f.vieux)?" (piste "+f.vieux+")":""}. ${f.note}`:`Niveau « ${LV[r.degre].l} » depuis ${t?"le "+fmtD(t):"sa première information"}. ${r.texte}`;
  return`<section class="rr-pq"><h3>Pourquoi ce niveau</h3><p>${esc(txt)}</p><dl><dt>Insiders cités</dt><dd>${EVO.sources(insiders(r.pistes))||"non précisés"}</dd><dt>Dernière évolution du dossier</dt><dd>${esc(quandDit(t))}</dd><dt>Dernière information reçue</dt><dd>${esc(quandDit(derniere(r).maj.slice(0,10)))}</dd><dt>Publication de sa source</dt><dd>${esc(quandDit(String(derniere(r).src[0].date||"").slice(0,10)))}</dd></dl>${EVO.sources(insiders(r.pistes))>1?`<p class="fpn">Plusieurs insiders peuvent reprendre la même information : leur indépendance n’est pas démontrée.</p>`:""}</section>`}
/* les rumeurs dont l'article a été retiré du site restent dans le journal : faits seuls, sans texte */
/* un échange déjà conclu dit d'où vient le joueur : il complète l'en-tête et la chronologie */
function passe(r,M){const e=M[M.length-1],c=q("rrClub"),U=document.querySelectorAll("#rrC .rr-faits ul");if(!e)return;const[d,v]=e.equipes;
  if(c&&c.textContent==v)c.textContent=v+" · arrivé "+de(d)+" le "+fmtD(e.date);
  if(U.length)U[U.length-1].insertAdjacentHTML("beforeend",M.slice().reverse().map(e=>`<li class="rr-mvt"><span>${esc(fmtD(e.date))}</span><div>Échange officiel : ${esc(de(e.equipes[0])+" "+chez(e.equipes[1]))}.${okUrl(e.url)?` <small><a href="${esc(okUrl(e.url))}" target="_blank" rel="noopener">${esc(e.media)} ↗</a></small>`:""}</div></li>`).join(""))}
let RETOUR=null;
let JRN=null;function journal(r){const pose=()=>{const h=q("rrAv");if(!h||!JRN||window.radarCle!=r.id||h.dataset.fait)return;h.dataset.fait=1;const ici=new Set(items.map(a=>a.id)),
    avant=JRN.filter(e=>!e.retire&&!QZ.has(e.article)&&!ici.has(e.article)&&(e.joueurs||[]).some(j=>r.joueurs.includes(canon(j)))&&LV[e.degre]),mvts=avant.filter(e=>e.degre=="officiel"&&e.type=="transfert"&&(e.equipes||[]).length==2),L=avant.filter(e=>!mvts.includes(e)).reverse().slice(0,20);
    if(r.joueurs.length==1)passe(r,mvts);
    h.innerHTML=L.length?`<details class="rr-pli"><summary>Plus anciennement (${L.length})</summary><ul class="rr-anc">${L.map(e=>`<li><span>${esc(fmtD(e.date))}</span> ${esc(LV[e.degre].l)}${e.equipes.length?" · "+esc(e.equipes.map(shortT).join(" → ")):""}${e.insider?" · "+esc(e.insider):""}${e.resume?`<br><small>${esc(e.resume)}</small>`:""}${okUrl(e.url)?` · <a href="${esc(okUrl(e.url))}" target="_blank" rel="noopener">source ↗</a>`:""}</li>`).join("")}</ul></details>`:""};
  if(JRN)return pose();fetch("radar-journal.json",{cache:"no-cache"}).then(x=>x.ok?x.json():null).then(j=>{JRN=j&&j.rumeurs||[];pose()}).catch(()=>{})}
function fiche(id){const r=typeof id=="object"?id:DATA.find(x=>x.id==id)||build(items,999).find(x=>x.id==id);if(!r)return;ensureOv();const n=r.pistes.length;
  if(q("rrOv").hidden)RETOUR=document.activeElement;
  const bloc=p=>{const L=LV[p.degre];return`<div class="rr-box rr-d${L.n}"><p class="rr-ty">${esc(TY[p.type])}${p.vieux?` · piste ${p.vieux}`:""}</p><div class="rr-rt">${teamLine(p)}</div><div class="rr-rg">${gauge(p.degre,56)}<span class="rr-dl">${L.l}<i>${L.n}/4 · ${esc(L.d)}</i></span></div><p class="rr-t">${esc(p.texte)}</p>${p.vieux=="dépassée"?`<p class="fpn">Piste dépassée depuis : <button type="button" class="plien" data-rr-art="${esc(p.par)}">voir l'info qui l'a remplacée</button></p>`:""}
    <h3>${(k=>k>1?k+" insiders différents":k?"Un seul insider":"Source non précisée")(p.src.filter(x=>x.insider!="Source non précisée").length)}</h3><ul class="rr-srcs">${p.src.map(x=>`<li><button type="button" data-rr-art="${esc(x.aid)}"><b>${esc(x.insider)}</b> (${esc(x.media.replace(/^non précisé \((relayé par [^)]*)\)$/,"$1"))}) · publié le ${esc(fmtD(x.date))}${x.fait&&x.fait!=String(x.date).slice(0,10)?` · fait du ${esc(fmtD(x.fait))}`:""}${x.plus.length?` · repris dans ${x.plus.length} autre${x.plus.length>1?"s":""} article${x.plus.length>1?"s":""}`:""}<span>${esc(x.titre)}</span></button>${okUrl(x.lu.url)?`<a class="rr-lu" href="${esc(okUrl(x.lu.url))}" target="_blank" rel="noopener">${x.lu.via?`Repris par ${esc(x.lu.via)}`:`Lire chez ${esc(x.media)}`} ↗</a>`:""}</li>`).join("")}</ul></div>`};
  const vu=new Set(),ch=r.pistes.flatMap(p=>p.infos.map(e=>({d:e.d,degre:e.degre,note:e.note,par:e.par,vieux:p.vieux}))).sort((a,b)=>String(b.d).localeCompare(String(a.d))).filter(e=>{const k=e.d+"|"+e.note;return!vu.has(k)&&vu.add(k)});
  const fait=e=>`<li><span>${esc(fmtD(e.d))}</span><div>${esc(e.note)}${e.par&&e.degre!="officiel"&&!e.note.includes(nomF(e.par))?` <small>(${esc(e.par)})</small>`:""}${e.vieux?` <small class="rr-vx">Piste ${e.vieux}</small>`:""}</div></li>`;
  const chrono=`<section class="rr-faits"><h3>Chronologie</h3><ul>${ch.slice(0,3).map(fait).join("")}</ul>${ch.length>3?`<details><summary>Voir toute l'histoire (${ch.length})</summary><ul>${ch.slice(3).map(fait).join("")}</ul></details>`:""}</section>`;
  const R=reponse(r),club=equipeClub(r),mv=mvt(r).m;
  const situ=[R.pas==3?"Officiel":"Pas encore officiel",fraicheur(r).toLowerCase()].join(" · ");
  const rep=`<div class="rr-tetef">${r.joueurs.length?avatar(r.joueurs[0],club,72):ecu(club,72)}<div><h2 id="rrT" tabindex="-1">${esc(names(r))}</h2><small id="rrClub">${esc(club||"")}</small></div></div>${puces(r,mv)}<p class="rr-rep"><b>${esc(R.t)}</b><small>${esc(situ)}</small></p>${boutonSuivi(r.id)}`;
  const regle=n>1?`<p class="rr-rdmeta">Niveau du dossier : <b>${esc(r.degre)}</b>, le plus ferme des pistes mises à jour ces 7 derniers jours. Chaque piste garde son propre degré.</p>`:"";
  q("rrC").innerHTML=`<p class="rr-rdk">${r.joueurs.length?"Dossier Radar":"Dossier franchise"}</p>${rep}${depuisD(r)}${graphe(r)}${destinations(r)}${pourquoi(r)}
  ${operations().filter(o=>r.joueurs.some(j=>o.joueurs.has(j))).slice(0,1).map(opBloc).join("")}${chrono}
  <div id="rrAv"></div><details class="rr-pli"><summary>${n>1?n+" pistes et leurs sources":"Les sources"}</summary>${regle}${r.pistes.map(bloc).join("")}</details>
  ${r.joueurs.length?jChips(r.joueurs.slice(0,4)):""}${eqChips(r.pistes.flatMap(p=>p.equipes||[]))}<p><button type="button" class="shb" data-share="dossier" data-url="radar/${esc(r.id)}/" data-titre="${esc(names(r))} · Radar Pick & Scroll">↗ Partager ce dossier</button></p>${suiteD(r)}${r.joueurs.length?stZone("liste",{n:r.joueurs.slice(0,3),c:"interview|debat",max:1})+oaZone("radar",{n:r.joueurs[0]}):""}<p class="rr-foot">Rumeurs attribuées, pas des faits tant que l'équipe n'a rien annoncé. Degrés et résumés établis par Claude, une IA, à partir des sources citées. Le degré décrit la fermeté de la formulation, pas une probabilité : plusieurs reprises d'un même insider ne sont pas des confirmations.</p>`;
  q("rrOv").hidden=false;q("rrOv").scrollTop=0;document.body.style.overflow="hidden";q("rrT").focus({preventScroll:true});if(!(history.state&&history.state.rr))try{history.pushState({rr:1},"")}catch(e){}window.radarCle=r.id;dlSet();if(r.joueurs.length)journal(r)}
function hide(){const o=q("rrOv");if(o&&!o.hidden){const r=window.radarCle&&dossierDe(window.radarCle);if(r)vuSuivi(r);o.hidden=true;document.body.style.overflow="";dlSet();mesSuivis();
  if(RETOUR&&RETOUR.isConnected)RETOUR.focus({preventScroll:true})}}
document.addEventListener("click",e=>{const v=q("vRadar");
  if(e.target.closest("#rrX")){if(history.state&&history.state.rr)history.back();else hide();return}
  const su=e.target.closest("[data-rr-suivre]");if(su){const id=su.dataset.rrSuivre;basculerSuivi(id);
    document.querySelectorAll(`[data-rr-suivre="${CSS.escape(id)}"].rr-suivre`).forEach(b=>{const on=!!suivis()[id];b.setAttribute("aria-pressed",on);b.textContent=on?"★ Dossier suivi":"☆ Suivre ce dossier"});
    if(q("rrMain"))render();return}
  if(e.target.closest("[data-rr-tout]")){q("rrSuivis").dataset.tout="1";mesSuivis();return}
  const art=e.target.closest("[data-rr-art]");if(art){hide();openRd(art.dataset.rrArt);return}
  if(!v||v.hidden)return;
  const op=e.target.closest("#rrSuivis [data-rr-open]");if(op){fiche(op.dataset.rrOpen);return}
  const d=e.target.closest("[data-rr-d]");if(d){fd=fd==d.dataset.rrD?"all":d.dataset.rrD;radar();return}
  const vb=e.target.closest("[data-rr-vue]");if(vb){vue=vb.dataset.rrVue;fd="all";body();return}
  const pe=e.target.closest("[data-rr-per]");if(pe){per=+pe.dataset.rrPer;document.querySelectorAll("[data-rr-per]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.rrPer==per));radar();return}
  const pl=e.target.closest("[data-rr-plus]");if(pl){PLUS.add(pl.dataset.rrPlus);list();return}
  const s=e.target.closest("[data-rr-sel]");if(s){choisir(s.dataset.rrSel);return}
  const o=e.target.closest("[data-rr-open]");if(o){fiche(o.dataset.rrOpen)}});
/* ouvrir les pistes d'un joueur, depuis le cercle comme depuis son dossier ; filtres et période sont conservés */
document.addEventListener("click",e=>{const b=e.target.closest("[data-rr-focus]");if(!b)return;const id=b.dataset.rrFocus,depuis=focus;
  if(!id&&history.state&&history.state.rrf){history.back();return}
  focus=id;vue="radar";sel=id?"":depuis;fd="all";
  if(id)try{if(b.closest("#rrOv"))history.replaceState({rrf:1},"");else if(!depuis)history.pushState({rrf:1},"")}catch(x){}
  if(b.closest("#rrOv")){hide();if(!q("vRadar")||q("vRadar").hidden){go("radar");return}}
  body();const t=q("rrTit");if(t)t.scrollIntoView({block:"nearest"})});
document.addEventListener("change",e=>{if(e.target.id=="rrEq"){ft=e.target.value;PLUS.clear();if(focus){focus="";sel=null;body()}else render()}});
/* retour : ferme le dossier, revient au dossier après un article, puis du radar d'un joueur au marché */
addEventListener("popstate",e=>{const s=e.state||{},o=q("rrOv");
  if(o&&!o.hidden&&!s.rr){hide();if(s.rrf||!focus)return}
  if(s.rr&&(!o||o.hidden)&&window.radarCle&&$("rd").hidden){window.radarDossier(window.radarCle);return}
  if(focus&&!s.rrf&&!s.rr&&!s.rd){const a=focus;focus="";sel=a;const v=q("vRadar");if(v&&!v.hidden&&q("rrMain"))body()}});
document.addEventListener("keydown",e=>{if(e.key=="Escape")hide()});
let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(q("vRadar")&&!q("vRadar").hidden&&q("rrRad"))radar()},120)});
/* points d'entrée appelés par le site */
const empR=r=>r.degre+"|"+r.pistes.flatMap(p=>p.src.flatMap(s=>[s.aid,...s.plus])).sort().join();
window.radarInfo=id=>{const r=DATA.find(x=>x.id==id);return r?{sig:empR(r),arts:r.pistes.flatMap(p=>p.src.map(s=>s.aid))}:null};
window.radarRefresh=function(){DATA=build(typeof items!="undefined"?items:[],12);
  const V=typeof items!="undefined"?build(items,999).filter(vivant):[],parN={};for(const d of ORDER)parN[d]=unites(V.filter(r=>r.degre==d)).n;
  const b=q("rrBan");if(b){b.hidden=!V.length;if(V.length){const c=d=>parN[d],n=c("attendu")+c("officiel"),tot=unites(V).n;q("rrBanT").textContent=`${tot} dossier${tot>1?"s":""} suivi${tot>1?"s":""}`;q("rrJ").textContent=jours(2027,2,11);
    q("rrDg").innerHTML=ORDER.slice().reverse().map(d=>{const L=LV[d];return `<span class="rr2-c rr-d${L.n}"><i class="rr2-g" aria-hidden="true">${[1,2,3,4].map(k=>`<s${k<=L.n?' class="on"':""}></s>`).join("")}</i><b>${c(d)}</b><em>${L.l}</em></span>`}).join("");
    const tb=document.querySelector('.tab[data-go="radar"]');if(tb&&!tb.querySelector("em")){const em=document.createElement("em");tb.appendChild(em)}if(tb)tb.querySelector("em").textContent=n||""}}
  if(q("vRadar")&&!q("vRadar").hidden)window.radarPage()};
/* dossiers qui concernent ces joueurs ou ces équipes, le plus récent d'abord */
window.radarSuivis=function(P,T,tout){P=P.map(canon);const dits=new Set(),opDuClub=r=>operations().find(o=>r.joueurs.some(j=>o.joueurs.has(j))&&(r.club||r.origine)&&o.k.includes(r.club||r.origine));
  const S=tout===0?suivis():{};
  return(tout||tout===0?build(items,999):DATA).filter(r=>tout||!["ko"].includes(statutD(r)[1])||S[r.id]).filter(r=>(S[r.id]||r.joueurs.some(j=>P.includes(canon(j)))||[r.origine,...r.visees].some(t=>T.includes(t)))).sort((a,b)=>!!S[b.id]-!!S[a.id]).map(r=>{const o=opDuClub(r);if(o){if(dits.has(o.id))return null;dits.add(o.id)}
    return{id:r.id,nom:o?"Échange "+nomOp(o)+" : "+[...o.joueurs].map(nomF).join(", "):names(r),st:statutD(r)[0],degre:LV[r.degre].l,quand:fraicheur(r),neuf:S[r.id]?empR(r)!=S[r.id].sig:PG.etat("r:"+r.id,empR(r))=="maj",suivi:!!S[r.id]}}).filter(Boolean)};
/* Le statut d'un article mercato, le même dans toutes les rubriques : rumeur, accord rapporté, officiel, devenue officielle ou dépassée.
   Les deux derniers renvoient vers l'article qui a fait évoluer l'info. L'archive reste, elle est seulement datée. */
let STN=null,STV=0,STM={};
window.radarStatut=function(id){if(typeof items=="undefined")return null;
  if(STN!==items||STV!==NOMS_V){STN=items;STV=NOMS_V;STM={};const v={};build(items,999).forEach(r=>r.pistes.forEach(p=>{const off=p.arts.filter(x=>x[1]=="officiel")[0];
      p.arts.forEach(([a,dg])=>(v[a]=v[a]||[]).push(dg=="officiel"?{k:"officiel"}:off&&off[0]!=a?{k:"devenue",par:off[0]}:p.vieux=="dépassée"&&p.par!=a?{k:"depassee",par:p.par}:{k:p.accord&&dg=="attendu"?"accord":"rumeur"}))}));
    for(const a in v){const L=v[a],K=L.map(x=>x.k),fin=L.find(x=>x.par);
      STM[a]=K.every(k=>k=="officiel")?{k:"officiel"}:K.every(k=>k=="depassee")?fin:K.every(k=>k=="depassee"||k=="devenue")?L.find(x=>x.k=="devenue"):{k:K.includes("accord")?"accord":"rumeur"}}}
  return STM[id]||null};
window.radarDepasse=id=>{const x=radarStatut(id);return x&&x.par||""};
/* accord rapporté par la presse, pas encore annoncé par les équipes */
window.radarAccord=o=>[].concat(o.rumeur||[]).some(r=>r&&r.degre=="attendu"&&conclut(r,o));
window.radarPage=function(){shell();body()};
/* My Catch Up : ce qui a réellement changé dans un dossier après la nuit « depuis » (jamais une vieille rumeur redonnée comme neuve) */
window.radarEvolution=function(depuis){const g={};
  for(const a of items)for(const r of [].concat(a.rumeur||[])){if(!r||!LV[r.degre]||r.type&&!TY[r.type])continue;for(const j of r.joueurs||[]){(g[slugD(j)]=g[slugD(j)]||{j,L:[]}).L.push({a,r,q:String(a.date)+String(a.ajouteLe||"")})}}
  const out=[],faux=r=>r.statut=="contredite"||r.statut=="abandonnee",vis=r=>arrivee(r.type)?r.equipes||[]:(r.equipes||[]).slice(1);
  for(const {j,L} of Object.values(g)){L.sort((x,y)=>x.q.localeCompare(y.q));const neuf=L.filter(p=>String(p.a.date).slice(0,10)>depuis),av=L.filter(p=>!neuf.includes(p)),d=neuf[neuf.length-1];if(!d||etatDe(d.r,d.a,j)=="ancienne")continue;
    const e={joueur:j,club:(d.r.equipes||[])[0]||"",aid:d.a.id,media:d.r.media||d.a.source||""},met=(p,type,txt,x)=>out.push(Object.assign(e,{p,type,txt,aid:(x||d).a.id,media:(x||d).r.media||(x||d).a.source||""}));
    const off=neuf.find(p=>p.r.degre=="officiel"),der=av[av.length-1],dit=p=>LV[p.r.degre].l.toLowerCase();
    if(faux(d.r)){if(!der||!faux(der.r))met(18,d.r.statut=="contredite"?"Démenti":"Abandonné","La piste n’est plus d’actualité")}
    else if(off&&!av.some(p=>p.r.degre=="officiel"))met(25,"Officiel",der?"Passe de « "+dit(der)+" » à « officiel »":"Annoncé par l’équipe",off);
    else if(!der)met(6+LV[d.r.degre].n*2,"Nouveau dossier",LV[d.r.degre].l+(vis(d.r).length?" · "+vis(d.r).map(shortT).join(", "):""));
    else{const su=new Set(av.flatMap(p=>p.r.equipes||[])),x=neuf.map(p=>({p,t:vis(p.r).filter(t=>!su.has(t))})).filter(y=>y.t.length).pop(),mx=Math.max(...av.map(p=>LV[p.r.degre].n)),h=neuf.find(p=>LV[p.r.degre].n>mx);
      if(h)met(14,"Se précise","Passe de « "+dit(der)+" » à « "+dit(h)+" »",h);
      else if(x)met(12,"Nouvelle équipe",x.t.map(shortT).join(", ")+(x.t.length>1?" entrent":" entre")+" dans le dossier",x.p);
      else if(LV[d.r.degre].n<LV[der.r.degre].n)met(8,"Recule","Passe de « "+dit(der)+" » à « "+dit(d)+" »")}}
  /* un échange à plusieurs joueurs ne fait qu'une entrée */
  const vues=new Map();
  return out.sort((x,y)=>y.p-x.p||x.joueur.localeCompare(y.joueur)).filter(e=>{const o=operations().find(o=>o.joueurs.has(e.joueur)&&o.arts.some(a=>a.id==e.aid));if(!o)return true;
    const k=o.id+"|"+e.type,d=vues.get(k);if(d){d.avec.push(nomF(e.joueur));return false}e.avec=[];vues.set(k,e);return true}).map(e=>{if(e.avec&&e.avec.length)e.txt+=" · même échange : "+e.avec.join(", ");return e})};
/* lien partagé : le dossier s'ouvre même s'il n'est plus parmi les 12 suivis */
window.radarDossier=function(id){const r=DATA.find(x=>x.id==id)||build(items,999).find(x=>x.id==id);if(!r)return false;fiche(r);return true};
if(typeof items!="undefined"&&items.length)window.radarRefresh();
})();
