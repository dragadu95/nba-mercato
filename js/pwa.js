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
addEventListener("beforeinstallprompt",e=>{e.preventDefault();invite=e;carte();if(cle)alertes()});
addEventListener("appinstalled",()=>{setTimeout(alertes);invite=null;ouvert=false;q("#pwaI").hidden=true;q("#pwaPied").hidden=q("#pwaSep").hidden=q("#pwaTete").hidden=true});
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

/* alertes au choix : rien ne s’affiche tant que le relais n’annonce pas de clé. La permission n’est demandée que sur un geste. */
const RELAIS="https://nba-mercato-direct.dragadu95.workers.dev/push/";
const CHOIX=[["nuit","Ma nuit est prête","Le matin"],["articles","Nouveaux articles","3 par jour au maximum"],["moi","Mes équipes et joueurs","Quand un article en parle"],["fin","Fin de mes matchs","Sans le score ; ceux de la nuit à 7 h"]];
let cle=null,abo=null,avis="",demande=false;
const capable=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
const ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const choix=()=>lire("nba:alertes-choix")||{nuit:true,articles:false,moi:false,fin:false};
/* les équipes et joueurs suivis ne partent que si une alerte choisie en a besoin */
function suivis(c){let eq=[],j=[];try{eq=MON.teams.slice();j=MON.players.slice()}catch(e){}
  const m=[...new Set([...eq,...j.map(n=>{try{return teamOfPlayer(n)}catch(e){return""}})].filter(Boolean))];
  return{equipes:c.moi?eq:[],joueurs:c.moi?j:[],matchs:c.fin?m:[]}}
const dossier=s=>{const c=choix(),j=s.toJSON();return JSON.stringify({endpoint:s.endpoint,keys:j.keys,choix:c,...suivis(c)})};
const limite=()=>window.AbortSignal&&AbortSignal.timeout?AbortSignal.timeout(8000):undefined;
const envoyer=(route,corps)=>fetch(RELAIS+route,{method:"POST",body:corps,signal:limite()}).then(r=>{if(!r.ok){const e=new Error(r.status);e.statut=r.status;throw e}});
/* désabonnement garanti : la demande d'effacement est notée avant tout, puis rejouée jusqu'à ce que le relais l'ait reçue */
const FILE="nba:alertes-retrait",file=()=>{const L=lire(FILE);return Array.isArray(L)?L:[]};
const retirer=e=>ecrire(FILE,file().filter(x=>x.endpoint!=e));
let vidage=null;
const vider=()=>vidage||(vidage=(async()=>{for(const x of file()){
  try{await envoyer("desabonner",JSON.stringify(x));retirer(x.endpoint)}catch(e){if(e.statut>=400&&e.statut<500&&e.statut!=429)retirer(x.endpoint)}}})().finally(()=>{vidage=null}));
const enOctets=k=>Uint8Array.from(atob(k.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const enTexte=o=>btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
async function inscrire(r){const s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:enOctets(cle)});
  try{await envoyer("abonner",dossier(s))}catch(e){await s.unsubscribe();throw e}
  retirer(s.endpoint);abo=s;ecrire("nba:alertes-envoye",{d:dossier(s),le:Date.now()})}
const mesure=n=>{if(window.cuPing)cuPing(n)};
/* renvoyé quand les choix ou les favoris changent, et une fois par semaine au cas où le relais l’aurait perdu */
async function synchro(){if(!abo)return;const d=dossier(abo),v=lire("nba:alertes-envoye");if(v&&v.d==d&&Date.now()-v.le<7*864e5)return;
  try{await envoyer("abonner",d);ecrire("nba:alertes-envoye",{d,le:Date.now()})}catch(e){}}
async function lireCle(frais){const c=lire("nba:alertes-cle");if(!frais&&c&&Date.now()-c.le<(c.cle?864e5:36e5))return c.cle;
  const j=await fetch(RELAIS+"cle",{signal:limite()}).then(r=>r.ok?r.json():null);const k=j&&typeof j.cle=="string"?j.cle:null;ecrire("nba:alertes-cle",{cle:k,le:Date.now()});return k}
function alertes(){const box=q("#pwaA"),pied=q("#pwaAl");if(!box||!pied)return;
  pied.hidden=q("#pwaSep2").hidden=!cle;
  /* la cloche prend la place du bouton « Installer » dans le bandeau ; orange quand les alertes sont actives */
  const cl=q("#pwaCl");cl.hidden=!cle||!q("#pwaTete").hidden;cl.classList.toggle("on",!!abo);pied.textContent=abo?"Mes alertes":"Recevoir des alertes";
  const n=lire("nba:alertes"),v=lire("nba:visite"),proposer_=!!(v&&v.premier<jour())&&!(n&&Date.now()-n.non<60*864e5)&&Notification.permission!="denied"&&q("#pwaI").hidden;
  box.hidden=!(cle&&(demande||!abo&&proposer_));
  document.dispatchEvent(new Event("mn-alertes"));
  if(box.hidden){box.innerHTML="";return}
  const c=choix(),vide=(c.moi||c.fin)&&!suivis({moi:true,fin:true}).matchs.length;
  box.innerHTML=`<section class="pwa-c" aria-labelledby="pwaAT"><h2 id="pwaAT">${abo?"Mes alertes":"Choisis tes alertes"}</h2><p>Aucune ne donne de score.</p>${CHOIX.map(([k,t,d])=>`<label class="pwa-l"><input type="checkbox" data-al="${k}"${c[k]?" checked":""}><span><b>${t}</b><small>${d}</small></span></label>`).join("")}${vide?`<p class="pwa-n">Tu ne suis encore rien : choisis tes équipes et joueurs dans Mon NBA.</p>`:""}${avis?`<p class="pwa-n" role="alert">${avis}</p>`:""}<div><button type="button" id="pwaAOui">${abo?"Enregistrer":"Activer"}</button><button type="button" id="pwaANon">${abo?"Tout couper":"Non merci"}</button></div></section>`}
/* Mon espace (js/mon-nba.js) règle les mêmes alertes, sans les dupliquer */
window.mnAlertes={etat:()=>({dispo:!!cle&&capable(),actif:abo?choix():{},iphone:ios&&!installee(),avis}),
  regler(k,v){const c=abo?choix():{nuit:false,articles:false,moi:false,fin:false};c[k]=v;ecrire("nba:alertes-choix",c);return activer()}};
async function initAlertes(){vider();if(!capable())return;
  try{cle=await lireCle();if(!cle)return;const r=await navigator.serviceWorker.ready;abo=await r.pushManager.getSubscription();
    /* coupées mais pas encore résiliées par le navigateur : on finit le travail au lieu de réinscrire */
    if(abo&&file().some(x=>x.endpoint==abo.endpoint)){await abo.unsubscribe();abo=null}
    /* clé d'envoi changée, ou abonnement perdu par le navigateur alors que les alertes étaient voulues : on réinscrit */
    const k=abo&&abo.options&&abo.options.applicationServerKey;
    if(k&&enTexte(k)!=cle&&(cle=await lireCle(true))&&enTexte(k)!=cle){await abo.unsubscribe();abo=null}
    const v=lire("nba:alertes-envoye"),n=lire("nba:alertes");
    if(cle&&!abo&&v&&!(n&&n.non>v.le)&&Notification.permission=="granted")await inscrire(r);
    alertes();await synchro()}catch(e){alertes()}}
async function activer(){avis="";
  if(!Object.values(choix()).some(Boolean)){if(abo)return couper();avis="Coche au moins une alerte.";return alertes()}
  try{if(abo){await envoyer("abonner",dossier(abo));ecrire("nba:alertes-envoye",{d:dossier(abo),le:Date.now()});demande=false;return alertes()}
    if(await Notification.requestPermission()!="granted"){mesure("alertes-refusees");avis="Les notifications sont bloquées : autorise-les dans les réglages du navigateur.";return alertes()}
    await inscrire(await navigator.serviceWorker.ready);demande=false;mesure("alertes-activees");Object.entries(choix()).forEach(([k,v])=>v&&mesure("alertes-choix-"+k))}
  catch(e){avis="Ça n’a pas marché. Réessaie un peu plus tard."}
  alertes()}
async function couper(){const s=abo;if(!s)return;abo=null;demande=false;
  const x={endpoint:s.endpoint,keys:{auth:((s.toJSON()||{}).keys||{}).auth}};
  ecrire(FILE,[...file().filter(y=>y.endpoint!=x.endpoint),x].slice(-5));
  mesure("alertes-coupees");ecrire("nba:alertes",{non:Date.now()});try{localStorage.removeItem("nba:alertes-envoye")}catch(e){}alertes();
  try{await s.unsubscribe()}catch(e){}await vider()}
document.addEventListener("change",e=>{const k=e.target.dataset&&e.target.dataset.al;if(!k)return;ecrire("nba:alertes-choix",{...choix(),[k]:e.target.checked})});
document.addEventListener("visibilitychange",()=>{if(!document.hidden){vider();synchro()}});
addEventListener("online",vider);

document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#pwaOui,#pwaNon,#pwaPied,#pwaTete,#pwaMaj,#pwaTard,#pwaAOui,#pwaANon,#pwaAl,#pwaCl");if(!t)return;
  if(t.id=="pwaAOui"){activer();return}
  if(t.id=="pwaANon"){if(abo)couper();else{demande=false;ecrire("nba:alertes",{non:Date.now()});alertes()}return}
  if(t.id=="pwaAl"||t.id=="pwaCl"){demande=true;avis="";if(q("#vHome").hidden)q("#logoHome").click();alertes();q("#pwaA").scrollIntoView({block:"center"});return}
  if(t.id=="pwaOui"||t.id=="pwaNon")mesure(t.id=="pwaOui"?"pwa-invite-oui":"pwa-invite-non");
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
