/* Pick & Scroll · Liens partageables, partage et clavier */
/* Liens profonds : #/joueur/nom, #/equipe/nom, #/article/id. Partageables, le bouton retour fonctionne. */
const slugD=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
const TITRE0=document.title;
/* identifiant neutre d'un article (mêmes lettres que scripts/pages.py) : les adresses ne contiennent jamais le titre, donc jamais le score */
function codeA(id){let h=2166136261;for(const c of new TextEncoder().encode(String(id))){h^=c;h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,"0")}
const STU={c:"classement",l:"leaders",k:"calendrier"},VUT={list:"Le fil",videos:"À revoir",radar:"Radar des rumeurs",stats:"Stats",mon:"Mon NBA",team:"Équipe",daily:"Découvrir"};
let fmKey="";
/* Partage : la page statique (avec aperçu) quand elle ne peut rien dévoiler, sinon le lien direct dans l'appli (aperçu neutre) */
const SITE="https://pickandscroll.fr/";
function lienPartage(k){
  if(k=="article"){const o=items.find(x=>x.id==openId);if(!o)return null;const s=szSens(o);
    return{url:SITE+"a/"+codeA(o.id)+"/",title:s?"Pick & Scroll · une info NBA (sans spoiler)":o._t}}
  if(k=="match"&&fmKey){const [d,h]=fmKey.split("|");return{url:SITE+"#/match/"+d+"/"+slugD(h),title:"Pick & Scroll · feuille de match ("+shortT(h)+")"}}
  if(k=="joueur"&&curPlayer)return{url:SITE+"joueur/"+slugD(curPlayer)+"/",title:curPlayer+" · Pick & Scroll"};
  return null}
async function partager(b){const l=lienPartage(b.dataset.share)||(b.dataset.url?{url:SITE+b.dataset.url,title:b.dataset.titre}:null);if(!l)return;
  const dit=t=>{const a=b.textContent;b.textContent=t;setTimeout(()=>{b.textContent=a},2000)};
  try{if(navigator.share){await navigator.share({title:l.title,url:l.url});window.cuPing&&cuPing("partage-"+(b.dataset.share||"dossier"));return}}catch(e){if(e&&e.name=="AbortError")return}
  try{await navigator.clipboard.writeText(l.url);dit("Lien copié ✓");window.cuPing&&cuPing("partage-"+(b.dataset.share||"dossier"))}catch(e){prompt("Copie ce lien :",l.url)}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-share]");if(b)partager(b)});
function dlHash(){if(!$("rd").hidden&&openId)return"#/article/"+codeA(openId);
  if($("rrOv")&&!$("rrOv").hidden&&window.radarCle)return"#/radar/"+window.radarCle;
  if(!$("fmd").hidden&&fmKey){const [d,h]=fmKey.split("|");return"#/match/"+d+"/"+slugD(h)}
  if(view=="player"&&curPlayer)return"#/joueur/"+slugD(curPlayer);
  if(view=="team")return"#/equipe"+(curTeam&&!teamPick?"/"+slugD(curTeam):"");
  if(view=="list")return"#/fil"+(cat!="tout"?"/"+cat:"");
  if(view=="stats")return"#/stats/"+STU[stTab];
  return view=="videos"?($("vVideos").classList.contains("oa-on")?"#/on-air":"#/videos"):view=="radar"?"#/radar":view=="mon"?"#/mon-nba":view=="daily"?"#/decouvrir":""}
function dlSet(){try{if(!dlFait)return;const h=dlHash(),u=location.pathname+location.search+h;if(location.hash!=h&&(h||location.hash))history.replaceState(history.state,"",u);
  const ov=$("rrOv"),o=!$("rd").hidden&&openId&&items.find(x=>x.id==openId);
  /* onglet, historique et partage du navigateur : jamais le titre d'un résultat tant que la Safe Zone est active */
  const n=o?(nsOn()&&szSens(o)?"Une info NBA (sans spoiler)":o.titre):ov&&!ov.hidden?$("rrT").textContent+" · dossier mercato":!$("fmd").hidden&&fmKey&&!FM&&!LV?$("fmT").textContent:view=="player"?curPlayer:view=="team"&&curTeam&&!teamPick?curTeam:VUT[view];
  document.title=n?n+" · Pick & Scroll":TITRE0}catch(e){}}
function dlOpen(){const m=/^#\/([a-z-]+)(?:\/(.+))?$/.exec(location.hash);if(!m)return false;const k=m[1],v=decodeURIComponent(m[2]||"");
  if(k=="article"){const o=items.concat(ARCH).find(x=>x.id==v||codeA(x.id)==v);
    if(!o){if(!items.length||J.leger)return false;go("list","tout");if(!$("lRetire"))$("list").insertAdjacentHTML("beforebegin",'<p class="empty" id="lRetire" role="status"><b>Cette actu n\u2019est plus en ligne</b>Les actus sont retirées après 12 jours. Voici les dernières.</p>');return true}
    openRd(o.id);return true}
  if(k=="match"){const [d,h]=v.split("/"),t=TEAMS.find(x=>slugD(x)==h);if(!t||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;openFm(d+"|"+t);return true}
  if(!$("rd").hidden)hideRd();$("fmd").hidden=true;document.body.style.overflow="";
  if(k=="fil"){go("list",CL[v]?v:"tout");return true}
  if(k=="radar"&&v){go("radar");return !window.radarDossier||window.radarDossier(v)}
  if(k=="videos"||k=="radar"){go(k);return true}
  if(k=="on-air"){go("videos");stOnglet("oa");return true}
  if(k=="mon-nba"){go("mon");return true}
  if(k=="decouvrir"){go("daily");return true}
  if(k=="stats"&&v=="watch"){go("daily");scAller("choisir");return true}  /* anciens liens vers NBA Watch */
  if(k=="stats"){const t=Object.keys(STU).find(x=>STU[x]==v);go("stats");if(t){stVoulu=t;setTab(t,true)}return true}
  if(k=="equipe"){const t=TEAMS.find(x=>slugD(x)==v);if(v&&!t)return false;go("team",t);return true}
  if(k!="joueur")return false;
  const names=new Set([...Object.keys(PT||{}),...items.flatMap(o=>o.joueurs||[])]);const n=[...names].find(x=>slugD(x)==v)||Object.keys(NOM_ALIAS).filter(k=>slugD(k)==v).map(k=>canon(k))[0];if(!n)return false;prevView="home";curPlayer=n;go("player");return true}
let dlFait=false;
/* Clavier : dans une fenêtre ouverte (article, stories, My Catch Up…), Tab reste dedans, et à la fermeture on revient où l'on était. */
(function(){const F='a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,iframe,summary,[tabindex]:not([tabindex="-1"])';
  const ouvertes=()=>[...document.querySelectorAll("[role=dialog]")].filter(d=>!d.closest("[hidden]")&&d.getClientRects().length);
  const dessus=()=>{const L=ouvertes();if(L.length<2)return L[0];const h=document.elementFromPoint(innerWidth/2,innerHeight/2);return L.find(d=>d.contains(h))||L[L.length-1]};
  const cibles=d=>[...d.querySelectorAll(F)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!="hidden");
  let dehors=null;const retour=new Map();
  /* certains boutons sont redessinés à la fermeture : on garde de quoi les retrouver */
  const repere=el=>{const A=[...el.attributes].filter(a=>a.name.startsWith("data-"));el.sel=el.id?"#"+el.id:A.length?el.tagName.toLowerCase()+A.map(a=>"["+a.name+'="'+CSS.escape(a.value)+'"]').join(""):"";return el};
  document.addEventListener("focusin",e=>{if(!e.target.closest("[role=dialog]"))dehors=repere(e.target)});
  document.addEventListener("keydown",e=>{if(e.key!="Tab")return;const d=dessus();if(!d)return;const L=cibles(d);if(!L.length)return;
    const i=L.indexOf(document.activeElement);
    if(i<0||(e.shiftKey?i==0:i==L.length-1)){e.preventDefault();L[e.shiftKey?L.length-1:0].focus()}},true);
  let prevu=false;const suivre=()=>{prevu=false;const L=ouvertes();
    for(const [d,o] of retour)if(!L.includes(d)){retour.delete(d);const a=document.activeElement;const c=o&&(o.isConnected?o:(o.sel&&document.querySelector(o.sel))||(o.classList.contains("mcu-go")&&document.querySelector(".mcu-go")));if((!a||a==document.body||d.contains(a))&&c&&c.getClientRects().length)c.focus({preventScroll:true})}
    for(const d of L)if(!retour.has(d)){const a=document.activeElement;retour.set(d,a&&a!=document.body&&!d.contains(a)?a:dehors);
      if(!d.contains(a)){const c=cibles(d)[0];if(c)c.focus({preventScroll:true})}}};
  new MutationObserver(()=>{if(!prevu){prevu=true;setTimeout(suivre,60)}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden"]});
})();
const pret=()=>document.body.classList.remove("boot");
setTimeout(pret,12000);
