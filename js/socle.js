/* Pick & Scroll · Constantes et petits outils partagés par tout le site */
const CATS=[["tout","Tout"],["grands","Grands formats"],["mercato","Mercato"],["matchs","Matchs"],["blessures","Blessures"],["francais","Français"],["coulisses","Coulisses"],["draft","Draft & rookies"],["fav","★ Gardés"]];
const CL=Object.fromEntries(CATS);
const SHELVES=["matchs","mercato","blessures","francais","coulisses","draft"];
const TEAMS=["Atlanta Hawks","Boston Celtics","Brooklyn Nets","Charlotte Hornets","Chicago Bulls","Cleveland Cavaliers","Dallas Mavericks","Denver Nuggets","Detroit Pistons","Golden State Warriors","Houston Rockets","Indiana Pacers","LA Clippers","Los Angeles Lakers","Memphis Grizzlies","Miami Heat","Milwaukee Bucks","Minnesota Timberwolves","New Orleans Pelicans","New York Knicks","Oklahoma City Thunder","Orlando Magic","Philadelphia 76ers","Phoenix Suns","Portland Trail Blazers","Sacramento Kings","San Antonio Spurs","Toronto Raptors","Utah Jazz","Washington Wizards"];
const AB={"Atlanta Hawks":"ATL","Boston Celtics":"BOS","Brooklyn Nets":"BKN","Charlotte Hornets":"CHA","Chicago Bulls":"CHI","Cleveland Cavaliers":"CLE","Dallas Mavericks":"DAL","Denver Nuggets":"DEN","Detroit Pistons":"DET","Golden State Warriors":"GSW","Houston Rockets":"HOU","Indiana Pacers":"IND","LA Clippers":"LAC","Los Angeles Lakers":"LAL","Memphis Grizzlies":"MEM","Miami Heat":"MIA","Milwaukee Bucks":"MIL","Minnesota Timberwolves":"MIN","New Orleans Pelicans":"NOP","New York Knicks":"NYK","Oklahoma City Thunder":"OKC","Orlando Magic":"ORL","Philadelphia 76ers":"PHI","Phoenix Suns":"PHX","Portland Trail Blazers":"POR","Sacramento Kings":"SAC","San Antonio Spurs":"SAS","Toronto Raptors":"TOR","Utah Jazz":"UTA","Washington Wizards":"WAS"};
const GENRES={analyse:"Analyse",portrait:"Portrait",dossier:"Dossier mercato",recap:"Récap de la semaine",enquete:"Grand format",actu:"Grand format"};
const MOIS=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const okUrl=u=>/^https:\/\//.test(u||"")?u:"";
const GEN=/\/category\/|\/page\/\d|live-updates|buzz-latest|\/tag\//,srcLink=u=>okUrl(u)&&!GEN.test(u)?u:"";
/* une rubrique en panne est signalée dans la console et n'arrête pas les autres */
const sur=f=>{try{return f()}catch(e){console.error(e)}};
