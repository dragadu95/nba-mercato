/* Pick & Scroll · Le fil */
/* le fil */
let NLU=false;const dejaLu=o=>{const e=PG.etat("a:"+o.id);return e!="maj"&&(e=="fini"||LUS.has(o.id))};
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-nlu]")){NLU=!NLU;LIM=30;list()}});
function chips(){const n={};CATS.forEach(([k])=>n[k]=0);const T=[...items].sort(byDate);n.tout=seuls(T).length;CATS.forEach(([k])=>{if(k!="tout"&&k!="fav")n[k]=seuls(T.filter(o=>catsOf(o).includes(k))).length});items.forEach(o=>{if(favs.has(o.id))n.fav++});n.fav+=ARCH.filter(o=>favs.has(o.id)).length;
  $("cats").innerHTML=`<button class="chip nlu" type="button" data-nlu aria-pressed="${NLU}">Non lus</button>`+CATS.map(([k,l])=>`<button class="chip" type="button" data-c="${k}" aria-pressed="${cat==k}">${l} <span style="opacity:.6;font-size:12px">${n[k]}</span></button>`).join("")}
/* Le fil : les infos d'un même match sont réunies sous son affiche */
function matchDe(o,idx){if(isGrand(o)||o.rumeur)return null;const c=catsOf(o),e=o.equipes||[];
  if(c.includes("mercato")||!(e.length==2||(e.length==1&&c.includes("matchs"))))return null;
  const t=Date.parse(dkey(o.date));let best=null,bd=2;
  (idx[e[0]]||[]).forEach(g=>{if(e[1]&&g.x.dom!=e[1]&&g.x.ext!=e[1])return;const d=Math.abs(t-Date.parse(g.x.dateParis))/864e5;if(d<bd){bd=d;best=g}});return best}
function matchHead(g){const x=g.x,fk=feuilleKey(g.d,x),masque=matchMasque(cleMatch(g.d,x.dom)),sc=!masque&&x.sExt!=null&&x.sDom!=null;
  const eq=(t,v)=>`<button type="button" class="mf-t" data-team="${esc(t)}">${esc(shortT(t))}${sc?` <b>${v}</b>`:""}</button>`,
    ec=t=>`<button type="button" class="mf-e" data-team="${esc(t)}" aria-label="${esc(shortT(t))}">${ecu(t,34)}</button>`;
  return `<header class="mf-h"><div class="mf-ec">${ec(x.ext)}${ec(x.dom)}</div><div class="mf-c"><div class="mf-r">${eq(x.ext,x.sExt)}<em>–</em>${eq(x.dom,x.sDom)}</div><p class="mf-d">${fk?`<button type="button" class="mf-f" data-fm="${esc(fk)}">Feuille de match ›</button>`:""}<span>${esc(nightLabel(g.d).replace(/janvier|février|septembre|octobre|novembre|décembre/,m=>({janvier:"janv.",février:"févr.",septembre:"sept.",octobre:"oct.",novembre:"nov.",décembre:"déc."})[m]))}</span></p></div>${masque&&x.sExt!=null?'<span class="mf-m">🔒 Score masqué</span>':""}</header>`}
/* un match : l'article principal en entier, les autres en lignes compactes ; au-delà de trois, le reste se déplie */
function groupeMatch(A){const cp=(o,i)=>mini(o,true).replace('class="mini ','class="mini cp ').replace("<h3>Résumé du match (masqué)</h3>","<h3>Autre récit du match (masqué)</h3>");
  return mini(A[0],true)+A.slice(1,3).map(cp).join("")+(A.length>3?`<details class="mf-p"><summary>${A.length>4?`${A.length-3} autres articles`:"1 autre article"} sur ce match</summary>${A.slice(3).map(cp).join("")}</details>`:"")}
function groupeEv(e,A){const T=[...new Set([].concat(e.tete.rumeur||[]).flatMap(r=>r.equipes||[]).concat(e.tete.equipes||[]))].slice(0,2),L=[e.tete,...A.filter(o=>o!=e.tete).sort(byDate)],n=sourcesDe(L).length,
    cp=o=>mini(o).replace('class="mini ','class="mini cp ').replace('<span class="s">',`<span class="s"><b class="evr">${esc(evRole(e,o))}</b>`).replace(/<span class="evl">.*?<\/span>/,"");
  return`<section class="mf mf-ev"><header class="mf-h"><div class="mf-ec">${T.map(t=>`<button type="button" class="mf-e" data-team="${esc(t)}" aria-label="${esc(shortT(t))}">${ecu(t,34)}</button>`).join("")}</div><div class="mf-c"><div class="mf-r"><b class="mf-ti">${catsOf(e.tete).includes("blessures")&&!catsOf(e.tete).includes("mercato")?"Blessure":"Événement"} · ${esc(e.P.slice(0,2).join(", "))}</b></div><p class="mf-d"><span>${L.length} articles · ${n} source${n>1?"s":""}</span></p></div></header>${mini(L[0]).replace(/<span class="evl">.*?<\/span>/,"")}${L.slice(1,3).map(cp).join("")}${L.length>3?`<details class="mf-p"><summary>${L.length>4?`${L.length-3} autres articles`:"1 autre article"} sur cet événement</summary>${L.slice(3).map(cp).join("")}</details>`:""}</section>`}
/* calendrier rangé par équipe, refait seulement quand il change */
let IDX=null;function calIdx(){if(IDX&&IDX.c===CAL)return IDX.i;const i={};Object.keys((CAL||{}).jours||{}).forEach(d=>(CAL.jours[d]||[]).forEach(x=>[x.dom,x.ext].forEach(t=>(i[t]=i[t]||[]).push({d,x}))));IDX={c:CAL,i};return i}
function parMatch(L,fav){if(!L.length&&NLU)return'<p class="empty"><b>Tu as tout lu ici</b>Désactive « Non lus » pour revoir la liste.</p>';if(!L.length||!CAL)return grouped(L,fav);
  const idx=calIdx();
  const M=new Map(),rest=[],ids=new Set(L.map(o=>o.id));L.forEach(o=>{const g=matchDe(o,idx);
    /* un événement majeur se lit d'un bloc, comme un match : l'info principale, puis ce qui a suivi */
    const e=!g&&evenementDe(o);if(e&&ids.has(e.tete.id)&&e.L.filter(x=>ids.has(x.id)).length>1){const k="ev|"+e.tete.id;if(!M.has(k))M.set(k,{e,A:[],jour:dkey(o.date)});M.get(k).A.push(o);return}
    if(!g){rest.push(o);return}const k=g.d+"|"+g.x.dom;if(!M.has(k))M.set(k,{g,A:[],jour:dkey(o.date)});M.get(k).A.push(o)});
  const days={},day=d=>days[d]||(days[d]={gf:[],m:[],r:[]});
  M.forEach(v=>day(v.jour).m.push(v));rest.forEach(o=>day(dkey(o.date))[isGrand(o)?"gf":"r"].push(o));
  return Object.keys(days).sort().reverse().map(d=>{const D=days[d];return `<p class="day">${esc(dayLabel(d))}</p>`+D.gf.map(gfCard).join("")+D.m.map(v=>v.e?groupeEv(v.e,v.A):`<section class="mf">${matchHead(v.g)}${groupeMatch(v.A)}</section>`).join("")+(D.r.length&&D.m.length?'<p class="mf-a">Autres infos</p>':"")+D.r.map(mini).join("")}).join("")}
let LIM=30,LIMC="";
document.addEventListener("click",e=>{if(e.target.closest("#plus")){LIM+=30;list()}});
/* plusieurs articles sur un même dossier : le plus récent reste, les précédents se déplient */
const DOS=new Set(),dosDe=o=>{const r=[].concat(o.rumeur||[])[0];return r&&r.dossier&&!evenementDe(o)&&!isGrand(o)&&!catsOf(o).includes("matchs")?r.dossier:""};
function parDossier(L){const M=new Map(),out=[];L.forEach(o=>{const d=dosDe(o);if(d&&M.has(d))M.get(d).push(o);else{if(d)M.set(d,[]);out.push(o)}});return{out,M}}
function deplie(html,M,L){L.forEach(o=>{const d=dosDe(o),A=d&&M.get(d);if(!A||!A.length)return;const debut=html.indexOf('data-o="'+esc(o.id)+'"');if(debut<0)return;const fin=html.indexOf("</button>",debut)+9;
  html=html.slice(0,fin)+`<button type="button" class="dos" data-dos="${esc(d)}" aria-expanded="${DOS.has(d)}">${DOS.has(d)?"Replier":A.length+(A.length>1?" articles précédents":" article précédent")+" sur ce dossier"}</button>`+(DOS.has(d)?`<div class="dos-l">${A.map(x=>mini(x)).join("")}</div>`:"")+html.slice(fin)});return html}
document.addEventListener("click",e=>{const b=e.target.closest("[data-dos]");if(!b)return;const d=b.dataset.dos;DOS.has(d)?DOS.delete(d):DOS.add(d);const y=scrollY;list();scrollTo(0,y);const n=document.querySelector('[data-dos="'+CSS.escape(d)+'"]');if(n)n.focus({preventScroll:true})});
function list(){chips();if(LIMC!==cat){LIMC=cat;LIM=30}const fav=cat=="fav";const L=(fav?items.concat(ARCH):items).filter(o=>(fav?favs.has(o.id):cat=="tout"||catsOf(o).includes(cat))&&(!NLU||!dejaLu(o))).sort(byDate),U=fav?L:seuls(L);
  $("lT").textContent=fav?"Gardés":cat=="tout"?"Le fil":CL[cat];$("lP").textContent=U.length+(NLU?" non lue"+(U.length>1?"s":""):" info"+(U.length>1?"s":""))+(fav?" gardées dans ce navigateur":"");$("list").innerHTML=(fav?parMatch(L.slice(0,LIM),fav):(({out,M})=>deplie(parMatch(out.slice(0,LIM),fav),M,out.slice(0,LIM)))(parDossier(U)))+((n=>n>LIM?`<button type="button" class="more" id="plus">Voir plus (${n-LIM} restantes)</button>`:"")(fav?L.length:parDossier(U).out.length));poserGardes();if(view=="list")dlSet()}
const GARDE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z"/></svg>';
const etatGarde=(b,id)=>{const g=favs.has(id);b.setAttribute("aria-pressed",g);b.setAttribute("aria-label",g?"Retirer des articles gardés":"Garder cet article")};
function poserGardes(){const L=document.getElementById("list");if(nsOn()&&L.querySelector(".mini,.gf"))L.insertAdjacentHTML("afterbegin",'<p class="fr-sz">🔒 Safe Zone active : scores et résultats masqués</p>');document.querySelectorAll("#list .mini,#list .gf").forEach(m=>{const w=document.createElement("div"),b=document.createElement("button");w.className="fr"+(m.classList.contains("gf")?" fr-g":"");b.type="button";b.className="fr-g1";b.dataset.ffav=m.dataset.o;b.innerHTML=GARDE;etatGarde(b,m.dataset.o);m.replaceWith(w);w.append(m,b)})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-ffav]");if(!b)return;const id=b.dataset.ffav;favs.has(id)?favs.delete(id):favs.add(id);try{localStorage.setItem("nba:fav",JSON.stringify([...favs]))}catch(x){}gardes();if(cat=="fav"){const y=scrollY;list();scrollTo(0,y)}else{etatGarde(b,id);chips()}});
function search(){const q=$("q").value.trim().toLowerCase(),tm=$("team").value;$("sTeam").innerHTML=tm?`<button class="teamgo ecu-t" type="button" data-team="${esc(tm)}">${ecu(tm,22)}Page de l'équipe : ${esc(shortT(tm))} →</button>`:"";if(!q&&!tm){$("slist").innerHTML='<p class="empty">Tape un nom de joueur ou choisis une équipe.</p>';return}
  if(q.length>=1)$("sTeam").innerHTML+=sgHtml($("q").value);
  const L=items.filter(o=>(!tm||(o.equipes||[]).includes(tm))&&(!q||[o._t,o._r,o.source,...(o.equipes||[]),...(o.joueurs||[])].join(" ").toLowerCase().includes(q))).sort(byDate);
  /* surnoms (wemby, steph…) : les infos du joueur ou de l'équipe reconnus, même si le surnom n'est pas écrit */
  if(q){const R=sgFind(q),al=ALIAS[R.q],noms=al?[al]:(!L.length&&!R.fz&&R.p.length?[R.p[0]]:[]);
    if(noms.length)items.forEach(o=>{if(!L.includes(o)&&(!tm||(o.equipes||[]).includes(tm))&&[...(o.joueurs||[]),...(o.equipes||[])].some(n=>noms.includes(n)))L.push(o)});L.sort(byDate)}
  $("slist").innerHTML=L.length||!q?grouped(L):($("sTeam").querySelector(".sg")?"":grouped(L))}
