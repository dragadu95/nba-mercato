/* Accueil : habillage. Les données, la Safe Zone, le radar et les lecteurs viennent des autres modules. */
(()=>{
const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
const photo=n=>{try{return n&&portraitOf(canon(n))}catch(e){return null}};
const item=id=>items.find(o=>o.id==id);
const net=n=>{const p=photo(n);return p&&!p.cadre};
const visage=(L,deja)=>{for(const test of[net,photo])for(const o of L){const n=(o&&o.joueurs||[]).find(n=>test(n)&&!(deja&&deja.has(canon(n))));if(n){deja&&deja.add(canon(n));return canon(n)}}return""};
function stories(){const host=q("#stw");if(!host||q(".ap-st",host)||!ST||!ST.length)return;const deja=new Set(),noms={nuit:"La nuit",essentiel:"L'essentiel",francais:"Français",mercato:"Mercato",blessures:"Blessures"},cats={nuit:"matchs",essentiel:null,francais:"francais",mercato:"mercato",blessures:"blessures"},L=[...items].sort(byDate);
  const ordre=Object.keys(noms),h=ST.map((s,i)=>[s,i]).filter(([s])=>s.id in noms).sort((a,b)=>ordre.indexOf(a[0].id)-ordre.indexOf(b[0].id)).map(([s,i])=>{const n=visage(L.filter(o=>!cats[s.id]||catsOf(o).includes(cats[s.id])),deja);
    return`<button type="button" data-st="${i}" aria-label="Story ${esc(noms[s.id])}"><span class="ap-r">${n?avatar(n,"",64):`<b>${esc(noms[s.id][0])}</b>`}</span>${esc(noms[s.id])}</button>`}).join("");
  if(h)host.insertAdjacentHTML("beforeend",`<div class="ap-st">${h}</div>`)}
function une(){const box=q("#uneH");if(!box)return;qa(".hs>[data-o]",box).forEach(c=>{if(c.dataset.ap)return;const o=item(c.dataset.o);if(!o)return;
  if(/masqué/i.test(c.textContent)){c.dataset.ap="m";return}const n=visage([o]);if(!n)return;const p=photo(n);c.dataset.ap="1";c.classList.add("ap-ph");
  c.style.setProperty("--ph",`url("${vign(p.url,960)}")`);if(p.credit)c.insertAdjacentHTML("beforeend",`<span class="ap-cr">${esc(p.credit)}</span>`)});
  /* la première carte est une carte avec photo */
  const hs=q(".hs",box),a=hs&&q(".ap-ph",hs);if(a&&!hs.dataset.ap){hs.dataset.ap="1";hs.prepend(a);hs.scrollLeft=0;requestAnimationFrame(()=>hs.scrollLeft=0)}}
function francaisListe(){const box=q("#frH");if(!box||box.hidden)return;const cartes=qa(".fr-c",box);if(!cartes.length)return;const L=[];let vus=0;
  for(const c of cartes){const [d,dom]=c.dataset.fm.split("|"),x=((CAL&&CAL.jours&&CAL.jours[d])||[]).find(y=>y.dom==dom)||games.find(g=>g.dom==dom);if(!x)continue;
    for(const n of francais(x,[])){const t=(EFF[nrm(n)]||x.dom),autre=t==x.dom?x.ext:x.dom;if(photo(n))vus++;L.push(`<button type="button" data-fm="${esc(c.dataset.fm)}"><span class="ap-r">${photo(n)?avatar(n,t,54):ecu(t,40)}</span><span><b>${esc(n)}</b><small>${ecu(t,18)} ${esc(t)}</small><small>contre ${esc(shortT(autre))}</small></span><i>›</i></button>`)}}
  const deja=q(".ap-fr",box);if(deja&&deja.dataset.v==String(vus))return;if(L.length){deja&&deja.remove();q(".hs",box).hidden=true;q(".hs",box).insertAdjacentHTML("afterend",`<div class="ap-fr" data-v="${vus}">${L.join("")}</div>`)}}
function fil(){qa("#home .mini[data-o]").forEach(c=>{if(q(".ap-v",c))return;const o=item(c.dataset.o);if(!o)return;const n=/masqué/i.test(q("h3",c).textContent)?"":visage([o]),t=(o.equipes||[])[0];
  c.insertAdjacentHTML("afterbegin",`<span class="ap-v">${n?avatar(n,t,64):t?ecu(t,44):"<b>NBA</b>"}</span>`)})}
/* matchs : deux cartes côte à côte, écussons et sigles, une phrase */
const sig=svg=>(svg&&svg.textContent.trim())||"";
function matchs(){
  qa("#rvRow .rc:not(.cls):not([data-ap])").forEach(c=>{const vs=q(".vs",c),e=vs&&qa("svg",vs);if(!e||e.length<2)return;c.dataset.ap="1";
    vs.innerHTML=`${e[0].outerHTML}<b>${esc(sig(e[0]))}</b><em>vs</em><b>${esc(sig(e[1]))}</b>${e[1].outerHTML}`});
  /* match en direct : même dessin que les matchs terminés (écussons et sigles, puis le score) */
  qa("#dG .game").forEach(c=>{const r=qa(".row",c);if(r.length<2)return;
    /* Safe Zone : le score n'est jamais recopié quand le site le masque ; la carte est refaite dès que cet état change */
    const cache=document.body.classList.contains("nospoil")&&!c.classList.contains("rev")&&!matchVu(c.dataset.k),etat=cache?"m":"v";if(c.dataset.ap===etat)return;c.dataset.ap=etat;qa(":scope>.vs,:scope>.ap-sc,:scope>.ap-go",c).forEach(e=>e.remove());
    const lu=x=>{const e=q("svg",x);return{ecu:e?e.outerHTML:"",ab:e?sig(e):(q(".ab",x)||{}).textContent||"",sc:((q(".sc",x)||{}).textContent||"").trim()}},[a,b]=r.map(lu),connu=!cache&&/^\d+$/.test(a.sc)&&/^\d+$/.test(b.sc);
    c.insertAdjacentHTML("beforeend",`<p class="vs">${a.ecu}<b>${esc(a.ab)}</b><em>vs</em><b>${esc(b.ab)}</b>${b.ecu}</p><p class="ap-sc${connu?"":" ap-m"}">${connu?`${a.sc} – ${b.sc}`:"Score masqué"}</p><span class="ap-go">${c.classList.contains("live")?"Suivre en direct":cache?"Voir le score":"Feuille de match"} ›</span>`)});
  qa(".soir .sm:not([data-ap])").forEach(c=>{const t=qa(".sm-m [data-team]",c).map(b=>b.dataset.team);if(t.length<2)return;c.dataset.ap="1";
    const h=q(".sm-m time",c).textContent,fr=qa("p",c).map(p=>p.textContent).find(x=>/^Français/.test(x));
    c.insertAdjacentHTML("afterbegin",`<p class="vs">${ecu(t[0],30)}<b>${esc(AB[t[0]]||"")}</b><em>vs</em><b>${esc(AB[t[1]]||"")}</b>${ecu(t[1],30)}</p><p class="ap-h">${esc(h)}${q(".lv-go",c)&&!/EN COURS/.test((q(".sm-k",c)||{}).textContent||"")?" · En direct":""}</p>${fr?`<p class="ap-f">${esc((fr.match(/^Français[^:]*:\s*([^.]*)/)||[,""])[1])}</p>`:""}`);
    /* la phrase sur les Français est déjà en tête de carte : on ne la répète pas dans le détail */
    qa("p:not([class])",c).forEach(p=>{const reste=p.textContent.replace(/^Français[^:]*:[^.]*\.\s*/,"");if(reste!==p.textContent){p.textContent=reste;p.hidden=!reste}});
    if(qa("p",c).some(p=>!/^(vs|ap-h|ap-f)$/.test(p.className)&&!p.hidden))c.insertAdjacentHTML("beforeend",`<button type="button" class="ap-plus" aria-expanded="false">Infos ▾</button>`)});
  const row=q("#rvRow"),box=q("#mx");if(!row||!box)return;
  const rang=q(".night>.wrap",box),nl=String(qa("#dG .game",box).length);if(rang&&rang.dataset.nl!==nl){rang.dataset.nl=nl;rang.scrollLeft=0;requestAnimationFrame(()=>rang.scrollLeft=0)}const stats=q('#vHome [data-go="stats"]',box);
  if(stats&&!q(".ap-cl",box))(q(".night",box)||box).insertAdjacentHTML("beforeend",`<button type="button" class="ap-cl" data-go="stats">Classement &amp; leaders <span>→</span></button>`);
  qa('.mx-on [role="tab"]').forEach(b=>{const m=b.textContent.match(/^(.*?)\s*·\s*(\d+)$/);if(m&&!q("span",b))b.innerHTML=`${esc(m[1])} <span class="ap-n">${m[2]}</span>`});
  const z=q(".mx-t .nsp");if(z&&/activée/.test(z.textContent)&&!/désactivée/.test(z.textContent))z.textContent="🛡 Safe Zone"}
/* joueur le plus cité d'une équipe parmi ceux qui ont une photo */
function vedette(t){const n=new Map();for(const o of items)for(const j of o.joueurs||[]){const c=canon(j);if(EFF[nrm(c)]==t&&photo(c))n.set(c,(n.get(c)||0)+1)}
  return [...n].sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||""}
/* Safe Zone : la miniature d'origine peut montrer le résultat ; on la remplace par les deux affiches, avec le choix de la voir */
function visuel(v){const img=q("#apSh .st-img");if(!img||!img.matches(".st-neutre,.st-portrait")||img.dataset.apvu)return;
  const E=v.equipe&&v.adversaire?[v.equipe,v.adversaire]:(v.equipes||[]).slice(0,2);if(E.length<2)return;
  const nb=String(E.filter(t=>vedette(t)).length),ancien=q(".ap-duo",img);if(ancien&&img.dataset.n==nb)return;ancien&&ancien.remove();q("#apSh .ap-mn")?.remove();img.dataset.n=nb;
  const cote=t=>{const n=vedette(t),p=n&&photo(n);return`<span style="--t:${(COL[t]||["#333"])[0]}">${p?`<u style="background-image:url('${esc(vign(p.url,960))}')"></u>`:""}${ecu(t,p?34:72)}</span>`};
  img.style.backgroundImage="";img.insertAdjacentHTML("afterbegin",`<span class="ap-duo">${E.map(cote).join("")}<b>VS</b></span>`);
  const cr=E.map(t=>{const n=vedette(t),p=n&&photo(n);return p&&p.credit?`${n} : ${p.credit}`:""}).filter(Boolean).join(" · ");
  img.closest(".st-v").insertAdjacentHTML("afterend",`<p class="ap-mn">${cr?`<span class="ap-cr">${esc(cr)}</span>`:""}<button type="button" data-apmin="${esc(v.youtubeId)}">Voir la miniature d’origine (peut montrer le résultat)</button></p>`)}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-apmin]");if(!b)return;const img=q("#apSh .st-img");img.dataset.apvu="1";q(".ap-duo",img)?.remove();
  img.style.backgroundImage=`url(https://i.ytimg.com/vi/${encodeURIComponent(b.dataset.apmin)}/hqdefault.jpg)`;img.style.backgroundSize="cover";img.style.backgroundPosition="center";b.closest(".ap-mn").remove()});
let stV=null;
let stEnCours=false;
async function showtime(){const rr=q("#frH");if(!rr||stEnCours||!q("#vHome").offsetParent||!items.length)return;const c=q("#apSh");if(c){if(c.dataset.p===String(!!(stV&&szProt(stV.publie)))){stV&&visuel(stV);return}c.remove()}stEnCours=true;
  try{await stPrep();const L=[...STA].filter(v=>ST_JEU.includes(stCat(v))&&!v.compil&&!VBAD[v.youtubeId]).sort((a,b)=>String(b.publie).localeCompare(String(a.publie)));
    if(L.length&&!q("#apSh"))q("#oaHome").parentNode.insertAdjacentHTML("beforebegin",`<div class="wrap" id="apSh"><div class="sec-h"><h2>NBA <span>Showtime</span></h2><button class="all" type="button" data-apsh>Tout voir →</button></div><div class="st">${stCarte(L[0],true)}</div></div>`),stV=L[0],q("#apSh").dataset.p=String(!!szProt(stV.publie)),visuel(stV)}catch(e){console.error(e)}stEnCours=false}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".ap-plus");if(!b)return;const o=b.closest(".sm").classList.toggle("ap-o");b.setAttribute("aria-expanded",o);b.textContent=o?"Infos ▴":"Infos ▾"});
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-apsh]")){go("videos");setTimeout(()=>{const b=q('[data-sto="st"]');b&&b.click()},200)}});
let prevu=false;
function passe(){prevu=false;for(const f of[matchs,stories,une,francaisListe,fil,showtime])try{f()}catch(e){console.error(f.name,e)}}
const prevoir=()=>{if(!prevu){prevu=true;setTimeout(passe,60)}};
/* ce qui change la hauteur (stories, cartes de match) est habillé avant que l'écran soit peint : rien ne saute.
   Les deux fonctions ne refont jamais ce qui est déjà habillé. */
const avantPeinture=()=>{for(const f of[stories,matchs])try{f()}catch(e){console.error(f.name,e)}prevoir()};
new MutationObserver(avantPeinture).observe(q("#vHome"),{childList:true,subtree:true});
new MutationObserver(prevoir).observe(document.body,{attributes:true,attributeFilter:["class"]});document.addEventListener("click",prevoir);[500,1500,4000,8000,14000].forEach(t=>setTimeout(passe,t));
})();
