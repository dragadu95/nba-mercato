/* Référentiel des joueurs : une personne = un seul nom. Exécution : node scripts/test_noms.js */
const fs=require("fs"),vm=require("vm"),ctx={localStorage:{setItem(){}},console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname+"/../js/noms.js","utf8")+";this.api={canon,nomsNoter,nomsListe,nomsCles}",ctx);
const {canon,nomsNoter,nomsListe,nomsCles}=ctx.api;let ko=0,n=0;const eg=(a,b,m)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b)){ko++;console.log("ÉCHEC",m,JSON.stringify(a))}};
nomsNoter("eff",["Luka Dončić","Alexandre Sarr","Kyshawn George"]);nomsNoter("cat",["Nikola Vučević"]);nomsNoter("pt",["Luka Doncic","Robert Williams III"]);
eg(canon("Luka Doncic"),"Luka Dončić","accents");eg(canon("Alex Sarr"),"Alexandre Sarr","surnom");eg(canon("KyShawn George"),"Kyshawn George","majuscules");
eg(canon("Robert Williams"),"Robert Williams III","suffixe");eg(canon("Nikola Vucevic"),"Nikola Vučević","catalogue");eg(canon("Inconnu Total"),"Inconnu Total","inconnu gardé");
eg(nomsListe(["Alex Sarr","Alexandre Sarr"]),["Alexandre Sarr"],"sans doublon");
const T={"Luka Doncic":{url:"a",autres:[1]},"Luka Dončić":{}};nomsCles(T);eg([Object.keys(T),T["Luka Dončić"].url],[["Luka Dončić"],"a"],"photos réunies");
eg(canon("Ace Bailey"),"Airious Bailey","surnom sans règle");eg(canon("Ron Holland II"),"Ronald Holland II","diminutif");
nomsNoter("eff",["V. J. Edgecombe","P.J. Washington"]);eg([canon("VJ Edgecombe"),canon("P. J. Washington")],["V. J. Edgecombe","P.J. Washington"],"initiales avec ou sans espace");
console.log(ko?`Noms : ${ko} échec(s) sur ${n}`:`Noms : ${n} cas réussis`);process.exit(ko?1:0);
