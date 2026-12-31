/* Page d'essai de l'accueil : habillage seulement. Les données, la Safe Zone, le radar et les lecteurs sont ceux du site. */
(()=>{
const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
const photo=n=>{try{return n&&portraitOf(canon(n))}catch(e){return null}};
const item=id=>items.find(o=>o.id==id);
const visage=(L,deja)=>{for(const o of L){const n=(o&&o.joueurs||[]).find(n=>photo(n)&&!(deja&&deja.has(canon(n))));if(n){deja&&deja.add(canon(n));return canon(n)}}return""};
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
let stEnCours=false;
async function showtime(){const rr=q("#frH");if(!rr||q("#apSh")||stEnCours)return;stEnCours=true;
  try{await stPrep();const L=[...STA].filter(v=>ST_JEU.includes(stCat(v))&&!v.compil&&!VBAD[v.youtubeId]).sort((a,b)=>String(b.publie).localeCompare(String(a.publie)));
    if(L.length&&!q("#apSh"))q("#oaHome").parentNode.insertAdjacentHTML("beforebegin",`<div class="wrap" id="apSh"><div class="sec-h"><h2>NBA <span>Showtime</span></h2><button class="all" type="button" data-apsh>Tout voir →</button></div><div class="st">${stCarte(L[0],true)}</div></div>`)}catch(e){console.error(e)}stEnCours=false}
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-apsh]")){go("videos");setTimeout(()=>{const b=q('[data-sto="st"]');b&&b.click()},200)}});
let prevu=false;
function passe(){prevu=false;for(const f of[stories,une,francaisListe,fil,showtime])try{f()}catch(e){console.error(f.name,e)}}
const prevoir=()=>{if(!prevu){prevu=true;setTimeout(passe,60)}};
new MutationObserver(prevoir).observe(q("#vHome"),{childList:true,subtree:true});[500,1500,4000,8000,14000].forEach(t=>setTimeout(passe,t));
})();
