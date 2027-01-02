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
  pied.hidden=q("#pwaSep").hidden=q("#pwaTete").hidden=!possible();
  box.hidden=!(possible()&&(ouvert||proposer()));if(box.hidden){box.innerHTML="";return}
  box.innerHTML=`<section class="pwa-c" aria-labelledby="pwaT"><h2 id="pwaT">Pick &amp; Scroll sur ton écran d’accueil</h2><p>Plein écran, en un geste, comme une appli. Gratuit, sans boutique.</p>${ios&&!invite?`<ol><li>Ouvre ce site dans <b>Safari</b> (pas depuis une autre appli).</li><li>Touche le bouton <b>Partager</b> (parfois rangé sous « ••• »).</li><li>Choisis <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li></ol><p class="pwa-n">Sur iPhone, l’appli repart à zéro : tes équipes, joueurs suivis et réglages sont à choisir de nouveau.</p>`:""}<div>${invite?`<button type="button" id="pwaOui">Installer</button>`:""}<button type="button" id="pwaNon">${ios&&!invite?"J’ai compris":"Plus tard"}</button></div></section>`}
addEventListener("beforeinstallprompt",e=>{e.preventDefault();invite=e;carte()});
addEventListener("appinstalled",()=>{invite=null;ouvert=false;q("#pwaI").hidden=true;q("#pwaPied").hidden=q("#pwaSep").hidden=q("#pwaTete").hidden=true});
function montrer(){ouvert=true;if(q("#vHome").hidden)q("#logoHome").click();carte();q("#pwaI").scrollIntoView({block:"center"})}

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

/* alertes du matin : rien ne s’affiche tant que le relais n’annonce pas de clé. La permission n’est demandée que sur un geste. */
const RELAIS="https://nba-mercato-direct.dragadu95.workers.dev/push/";
let cle=null,abo=null,avis="",demande=false;
const capable=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
const envoyer=(route,s)=>fetch(RELAIS+route,{method:"POST",body:JSON.stringify({endpoint:s.endpoint})}).then(r=>{if(!r.ok)throw new Error(r.status)});
const ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
async function lireCle(){const c=lire("nba:alertes-cle");if(c&&Date.now()-c.le<(c.cle?864e5:36e5))return c.cle;
  const j=await fetch(RELAIS+"cle").then(r=>r.ok?r.json():null);const k=j&&typeof j.cle=="string"?j.cle:null;ecrire("nba:alertes-cle",{cle:k,le:Date.now()});return k}
function alertes(){const box=q("#pwaA"),pied=q("#pwaAl");if(!box||!pied)return;
  pied.hidden=q("#pwaSep2").hidden=!cle;pied.textContent=abo?"Couper les alertes du matin":"Alertes du matin";
  const n=lire("nba:alertes"),v=lire("nba:visite"),proposer_=!!(v&&v.premier<jour())&&!(n&&Date.now()-n.non<60*864e5)&&Notification.permission!="denied"&&q("#pwaI").hidden;
  box.hidden=!(cle&&!abo&&(demande||proposer_));
  box.innerHTML=box.hidden?"":`<section class="pwa-c" aria-labelledby="pwaAT"><h2 id="pwaAT">Être prévenu quand ta nuit est prête</h2><p>Une notification le matin, sans aucun score. Tu peux la couper à tout moment.</p>${avis?`<p class="pwa-n" role="alert">${avis}</p>`:""}<div><button type="button" id="pwaAOui">Activer</button><button type="button" id="pwaANon">Non merci</button></div></section>`}
async function initAlertes(){if(!capable())return;
  try{cle=await lireCle();if(!cle)return;const r=await navigator.serviceWorker.ready;abo=await r.pushManager.getSubscription();alertes();
    /* réinscription discrète une fois par semaine, au cas où le relais l’aurait perdue */
    const vu=lire("nba:alertes-vu");if(abo&&!(vu&&Date.now()-vu<7*864e5)){await envoyer("abonner",abo);ecrire("nba:alertes-vu",Date.now())}}catch(e){}}
async function activer(){avis="";
  try{if(await Notification.requestPermission()!="granted"){avis="Les notifications sont bloquées : autorise-les dans les réglages du navigateur.";return alertes()}
    const r=await navigator.serviceWorker.ready,s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(cle.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))});
    try{await envoyer("abonner",s)}catch(e){await s.unsubscribe();throw e}
    abo=s;demande=false;ecrire("nba:alertes-vu",Date.now())}
  catch(e){avis="Ça n’a pas marché. Réessaie un peu plus tard."}
  alertes()}
async function couper(){const s=abo;abo=null;demande=false;ecrire("nba:alertes",{non:Date.now()});alertes();
  try{await envoyer("desabonner",s)}catch(e){}try{await s.unsubscribe()}catch(e){}}

document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#pwaOui,#pwaNon,#pwaPied,#pwaTete,#pwaMaj,#pwaTard,#pwaAOui,#pwaANon,#pwaAl");if(!t)return;
  if(t.id=="pwaAOui"){activer();return}
  if(t.id=="pwaANon"){demande=false;ecrire("nba:alertes",{non:Date.now()});alertes();return}
  if(t.id=="pwaAl"){if(abo)couper();else{demande=true;if(q("#vHome").hidden)q("#logoHome").click();alertes();q("#pwaA").scrollIntoView({block:"center"})}return}
  if(t.id=="pwaOui"&&invite){const p=invite;invite=null;p.prompt();Promise.resolve(p.userChoice).finally(()=>{ouvert=false;carte()})}
  else if(t.id=="pwaNon"){ouvert=false;try{localStorage.setItem("nba:pwa",JSON.stringify({non:Date.now()}))}catch(x){}carte()}
  else if(t.id=="pwaPied"||t.id=="pwaTete")montrer();
  else if(t.id=="pwaMaj")location.reload();
  else if(t.id=="pwaTard"){const b=q("#pwaN");tard=b.dataset.v;b.hidden=true}
  if(t.id=="pwaNon"&&cle)alertes()});
carte();reseau();initAlertes();
/* lien à partager : pickandscroll.fr/?installer ouvre directement le mode d’emploi */
if(new URLSearchParams(location.search).has("installer")){let n=0;const t=setInterval(()=>{if(!document.body.classList.contains("boot")||++n>40){clearInterval(t);if(possible())montrer()}},250)}
})();
