/* Pick & Scroll · Règles communes : heure, état d'un match, score révélé, favoris, articles lus */
/* ---- Règles communes à toutes les rubriques : heure, état d'un match, score révélé, favoris ---- */
const heureFr=h=>String(h||"").replace(":","h");
const debutMatch=x=>Date.parse(x.dateParis+"T"+String(x.heure||"").replace("h",":").padStart(5,"0")+":00Z"),maintenantParis=()=>Date.parse(new Date().toLocaleString("sv-SE",{timeZone:"Europe/Paris"}).replace(" ","T")+"Z");
/* « avenir », « encours » (3 h 30 après le coup d'envoi), « attente » (score pas encore publié), « reporte » ou « termine » */
const etatMatch=x=>{if(x.sExt!=null&&x.sDom!=null)return"termine";if(/postpon|ppd|report/i.test(x.note||""))return"reporte";const t=debutMatch(x),n=maintenantParis();if(isNaN(t))return x.dateParis>=new Date(n).toISOString().slice(0,10)?"avenir":"attente";return t>n?"avenir":n-t<126e5?"encours":"attente"};
const aSuivre=x=>["avenir","encours"].includes(etatMatch(x));
/* un score révélé dans une rubrique le reste partout */
const cleMatch=(d,dom)=>d+"|"+dom;
/* favoris : même repère dans le programme, le fil, le calendrier et le Radar */
const repereSuivi=(eqs,jous=[])=>jous.some(n=>MON.players.includes(n))?'<b class="suivi">★ Ton joueur</b>':eqs.some(t=>MON.teams.includes(t))?'<b class="suivi">★ Ton équipe</b>':"";
/* la nuit dernière (date US = hier à Paris) : « vide » aucun match au calendrier, « encours » ça joue, « attente » résultats pas encore là, "" rien à signaler */
function etatNuit(){const vu=String((J.scores||{}).date||"");if(!CAL||!vu)return"";
  const h=new Date(maintenantParis()-864e5).toISOString().slice(0,10),D=Object.keys(CAL.jours);
  if(vu>=h||!D.some(d=>d>=h))return"";
  const E=D.filter(d=>d>vu&&d<=h).flatMap(d=>CAL.jours[d]||[]).map(etatMatch).filter(e=>e!="reporte");
  return !E.length?"vide":E.includes("encours")?"encours":E.every(e=>e=="avenir")?"":"attente"}
/* prochain coup d'envoi, en heure de Paris */
function prochainMatch(){const x=Object.values((CAL||{}).jours||{}).flat().filter(x=>x.heure&&x.dateParis&&etatMatch(x)=="avenir").sort((a,b)=>debutMatch(a)-debutMatch(b))[0];if(!x)return"";
  const jour=n=>new Date(maintenantParis()+n*864e5).toISOString().slice(0,10),q=x.dateParis==jour(0)?"aujourd'hui":x.dateParis==jour(1)?"demain":"le "+longDate(x.dateParis);
  return"Prochain match "+q+" à "+heureFr(x.heure)}
const longDate=d=>new Date(d+"T12:00").toLocaleDateString("fr-FR",{day:"numeric",month:"long"}).replace(J1,"1er ");
const isGrand=o=>o.format=="grand"&&o.papier&&typeof o.papier=="object";
const catsOf=o=>{const c=Array.isArray(o.categories)?o.categories.map(String):[String(o.categorie||"")];return isGrand(o)?["grands",...c]:c};
const words=o=>{if(o._m)return o._m;const f=o.fiche||{},p=o.papier||{};return [o.resume,f.quoi,f.contexte,f.analyse,f.suite,p.chapo,...((p.sections||[]).map(s=>s&&s.texte))].join(" ").split(/\s+/).filter(Boolean).length};
const mins=o=>Math.max(1,Math.round(words(o)/200));
const byDate=(a,b)=>String(b.date).localeCompare(String(a.date))||String(b.ajouteLe||"").localeCompare(String(a.ajouteLe||""));
const shortT=t=>{t=String(t||"");if(t=="Portland Trail Blazers")return"Blazers";if(t=="Philadelphia 76ers")return"Sixers";return t.split(" ").pop()};
let PT={},SAL={},J={},items=[],vids=[],games=[],bank=[],favs=new Set(),cat="tout",view="home",stTab="c",stVoulu="",qGo=false,ldCat=0;
try{favs=new Set(JSON.parse(localStorage.getItem("nba:fav")||"[]"))}catch(e){}
/* articles déjà lus : gardés sur l'appareil seulement, grisés dans les listes */
let LUS=new Set();try{LUS=new Set(JSON.parse(localStorage.getItem("nba:lus")||"[]"))}catch(e){}
const marqueLu=id=>{LUS.delete(id);LUS.add(id);try{localStorage.setItem("nba:lus",JSON.stringify([...LUS].slice(-1500)))}catch(e){}document.querySelectorAll("[data-o]").forEach(x=>{if(x.dataset.o==id)x.classList.add("lu")});if(window.lecturePrise)lecturePrise(id)};
try{const t=localStorage.getItem("nba:cltab");stTab=t=="l"||t=="k"?t:"c"}catch(e){}
