/* Pick & Scroll · Chargement en deux temps */
/* Chargement en deux temps : l'accueil (titres, résumés) d'abord, puis le texte des articles en arrière-plan.
   data.json reste la référence : s'il diffère du fichier léger, c'est lui qui s'affiche. */
let COMPLET=true,ATT=null;
const sig=j=>JSON.stringify([j.quand,j.scores,j.videos,(j.articles||[]).map(a=>a&&[a.id,a.titre,a.resume,a.date,a.categories,a.rumeur,a.une])]);
const lireInfos=async u=>{const r=await u;if(!r.ok)throw 0;return r.json()};
const frais=f=>fetch(f+"?t="+Date.now(),{cache:"no-store"});
function completer(leger){return ATT||(ATT=(async()=>{try{const j=await lireInfos(frais("data.json")),s=sig(j);
    if(s!==leger)apply(j,true);
    else{delete J.leger;(j.articles||[]).forEach(a=>a&&a.id&&BRUT.set(a.id,JSON.stringify(a)));gardes();const M=new Map((j.articles||[]).map(a=>[a.id,a]));items.forEach(o=>{const f=M.get(o.id);if(f){o.fiche=f.fiche;o.papier=f.papier;delete o._m}});
      if($("sv").hidden)$("stw").innerHTML=rail();if(window.radarRefresh)radarRefresh()}
    COMPLET=true;return true}catch(e){ATT=null;return false}})())}
let SIGL="";
const ouvreLien=()=>{if(!dlFait){dlFait=true;try{dlOpen()}catch(e){}}};
/* un toucher sur un contenu avant l'arrivée du texte : on attend, puis on rejoue le toucher */
const OUVRE="[data-o],[data-stread],[data-st],[data-cu],[data-rr-open],[data-go=radar],#rrBan";
window.addEventListener("click",e=>{if(COMPLET)return;const b=e.target.closest&&e.target.closest(OUVRE);if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();if(b.dataset.attend)return;b.dataset.attend="1";b.setAttribute("aria-busy","true");
  const sel=b.id?"#"+b.id:b.tagName.toLowerCase()+[...b.attributes].filter(a=>a.name.startsWith("data-")&&a.name!="data-attend").map(a=>"["+a.name+'="'+CSS.escape(a.value)+'"]').join("");
  completer(SIGL).then(ok=>{delete b.dataset.attend;b.removeAttribute("aria-busy");const n=b.isConnected?b:document.querySelector(sel);if(!ok){COMPLET=true;}if(n)n.click();if(!ok)COMPLET=false})},true);
async function load(){
  const autres=[loadPT(),loadStats(),sur(()=>loadAUM())],tout=()=>Promise.allSettled(autres).then(pret),qz=lireQZ();
  const tot=window.__leger;window.__leger=null;
  if(tot){try{const j=await lireInfos(tot);if(!Array.isArray(j.articles)||!j.leger)throw 0;SIGL=sig(j);COMPLET=false;await qz;apply(j);tout();
      if(!/^#\/(article|radar)/.test(location.hash))ouvreLien();completer(SIGL).then(ouvreLien);return}catch(e){COMPLET=true}}
  try{const j=await lireInfos(frais("data.json"));await qz;apply(j);COMPLET=true;ouvreLien();tout()}
  catch(e){pret();if(items.length)return;$("ed").textContent="";$("stw").innerHTML="";$("home").innerHTML='<p class="empty" role="alert"><b>Les actus sont momentanément indisponibles</b>Vérifie ta connexion, puis réessaie.<br><button type="button" class="teamgo" id="encore">Réessayer</button></p>';$("encore").onclick=()=>location.reload()}
}
addEventListener("hashchange",()=>{try{if(location.hash==dlHash())return;if(!location.hash)go("home");else dlOpen()}catch(e){}});
/* appli gardée en arrière-plan : au retour, les résultats sont relus (au plus toutes les 5 minutes) */
let RELU=Date.now();
document.addEventListener("visibilitychange",()=>{if(document.hidden||Date.now()-RELU<3e5)return;RELU=Date.now();loadStats().then(()=>sur(rerender))});
