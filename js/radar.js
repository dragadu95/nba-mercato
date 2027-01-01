/* Pick & Scroll · Radar des rumeurs */
/* Radar des rumeurs : écran et données (voir design/2026-12-12/handoff-radar.md) */
/* Radar des rumeurs (variante C de la maquette 2026-12-12). Utilise les données du site : items (data.json),
   COL, AB, esc, shortT, ecu. Chaque brève de rumeur porte un champ rumeur = {degre, insider, media, equipes, joueurs, dossier}. */
(function(){
const q=id=>document.getElementById(id);
const LV={"pourrait":{n:1,l:"Pourrait",d:"Hypothèse"},"intéressé":{n:2,l:"Intéressé",d:"Intérêt rapporté"},"attendu":{n:3,l:"Attendu",d:"Présenté comme probable par un insider"},"officiel":{n:4,l:"Officiel",d:"Annoncé par l'équipe"}};
const ORDER=["pourrait","intéressé","attendu","officiel"];
const BAND={"pourrait":[40,50,45],"intéressé":[26,40,33],"attendu":[9.5,26,18.5],"officiel":[0,9.5,0]};
let DATA=[],fd="all",ft="all",sel=null,sort="deg",open=false;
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
        degre:r.degre,texte:resumeDe(d,G.joueur,d.t),histo:h.length>1?h:[],etapes:h,src,insider:src[0].insider,media:src[0].media,maj:String(d.a.ajouteLe||d.a.date)}});
    /* une piste devient « dépassée » quand un accord ou une annonce plus récents ont conclu autre chose pour ce joueur ; elle reste dans la chronologie */
    {const c=pistes.filter(p=>p.conclu&&!p.vieux).sort((x,y)=>y.maj.localeCompare(x.maj))[0];
      if(c)pistes.forEach(p=>{if(p!=c&&!p.vieux&&p.maj.slice(0,10)<=c.maj.slice(0,10)&&ferme(c.type,p.type)&&!(p.degre=="officiel"&&c.degre!="officiel")){p.vieux="dépassée";p.par=c.aid}})}
    /* niveau d'un dossier : le degré le plus ferme parmi les pistes actives, c'est-à-dire mises à jour dans les 7 jours précédant sa dernière information */
    const jr=p=>Date.parse(p.maj.slice(0,10)),fin=Math.max(...pistes.map(jr)),actif=p=>!p.vieux&&fin-jr(p)<=7*864e5;
    pistes.sort((x,y)=>actif(y)-actif(x)||(actif(x)?LV[y.degre].n-LV[x.degre].n:0)||y.maj.localeCompare(x.maj));
    const m=pistes[0],vieux=m.vieux,visees=[...new Set(pistes.flatMap(p=>p.visees))];
    return{id,vieux,accord:m.accord,joueurs:G.joueur?[G.joueur]:[],pistes,type:m.type,origine:m.origine||m.club,visees:visees.filter(t=>t!=(m.origine||"")),insider:m.insider,media:m.media,degre:m.degre,texte:m.texte,histo:m.histo,maj:pistes.map(p=>p.maj).sort().pop()}});
  L.sort((x,y)=>y.maj.localeCompare(x.maj));const K=L.slice(0,max||12);angles(K);return K}
function angles(L){const W=358,pts=[],cand=[];for(let a=70;a<=290;a+=5)cand.push(a);
  const xy=(dg,an)=>{const r=BAND[dg][2]/100*W,t=an*Math.PI/180;return [W/2+r*Math.sin(t),W/2-r*Math.cos(t)]};
  const et=r=>[...new Set([r.degre,...r.histo.map(h=>h.degre)])];
  [...L].sort((a,b)=>et(b).length-et(a).length).forEach(r=>{let best=cand[0],bs=-1;
    for(const a of cand){let m=1e9;for(const d of et(r)){const p=xy(d,a);for(const o of pts)m=Math.min(m,Math.hypot(p[0]-o[0],p[1]-o[1]))}if(m>bs){bs=m;best=a}}
    r.ang=best;et(r).forEach(d=>pts.push(xy(d,best)))})}
const parse=s=>new Date(s.length==10?s+"T12:00:00+01:00":(/(Z|[+-]\d\d:\d\d)$/.test(s)?s:s+"+01:00"));
const rel=s=>{const m=Math.round((Date.now()-parse(s).getTime())/60000);if(m<1)return"à l'instant";if(m<60)return`il y a ${m} min`;const h=Math.round(m/60);if(h<24)return`il y a ${h} h`;return`il y a ${Math.round(h/24)} j`};
const fmtD=d=>new Date(d+"T12:00:00+01:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short",timeZone:"Europe/Paris"}).replace(J1,"1er ").replace(".","");
const jours=(y,mo,d)=>{const t=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"}).split("-").map(Number);return Math.round((Date.UTC(y,mo-1,d)-Date.UTC(t[0],t[1]-1,t[2]))/864e5)};
const names=r=>r.joueurs.length?r.joueurs.join(" · "):shortT(r.origine)+" : joueur non cité";
const lastN=r=>{if(!r.joueurs.length)return shortT(r.origine);const n=(r.joueurs[0]||"").replace(/\s+(Jr\.|Sr\.|II|III|IV)$/,"").split(" ");return n[n.length-1]+(r.joueurs.length>1?" +"+(r.joueurs.length-1):"")};
function gauge(deg,w){const n=LV[deg].n,H=[9,14,19,25],s=w||46,k=s/46;let o=`<svg class="rr-gauge rr-d${n}" width="${s}" height="${Math.round(27*k)}" viewBox="0 0 46 27" aria-hidden="true">`;
  for(let i=0;i<4;i++)o+=`<rect x="${1+i*11.5}" y="${26-H[i]}" width="8.5" height="${H[i]-0.5}" rx="2.2" ${i<n?'fill="var(--dg)" stroke="var(--dg)"':'fill="none" stroke="var(--mut)" stroke-dasharray="2.5 2"'}/>`;return o+"</svg>"}
function teamLine(r){const tt=t=>`<span class="rr-tt">${ecu(t,24)}${esc(shortT(t))}</span>`;
  if(r.type=="prolongation"||r.type=="interet")return tt(r.club||r.origine)+`<span class="rr-nov">${r.type=="prolongation"?"prolongation":"sur le marché"}</span>`;
  if(r.type=="autre"&&!r.visees.length)return tt(r.club||r.origine)+`<span class="rr-nov">à préciser</span>`;
  if(arrivee(r.type))return`<span class="rr-ar" aria-hidden="true">→</span>`+r.visees.map(tt).join("");
  return tt(r.club||r.origine)+(r.visees.length?`<span class="rr-ar" aria-label="vers">→</span>`+r.visees.map(tt).join(""):`<span class="rr-ar" aria-hidden="true">→</span><span class="rr-nov">destination non citée</span>`)}
const piste=p=>`<li class="rr-pi rr-d${LV[p.degre].n}"><span class="rr-ty">${esc(TY[p.type])}</span><span class="rr-rt">${teamLine(p)}</span><span class="rr-st">${esc(p.vieux?"piste "+p.vieux:p.degre)}</span></li>`;
function histo(r){if(r.histo.length<2)return"";return `<span class="rr-rh"><span>Évolution :</span>`+r.histo.map((s,i)=>`<span class="rr-sg">${i?'<span aria-hidden="true">→ </span>':""}<span class="rr-st rr-d${LV[s.degre].n}">${esc(fmtD(s.d))} · ${esc(s.degre)}</span></span>`).join("")+`</span>`}
/* fraîcheur : âge de la dernière information du dossier ; ce n'est ni un degré ni une probabilité */
const age=r=>Math.max(0,-jours(...String(r.maj).slice(0,10).split("-").map(Number)));
const fraicheur=r=>{const n=age(r);return n>7?"Sans nouvelle depuis "+n+" jours":"Dernière info "+(n==0?"aujourd’hui":n==1?"hier":"il y a "+n+" jours")};
/* où en est le dossier : lu dans son statut écrit, son degré et son âge ; aucune probabilité */
const statutD=r=>r.vieux=="contredite"?["Démenti","ko"]:r.vieux=="abandonnée"?["Abandonné","ko"]:r.degre=="officiel"?age(r)>7?["Terminé","ok"]:["Confirmé","ok"]:r.vieux?["Obsolète","ko"]:r.accord?["Accord rapporté","ok"]:age(r)>7?["Sans nouvelle","att"]:["Actif","act"];
const ACC='<p class="rdst"><b>Accord rapporté, pas encore officiel</b> : la presse annonce un accord, aucune des équipes ne l\'a encore confirmé.</p>';
const puceD=r=>{const[t,c]=statutD(r);return`<span class="rr-sd ${c}">${t}</span>`};
/* ce qui est arrivé depuis la dernière consultation de ce dossier */
function depuisD(r){const x=PG.historique()["r:"+r.id];if(!x||!x.t)return"";const q=parisOf(new Date(x.t).toISOString()),N=[...new Set(r.pistes.flatMap(p=>p.src.flatMap(s=>[s.aid,...s.plus])))].map(i=>items.find(o=>o.id==i)).filter(o=>o&&String(o.ajouteLe||o.date)>q);
  return`<p class="rr-dep"><b>Depuis ta dernière consultation, le ${esc(fmtD(q.slice(0,10)))} :</b> ${N.length?N.length+(N.length>1?" nouveaux articles":" nouvel article"):"rien de nouveau"}.</p>`}
/* ce que la dernière information laisse attendre : la partie « La suite » de l'article, seulement si elle nomme le joueur */
function suiteD(r){const o=items.find(x=>x.id==r.pistes[0].src[0].aid),t=o&&o.fiche&&o.fiche.suite;if(!t||!r.joueurs.length||!t.includes(nomF(r.joueurs[0]))||szProt(o.date)&&(szSens(o)||szCorps(o)))return"";
  return`<div class="rr-box"><h3>Ce qui peut suivre</h3><p class="rr-t">${esc(t)}</p><p class="rr-foot">D'après ${esc(o.source||"l'article cité")}.</p></div>`}
function card(r){const L=LV[r.degre],n=r.pistes.length,plus=n>1?r.pistes.slice(0,4):[];
  return `<article class="rr-rc rr-d${L.n}"><button class="rr-rcb" type="button" data-rr-open="${esc(r.id)}" aria-label="Ouvrir le dossier : ${esc(names(r))}, ${n} piste${n>1?"s":""}, ${L.l}, ${L.n} sur 4"><span class="rr-ty">${esc(TY[r.type])}${n>1?` · ${n} pistes`:""}${r.vieux?` · piste ${r.vieux}`:""}</span><span class="rr-rn">${esc(names(r))}</span>${puceD(r)}${PG.etat("r:"+r.id,empR(r))=="fini"?'<b class="pg">✓ Consulté</b>':PG.etiquette("r:"+r.id,empR(r))}${repereSuivi([r.origine,...r.visees],r.joueurs)}${n>1?"":`<span class="rr-rt">${teamLine(r.pistes[0])}</span>`}<span class="rr-rx">${esc(r.texte)}</span><span class="rr-fr${age(r)>7?" vx":""}">${fraicheur(r)}</span><span class="rr-rg">${gauge(r.degre)}<span class="rr-dl">${L.l}<i>${n>1?"niveau du dossier · ":""}${L.n}/4</i></span></span>${plus.length?`<ul class="rr-pis">${plus.map(piste).join("")}${n>4?`<li class="rr-pi">+ ${n-4} autre${n>5?"s":""}</li>`:""}</ul>`:""}${histo(r)}<span class="rr-rm"><span><b>${esc(r.insider)}</b> · ${esc(r.media)}</span><span>${esc(rel(r.maj))}</span></span></button></article>`}
/* Opérations à plusieurs joueurs : un même article rapporte des départs croisés entre les deux mêmes franchises, à un degré ferme.
   Des pistes ou des cibles alternatives ne sont jamais réunies, et aucun joueur ni choix de draft n'est ajouté à ce que l'article rapporte. */
const CHOIX=/\b(?:(?:un|deux|trois|des) )?(?:premiers?|seconds?|deuxièmes?) tours?(?: de (?:la )?draft)? (?:de )?20\d\d(?: non protégés?| protégés?)?/gi;
let OPL=null,OPC=[];
function operations(){if(OPL===items)return OPC;const G=[],q=a=>String(a.date)+String(a.ajouteLe||"");
  for(const a of [...items].sort((x,y)=>q(x).localeCompare(q(y)))){const par={};
    for(const r of [].concat(a.rumeur||[])){if(!r||!LV[r.degre]||r.type&&r.type!="transfert"||(r.equipes||[]).length!=2||!(r.joueurs||[]).length)continue;(par[[...r.equipes].sort().join("|")]=par[[...r.equipes].sort().join("|")]||[]).push(r)}
    for(const [k,R] of Object.entries(par)){const J=R.flatMap(r=>r.joueurs),faux=R.some(r=>r.statut=="abandonnee"||r.statut=="contredite");let o=G.find(o=>o.k==k&&J.some(j=>o.joueurs.has(j)));
      if(faux){if(o){o.abandon=true;o.arts.push(a)}continue}
      const ferme_=R.filter(r=>r.degre=="attendu"||r.degre=="officiel");if(!ferme_.length)continue;
      if(!o){if(new Set(ferme_.map(r=>r.equipes[1])).size<2)continue;o={k,id:k+"|"+a.id,joueurs:new Set(),vers:{},choix:{},arts:[],officiels:new Set(),abandon:false};G.push(o)}
      for(const r of ferme_){const d=r.equipes[1];for(const j of r.joueurs){for(const t in o.vers)if(t!=d)o.vers[t].delete(j);(o.vers[d]=o.vers[d]||new Set()).add(j);o.joueurs.add(j);if(r.degre=="officiel")o.officiels.add(j)}
        for(const c of String(r.resume||"").match(CHOIX)||[])(o.choix[d]=o.choix[d]||new Set()).add(c.toLowerCase())}
      o.arts.push(a);o.abandon=false}}
  OPL=items;return OPC=G.reverse()}
/* confirmée seulement quand chaque joueur de l'opération a son annonce officielle */
const statutOp=o=>o.abandon?["Abandonnée","ko"]:[...o.joueurs].every(j=>o.officiels.has(j))?["Confirmée","ok"]:["Rapportée, pas officielle","att"];
const nomOp=o=>o.k.split("|").map(shortT).join(" – ");
function opBloc(o){const[t,c]=statutOp(o),vu=new Set(),A=o.arts.filter(a=>!vu.has(a.id)&&vu.add(a.id)).reverse();
  return`<div class="rr-box rr-op"><p class="rr-ty">Échange ${esc(nomOp(o))} · ${o.joueurs.size} joueurs</p><p><span class="rr-sd ${c}">${t}</span></p>${Object.entries(o.vers).map(([e,J])=>`<div class="rr-opv"><p>${ecu(e,28)}<b>Vers les ${esc(shortT(e))}</b></p><ul>${[...J].map(j=>`<li><button type="button" data-rr-open="${esc(slugD(j))}">${esc(j)}</button></li>`).join("")}${[...o.choix[e]||[]].map(x=>`<li class="rr-opc">Choix de draft cité : ${esc(x)}</li>`).join("")}</ul></div>`).join("")}
  <ul class="rr-oph">${A.slice(0,4).map(a=>`<li><button type="button" data-rr-art="${esc(a.id)}">${esc(fmtD(String(a.date).slice(0,10)))} · ${esc(a.source||"Source citée")} ›</button></li>`).join("")}</ul></div>`}
window.radarOperations=()=>operations().map(o=>({nom:nomOp(o),statut:statutOp(o)[0],joueurs:[...o.joueurs],choix:Object.values(o.choix).flatMap(x=>[...x])}));
const match=r=>(fd=="all"||r.degre==fd)&&(ft=="all"||r.origine==ft||r.pistes.some(p=>p.club==ft||p.visees.includes(ft)));
function teamsList(){const m={};DATA.forEach(r=>[...new Set([r.origine,...r.visees])].forEach(t=>{if(t)m[t]=(m[t]||0)+1}));return Object.keys(m).sort((a,b)=>m[b]-m[a]||a.localeCompare(b)).map(t=>[t,m[t]])}
/* --- écran --- */
function shell(){q("vRadar").innerHTML=`<section class="rr-hero"><div class="rr-wrap"><h1>Radar des <span>rumeurs</span></h1><p class="rr-sub">Qui pourrait bouger avant la date limite, et avec quel degré de certitude.</p>
  <div class="rr-cd"><div class="rr-cdb" id="rrA"></div><div class="rr-cdb rr-s" id="rrB"></div></div>
  <p class="rr-truth"><b>Des rumeurs, pas des faits</b>, tant que l'équipe n'a rien annoncé. Chacune est attribuée à l'insider qui l'a rapportée, ou marquée « source non précisée » quand la page lue ne le dit pas. Le degré (pourrait, intéressé, attendu, officiel) est attribué par Claude, une IA, d'après la formulation de la source ; les textes sont rédigés par Claude à partir des sources citées.</p></div></section>
  <div class="rr-wrap" id="rrMain"></div>`;
  const a=jours(2027,2,11),b=jours(2026,12,15);
  q("rrA").innerHTML=a>0?`<b>${a}<small>jours</small></b><span>avant la date limite des échanges, le 11 février 2027</span>`:`<b>0<small>jour</small></b><span>La date limite des échanges (11 février 2027) est passée.</span>`;
  q("rrB").innerHTML=b>0?`<b>${b}<small>jours</small></b><span>avant le 15 décembre : joueurs signés l'été dernier échangeables dès cette date</span>`:`<b>Ouvert</b><span>Les joueurs signés l'été dernier sont échangeables depuis le 15 décembre</span>`}
function body(){const M=q("rrMain");if(!DATA.length){M.innerHTML=`<p class="rr-empty"><b>Pas de rumeur classée pour le moment.</b>Le radar se remplit dès que les rumeurs mercato reçoivent leur degré de certitude.</p>`;return}
  const mv=DATA.filter(r=>r.histo.length>1),ops=operations().slice(0,3);
  M.innerHTML=(ops.length?`<h2 class="rr-legt">Opérations à plusieurs joueurs</h2>${ops.map(opBloc).join("")}`:"")+(mv.length?`<h2 class="rr-legt">Ce qui a bougé</h2><div class="rr-mv">${mv.map(r=>{const p=r.histo[r.histo.length-2],c=LV[r.degre];return `<button class="rr-mvc rr-d${c.n}" type="button" data-rr-open="${esc(r.id)}" aria-label="Ouvrir : ${esc(names(r))}, de ${esc(p.degre)} à ${esc(r.degre)}"><b>${esc(names(r))}</b><span class="rr-mm"><span class="rr-st rr-d${LV[p.degre].n}">${esc(p.degre)}</span><span aria-hidden="true">→</span><span class="rr-st rr-d${c.n}">${esc(r.degre)}</span></span><small>${esc(r.insider)} · ${esc(rel(r.maj))}</small></button>`}).join("")}</div>`:"")+
  `<div class="rr-filt"><div class="rr-seg" id="rrFd" role="group" aria-label="Filtrer par degré"></div><div class="rr-rowx" id="rrFt" role="group" aria-label="Filtrer par équipe" style="margin-top:8px"></div></div>
  <h2 class="rr-legt">Le radar</h2><p class="rr-hint">Plus un joueur est près du centre, plus l'info est ferme. Les flèches montrent le chemin parcouru.</p>
  <div class="rr-radc" id="rrRad" role="group" aria-label="Radar : chaque rond est un dossier, placé selon son niveau"></div><div class="rr-prev" id="rrPrev" aria-live="polite"></div>
  <h2 class="rr-legt">Le détail</h2><div class="rr-tg" role="group" aria-label="Trier la liste"><button type="button" data-rr-sort="deg" aria-pressed="${sort=="deg"}">Par degré</button><button type="button" data-rr-sort="rec" aria-pressed="${sort=="rec"}">Plus récentes</button></div>
  <div class="rr-cards" id="rrCards"></div><p class="rr-foot">Le radar ne montre ni cote ni pari. Un degré peut monter ou baisser : la carte garde alors son historique.</p>`;
  if(!sel||!DATA.some(r=>r.id==sel))sel=DATA[0].id;render()}
function filters(){q("rrFd").innerHTML=`<button class="rr-sg4" type="button" data-rr-d="all" aria-pressed="${fd=="all"}"><b>${DATA.length}</b>Tout</button>`+ORDER.slice().reverse().map(d=>{const n=DATA.filter(r=>r.degre==d).length;return `<button class="rr-sg4 rr-d${LV[d].n}" type="button" data-rr-d="${d}" aria-pressed="${fd==d}">${gauge(d,32)}<b>${n}</b>${LV[d].l}</button>`}).join("");
  q("rrFt").innerHTML=`<button class="rr-chip" type="button" data-rr-t="all" aria-pressed="${ft=="all"}">Toutes les équipes</button>`+teamsList().map(([t,n])=>`<button class="rr-chip rr-tm" type="button" data-rr-t="${esc(t)}" aria-pressed="${ft==t}">${ecu(t,26)}${esc(shortT(t))}<span class="rr-cn">${n}</span></button>`).join("")}
const posC=(deg,ang)=>{const r=BAND[deg][2],a=ang*Math.PI/180;return [50+r*Math.sin(a),50-r*Math.cos(a)]};
function radar(){const el=q("rrRad");if(!el)return;const W=el.clientWidth||358,H=W;
  const col={"pourrait":"var(--g1)","intéressé":"var(--g2)","attendu":"var(--g3)","officiel":"var(--g4)"};
  let h=`<svg class="rr-bg" viewBox="0 0 100 100" aria-hidden="true"><defs><marker id="rrar" viewBox="0 0 6 6" refX="4.6" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 6 3 0 6z" fill="var(--ink)"/></marker></defs>`;
  [["pourrait",50,12],["intéressé",40,16],["attendu",26,20],["officiel",9.5,30]].forEach(([d,r,o])=>{h+=`<circle cx="50" cy="50" r="${r}" fill="color-mix(in srgb,${col[d]} ${o}%,var(--bg))" stroke="${col[d]}" stroke-width=".45"/>`});
  DATA.forEach(r=>{if(r.histo.length<2)return;const pts=r.histo.map(s=>posC(s.degre,r.ang));h+=`<path d="M${pts.map(p=>p[0].toFixed(2)+" "+p[1].toFixed(2)).join(" L")}" fill="none" stroke="var(--ink)" stroke-width=".55" stroke-dasharray="1.2 1.2" opacity="${match(r)?.8:.15}" marker-end="url(#rrar)"/>`});
  h+="</svg>";
  ORDER.slice(0,3).forEach(d=>{h+=`<button class="rr-bn rr-d${LV[d].n}" type="button" data-rr-d="${d}" style="top:${50-(BAND[d][1]-2)}%" aria-label="Filtrer : ${LV[d].l}">${LV[d].l}</button>`});
  const dots=[];
  DATA.forEach(r=>{r.histo.slice(0,-1).forEach(s=>{if(s.degre==r.degre)return;const [x,y]=posC(s.degre,r.ang);h+=`<span class="rr-gh rr-d${LV[s.degre].n}" style="left:${x}%;top:${y}%;opacity:${match(r)?1:.2}"></span>`});
    const [x,y]=posC(r.degre,r.ang);dots.push({r,x:x/100*W,y:y/100*H});
    h+=`<button class="rr-dot rr-d${LV[r.degre].n}${match(r)?"":" rr-off"}${r.degre=="officiel"?" rr-pulse":""}" type="button" data-rr-sel="${esc(r.id)}" aria-pressed="${r.id==sel}" aria-label="${esc(names(r))}, ${LV[r.degre].l}, ${LV[r.degre].n} sur 4" style="left:${x}%;top:${y}%"><span>${ecu(r.origine,24)}</span></button>`});
  const boxes=[],circ=dots.map(d=>[d.x,d.y,25]);
  ORDER.slice(0,3).forEach(d=>{const w=LV[d].l.length*7+22,y=(50-(BAND[d][1]-2))/100*H;boxes.push([W/2-w/2,y-12,w,24])});
  const ov=(a,b)=>!(a[0]+a[2]<b[0]||b[0]+b[2]<a[0]||a[1]+a[3]<b[1]||b[1]+b[3]<a[1]);
  dots.slice().sort((a,b)=>a.r.degre=="officiel"?-1:0).forEach(d=>{const t=lastN(d.r),w=t.length*7.4+18,hh=22;
    const c=[[d.x,d.y+32],[d.x,d.y-32],[d.x+27+w/2,d.y],[d.x-27-w/2,d.y],[d.x+w/2+8,d.y+30],[d.x-w/2-8,d.y+30],[d.x+w/2+8,d.y-30],[d.x-w/2-8,d.y-30]];let best=null,bs=1e9;
    c.forEach(([cx,cy])=>{const b=[cx-w/2,cy-hh/2,w,hh];let s=0;if(b[0]<-6||b[0]+w>W+6||b[1]<0||b[1]+hh>H)s+=100;
      boxes.forEach(o=>{if(ov(b,o))s+=10});circ.forEach(([x,y,r],i)=>{if(i!=dots.indexOf(d)&&!(b[0]+w<x-r||x+r<b[0]||b[1]+hh<y-r||y+r<b[1]))s+=10});if(s<bs){bs=s;best=[cx,cy,b]}});
    boxes.push(best[2]);h+=`<span class="rr-lb${match(d.r)?"":" rr-off"}" style="left:${best[0]}px;top:${best[1]}px">${esc(t)}</span>`});
  el.innerHTML=h;const r=DATA.find(x=>x.id==sel);q("rrPrev").innerHTML=r&&match(r)?card(r):`<p class="rr-empty">Touche un rond pour voir son dossier.</p>`}
function list(){const L=DATA.filter(match),C=q("rrCards");
  if(!L.length){C.innerHTML=`<p class="rr-empty"><b>Aucun dossier pour ce filtre.</b>Essaie un autre degré ou une autre équipe.</p>`;return}
  C.innerHTML=sort=="rec"?L.map(card).join(""):ORDER.slice().reverse().map(d=>{const G=L.filter(r=>r.degre==d);return G.length?`<h3 class="rr-gh3 rr-d${LV[d].n}">${gauge(d,34)}${LV[d].l}<i>${LV[d].d} · ${G.length}</i></h3>`+G.map(card).join(""):""}).join("")}
function render(){filters();list();radar()}
/* --- fiche de la brève (avec encadré rumeur) --- */
function ensureOv(){if(q("rrOv"))return;const d=document.createElement("div");d.id="rrOv";d.className="rr-rd";d.hidden=true;d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-labelledby","rrT");
  d.innerHTML=`<div class="rr-rdbar"><button id="rrX" type="button">← Retour au radar</button></div><article class="rr-rdbody" id="rrC"></article>`;document.body.appendChild(d)}
function fiche(id){const r=typeof id=="object"?id:DATA.find(x=>x.id==id)||build(items,999).find(x=>x.id==id);if(!r)return;ensureOv();const n=r.pistes.length;
  const bloc=p=>{const L=LV[p.degre];return`<div class="rr-box rr-d${L.n}"><p class="rr-ty">${esc(TY[p.type])}${p.vieux?` · piste ${p.vieux}`:""}</p><div class="rr-rt">${teamLine(p)}</div><div class="rr-rg">${gauge(p.degre,56)}<span class="rr-dl">${L.l}<i>${L.n}/4 · ${esc(L.d)}</i></span></div><p class="rr-t">${esc(p.texte)}</p>${p.vieux=="dépassée"?`<p class="fpn">Piste dépassée depuis : <button type="button" class="plien" data-rr-art="${esc(p.par)}">voir l'info qui l'a remplacée</button></p>`:""}
    <h3>${(k=>k>1?k+" insiders différents":k?"Un seul insider":"Source non précisée")(p.src.filter(x=>x.insider!="Source non précisée").length)}</h3><ul class="rr-srcs">${p.src.map(x=>`<li><button type="button" data-rr-art="${esc(x.aid)}"><b>${esc(x.insider)}</b> (${esc(x.media.replace(/^non précisé \((relayé par [^)]*)\)$/,"$1"))}) · publié le ${esc(fmtD(x.date))}${x.fait&&x.fait!=String(x.date).slice(0,10)?` · fait du ${esc(fmtD(x.fait))}`:""}${x.plus.length?` · repris dans ${x.plus.length} autre${x.plus.length>1?"s":""} article${x.plus.length>1?"s":""}`:""}<span>${esc(x.titre)}</span></button>${okUrl(x.lu.url)?`<a class="rr-lu" href="${esc(okUrl(x.lu.url))}" target="_blank" rel="noopener">${x.lu.via?`Repris par ${esc(x.lu.via)}`:`Lire chez ${esc(x.media)}`} ↗</a>`:""}</li>`).join("")}</ul></div>`};
  const vu=new Set(),ch=r.pistes.flatMap(p=>p.etapes.map(e=>({d:e.d,degre:e.degre,note:e.note,type:p.type,par:e.par,media:e.media,vieux:p.vieux}))).sort((a,b)=>String(b.d).localeCompare(String(a.d))).filter(e=>{const k=e.d+"|"+e.note;return!vu.has(k)&&vu.add(k)});
  const chrono=ch.length>1?`<div class="rr-box"><h3>Chronologie du dossier</h3><ul class="rr-tl">${ch.map(e=>`<li class="rr-d${LV[e.degre].n}"><span class="rr-st">${esc(fmtD(e.d))} · <b>${esc(e.degre)}</b></span><span>${esc(e.note)}</span>${e.par||e.vieux?`<small>${e.vieux?`<b>Piste ${e.vieux}</b>${e.par?" · ":""}`:""}${e.par?`Rapporté par ${esc(e.par)}${e.media?` (${esc(e.media)})`:""}`:""}</small>`:""}</li>`).join("")}</ul></div>`:"";
  const regle=n>1?`<p class="rr-rdmeta">Niveau du dossier : <b>${esc(r.degre)}</b>, le plus ferme des pistes mises à jour ces 7 derniers jours. Chaque piste garde son propre degré.</p>`:"";
  q("rrC").innerHTML=`<p class="rr-rdk">${r.joueurs.length?"Dossier joueur":"Dossier franchise"} · ${n} piste${n>1?"s":""}</p><h2 id="rrT" tabindex="-1">${esc(names(r))}</h2>${r.accord?ACC:""}${depuisD(r)}<p class="rr-rdmeta">${puceD(r)} ${fraicheur(r)} · dernier article publié ${esc(rel(r.maj))}</p>${r.joueurs.length?jChips(r.joueurs.slice(0,4)):""}${eqChips(r.pistes.flatMap(p=>p.equipes||[]))}${regle}<p><button type="button" class="shb" data-share="dossier" data-url="radar/${esc(r.id)}/" data-titre="${esc(names(r))} · Radar Pick & Scroll">↗ Partager ce dossier</button></p>${r.pistes.map(bloc).join("")}
  ${operations().filter(o=>r.joueurs.some(j=>o.joueurs.has(j))).slice(0,1).map(opBloc).join("")}${chrono}${suiteD(r)}${r.joueurs.length?stZone("liste",{n:r.joueurs.slice(0,3),c:"interview|debat",max:1})+oaZone("radar",{n:r.joueurs[0]}):""}<p class="rr-foot">Rumeurs attribuées, pas des faits tant que l'équipe n'a rien annoncé. Degrés et résumés établis par Claude, une IA, à partir des sources citées. Le degré décrit la fermeté de la formulation, pas une probabilité : plusieurs reprises d'un même insider ne sont pas des confirmations.</p>`;
  q("rrOv").hidden=false;q("rrOv").scrollTop=0;document.body.style.overflow="hidden";q("rrT").focus({preventScroll:true});try{history.pushState({rr:1},"")}catch(e){}window.radarCle=r.id;dlSet()}
function hide(){const o=q("rrOv");if(o&&!o.hidden){o.hidden=true;document.body.style.overflow="";dlSet()}}
document.addEventListener("click",e=>{const v=q("vRadar");
  if(e.target.closest("#rrX")){hide();return}
  const art=e.target.closest("[data-rr-art]");if(art){hide();openRd(art.dataset.rrArt);return}
  if(!v||v.hidden)return;
  const d=e.target.closest("[data-rr-d]");if(d){fd=d.dataset.rrD;render();return}
  const t=e.target.closest("[data-rr-t]");if(t){ft=t.dataset.rrT;render();return}
  const s=e.target.closest("[data-rr-sel]");if(s){sel=s.dataset.rrSel;radar();return}
  const o=e.target.closest("[data-rr-open]");if(o){fiche(o.dataset.rrOpen);return}
  const so=e.target.closest("[data-rr-sort]");if(so){sort=so.dataset.rrSort;document.querySelectorAll("[data-rr-sort]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.rrSort==sort));list()}});
addEventListener("popstate",hide);
document.addEventListener("keydown",e=>{if(e.key=="Escape")hide()});
let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(q("vRadar")&&!q("vRadar").hidden&&q("rrRad"))radar()},120)});
/* points d'entrée appelés par le site */
const empR=r=>r.degre+"|"+r.pistes.flatMap(p=>p.src.flatMap(s=>[s.aid,...s.plus])).sort().join();
window.radarInfo=id=>{const r=DATA.find(x=>x.id==id);return r?{sig:empR(r),arts:r.pistes.flatMap(p=>p.src.map(s=>s.aid))}:null};
window.radarRefresh=function(){DATA=build(typeof items!="undefined"?items:[],12);
  const b=q("rrBan");if(b){b.hidden=!DATA.length;if(DATA.length){const c=d=>DATA.filter(r=>r.degre==d).length,n=c("attendu")+c("officiel");q("rrBanT").textContent=`${DATA.length} dossier${DATA.length>1?"s":""} suivi${DATA.length>1?"s":""}`;q("rrJ").textContent=jours(2027,2,11);
    q("rrDg").innerHTML=ORDER.slice().reverse().map(d=>{const L=LV[d];return `<span class="rr2-c rr-d${L.n}"><i class="rr2-g" aria-hidden="true">${[1,2,3,4].map(k=>`<s${k<=L.n?' class="on"':""}></s>`).join("")}</i><b>${c(d)}</b><em>${L.l}</em></span>`}).join("");
    const tb=document.querySelector('.tab[data-go="radar"]');if(tb&&!tb.querySelector("em")){const em=document.createElement("em");tb.appendChild(em)}if(tb)tb.querySelector("em").textContent=n||""}}
  if(q("vRadar")&&!q("vRadar").hidden)window.radarPage()};
/* dossiers qui concernent ces joueurs ou ces équipes, le plus récent d'abord */
window.radarSuivis=function(P,T,tout){const dits=new Set(),opDe=r=>operations().find(o=>r.joueurs.some(j=>o.joueurs.has(j))&&(r.club||r.origine)&&o.k.includes(r.club||r.origine));
  return(tout?build(items,999):DATA).filter(r=>tout||!["ko"].includes(statutD(r)[1])).filter(r=>(r.joueurs.some(j=>P.includes(canon(j)))||[r.origine,...r.visees].some(t=>T.includes(t)))).map(r=>{const o=!tout&&opDe(r);if(o){if(dits.has(o.id))return null;dits.add(o.id)}
    return{id:r.id,nom:o?"Échange "+nomOp(o)+" : "+[...o.joueurs].map(nomF).join(", "):names(r),st:statutD(r)[0],degre:LV[r.degre].l,quand:fraicheur(r),neuf:PG.etat("r:"+r.id,empR(r))=="maj"}}).filter(Boolean)};
/* Le statut d'un article mercato, le même dans toutes les rubriques : rumeur, accord rapporté, officiel, devenue officielle ou dépassée.
   Les deux derniers renvoient vers l'article qui a fait évoluer l'info. L'archive reste, elle est seulement datée. */
let STN=null,STM={};
window.radarStatut=function(id){if(typeof items=="undefined")return null;
  if(STN!==items){STN=items;STM={};const v={};build(items,999).forEach(r=>r.pistes.forEach(p=>{const off=p.arts.filter(x=>x[1]=="officiel")[0];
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
  return out.sort((x,y)=>y.p-x.p||x.joueur.localeCompare(y.joueur))};
/* lien partagé : le dossier s'ouvre même s'il n'est plus parmi les 12 suivis */
window.radarDossier=function(id){const r=DATA.find(x=>x.id==id)||build(items,999).find(x=>x.id==id);if(!r)return false;fiche(r);return true};
if(typeof items!="undefined"&&items.length)window.radarRefresh();
})();
