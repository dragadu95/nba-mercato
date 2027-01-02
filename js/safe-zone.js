/* Pick & Scroll · Safe Zone : ce qui est masqué, et jusqu'à quand */
/* mode sans spoil : on masque seulement ce qui révèle un score ou un vainqueur, aucun article n'est bloqué */
const SPN=/\b\d{2,3}\s?[-–]\s?\d{2,3}\b/,SPW=/\b(bat|battent|battu|battus|gagne|gagnent|s'impose|s'imposent|l'emporte|l'emportent|domine|dominent|plie|plient|écrase|écrasent|élimine|éliminent|remporte|remportent|victoire|défaite|perd|perdent|chute|tombe|renverse|punit|craque)\b/i,REVS=new Set();
const nsOn=()=>document.body.classList.contains("nospoil"),spT=t=>SPN.test(t||"")||SPW.test(t||""),
  vtx=v=>szProt(v.publie||v.date)&&(imm()||spT(v.titre))?"Résumé vidéo":v.titre,vt=v=>esc(vtx(v)),vm=v=>esc(szProt(v.publie||v.date)?String(v.match||"").replace(/\b\d{2,3}\s?[-–]\s?\d{2,3}\b/g,"•• – ••"):v.match||""),
  vth=v=>szProt(v.publie||v.date)?'style="background:#16171a"':`style="background-image:url(https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg)"`;
/* Safe Zone : un article qui annonce un résultat est masqué partout (ses champs titre et resume changent de valeur).
   Les infos sans rapport avec un résultat (blessures, mercato, coulisses) restent lisibles. RV : ce qui a été révélé, un par un. */
const RV=new Set();let SZRAW=0,SZL=1;try{SZL=localStorage.getItem("nba:szl")=="2"?2:1}catch(e){}
const imm=()=>SZL==2&&nsOn(),voile=x=>x&&imm()&&!RV.has(x.k)?Object.assign({},x,{niveau:0,accroche:"",tags:[]}):x,neutre=L=>imm()?[...L].sort((a,b)=>String(a.dom).localeCompare(String(b.dom))):L;
const SZS=/\b\d{2,3}\s?[-–]\s?\d{2,3}\b/,SZR=/(victoires?|défaites?|succès|revers\b|l'emport|s'impos|\bbattus?\b|\bbattent\b|\ba battu\b|triomph|\bvien(t|nent) à bout|invaincu|terrass|surclass|humili)/i,
  SZM=/(remontée|remontad|come.?back|héroïque|en prolongation|après prolongation|double prolongation|\brecord|triple.double|renvers|enchaîn|domin|écras|\bchut|\bperd|\bgagn|puni|élan|arrach|craqu|buzzer|assomm|corrige|\bcoulent?\b|crucifi|s.effondr|\btombent\b|\bchutent\b|s.inclin|game.?winner|\broulent? sur|\b\d{1,2}-\d{1,2}\b|\b\d+ (points|rebonds|passes)\b)/i;
function szText(o,t,strict){t=String(t||"");const res=strict||(Array.isArray(o.categories)&&o.categories.includes("matchs"))||o.genre=="recap";return SZS.test(t)||SZR.test(t)||(res&&(spT(t)||SZM.test(t)))}
/* Période protégée : « 1 » la dernière nuit, « 2 » les 48 dernières heures, « 3 » à « 12 » au choix, « 0 » tout.
   Au-delà, les anciens dossiers restent lisibles. Sans nuit de référence connue, on protège tout. */
let SZP=2;try{const v=localStorage.getItem("nba:szp");if(v!=null&&/^\d{1,2}$/.test(v))SZP=Math.min(12,+v)}catch(e){}
function szLimite(){const n=dkey(J.szRef||(J.scores||{}).date||"");if(!SZP||n.length!=10)return"";return new Date(Date.parse(n)-(SZP-1)*864e5).toISOString().slice(0,10)}
/* My Catch Up : tant qu'un rattrapage de plusieurs nuits est à l'écran, toute la période est protégée */
let SZCU="";
/* la période choisie dans My Catch Up (« 3 jours », « Depuis ma visite »…) est protégée sur tous les écrans, pas seulement
   dans le programme : on ne découvre pas sur l'accueil un résultat qu'on s'apprête à rattraper. Gardée d'une visite à l'autre. */
let SZPER="";try{const v=localStorage.getItem("nba:szper");if(/^\d{4}-\d\d-\d\d$/.test(v||""))SZPER=v}catch(e){}
const szDans=d=>{let l=szLimite();for(const x of[SZCU,SZPER])if(l&&x&&x<l)l=x;return!l||!d||dkey(d)>=l};
const szProt=d=>nsOn()&&szDans(d);
/* une seule règle pour tous les écrans. k = « date américaine|équipe à domicile ». Un match révélé (ou toute sa soirée
   depuis le calendrier) l'est partout ; les articles, eux, se révèlent un par un. */
const matchVu=k=>RV.has(k)||RV.has("cal|"+String(k).slice(0,10)),matchMasque=k=>szProt(String(k).slice(0,10))&&!matchVu(k);
const szRaw=f=>{SZRAW++;try{return f()}finally{SZRAW--}};
const szSens=o=>szRaw(()=>szText(o,o.titre,imm())||szText(o,o.resume,imm()));
/* un titre neutre peut cacher un résultat dans le texte : la fiche et le grand format sont examinés eux aussi */
const szCorps=o=>szRaw(()=>{const f=o.fiche||{},p=o.papier||{},e=p.encadre||{};
  return[f.quoi,f.contexte,f.analyse,f.suite,...[].concat(f.chiffres||[]),p.chapo,...[].concat(p.sections||[]).flatMap(x=>x?[x.intertitre,x.texte]:[]),e.titre,...[].concat(e.lignes||[])].some(t=>szText(o,t,imm()))});
function szWrap(o){if(o._sz)return o;const t=o.titre,r=o.resume,c=Array.isArray(o.categories)?o.categories:[],res=c.includes("matchs")||o.genre=="recap";
  const calc=S2=>{const lt=szText(o,t,S2),lr=szText(o,r,S2),R2=res||S2;return[R2?lt||lr:lt,R2?lt||lr:lr]},N1=calc(false),N2=calc(true),mk=i=>(SZL==2?N2:N1)[i];
  const label=()=>{const e=(o.equipes||[]).slice(0,2).map(shortT).join(" – ");
    if(o.genre=="recap")return"La semaine NBA : le récap, à ouvrir quand tu veux (titre masqué)";
    if(isGrand(o))return(GENRES[o.genre]||"Grand format")+(e?" · "+e:"")+" : des résultats sont cités (titre masqué)";
    if(c.includes("matchs"))return(e||"Match")+" : un article sur ce match (titre masqué)";
    return(e||"NBA")+" : une info qui cite un résultat (titre masqué)"};
  const hid=()=>!SZRAW&&szProt(o.date)&&!RV.has(o.id);
  Object.defineProperties(o,{_sz:{value:1},_t:{value:t},_r:{value:r},
    titre:{get:()=>mk(0)&&hid()?o.titre_sr||label():t,enumerable:true,configurable:true},
    resume:{get:()=>mk(1)&&hid()?o.resume_sr||"Résumé masqué par la Safe Zone.":r,enumerable:true,configurable:true}});
  return o}
const szBox=(key,html,quoi)=>!nsOn()||RV.has(key)?html:`<div class="szbox"><span>🛡 ${quoi||"Résultats"} masqué${/statistiques/.test(quoi||"")?"es":"s"} par la Safe Zone</span><button type="button" data-sz="${esc(key)}">Afficher</button><button type="button" class="szoff" data-szoff>Désactiver la Safe Zone partout</button></div>`;
/* Le lecteur YouTube ne peut pas être masqué par le site : on prévient avant de l'ouvrir pendant la période protégée. */
const SZOK=new Set();
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('[data-vp],button.pl[data-v],[data-stvid],[data-rpv],[data-rpe],[data-cu="video"],a[href*="youtube.com/watch"]');if(!b||!nsOn())return;
  const i=b.dataset.vp??b.dataset.stvid??b.dataset.rpv??(b.classList.contains("pl")?b.dataset.v:null),v=i!=null&&vids[+i];if(v&&!szProt(v.publie||v.date))return;
  const k=v?v.youtubeId:b.dataset.rpe||b.getAttribute("href")||b.dataset.v||"video";if(SZOK.has(k))return;
  if(confirm("Safe Zone : le lecteur YouTube ne peut pas être masqué. Son titre, sa miniature ou ses commentaires peuvent révéler le résultat. Ouvrir la vidéo ?"))SZOK.add(k);else{e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-szoff]")){e.stopPropagation();$("nsp").click();return}},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-sz]");if(!b)return;e.stopPropagation();RV.add(b.dataset.sz);
  sur(()=>{if(view=="list")list()}); /* Le fil, derrière la feuille ouverte, suit aussi */
  if(!$("fmd").hidden&&sur(()=>LV)){lvRender();lvTour();return}
  if(!$("fmd").hidden&&sur(()=>FM)){renderFm();return}
  if(!$("fmd").hidden&&fmKey&&sur(()=>avantMatch(fmKey)))return;
  if(!$("rd").hidden&&openId)openRd(openId);else{rerender();sur(()=>{if(view=="stats")stats()});sur(()=>{if(view=="daily")dailyPage()});sur(()=>renderGames())}},true);
/* Vidéos : le lecteur YouTube signale lui-même une vidéo bloquée (droits, pays, intégration). On la retient 3 jours. */
const VBK="nba:vbad";let VBAD={},VDUR={};
/* un stockage abîmé ou d'un autre format ne doit rien bloquer : on repart de vide pour la seule valeur en cause */
const lsObj=k=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v=="object"&&!Array.isArray(v)?v:{}}catch(e){return{}}};
try{VBAD=lsObj(VBK);for(const k in VBAD)if(Date.now()-VBAD[k]>2592e5)delete VBAD[k];VDUR=lsObj("nba:vdur")}catch(e){}
let YTP=null;
const ytApi=()=>YTP||(YTP=new Promise((ok,ko)=>{if(window.YT&&window.YT.Player)return ok();window.onYouTubeIframeAPIReady=ok;const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=()=>{YTP=null;s.remove();ko()};document.head.append(s)}));
/* 100 (retirée ou privée), 101 et 150 (lecture refusée hors de YouTube ou dans ce pays) : refus durable, retenu 3 jours.
   Tout autre code (2, 5, 153…) est une panne du lecteur : rien n'est retenu et on propose de réessayer. */
const vInterdit=code=>code==100||code==101||code==150;
function vFail(id,code,f){
  const non=vInterdit(code);
  if(non){VBAD[id]=Date.now();try{localStorage.setItem(VBK,JSON.stringify(VBAD))}catch(e){}}
  if(window.cuPing)cuPing("video-erreur-"+code);
  if(non&&f.closest("#cu")&&!f.closest("[data-shw]")&&window.cuVideoFail)return cuVideoFail(id);
  const [titre,texte]=code==100?["Vidéo retirée","Elle a été supprimée ou rendue privée sur YouTube."]:non?["Lecture non autorisée ici","YouTube ou le détenteur des droits refuse cette vidéo sur ce site ou dans votre pays."]:["Le lecteur n'a pas démarré","Panne passagère du lecteur."];
  const d=document.createElement("div");d.className="vko";d.setAttribute("role","status");d.innerHTML=`<b>${titre}</b><span>${texte} (code ${esc(String(code))})</span>${non?"":'<button type="button" data-vretry>Réessayer</button>'}<a href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener noreferrer">Voir sur YouTube ↗</a>`;
  if(!non)d._lecteur=f.cloneNode(false);f.replaceWith(d)}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-vretry]");if(!b)return;e.stopPropagation();const d=b.closest(".vko");if(d&&d._lecteur)d.replaceWith(d._lecteur)},true);
function vWatch(f){const m=/youtube-nocookie\.com\/embed\/([\w-]{11})/.exec(f.getAttribute("src")||"");if(!m||f._vw)return;f._vw=1;const id=m[1];
  ytApi().then(()=>{if(!f.isConnected)return;new window.YT.Player(f,{events:{onStateChange:e=>{if(e.data==0)PG.note("v:"+id,"f",3,null);else if(e.data==1)PG.note("v:"+id,"p",1,null)},onError:e=>vFail(id,e.data,e.target.getIframe?e.target.getIframe():f),
    onReady:e=>{const d=e.target.getDuration&&e.target.getDuration();if(d>30){VDUR[id]=Math.round(d);try{localStorage.setItem("nba:vdur",JSON.stringify(VDUR))}catch(x){}}}}})}).catch(()=>{})}
new MutationObserver(L=>L.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!=1)return;(n.tagName=="IFRAME"?[n]:[...n.querySelectorAll("iframe")]).forEach(vWatch)}))).observe(document.body,{childList:true,subtree:true});
function rerender(){sur(()=>soir());sur(()=>watchApercu());sur(()=>{if(view=="mon")monPage();if(view=="home")home();else if(view=="list")list();else if(view=="videos"){vlist();replayPage()}else if(view=="search")search();else if(view=="team")teamPage();else if(view=="player")playerPage()})}
const dkey=d=>String(d||"").slice(0,10);
function dayLabel(s){if(!s)return"Date inconnue";const [y,m,d]=s.split("-").map(Number);const t=new Date(y,m-1,d),n=new Date();n.setHours(0,0,0,0);const k=Math.round((n-t)/864e5);if(k==0)return"Aujourd'hui";if(k==1)return"Hier";return t.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}).replace(J1,"1er ")}
const nightLabel=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d||""));if(!m)return"";const a=new Date(+m[1],+m[2]-1,+m[3]),b=new Date(+m[1],+m[2]-1,+m[3]+1);const n=x=>x.getDate()==1?"1er":x.getDate();return a.getMonth()==b.getMonth()?`Nuit du ${n(a)} au ${n(b)} ${MOIS[b.getMonth()]}`:`Nuit du ${n(a)} ${MOIS[a.getMonth()]} au ${n(b)} ${MOIS[b.getMonth()]}`};
