/* Pick & Scroll · Accueil : onglets des matchs, Français du jour, Le fil en un bloc */
(()=>{const m=$("mx");if(!m)return;let prevu=false;
/* le nombre de matchs sur chaque onglet ; les affiches « à venir » ajoutées dans #games ne comptent que s’il n’y a aucun match de la nuit */
function compter(){const nuit=document.querySelectorAll("#rvRow>.rc:not(.cls)").length||document.querySelectorAll("#games article[data-k]:not(.soon)").length||document.querySelectorAll("#games article.soon").length,soirs=document.querySelectorAll("#soir .sm").length;
  $("mxN").textContent="La nuit"+(nuit?" · "+nuit:"");$("mxS").textContent="Ce soir"+(soirs?" · "+soirs:"")}
/* les Français : de la nuit (statistiques des feuilles, masquées par la Safe Zone) ou de la soirée (affiches) */
function francaisDuJour(){const box=$("frH");if(!box)return;const proch=soiree(),/* un match de la soirée a commencé : « cette nuit », c’est elle, plus la précédente */
    enCours=!!proch&&proch.L.some(x=>x.commence)&&proch.d>dkey((J.scores||{}).date||""),soirOn=m.dataset.on=="soir"||enCours,S=soirOn?proch:null,d=soirOn?S&&S.d:dkey((J.scores||{}).date||""),L=soirOn?(S?S.L:[]):games;
  const C=[];for(const x of L||[]){const noms=francais(x,soirOn?absences(d,x):[]);if(!noms.length)continue;const k=d+"|"+x.dom,affiche=shortT(x.ext)+" – "+shortT(x.dom);
    let haut=soirOn?x.h:"Cette nuit",qui=noms.map(n=>n.split(" ").slice(1).join(" ")||n).join(", ");
    if(!soirOn){const f=FEU[k];if(f&&f.equipes&&!(nsOn()&&szProt(d))){const J_=f.equipes.flatMap(e=>e.joueurs||[]).filter(j=>noms.includes(canon(j.joueur))&&j.mp&&j.mp!="0:00"&&j.pts!=null);
        if(!J_.length)continue;qui=J_.map(j=>(canon(j.joueur).split(" ").slice(1).join(" ")||j.joueur)+" "+j.pts+" pts").join(", ");haut=J_.length==1?(J_[0].trb??"–")+" reb · "+(J_[0].ast??"–")+" pd":"Cette nuit"}
      else if(nsOn()&&szProt(d))haut="Stats masquées"}
    C.push(`<button type="button" class="fr-c" data-fm="${esc(k)}"><b>${esc(haut)}</b><span>${esc(qui)}</span><small>${esc(affiche)}</small></button>`)}
  box.hidden=!C.length;const h=C.length?`<section aria-labelledby="frT"><div class="sec-h"><h2 id="frT">Les <span>Français</span> ${soirOn&&!enCours?"ce soir":"cette nuit"}</h2><small>${C.length} affiche${C.length>1?"s":""}</small></div><div class="hs">${C.join("")}</div></section>`:"";
  if(box.dataset.h!=h){box.dataset.h=h;box.innerHTML=h}
  if(!soirOn&&C.length&&!(nsOn()&&szProt(d))&&!(games||[]).every(x=>FEU[d+"|"+x.dom])&&box.dataset.d!=d){box.dataset.d=d;ensureRec().then(prevoir)}}
function prevoir(){if(prevu)return;prevu=true;queueMicrotask(()=>{prevu=false;try{ordreAccueil();compter();francaisDuJour()}catch(e){console.error(e)}})}
const obs=new MutationObserver(prevoir);for(const id of["soir","rvRow","games"])obs.observe($(id),{childList:true,subtree:id=="soir"});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-mx],[data-fil]");if(!t)return;
  if(t.dataset.mx){MXC=t.dataset.mx;prevoir()}else{FILC=t.dataset.fil;filChoix()}});
prevoir()})();
/* Le fil : une rubrique à la fois, choisie par sa puce */
var FILC="";
function filChoix(){const b=$("home"),S=[...b.querySelectorAll(".shelf")];if(!S.length)return;const c=S.some(s=>s.dataset.c==FILC)?FILC:S[0].dataset.c;
  S.forEach(s=>s.hidden=s.dataset.c!=c);b.querySelectorAll("[data-fil]").forEach(p=>p.setAttribute("aria-pressed",p.dataset.fil==c));
  const t=b.querySelector(".fil-tout");if(c=="mon"){t.dataset.go="mon";delete t.dataset.cat}else{t.dataset.cat=c;delete t.dataset.go}}
function filHTML(R){if(!R.length)return"";queueMicrotask(filChoix);
  return `<section class="fil" aria-labelledby="filH"><div class="sec-h"><h2 id="filH">Le <span>fil</span></h2><button class="all fil-tout" type="button">Tout voir →</button></div><div class="fil-p" role="group" aria-label="Rubriques du fil">${R.map(r=>`<button type="button" class="chip" data-fil="${r.c}">${esc(r.t)}${r.c=="mon"?"":" "+r.n}</button>`).join("")}</div><div class="shelves">${R.map(r=>`<div class="shelf" data-c="${r.c}" hidden>${r.h}</div>`).join("")}</div></section>`}
/* le menu reste ouvert quand la page se met à jour, et se referme après un choix */
document.addEventListener("click",e=>{const d=document.querySelector("#stw .mcu-menu[open]");if(d&&(!d.contains(e.target)||e.target.closest("[data-cu]")))d.open=false},true);
