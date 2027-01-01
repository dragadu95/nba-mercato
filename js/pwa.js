/* Pick & Scroll · L'appli : invitation à installer, état hors connexion, nouvelle version */
(()=>{const q=s=>document.querySelector(s);
const installee=()=>matchMedia("(display-mode: standalone)").matches||!!navigator.standalone;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform=="MacIntel"&&navigator.maxTouchPoints>1;
const lire=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const jour=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"});

/* installation : la carte attend la deuxième journée de visite et se tait 60 jours après un refus ; le lien en bas de page reste */
let invite=null,ouvert=false;
const possible=()=>!installee()&&(!!invite||ios);
const proposer=()=>{const v=lire("nba:visite"),n=lire("nba:pwa");return!!(v&&v.premier<jour())&&!(n&&Date.now()-n.non<60*864e5)};
function carte(){const box=q("#pwaI"),pied=q("#pwaPied");if(!box||!pied)return;
  pied.hidden=q("#pwaSep").hidden=!possible();
  box.hidden=!(possible()&&(ouvert||proposer()));if(box.hidden){box.innerHTML="";return}
  box.innerHTML=`<section class="pwa-c" aria-labelledby="pwaT"><h2 id="pwaT">Pick &amp; Scroll sur ton écran d’accueil</h2><p>Plein écran, en un geste, comme une appli. Gratuit, sans boutique.</p>${ios&&!invite?`<ol><li>Dans Safari, touche le bouton <b>Partager</b> (parfois rangé sous « ••• »).</li><li>Choisis <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li></ol><p class="pwa-n">Sur iPhone, l’appli repart à zéro : tes équipes, joueurs suivis et réglages sont à choisir de nouveau.</p>`:""}<div>${invite?`<button type="button" id="pwaOui">Installer</button>`:""}<button type="button" id="pwaNon">${ios&&!invite?"J’ai compris":"Plus tard"}</button></div></section>`}
addEventListener("beforeinstallprompt",e=>{e.preventDefault();invite=e;carte()});
addEventListener("appinstalled",()=>{invite=null;ouvert=false;q("#pwaI").hidden=true;q("#pwaPied").hidden=q("#pwaSep").hidden=true});

/* hors connexion : le dire, et dire de quand datent les infos à l'écran */
function reseau(){const b=q("#pwaH"),hors=navigator.onLine===false;b.hidden=!hors;document.body.classList.toggle("horsligne",hors);
  if(hors){const m=((q("#ed")||{}).textContent||"").match(/Mis à jour le .*?\d+h\d\d/);b.textContent="Hors connexion · "+(m?"infos mises à jour"+m[0].slice("Mis à jour".length):"dernières infos enregistrées")}}
addEventListener("online",reseau);addEventListener("offline",reseau);

/* nouvelle version : la page en ligne appelle d'autres fichiers que celle-ci. Rien n'est rechargé sans un geste. */
const empreintes=t=>[...new Set(String(t).match(/(?:css|js)\/[\w-]+\.(?:css|js)\?v=\w+/g)||[])].sort().join(" ");
const ICI=empreintes([...document.querySelectorAll("script[src],link[href]")].map(e=>e.getAttribute("src")||e.getAttribute("href")).join(" "));
let vue=Date.now(),tard="";
async function version(){if(document.hidden||navigator.onLine===false)return;vue=Date.now();
  try{const r=await fetch("index.html",{cache:"no-store"});if(!r.ok)return;const n=empreintes(await r.text());
    if(n&&n!=ICI&&n!=tard){const b=q("#pwaN");b.dataset.v=n;b.hidden=false}}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-vue>3e5)version()});
setInterval(version,18e5);

document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#pwaOui,#pwaNon,#pwaPied,#pwaMaj,#pwaTard");if(!t)return;
  if(t.id=="pwaOui"&&invite){const p=invite;invite=null;p.prompt();Promise.resolve(p.userChoice).finally(()=>{ouvert=false;carte()})}
  else if(t.id=="pwaNon"){ouvert=false;try{localStorage.setItem("nba:pwa",JSON.stringify({non:Date.now()}))}catch(x){}carte()}
  else if(t.id=="pwaPied"){ouvert=true;if(q("#vHome").hidden)q("#logoHome").click();carte();q("#pwaI").scrollIntoView({block:"center"})}
  else if(t.id=="pwaMaj")location.reload();
  else if(t.id=="pwaTard"){const b=q("#pwaN");tard=b.dataset.v;b.hidden=true}});
carte();reseau();
})();
