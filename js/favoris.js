/* Pick & Scroll · Favoris (gardés sur l'appareil), partagés par toutes les rubriques */
const MONK="nba:mon";let MON={teams:[],players:[],cats:[],last:"",prev:""};
function monSave(){try{localStorage.setItem(MONK,JSON.stringify(MON))}catch(e){}try{soir()}catch(e){}try{watchApercu()}catch(e){}try{if(INT)revoir()}catch(e){}}
(function(){Object.assign(MON,lsObj(MONK));for(const k of ["teams","players","cats"])if(!Array.isArray(MON[k]))MON[k]=[];
  const lm=Date.parse(MON.last||"");if(!MON.last||!(Date.now()-lm<30*60*1000)){MON.prev=MON.last||"";MON.last=new Date().toISOString();monSave()}})();
const monOn=()=>MON.teams.length||MON.players.length||MON.cats.length,
  parisOf=iso=>iso?new Date(iso).toLocaleString("sv-SE",{timeZone:"Europe/Paris"}).replace(" ","T"):"",
  ago=iso=>{const m=(Date.now()-Date.parse(iso))/6e4;return m<60?"il y a quelques minutes":m<1440?"il y a "+Math.round(m/60)+" h":"il y a "+Math.round(m/1440)+" j"},
  monRel=o=>{let r=0;if((o.equipes||[]).some(t=>MON.teams.includes(t)))r+=3;if((o.joueurs||[]).some(p=>MON.players.includes(p)))r+=3;if(catsOf(o).some(c=>MON.cats.includes(c)))r+=1;return r},
  monRank=o=>monRel(o)*10+(o.une?3:0)+(isGrand(o)?2:0)+(catsOf(o).some(c=>c=="mercato"||c=="blessures")?1:0),
  monItems=()=>items.filter(o=>monRel(o)>0),
  monNew=()=>{const pv=PG.refParis();return pv?seuls(monItems().filter(o=>(String(o.ajouteLe||o.date)>pv||PG.etat("a:"+o.id)=="maj")&&!PG.connuArticle(o,1)).sort(byDate)).sort((a,b)=>monRank(b)-monRank(a)||byDate(a,b)):[]},
  fdate=x=>new Date(x.dateParis+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"}).replace(J1,"1er ")+" · "+String(x.heure||"").replace(":","h");
/* ---- Articles non lus : un article des favoris le reste jusqu'à sa lecture (ou « Marquer comme lu »), d'une visite à l'autre.
   nba:lecture retient l'état par identifiant ; nba:nonlus garde une copie des non-lus, car le site retire les articles après 12 jours. ---- */
const LCK="nba:lecture",NLK="nba:nonlus";
let LC=null,NL=null;
const lcLire=()=>{if(!LC){const o=lsObj(LCK),d=x=>x&&typeof x=="object"&&!Array.isArray(x)?x:{};LC={lu:d(o.lu),non:d(o.non)}}return LC};
const nlLire=()=>NL||(NL=lsObj(NLK));
const lcEcrire=()=>{const K=Object.keys(LC.lu);if(K.length>3000)K.sort((a,b)=>LC.lu[a]-LC.lu[b]).slice(0,K.length-3000).forEach(k=>delete LC.lu[k]);
  try{localStorage.setItem(LCK,JSON.stringify(LC))}catch(e){}};
function estLu(id){const L=lcLire();if(L.non[id])return false;if(L.lu[id])return true;
  if(LUS.has(id)||PG.etat("a:"+id)=="fini"){L.lu[id]=Date.now();lcEcrire();return true}return false}
function lcMarquer(id,lu){const L=lcLire();if(lu){L.lu[id]=Date.now();delete L.non[id]}else{L.non[id]=Date.now();delete L.lu[id];if(LUS.delete(id))try{localStorage.setItem("nba:lus",JSON.stringify([...LUS]))}catch(e){}}
  lcEcrire();document.querySelectorAll("[data-o]").forEach(x=>{if(x.dataset.o==id)x.classList.toggle("lu",!!lu)});mnMaj()}
const lcEffacer=()=>{LC={lu:{},non:{}};NL={};try{localStorage.removeItem(LCK);localStorage.removeItem(NLK)}catch(e){}};
/* les articles gardés en copie, retirés du site entre-temps (sauf quarantaine) */
const nlAutres=()=>{const ici=new Set(items.map(o=>o.id));return Object.values(nlLire()).filter(a=>a&&a.id&&!ici.has(a.id)&&!(typeof QZ!="undefined"&&QZ.has(a.id))).map(a=>szWrap(Object.assign({},a)))};
const nlArticle=id=>nlAutres().find(o=>o.id==id);
const monSuivisArticles=()=>items.concat(nlAutres()).filter(o=>monRel(o)>0);
const monNonLus=()=>monOn()?monSuivisArticles().filter(o=>!estLu(o.id)).sort(byDate):[];
/* tient les copies à jour : les non-lus des favoris, 100 au plus, 60 jours au plus */
function nlGarder(){if(!items.length)return;const N=nlLire(),avant=Object.keys(N).join(),lim=new Date(Date.now()-60*864e5).toISOString().slice(0,10);
  for(const o of monNonLus()){const b=BRUT.get(o.id);if(b)N[o.id]=JSON.parse(b)}
  const K=Object.keys(N).filter(k=>{const a=N[k];if(!a||estLu(k)||!monRel(a)||String(a.date||"").slice(0,10)<lim){delete N[k];return false}return true});
  if(K.length>100)K.sort((a,b)=>String(N[a].date).localeCompare(String(N[b].date))).slice(0,K.length-100).forEach(k=>delete N[k]);
  if(Object.keys(N).join()!=avant)try{localStorage.setItem(NLK,JSON.stringify(N))}catch(e){}}
function monCard(){const b=$("monN");if(!b)return;sur(nlGarder);const N=monNonLus().length;b.textContent=N>99?"99+":N||""}
/* un article vient d'être lu ou remis en non-lu : le badge et Mon NBA suivent */
function mnMaj(){sur(monCard);if(view=="mon")sur(()=>monKeep())}
addEventListener("storage",e=>{if(e.key==LCK||e.key==NLK){LC=NL=null;mnMaj()}});
