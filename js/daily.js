/* Pick & Scroll · Daily Pick : un joueur à découvrir par jour. Tirage et collection restent sur l'appareil (nba:daily). */
const DPK="nba:daily";
/* icônes au trait, dessinées pour le site */
const dpSvg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DPC=[["dunker","Dunker",'<circle cx="17" cy="4.5" r="2.5"/><path d="M11 9l4-2.5M11 9l-1 5 4 3v5M10 14l-4 5M11 9L7 7"/><circle cx="8" cy="3.5" r="1.5"/>',"Au-dessus du cercle"],
["shooter","Shooter",'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c4 3.5 4 9.300 0 12.800M18.400 5.600c-4 3.500-4 9.300 0 12.800"/>',"La menace de loin"],
["dribbleur","Dribbleur",'<circle cx="13" cy="4" r="2"/><path d="M12 8l-2 6 4 3 1 5M10 14l-3 7M12 8l5 4M12 8L8 10"/><circle cx="19" cy="17" r="2.5"/>',"Le ballon au bout des doigts"],
["passeur","Passeur",'<circle cx="15" cy="12" r="7"/><path d="M8 12h14M15 5v14M2 8h4M1 12h4M2 16h4"/>',"La passe d'abord"],
["contreur","Contreur",'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v9-5a1.5 1.5 0 0 1 3 0v8c0 4-3 6-7 6s-5-2-8-7c-1-2 1-3 3-1z"/>',"Le gardien de la raquette"],
["defenseur","Défenseur",'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',"Le verrou"],
["scoreur","Scoreur",'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',"Met des points"],
["rebondeur","Rebondeur",'<path d="M12 20V9M7 13l5-5 5 5"/><circle cx="12" cy="4" r="2"/>',"Maître du rebond"],
["rookie","Rookie",'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/>',"Première saison"],
["espoir","Espoir",'<path d="M12 21v-8M12 13C12 8 8 6 4 6c0 5 4 7 8 7zM12 11c0-5 4-7 8-7 0 5-4 7-8 7z"/>',"À suivre de près"],
["radar","Sous les radars",'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',"Loin des projecteurs"],
["surprise","Aléatoire",'<path d="M3 7h4c5 0 6 10 11 10h3M3 17h4c2 0 3-1.5 4-3M14 9c1-1.2 2.200-2 4-2h3M18 4l3 3-3 3M18 14l3 3-3 3"/>',"La découverte du jour"]];
const DPN=Object.fromEntries(DPC.map(c=>[c[0],c[1]])),DPI=Object.fromEntries(DPC.map(c=>[c[0],dpSvg(c[2])])),DPS=Object.fromEntries(DPC.map(c=>[c[0],c[3]]));
let DVsec="pick",DPsel="",DPsous="prod",DPS26={c:[],j:{}},DPW={},DPL={};
let DPD=null,DPetat="",DPvue="jour",DPanim=false,DPT=0,DPF={q:"",cat:"",eq:"",poste:"",pays:"",tri:"recent"};
const dpJour=(t=Date.now())=>new Date(t).toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"});
/* millisecondes avant le prochain minuit de Paris (juste aussi aux changements d'heure) */
function dpReste(t=Date.now()){const d=dpJour(t);let a=t,b=t+26*36e5;while(b-a>500){const m=(a+b)/2;dpJour(m)==d?a=m:b=m}return b-t}
function dpLire(){let e={};try{e=JSON.parse(localStorage.getItem(DPK))||{}}catch(x){}return{v:1,jours:dpPropres(e.jours)}}
function dpPropres(J){const o={};for(const [d,x] of Object.entries(J&&typeof J=="object"?J:{}))if(/^\d{4}-\d\d-\d\d$/.test(d)&&x&&/^Q\d+$/.test(x.id)&&typeof x.nom=="string"&&DPN[x.cat])o[d]={id:x.id,nom:x.nom.slice(0,80),cat:x.cat,equipe:String(x.equipe||""),poste:String(x.poste||""),pays:String(x.pays||""),revele:!!x.revele};return o}
let DPmem=null;
const dpEtat=()=>{const e=dpLire();if(DPmem)for(const d in DPmem.jours)if(!e.jours[d])e.jours[d]=DPmem.jours[d];return e};
function dpEcrire(e){DPmem=e;try{localStorage.setItem(DPK,JSON.stringify(e));return true}catch(x){return false}}
function dpMesure(n,d){if(navigator.doNotTrack||navigator.globalPrivacyControl)return;try{window.umami&&window.umami.track(n,d)}catch(x){}}
/* fiches rencontrées : une par joueur, même si plusieurs jours */
function dpCollection(){const vus=new Map();for(const [d,x] of Object.entries(dpEtat().jours).sort()){if(!x.revele)continue;const c=vus.get(x.id);c?c.cats.add(x.cat):vus.set(x.id,{...x,date:d,cats:new Set([x.cat])})}return[...vus.values()]}
async function dpPlus(){const lis=async f=>{try{const r=await fetch("daily/"+f+"?t="+Date.now(),{cache:"no-store"});return r.ok?await r.json():null}catch(e){return null}};
  const [a,b,c,n]=await Promise.all([lis("saisons.json"),lis("portraits.json"),lis("palmares.json"),fetch("stats/daily-courante.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null)]);
  /* la saison en cours vient des feuilles de match, mises à jour chaque jour : elle remplace la ligne téléchargée une fois */
  if(a&&a.joueurs&&n&&n.joueurs)for(const [id,l] of Object.entries(n.joueurs))a.joueurs[id]=[...(a.joueurs[id]||[]).filter(x=>x[0]!=l[0]),l];if(c&&c.joueurs)DPL=c.joueurs;if(a&&a.joueurs)DPS26={c:a.champs,j:a.joueurs};if(b&&b.joueurs)DPW=b.joueurs;if(view=="daily")dailyPage();if(view=="player")playerPage()}
/* saisons d'un joueur (moyennes BALLDONTLIE) : la référence est la dernière d'au moins 10 matchs */
const dpSaisons=f=>(DPS26.j[f.id]||[]).map(l=>Object.fromEntries(DPS26.c.map((k,i)=>[k,l[i]])));
const dpRef=S=>[...S].reverse().find(x=>x.gp>=10)||S[S.length-1];
const dpAn=a=>String(a).slice(2)+"-"+String(a+1).slice(2),dpN=(v,d=1)=>v==null?"–":Number(v).toFixed(d).replace(".",","),dpP=v=>v==null?"–":dpN(v*100);
const DPMET={pts:["Points par match",dpN],reb:["Rebonds par match",dpN],ast:["Passes par match",dpN],blk:["Contres par match",dpN],stl:["Interceptions par match",dpN],fg3_pct:["Réussite à 3 points (%)",dpP],fg_pct:["Réussite au tir (%)",dpP],min:["Minutes par match",dpN]};
const DPVOL={prod:["Production",[["MJ","gp",0],["PTS","pts"],["REB","reb"],["PD","ast"],["CTR","blk"]]],adr:["Adresse",[["MJ","gp",0],["TIRS %","fg_pct","p"],["3PTS %","fg3_pct","p"],["LF %","ft_pct","p"],["3PTS tentés","fg3a"]]],temps:["Temps de jeu",[["MJ","gp",0],["MIN","min"],["INT","stl"],["BP","tov"]]]};
const dpMetrique=cat=>({contreur:"reb",passeur:"ast",defenseur:"stl",shooter:"fg3_pct"})[cat]||"pts";
function dpCourbe(S,k){const L=S.slice(-5).filter(x=>x[k]!=null);if(L.length<2)return"";const [titre,fmt]=DPMET[k],V=L.map(x=>x[k]),mx=Math.max(...V),mn=Math.min(...V),
  X=i=>30+i*(300/(L.length-1)),Y=v=>mx==mn?62:88-(v-mn)/(mx-mn)*52,pts=V.map((v,i)=>X(i).toFixed(1)+","+Y(v).toFixed(1)).join(" ");
  return`<section class="dp-bloc dp-courbe"><h3>${titre}</h3><svg viewBox="0 0 360 134" role="img" aria-label="${titre} : ${L.map(x=>dpAn(x.an)+" "+fmt(x[k])).join(", ")}"><polygon points="30,108 ${pts} 330,108" fill="var(--o)" opacity=".16"/><polyline points="${pts}" fill="none" stroke="var(--o)" stroke-width="2.5"/><path d="M14 108H346" stroke="var(--line)"/>${L.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x[k])}" r="4.5" fill="var(--o)"/><text x="${X(i)}" y="${Y(x[k])-10}" class="v">${fmt(x[k])}</text><text x="${X(i)}" y="126">${dpAn(x.an)}</text>`).join("")}</svg></section>`}
function dpEvolution(f,cat,S){if(!S.length)return`<p class="empty">Pas encore de statistiques NBA pour ce joueur.</p>`;
  const [,C]=DPVOL[DPsous],val=(x,k,m)=>m==="p"?dpP(x[k]):m===0?x[k]:dpN(x[k]),der=S[S.length-1];
  return`<h3 class="dp-h">Statistiques par saison</h3><p class="fpn">Moyennes par match. Saison en cours : saison régulière, sans la finale de la NBA Cup.</p><div class="dp-vols">${Object.entries(DPVOL).map(([k,v])=>`<button type="button" data-dpsous="${k}" aria-pressed="${DPsous==k}">${v[0]}</button>`).join("")}</div>
  <table class="dp-table"><thead><tr><th scope="col">Saison</th>${C.map(c=>`<th scope="col">${c[0]}</th>`).join("")}</tr></thead><tbody>${S.slice(-6).reverse().map(x=>`<tr><th scope="row">${dpAn(x.an)}</th>${C.map(c=>`<td>${val(x,c[1],c[2])}</td>`).join("")}</tr>`).join("")}</tbody></table>
  ${der.gp<10?`<p class="fpn">${dpAn(der.an)} : ${der.gp} match${der.gp>1?"s":""} seulement.</p>`:""}${dpCourbe(S,DPsous=="prod"?dpMetrique(cat):DPsous=="adr"?"fg_pct":"min")}`}
/* classements de la ligue sur la saison de référence, seulement quand ils veulent dire quelque chose (top 50) */
const dpForts=x=>x?[["r_pts","au scoring","pts","pts"],["r_reb","au rebond","reb","reb"],["r_ast","à la passe","ast","pd"],["r_blk","au contre","blk","ctr"],["r_stl","aux interceptions","stl","int"]].filter(([r])=>x[r]&&x[r]<=50&&x.gp>=10).sort((a,b)=>x[a[0]]-x[b[0]]):[];
const dpRang=r=>r+(r==1?"er":"e");
async function dpCharger(){if(DPD||DPetat=="cours")return;DPetat="cours";try{const r=await fetch("daily/joueurs.json?t="+Date.now(),{cache:"no-store"});const j=await r.json();if(!r.ok||!Array.isArray(j.joueurs)||!j.joueurs.length)throw 0;DPD={maj:String(j.maj||""),joueurs:j.joueurs.filter(f=>f&&/^Q\d+$/.test(f.id)&&f.nom&&f.categories)};nomsNoter("cat",DPD.joueurs.map(f=>f.nom));DPD.joueurs.forEach(f=>f.nom=canon(f.nom));nomsUnifier();DPetat="";dpPlus()}catch(x){DPetat="ko"}if(view=="daily")dailyPage();if(view=="player")playerPage()}
const dpJoueur=id=>DPD&&DPD.joueurs.find(f=>f.id==id);
/* profils lus dans les chiffres de la saison de référence (au moins 10 matchs) ou dans la draft : pas d'avis */
const DPCALC={scoreur:["Au moins 18 points de moyenne",f=>dpStat(f,"pts")>=18],rebondeur:["Au moins 7,5 rebonds de moyenne",f=>dpStat(f,"reb")>=7.5],rookie:["Drafté en 2026",f=>!!f.draft&&f.draft.annee==2026]};
const dpStat=(f,k)=>{const x=dpRef(dpSaisons(f));return x&&x.gp>=10&&x.an>=2025?+x[k]:-1};
const dpListe=cat=>DPD?DPD.joueurs.filter(f=>cat=="surprise"||(DPCALC[cat]?DPCALC[cat][1](f):f.categories[cat])):[];
/* tirage : une seule fois par jour, jamais un joueur déjà découvert tant qu'il en reste */
function dpTirer(cat){const e=dpEtat(),d=dpJour();if(e.jours[d])return e.jours[d];const L=dpListe(cat);if(!L.length)return null;
  const deja=new Set(Object.values(e.jours).map(x=>x.id)),neufs=L.filter(f=>!deja.has(f.id));
  /* variété : on évite aussi les franchises des trois dernières découvertes quand le choix le permet */
  const vues=new Set(Object.keys(e.jours).sort().slice(-3).map(k=>e.jours[k].equipe)),varies=neufs.filter(f=>!vues.has(f.equipe)),P=varies.length?varies:neufs.length?neufs:L;
  const a=new Uint32Array(1);crypto.getRandomValues(a);const f=P[a[0]%P.length];
  const prec=Object.keys(e.jours).sort().pop();
  e.jours[d]={id:f.id,nom:f.nom,cat,equipe:f.equipe||"",poste:(f.postes||[])[0]||"",pays:f.pays||"",revele:true};dpEcrire(e);
  dpMesure("daily_decouverte",{categorie:cat});
  if(prec){const n=Math.round((Date.parse(d)-Date.parse(prec))/864e5);dpMesure("daily_retour",{ecart:n<=1?"j1":n<=7?"j7":n<=30?"j30":"plus"})}
  else dpMesure("daily_premiere");
  return e.jours[d]}
const dpAge=n=>{const [a,m,j]=String(n).split("-").map(Number),[A,M,J2]=dpJour().split("-").map(Number);return A-a-(M<m||(M==m&&J2<j)?1:0)};
const dpDate=d=>{const x=new Date(d+"T12:00");return isNaN(x)?"":x.toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"})};
const dpM=cm=>(cm/100).toFixed(2).replace(".",",")+" m";
function dpVisuel(nom,equipe,num){const p=sur(()=>portraitOf(nom)),c=colOf(equipe?[equipe]:[]).s;
  return`<span class="dp-vis" style="${esc(c)}"><i aria-hidden="true">${num!=null?esc(num):esc(initials(nom))}</i>${p?`<img src="${esc(vign(p.url,500))}" data-full="${esc(p.url)}" alt="Portrait de ${esc(nom)}" loading="lazy" onerror="if(this.dataset.full){this.src=this.dataset.full;this.dataset.full=''}else this.parentNode.classList.add('sans'),this.remove()"><small>${esc([p.auteur,p.licence].filter(Boolean).join(" · ").slice(0,60))}</small>`:""}</span>`}
/* Wikipédia (encadré des distinctions) quand la page a été lue, sinon les prix connus de Wikidata */
function dpPalmares(f){const w=DPL[f.id],L=w?w.liste.map(x=>(x.n>1?x.n+" × ":"")+x.titre+(x.annees?" · "+x.annees.split(", ").reverse().join(", "):"")):(f.palmares||[]).map(x=>x.titre+(x.annee?" · "+x.annee:""));
  return L.length?`<ul class="dp-palm">${L.map(t=>`<li>🏆 ${esc(t)}</li>`).join("")}</ul>${w?`<p class="fpn"><a href="https://en.wikipedia.org/wiki/${encodeURIComponent(w.titre)}" target="_blank" rel="noopener">Wikipédia</a>, CC BY-SA 4.0</p>`:""}`:""}
function dpFaits(f){const P=(f.postes||[]).join(", ");let t=`${f.nom}, ${dpAge(f.naissance)} ans, évolue au poste de ${P.toLowerCase()} chez les ${f.equipe}.`;
  if(f.draft&&f.draft.annee)t+=` Draft ${f.draft.annee}${f.draft.rang?`, ${f.draft.rang}${f.draft.rang==1?"er":"e"} choix`:""}.`;
  if(f.pays)t+=` Nationalité sportive : ${f.pays}.`;return t}
function dpRaison(f,cat){const mode=f.categories[cat],pris={dunker:/dunks/,shooter:/3 points/,defenseur:/Défens|Defensive/}[cat];
  if(DPCALC[cat])return`<p>Profil calculé : ${DPCALC[cat][0].toLowerCase()}.</p>`;
  if(cat=="surprise")return`<p>Tiré au hasard parmi les ${DPD.joueurs.length} joueurs du catalogue, stars et inconnus à égalité.</p>`;
  if(cat=="radar")return`<p>Sélection Pick &amp; Scroll : la rédaction (une IA) trouve qu'on parle peu de lui. C'est un avis éditorial, pas une mesure de sa progression.</p>`;
  if(mode=="age")return`<p>Il a ${dpAge(f.naissance)} ans${f.draft&&f.draft.annee?` et a été drafté en ${f.draft.annee}${f.draft.rang?` en ${f.draft.rang}${f.draft.rang==1?"re":"e"} position`:""}`:""}. Ce sont des faits : aucune progression n'est mesurée ni prédite ici.</p>`;
  if(mode=="palmares")return`<p>Choisi sur son palmarès : ${esc((f.palmares||[]).filter(p=>pris&&pris.test(p.titre)).map(p=>p.titre+(p.annee?" "+p.annee:"")).join(", "))}.</p>`;
  return`<p>Sélection Pick &amp; Scroll : la rédaction (une IA) le range parmi les profils « ${esc(DPN[cat])} ». C'est un choix éditorial, pas un classement calculé.</p>`}
/* la raison du profil, puis ce que disent les chiffres de la saison */
function dpPourquoi(f,cat){const x=dpRef(dpSaisons(f)),forts=dpForts(x);
  return dpRaison(f,cat)+(x&&x.gp?`<p>${x.an>=2026?"Cette saison":"En "+dpAn(x.an)} : ${dpN(x.pts)} points, ${dpN(x.reb)} rebonds et ${dpN(x.ast)} passes en ${x.gp} match${x.gp>1?"s":""}${forts.length?`, ${dpRang(x[forts[0][0]])} de la ligue ${forts[0][1]}`:""}.</p>`:"")}
function dpHero(f){const L=sur(()=>photosOf(f.nom))||[],P=(PT[f.nom]||{}).portrait,p=L.find(x=>x!==P)||sur(()=>portraitOf(f.nom));
  return p?`<img src="${esc(vign(p.url,960))}" data-full="${esc(p.url)}" alt="${esc(f.nom)}" onerror="if(this.dataset.full){this.src=this.dataset.full;this.dataset.full=''}else this.remove()"><small class="dp-cred">${esc(p.credit)}</small>`:""}
/* saisons affichables : en mode sans spoiler, la saison en cours reste masquée tant que la fiche n'est pas dévoilée */
const dpEnCours=()=>{const [a,m]=dpJour().split("-").map(Number);return m>=10?a:a-1};
const dpVisibles=f=>{const S=dpSaisons(f);return nsOn()&&!RV.has("player|"+f.nom)?S.filter(x=>x.an<dpEnCours()):S};
/* la fiche joueur, unique pour toute l'application : « actu » est fourni par la page joueur */
function ficheHTML(f,cat,onglet_,actu){const suivi=MON.players.includes(f.nom),c=colOf([f.equipe]).s,vue=cat||Object.keys(f.categories).find(k=>DPN[k]&&k!="surprise")||"surprise";
  const bloc=(t,h)=>h?`<section class="dp-bloc"><h3>${t}</h3>${h}</section>`:"";
  const tuile=(v,k)=>v||v===0?`<div><b>${esc(v)}</b><small>${k}</small></div>`:"";
  const W=DPL[f.id]&&DPL[f.id].parcours,P=[...(W&&W.some(x=>x.pro)?W:f.parcours||[])].sort((a,b)=>(b.de||0)-(a.de||0)),chez=x=>x&&(x.club==f.equipe||f.equipe=="LA Clippers"&&x.club=="Los Angeles Clippers");
  const ici=chez(P[0])?P[0]:W?null:P.find(chez),ancien=P.filter(x=>x!==ici);
  const S=dpVisibles(f),ref=dpRef(S);
  const t3=ref&&({contreur:[dpN(ref.blk),"CTR"],defenseur:[dpN(ref.stl),"INT"],shooter:[dpP(ref.fg3_pct),"3PTS %"]}[vue]||[dpN(ref.ast),"PD"]);
  let corps;
  const manque=q=>`<p class="fpn">Pas encore disponible pour ce joueur : ${q.toLowerCase()}.</p>`;
  if(onglet_=="actu")corps=actu;
  else if(!f.id&&onglet_!="carriere")corps=manque({portrait:"Informations biographiques",evolution:"Statistiques par saison",jeu:"Profil de jeu et statistiques détaillées"}[onglet_]||"Informations");
  else if(onglet_=="carriere")corps=!f.id?(f.equipe?bloc("Équipe actuelle",`<p>${esc(f.equipe)}</p>`):"")+manque("Parcours, draft et palmarès"):bloc("Équipe actuelle",`<p>${esc(f.equipe)}${ici&&ici.de?" · depuis "+esc(ici.de):""}</p>`)
    +bloc(ancien.length>1?"Anciennes équipes":"Ancienne équipe",ancien.length?`<ul class="dp-par">${ancien.map(x=>`<li><span>${esc(x.club.replace(/ men's basketball$/i," (université)"))}</span>${x.de?`<b>${esc(x.de)}${x.a&&x.a!=x.de?"–"+esc(x.a):""}</b>`:""}</li>`).join("")}</ul>`:"")
    +bloc("Draft",f.draft&&f.draft.annee?`<p>${esc(f.draft.annee)}${f.draft.rang?" · choix "+esc(f.draft.rang):""}</p>`:"")
    +bloc("Palmarès",dpPalmares(f));
  else if(onglet_=="evolution")corps=dpEvolution(f,vue,S);
  else if(onglet_=="jeu"){const L=[...new Set([vue,...Object.keys(f.categories)])].filter(k=>DPN[k]&&k!="surprise");
    const forts=dpForts(ref);
    corps=(cat?bloc("Pourquoi ce joueur ?",dpPourquoi(f,cat)):"")+(ref?bloc("Saison "+dpAn(ref.an)+" en détail",`<ul class="dp-par">${[["Tirs réussis (efficacité réelle)",ref.ts_pct!=null?dpP(ref.ts_pct)+" %":""],["Part des actions jouées",ref.usg_pct!=null?dpP(ref.usg_pct)+" %":""],["Minutes par match",dpN(ref.min)],...forts.map(([r,l])=>["Rang "+l,dpRang(ref[r])+" de la ligue"])].filter(x=>x[1]).map(([k,v])=>`<li><span>${k}</span><b>${v}</b></li>`).join("")}</ul>`):"")+bloc("Profils",L.length?`<ul class="dp-profils">${L.map(k=>`<li class="dp-c-${k}">${DPI[k]}<span><b>${DPN[k]}</b><small>${DPS[k]}</small></span></li>`).join("")}</ul>`:"")}
  else corps=(DPW[f.id]?bloc("Portrait",`<p>${esc(DPW[f.id].texte)}</p><p class="fpn"><a href="https://fr.wikipedia.org/wiki/${encodeURIComponent(DPW[f.id].titre)}" target="_blank" rel="noopener">Wikipédia</a>, CC BY-SA 4.0</p>`):"")+bloc("En bref",`<p>${esc(dpFaits(f))}${ref?esc(` En ${dpAn(ref.an)} : ${dpN(ref.pts)} points, ${dpN(ref.reb)} rebonds et ${dpN(ref.ast)} passes en ${dpN(ref.min)} minutes, sur ${ref.gp} match${ref.gp>1?"s":""}.`):""}</p>`)+bloc("Identité",`<p>${f.naissance?"Né le "+esc(dpDate(f.naissance)):""}${f.pays?" · "+esc(f.pays):""}</p>`);
  const onglet=(k,l)=>`<button type="button" data-dponglet="${k}" aria-pressed="${onglet_==k}">${l}</button>`;
  return`<article class="dp-fiche dp-c-${esc(vue)}"><div class="dp-hero" style="${esc(c)}">${dpHero(f)}<div class="dp-titre"><p>${cat?"Daily Pick":"Fiche joueur"}</p><h2 tabindex="-1">${esc(f.nom)}</h2>${cat?`<p>${DPS[cat]}</p>`:""}</div></div>
  <p class="dp-sous">${esc([(f.postes||[])[0],f.equipe,ref?"saison "+dpAn(ref.an):"",S.length<dpSaisons(f).length?"saison en cours masquée":""].filter(Boolean).join(" · "))}</p>
  <div class="dp-tuiles">${ref?tuile(dpN(ref.pts),"PTS")+tuile(dpN(ref.reb),"REB")+tuile(t3[0],t3[1])+tuile(ref.gp,"MJ"):tuile(f.naissance?dpAge(f.naissance):"","ANS")+tuile(f.taille_cm?dpM(f.taille_cm):"","TAILLE")+tuile(f.poids_kg,"KG")+tuile(f.draft&&f.draft.rang?f.draft.rang:"","CHOIX DRAFT")}</div>
  ${ref?'<p class="fpn">Moyennes par match ; MJ : matchs joués.</p>':""}
  <div class="dp-onglets">${onglet("actu","Actu")}${onglet("portrait","Portrait")}${onglet("carriere","Carrière")}${onglet("evolution","Évolution")}${onglet("jeu","Jeu")}</div>${corps}
  <div class="jact"><button type="button" class="jsuivre" data-follow="${esc(f.nom)}" aria-pressed="${suivi}">${suivi?"★ Suivi":"☆ Ajouter à Mon NBA"}</button><button type="button" class="shb" data-share="joueur">↗ Partager</button></div>
  <p class="fpn">Sources : <a href="https://en.wikipedia.org/wiki/Template:${encodeURIComponent((f.equipe=="LA Clippers"?"Los Angeles Clippers":f.equipe)+" roster")}" target="_blank" rel="noopener">effectif Wikipedia</a> (CC BY-SA 4.0) et <a href="https://www.wikidata.org/wiki/${esc(f.id)}" target="_blank" rel="noopener">Wikidata</a> (CC0), au ${esc(dpDate((DPD||{maj:""}).maj))}. Statistiques : BALLDONTLIE. Un champ absent n'est pas renseigné. Photo : Wikimedia Commons.</p></article>`}
const DPHERO=`<svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="dpl"><stop offset="0" stop-color="#ffb066"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient></defs><rect width="360" height="180" fill="#140d0a"/><circle cx="292" cy="40" r="110" fill="url(#dpl)" opacity=".8"/><g fill="#ffd9ae"><circle cx="262" cy="22" r="3"/><circle cx="284" cy="16" r="3"/><circle cx="306" cy="22" r="3"/><circle cx="328" cy="14" r="3"/></g><g fill="none" stroke="#ff7a2f" stroke-opacity=".35" stroke-width="2"><circle cx="255" cy="118" r="54"/><path d="M201 118h108M255 64v108M217 80c26 22 26 54 0 76M293 80c-26 22-26 54 0 76"/></g></svg>`;
function dpJourHTML(){const e=dpEtat(),x=e.jours[dpJour()];
  const coll=`<button type="button" class="dp-ligne" data-dpvue="coll"><span><b>My Collection</b><small>Tes joueurs découverts · ${dpCollection().length}</small></span><span aria-hidden="true">›</span></button>`;
  const hero=`<div class="dp-banniere">${DPHERO}<div><b>Daily Pick</b><span>Un jour. Un joueur.<br>Une histoire.</span></div></div>`;
  if(x){const f=dpJoueur(x.id);return hero+`<div class="dp-rev${DPanim?" go":""}"><button type="button" class="dp-card dp-c-${esc(x.cat)}" data-dpfiche="${esc(x.id)}">${dpVisuel(x.nom,x.equipe,f&&f.numero)}<span class="dp-k">${DPN[x.cat]}</span><b>${esc(x.nom)}</b><small>${esc([x.poste,x.equipe].filter(Boolean).join(" · "))}</small><span class="dp-voir">Voir la fiche</span></button></div><p class="dp-next" role="timer">Prochaine découverte dans <b id="dpCd"></b></p>`+coll}
  return hero+`<h3 class="msec">Choisis ton profil</h3><div class="dp-grid">${DPC.filter(c=>dpListe(c[0]).length).map(c=>`<button type="button" class="dp-cat" data-dpsel="${c[0]}" aria-pressed="${DPsel==c[0]}">${DPI[c[0]]}<span>${c[1]}</span></button>`).join("")}</div>
  <button type="button" class="dp-go" data-dpcat="${esc(DPsel)}"${DPsel?"":" disabled"}>Révéler mon joueur</button>`+coll}
function dpGrille(){let L=dpCollection();const q=nrm(DPF.q);
  L=L.filter(x=>(!q||nrm(x.nom).includes(q))&&(!DPF.cat||x.cats.has(DPF.cat))&&(!DPF.eq||x.equipe==DPF.eq)&&(!DPF.poste||x.poste==DPF.poste)&&(!DPF.pays||x.pays==DPF.pays));
  L.sort((a,b)=>DPF.tri=="ancien"?a.date.localeCompare(b.date):b.date.localeCompare(a.date));
  return L.length?L.map(x=>`<button type="button" class="dp-mini dp-c-${esc(x.cat)}" data-dpfiche="${esc(x.id)}">${dpVisuel(x.nom,x.equipe,(dpJoueur(x.id)||{}).numero)}<b>${esc(x.nom)}</b><small>${[...x.cats].map(c=>DPN[c]).join(", ")} · ${esc(dpDate(x.date))}</small></button>`).join(""):`<p class="empty">${dpCollection().length?"Aucune carte avec ces filtres.":"Ta première carte arrive avec ta première découverte."}</p>`}
function dpCollHTML(){const T=dpCollection(),n=T.length,tot=DPD?DPD.joueurs.length:0;
  const sel=(k,t,V)=>`<select class="in" data-dpf="${k}" aria-label="${t}"><option value="">${t}</option>${V.map(([v,l])=>`<option value="${esc(v)}"${DPF[k]==v?" selected":""}>${esc(l)}</option>`).join("")}</select>`;
  const uniq=k=>[...new Set(T.map(x=>x[k]).filter(Boolean))].sort().map(v=>[v,v]);
  return`<p class="dp-lead"><b>${n}</b> joueur${n>1?"s":""} découvert${n>1?"s":""}${tot?" sur "+tot:""}</p>${tot?`<div class="dp-prog" role="progressbar" aria-label="Progression de la collection" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${n}"><i style="width:${Math.min(100,n/tot*100)}%"></i></div>`:""}
  <input class="in" type="search" data-dpq placeholder="Chercher un nom…" aria-label="Chercher dans ma collection" value="${esc(DPF.q)}">
  <div class="dp-filtres">${sel("cat","Catégorie",DPC.map(c=>[c[0],c[1]]))}${sel("eq","Franchise",uniq("equipe"))}${sel("poste","Poste",uniq("poste"))}${sel("pays","Nationalité",uniq("pays"))}<select class="in" data-dpf="tri" aria-label="Trier par date de découverte"><option value="recent">Plus récentes</option><option value="ancien"${DPF.tri=="ancien"?" selected":""}>Plus anciennes</option></select></div>
  <div class="dp-col" id="dpCol">${dpGrille()}</div>
  <div class="dp-save"><button type="button" class="mchip" data-dpexport>Exporter ma collection</button><label class="mchip">Importer<input type="file" accept="application/json,.json" data-dpimport hidden></label></div>
  <p class="fpn" id="dpMsg" role="status">Ta collection reste sur cet appareil. Pense à l'exporter avant de vider ton navigateur.</p>`}
function dailyPage(){const el=$("dvPick");if(!el||view!="daily")return;clearInterval(DPT);
  if(!DPD&&DPetat!="ko"){dpCharger()}
  /* NBA Watch partage la rubrique : deux volets, les fiches et la collection restent côté Daily Pick */
  const volets=`<div class="sttabs" aria-label="Volets de Découvrir">${[["pick","Daily Pick"],["watch","NBA Watch"]].map(([k,l])=>`<button type="button" data-dvsec="${k}" aria-pressed="${DVsec==k}">${l}</button>`).join("")}</div>`;
  $("pW").hidden=DVsec!="watch";
  if(DVsec=="watch"){el.innerHTML=`<div class="wrap dp"><div class="vh"><h2>Découvrir</h2></div>${volets}</div>`;watchRender();return}
  const tete=DPvue=="coll"?`<button type="button" class="mchip" data-dpvue="jour">← Découvrir</button><div class="vh"><h2>My Collection</h2></div>`:`<div class="vh"><h2>Découvrir</h2></div>${volets}`;
  let h;
  if(!DPD&&DPetat!="ko")h=`<p class="empty">Chargement…</p>`;
  else if(!DPD&&DPvue!="coll")h=`<p class="empty">Les fiches sont momentanément indisponibles. <button type="button" class="mchip" data-dpretry>Réessayer</button></p><button type="button" class="dp-ligne" data-dpvue="coll"><b>My Collection</b><span aria-hidden="true">›</span></button>`;
  else h=DPvue=="coll"?dpCollHTML():dpJourHTML();
  el.innerHTML=`<div class="wrap dp">${tete}${h}</div>`;DPanim=false;
  if($("dpCd")){const jour=dpJour(),top=()=>{if(dpJour()!=jour){dailyPage();return}const s=Math.floor(dpReste()/1000);if($("dpCd"))$("dpCd").textContent=`${Math.floor(s/3600)} h ${String(Math.floor(s/60)%60).padStart(2,"0")} min ${String(s%60).padStart(2,"0")} s`};top();DPT=setInterval(()=>{view=="daily"?top():clearInterval(DPT)},1000)}}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-dpsel],[data-dvsec],[data-dponglet],[data-dpsous],[data-dpcat],[data-dpfiche],[data-dpvue],[data-dpexport],[data-dpretry]");if(!t)return;const d=t.dataset;
  if(d.dvsec){DVsec=d.dvsec;DPvue="jour";dailyPage();return}
  if(d.dpsel){DPsel=d.dpsel;dailyPage();return}
  if(d.dpsous){DPsous=d.dpsous;dailyPage();return}
  if(d.dponglet){FJ.onglet=d.dponglet;playerPage();return}
  if(d.dpcat){if(dpTirer(d.dpcat)){DPanim=true;dailyPage()}return}
  if(d.dpfiche){const f=dpJoueur(d.dpfiche);if(!f)return;const x=dpCollection().find(c=>c.id==d.dpfiche);dpMesure("daily_fiche");prevView="daily";try{history.pushState({pl:1},"")}catch(e){}
    curPlayer=f.nom;FJ={onglet:"portrait",cat:x?x.cat:"",n:f.nom};go("player");scrollTo(0,0);const h=$("vPlayer").querySelector("h2");h&&h.focus({preventScroll:true});return}
  if(d.dpvue){DPvue=d.dpvue=="retour"?"jour":d.dpvue;dailyPage();return}
  if("dpretry" in d){DPetat="";dailyPage();return}
  if("dpexport" in d){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(dpEtat())],{type:"application/json"}));a.download="daily-pick-collection.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}});
document.addEventListener("input",e=>{if(e.target.matches&&e.target.matches("[data-dpq]")){DPF.q=e.target.value;$("dpCol").innerHTML=dpGrille()}});
document.addEventListener("change",async e=>{const t=e.target;if(!t.matches)return;
  if(t.matches("[data-dpf]")){DPF[t.dataset.dpf]=t.value;$("dpCol").innerHTML=dpGrille();return}
  if(t.matches("[data-dpimport]")&&t.files[0]){let msg;try{if(t.files[0].size>2e6)throw 0;const lu=dpPropres(JSON.parse(await t.files[0].text()).jours);if(!Object.keys(lu).length)throw 0;const s=dpEtat();let n=0;for(const d in lu)if(!s.jours[d]&&d<=dpJour()){s.jours[d]=lu[d];n++}msg=dpEcrire(s)?`${n} jour${n>1?"s":""} ajouté${n>1?"s":""}. Rien n'a été effacé.`:"Impossible d'enregistrer sur cet appareil."}catch(x){msg="Fichier non reconnu : rien n'a changé."}dailyPage();if($("dpMsg"))$("dpMsg").textContent=msg}});
addEventListener("storage",e=>{if(e.key==DPK){DPmem=null;dailyPage()}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)dailyPage()});
