/* Pick & Scroll · NBA Pulse */
/* Les tendances calculées par scripts/pulse.py (règles fixes, sans IA), montrées là où elles servent. Rien n'est recalculé ni deviné ici. */
let PU=null,puCharge=null;
const PUN={progression:["En hausse","h"],revelation:["Révélation","h"],souscote:["Sous-coté","h"],role:["Rôle","n"],serie:["Série","h"],inhabituel:["Perf inhabituelle","n"],baisse:["En retrait","b"],
  forme:["En forme","h"],difficulte:["En difficulté","b"],attaque_hausse:["Attaque en hausse","h"],attaque_baisse:["Attaque en baisse","b"],defense_hausse:["Défense en hausse","h"],defense_baisse:["Défense en baisse","b"]};
const pulseZone=o=>`<section class="pu" data-pu="${esc(JSON.stringify(o||{}))}"></section>`;
const puDonnees=()=>puCharge||(puCharge=fetch("stats/pulse.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{PU=j&&Array.isArray(j.joueurs)&&Array.isArray(j.equipes)?j:{joueurs:[],equipes:[]}}).catch(()=>{puCharge=null}));
const puVoile=()=>nsOn()&&!RV.has("pulse");
/* un seul signal par joueur ou équipe dans une même liste, le plus fort d'abord */
function puChoisir(o){if(!PU)return[];const N=o.n&&new Set(o.n.map(canon)),E=o.e&&new Set(o.e),filtre=N||E,
    ok=s=>(!filtre||(s.joueur?N&&N.has(canon(s.joueur))||E&&!o.equipesSeules&&E.has(s.equipe):E&&E.has(s.equipe)))&&(!o.voir||(o.voir=="equipes"?!s.joueur:o.voir=="jeunes"?s.joueur&&s.jeune:!!s.joueur));
  const vu=new Set(),L=PU.joueurs.concat(PU.equipes).filter(ok).sort((a,b)=>(N&&N.has(canon(b.joueur||""))?1:0)-(N&&N.has(canon(a.joueur||""))?1:0)||b.force-a.force).filter(s=>{const k=s.joueur||"é:"+s.equipe;if(vu.has(k))return false;vu.add(k);return true});
  /* vue d'ensemble : la variété avant la répétition d'un même type de signal */
  if(!filtre){const n={};return L.map(s=>[n[s.type]=(n[s.type]||0)+1,s]).sort((a,b)=>a[0]-b[0]||b[1].force-a[1].force).map(x=>x[1])}
  return L}
const puVal=v=>v==null?"–":String(v).replace(".",",");
const puJour=d=>new Date(d+"T12:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"}).replace(J1,"1er ");
function puCarte(s){const [lib,ton]=PUN[s.type]||["Signal","n"],j=s.joueur&&canon(s.joueur),obs=j&&typeof scEtat=="function"&&scEtat().obs[j];
  return`<article class="pu-c ${ton}"><header>${j?avatar(j,s.equipe,40):ecu(s.equipe,40)}<button type="button" ${j?`data-player="${esc(j)}"`:`data-team="${esc(s.equipe)}"`}><b>${esc(j||shortT(s.equipe))}</b><small>${j?esc(shortT(s.equipe))+(s.jeune?" · jeune joueur":""):"Équipe"}</small></button><span class="pu-t">${esc(lib)}</span></header><p>${esc(s.texte)}</p>
  <table><thead><tr><th></th><th>${s.recent.n} derniers</th><th>${s.recent.n} d'avant</th><th>Saison</th></tr></thead><tbody>${s.chiffres.map(([l,a,b,c])=>`<tr><th>${esc(l)}</th><td>${puVal(a)}</td><td>${puVal(b)}</td><td>${puVal(c)}</td></tr>`).join("")}</tbody></table>
  <footer><small>Du ${esc(puJour(s.recent.du))} au ${esc(puJour(s.recent.au))} · comparé à ${s.saison} matchs plus tôt dans la saison</small>${j?obs?'<small class="pu-o">✓ Sous observation</small>':`<button type="button" class="mchip" data-pobs="${esc(j)}">Observer</button>`:""}</footer></article>`}
const puEtat=new Map();
function puRemplir(){const Z=document.querySelectorAll("section[data-pu]");if(!Z.length)return;if(!PU){puDonnees().then(()=>{if(PU)puRemplir()});return}
  for(const z of Z){const o=JSON.parse(z.dataset.pu),id=z.dataset.pu,vue=puEtat.get(id)||{},voir=vue.voir||o.voir||"",L=puChoisir(Object.assign({},o,{voir})),
      max=vue.tout?30:o.max||3,etat=[puVoile(),voir,vue.tout,L.length,PU.au,typeof scEtat=="function"?Object.keys(scEtat().obs).length:0].join("|");
    if(z.dataset.etat==etat)continue;z.dataset.etat=etat;
    if(!L.length&&!o.onglets){z.innerHTML="";continue}
    const tete=`<h3 class="msec">NBA Pulse<small>${o.n||o.e?"tendances":"au "+esc(puJour(PU.au))}</small></h3>`;
    if(puVoile()){z.innerHTML=tete+`<button type="button" class="mchip" data-sz="pulse">🛡 Tendances masquées : afficher</button>`;continue}
    z.innerHTML=tete+(o.onglets?`<div class="mchips" role="group" aria-label="Filtrer les tendances">${[["","Tout"],["joueurs","Joueurs"],["jeunes","Jeunes"],["equipes","Équipes"]].map(([k,l])=>`<button type="button" class="mchip${voir==k?" on":""}" data-puvoir="${k}" aria-pressed="${voir==k}">${l}</button>`).join("")}</div>`:"")
      +(L.length?L.slice(0,max).map(puCarte).join(""):'<p class="fpn">Aucun signal assez solide dans cette catégorie.</p>')
      +(o.onglets&&L.length>max?`<button type="button" class="mnplus" data-puplus>Voir plus de tendances</button>`:"")
      +`<p class="fpn">Règles fixes appliquées aux feuilles de match, sans IA. Au moins 10 matchs joués ; les retours d'absence ne sont pas comptés comme des tendances.</p>`}}
let puPrevu=false;
const puPrevoir=()=>{if(!puPrevu){puPrevu=true;setTimeout(()=>{puPrevu=false;sur(puRemplir)},40)}};
new MutationObserver(puPrevoir).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","hidden"]});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-puvoir],[data-puplus],[data-pobs]");
  if(!t){puPrevoir();return}const z=t.closest("section[data-pu]"),id=z&&z.dataset.pu;
  if(t.dataset.pobs){const n=t.dataset.pobs;ensureFeu().then(()=>{sur(()=>scObserver(n,"pulse"));puPrevoir()});return}
  const v=puEtat.get(id)||{};if(t.hasAttribute("data-puplus"))v.tout=true;else{v.voir=t.dataset.puvoir;v.tout=false}puEtat.set(id,v);puPrevoir()});
puPrevoir();
