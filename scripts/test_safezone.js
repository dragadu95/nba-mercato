// Tests de la Safe Zone : formulations qui révèlent un résultat (à masquer) et infos neutres (à laisser lisibles).
const fs=require("fs"),src=fs.readFileSync(__dirname+"/../js/safe-zone.js","utf8");
const a=src.indexOf("const SZS="),b=src.indexOf("/* Période protégée",a),c=src.indexOf("const SPN="),d=src.indexOf("const nsOn=",c);
const {szText}=new Function(src.slice(c,d)+"const spT=t=>SPN.test(t)||SPW.test(t);"+src.slice(a,b)+";return{szText}")();
const match={categories:["matchs"]},info={categories:["mercato"]};
const AMASQUER=["Boston l'emporte à Miami","Les Lakers battus sur le fil","Victoire des Spurs","112-104 au Garden","Les Knicks s'imposent","Le Thunder a battu Denver","Les Pistons enchaînent leur 8e victoire","Miami s'incline, 98 – 110","Troisième revers de suite","Succès des Rockets","Les Celtics triomphent","Le Heat vient à bout du Magic","Orlando reste invaincu à domicile","Les Nuggets terrassent Utah","Phoenix surclasse Dallas","Les Bulls humiliés à Cleveland"];
const AMASQUER_MATCH=["Wembanyama héroïque au buzzer","Curry assomme Portland","Les Hawks renversent les Bucks","LeBron offre le succès aux siens","Le Magic corrige Brooklyn","Les Kings coulent à Houston","Edwards crucifie les Suns","Les Grizzlies arrachent la prolongation","Toronto s'effondre en fin de match","Game winner de Brunson","Les Wolves roulent sur les Pelicans","Doncic porte les Lakers avec 44 points"];
const LISIBLES=["Anthony Davis : un intérêt rapporté du Magic","Ja Morant absent deux semaines","Le Thunder voudrait prolonger Ajay Mitchell","Zion Williamson blessé à la cheville","La NBA annonce les titulaires de Noël","Les Kings envisagent un rachat de contrat"];
let ko=0;const dit=(m,t)=>{ko++;console.log(m+" : "+t)};
for(const t of AMASQUER){if(!szText(match,t))dit("fuite (compte rendu)",t);if(!szText(info,t))dit("fuite (autre article)",t)}
for(const t of AMASQUER_MATCH)if(!szText(match,t))dit("fuite (compte rendu)",t);
for(const t of LISIBLES)if(szText(info,t))dit("masqué à tort",t);
console.log(ko?ko+" échec(s)":"Safe Zone : "+(AMASQUER.length*2+AMASQUER_MATCH.length+LISIBLES.length)+" cas réussis");process.exit(ko?1:0);
