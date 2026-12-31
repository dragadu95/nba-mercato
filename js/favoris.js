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
function monCard(){const b=$("monN");if(!b)return;const N=monOn()?monNew().length:0;b.textContent=N>99?"99+":N||""}
