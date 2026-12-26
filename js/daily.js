/* Pick & Scroll · Daily Pick : un joueur à découvrir par jour. Tirage et collection restent sur l'appareil (nba:daily). */
const DPK="nba:daily";
const DPC=[["dunker","Dunker","💥","jeu"],["shooter","Shooter","🎯","jeu"],["dribbleur","Dribbleur","🌀","jeu"],["passeur","Passeur","🪄","jeu"],["contreur","Contreur","✋","jeu"],["defenseur","Défenseur","🛡️","jeu"],["espoir","Espoir","🌱","talent"],["surprise","Surprends-moi","🎲","hasard"]];
const DPN=Object.fromEntries(DPC.map(c=>[c[0],c[1]])),DPI=Object.fromEntries(DPC.map(c=>[c[0],c[2]]));
let DPD=null,DPetat="",DPvue="jour",DPfiche="",DPanim=false,DPT=0,DPF={q:"",cat:"",eq:"",poste:"",pays:"",tri:"recent"};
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
async function dpCharger(){if(DPD||DPetat=="cours")return;DPetat="cours";try{const r=await fetch("daily/joueurs.json?t="+Date.now(),{cache:"no-store"});const j=await r.json();if(!r.ok||!Array.isArray(j.joueurs)||!j.joueurs.length)throw 0;DPD={maj:String(j.maj||""),joueurs:j.joueurs.filter(f=>f&&/^Q\d+$/.test(f.id)&&f.nom&&f.categories)};DPetat=""}catch(x){DPetat="ko"}if(view=="daily")dailyPage()}
const dpJoueur=id=>DPD&&DPD.joueurs.find(f=>f.id==id);
const dpListe=cat=>DPD?DPD.joueurs.filter(f=>cat=="surprise"||f.categories[cat]):[];
/* tirage : une seule fois par jour, jamais un joueur déjà découvert tant qu'il en reste */
function dpTirer(cat){const e=dpEtat(),d=dpJour();if(e.jours[d])return e.jours[d];const L=dpListe(cat);if(!L.length)return null;
  const deja=new Set(Object.values(e.jours).map(x=>x.id)),neufs=L.filter(f=>!deja.has(f.id)),P=neufs.length?neufs:L;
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
function dpFaits(f){const P=(f.postes||[]).join(", ");let t=`${f.nom}, ${dpAge(f.naissance)} ans, évolue au poste de ${P.toLowerCase()} chez les ${f.equipe}.`;
  if(f.draft&&f.draft.annee)t+=` Draft ${f.draft.annee}${f.draft.rang?`, ${f.draft.rang}${f.draft.rang==1?"er":"e"} choix`:""}.`;
  if(f.pays)t+=` Nationalité sportive : ${f.pays}.`;return t}
function dpPourquoi(f,cat){const mode=f.categories[cat],pris={dunker:/dunks/,shooter:/3 points/,defenseur:/Défens|Defensive/}[cat];
  if(cat=="surprise")return`<p>Tiré au hasard parmi les ${DPD.joueurs.length} joueurs du catalogue, stars et inconnus à égalité.</p>`;
  if(mode=="age")return`<p>Il a ${dpAge(f.naissance)} ans${f.draft&&f.draft.annee?` et a été drafté en ${f.draft.annee}${f.draft.rang?` en ${f.draft.rang}${f.draft.rang==1?"re":"e"} position`:""}`:""}. Ce sont des faits : aucune progression n'est mesurée ni prédite ici.</p>`;
  if(mode=="palmares")return`<p>Choisi sur son palmarès : ${esc((f.palmares||[]).filter(p=>pris&&pris.test(p.titre)).map(p=>p.titre+(p.annee?" "+p.annee:"")).join(", "))}.</p>`;
  return`<p>Sélection Pick &amp; Scroll : la rédaction (une IA) le range parmi les profils « ${esc(DPN[cat])} ». C'est un choix éditorial, pas un classement calculé.</p>`}
function dpFicheHTML(f,cat){const l=(k,v)=>v?`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`:"";const suivi=MON.players.includes(f.nom);
  const bloc=(t,h)=>h?`<section class="dp-bloc"><h3>${t}</h3>${h}</section>`:"";
  return`<article class="dp-fiche dp-c-${esc(cat)}"><header>${dpVisuel(f.nom,f.equipe,f.numero)}<p class="dp-k">${DPI[cat]} ${esc(DPN[cat])}</p><h2 tabindex="-1">${esc(f.nom)}</h2><p>${esc(f.equipe)}${f.numero!=null?" · n° "+esc(f.numero):""}</p></header>
  <dl class="dp-id">${l("Âge",dpAge(f.naissance)+" ans")}${l("Né le",dpDate(f.naissance))}${l("Pays",f.pays)}${l("Poste",(f.postes||[]).join(", "))}${l("Taille",f.taille_cm?dpM(f.taille_cm):"")}${l("Poids",f.poids_kg?f.poids_kg+" kg":"")}${l("Draft",f.draft&&f.draft.annee?f.draft.annee+(f.draft.rang?" · choix "+f.draft.rang:""):"")}</dl>
  ${bloc("En bref",`<p>${esc(dpFaits(f))}</p>`)}${bloc("Pourquoi ce joueur ?",dpPourquoi(f,cat))}
  ${bloc("Parcours",(f.parcours||[]).length?`<ol class="dp-par">${f.parcours.map(c=>`<li><b>${esc(c.de||"?")}${c.a&&c.a!=c.de?"–"+esc(c.a):!c.a&&c.club==f.equipe?"– …":""}</b><span>${esc(c.club)}</span></li>`).join("")}</ol>`:"")}
  ${bloc("Palmarès",(f.palmares||[]).length?`<ul class="dp-palm">${f.palmares.map(p=>`<li>${esc(p.titre)}${p.annee?` <b>${esc(p.annee)}</b>`:""}</li>`).join("")}</ul>`:"")}
  <div class="jact"><button type="button" class="jsuivre" data-dpsuivre="${esc(f.id)}" aria-pressed="${suivi}">${suivi?"★ Suivi":"☆ Ajouter à Mon NBA"}</button></div>
  <p class="fpn">Source : <a href="https://www.wikidata.org/wiki/${esc(f.id)}" target="_blank" rel="noopener">Wikidata</a> (CC0), fiche mise à jour le ${esc(dpDate(DPD.maj))}. Un champ absent n'est pas renseigné à la source. Photo, quand il y en a une : Wikimedia Commons, voir « Crédits photos ».</p></article>`}
function dpJourHTML(){const e=dpEtat(),x=e.jours[dpJour()];
  if(x){const f=dpJoueur(x.id);return`<div class="dp-rev${DPanim?" go":""}"><button type="button" class="dp-card dp-c-${esc(x.cat)}" data-dpfiche="${esc(x.id)}">${dpVisuel(x.nom,x.equipe,f&&f.numero)}<span class="dp-k">${DPI[x.cat]} ${esc(DPN[x.cat])}</span><b>${esc(x.nom)}</b><small>${esc([x.poste,x.equipe].filter(Boolean).join(" · "))}</small><span class="dp-voir">Voir la fiche</span></button></div><p class="dp-next" role="timer">Prochaine découverte dans <b id="dpCd"></b></p>`}
  const g=(t,cle)=>{const L=DPC.filter(c=>c[3]==cle&&dpListe(c[0]).length);return L.length?`<h3 class="msec">${t}</h3><div class="dp-grid">${L.map(c=>`<button type="button" class="dp-cat dp-c-${c[0]}" data-dpcat="${c[0]}"><i aria-hidden="true">${c[2]}</i>${c[1]}</button>`).join("")}</div>`:""};
  return`<p class="dp-lead">Choisis ton univers : un joueur t'attend. Une découverte par jour.</p>${g("Styles de jeu","jeu")}${g("Talents à découvrir","talent")}${g("Ou laisse faire le hasard","hasard")}`}
function dpGrille(){let L=dpCollection();const q=nrm(DPF.q);
  L=L.filter(x=>(!q||nrm(x.nom).includes(q))&&(!DPF.cat||x.cats.has(DPF.cat))&&(!DPF.eq||x.equipe==DPF.eq)&&(!DPF.poste||x.poste==DPF.poste)&&(!DPF.pays||x.pays==DPF.pays));
  L.sort((a,b)=>DPF.tri=="ancien"?a.date.localeCompare(b.date):b.date.localeCompare(a.date));
  return L.length?L.map(x=>`<button type="button" class="dp-mini dp-c-${esc(x.cat)}" data-dpfiche="${esc(x.id)}">${dpVisuel(x.nom,x.equipe,(dpJoueur(x.id)||{}).numero)}<b>${esc(x.nom)}</b><small>${[...x.cats].map(c=>DPI[c]).join(" ")} ${esc(dpDate(x.date))}</small></button>`).join(""):`<p class="empty">${dpCollection().length?"Aucune carte avec ces filtres.":"Ta première carte arrive avec ta première découverte."}</p>`}
function dpCollHTML(){const T=dpCollection(),n=T.length,tot=DPD?DPD.joueurs.length:0;
  const sel=(k,t,V)=>`<select class="in" data-dpf="${k}" aria-label="${t}"><option value="">${t}</option>${V.map(([v,l])=>`<option value="${esc(v)}"${DPF[k]==v?" selected":""}>${esc(l)}</option>`).join("")}</select>`;
  const uniq=k=>[...new Set(T.map(x=>x[k]).filter(Boolean))].sort().map(v=>[v,v]);
  return`<p class="dp-lead"><b>${n}</b> joueur${n>1?"s":""} découvert${n>1?"s":""}${tot?" sur "+tot:""}</p>${tot?`<div class="dp-prog" role="progressbar" aria-label="Progression de la collection" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${n}"><i style="width:${Math.min(100,n/tot*100)}%"></i></div>`:""}
  <input class="in" type="search" data-dpq placeholder="Chercher un nom…" aria-label="Chercher dans ma collection" value="${esc(DPF.q)}">
  <div class="dp-filtres">${sel("cat","Catégorie",DPC.map(c=>[c[0],c[1]]))}${sel("eq","Franchise",uniq("equipe"))}${sel("poste","Poste",uniq("poste"))}${sel("pays","Nationalité",uniq("pays"))}<select class="in" data-dpf="tri" aria-label="Trier par date de découverte"><option value="recent">Plus récentes</option><option value="ancien"${DPF.tri=="ancien"?" selected":""}>Plus anciennes</option></select></div>
  <div class="dp-col" id="dpCol">${dpGrille()}</div>
  <div class="dp-save"><button type="button" class="mchip" data-dpexport>Exporter ma collection</button><label class="mchip">Importer<input type="file" accept="application/json,.json" data-dpimport hidden></label></div>
  <p class="fpn" id="dpMsg" role="status">Ta collection reste sur cet appareil. Pense à l'exporter avant de vider ton navigateur.</p>`}
function dailyPage(){const el=$("vDaily");if(!el||view!="daily")return;clearInterval(DPT);
  if(!DPD&&DPetat!="ko"){dpCharger()}
  const n=dpCollection().length;
  const tete=`<div class="vh"><h2>Daily Pick</h2></div><div class="sttabs"><button type="button" data-dpvue="jour" aria-pressed="${DPvue=="jour"}">Aujourd'hui</button><button type="button" data-dpvue="coll" aria-pressed="${DPvue!="jour"}">Ma collection · ${n}</button></div>`;
  let h;
  if(!DPD&&DPetat!="ko")h=`<p class="empty">Chargement…</p>`;
  else if(!DPD&&DPvue!="coll")h=`<p class="empty">Les fiches sont momentanément indisponibles. <button type="button" class="mchip" data-dpretry>Réessayer</button></p>`;
  else if(DPvue=="fiche"){const f=dpJoueur(DPfiche),x=dpCollection().find(c=>c.id==DPfiche);h=`<button type="button" class="mchip" data-dpvue="retour">← Retour</button>`+(f&&x?dpFicheHTML(f,x.cat):`<p class="empty">${esc(x?x.nom:"Ce joueur")} n'est plus dans le catalogue actuel. Sa carte reste dans ta collection.</p>`)}
  else h=DPvue=="coll"?dpCollHTML():dpJourHTML();
  el.innerHTML=`<div class="wrap dp">${DPvue=="fiche"?"":tete}${h}</div>`;DPanim=false;
  if($("dpCd")){const jour=dpJour(),top=()=>{if(dpJour()!=jour){dailyPage();return}const s=Math.floor(dpReste()/1000);if($("dpCd"))$("dpCd").textContent=`${Math.floor(s/3600)} h ${String(Math.floor(s/60)%60).padStart(2,"0")} min ${String(s%60).padStart(2,"0")} s`};top();DPT=setInterval(()=>{view=="daily"?top():clearInterval(DPT)},1000)}}
let DPavant="jour";
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-dpcat],[data-dpfiche],[data-dpvue],[data-dpsuivre],[data-dpexport],[data-dpretry]");if(!t)return;const d=t.dataset;
  if(d.dpcat){if(dpTirer(d.dpcat)){DPanim=true;dailyPage()}return}
  if(d.dpfiche){DPavant=DPvue;DPfiche=d.dpfiche;DPvue="fiche";dpMesure("daily_fiche");dailyPage();scrollTo(0,0);const h=$("vDaily").querySelector("h2");h&&h.focus({preventScroll:true});return}
  if(d.dpvue){DPvue=d.dpvue=="retour"?DPavant:d.dpvue;dailyPage();return}
  if(d.dpsuivre){const f=dpJoueur(d.dpsuivre);if(!f)return;const i=MON.players.indexOf(f.nom);if(i<0){MON.players.push(f.nom);dpMesure("daily_suivre")}else MON.players.splice(i,1);monSave();monCard();t.setAttribute("aria-pressed",i<0);t.textContent=i<0?"★ Suivi":"☆ Ajouter à Mon NBA";return}
  if("dpretry" in d){DPetat="";dailyPage();return}
  if("dpexport" in d){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(dpEtat())],{type:"application/json"}));a.download="daily-pick-collection.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}});
document.addEventListener("input",e=>{if(e.target.matches&&e.target.matches("[data-dpq]")){DPF.q=e.target.value;$("dpCol").innerHTML=dpGrille()}});
document.addEventListener("change",async e=>{const t=e.target;if(!t.matches)return;
  if(t.matches("[data-dpf]")){DPF[t.dataset.dpf]=t.value;$("dpCol").innerHTML=dpGrille();return}
  if(t.matches("[data-dpimport]")&&t.files[0]){let msg;try{if(t.files[0].size>2e6)throw 0;const lu=dpPropres(JSON.parse(await t.files[0].text()).jours);if(!Object.keys(lu).length)throw 0;const s=dpEtat();let n=0;for(const d in lu)if(!s.jours[d]&&d<=dpJour()){s.jours[d]=lu[d];n++}msg=dpEcrire(s)?`${n} jour${n>1?"s":""} ajouté${n>1?"s":""}. Rien n'a été effacé.`:"Impossible d'enregistrer sur cet appareil."}catch(x){msg="Fichier non reconnu : rien n'a changé."}dailyPage();if($("dpMsg"))$("dpMsg").textContent=msg}});
addEventListener("storage",e=>{if(e.key==DPK){DPmem=null;dailyPage()}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)dailyPage()});
