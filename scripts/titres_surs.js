// Titres qu'une alerte peut reprendre sans dévoiler un résultat : les règles de la Safe Zone du site (js/safe-zone.js), pas une copie.
// Entrée : liste de titres (JSON) sur l'entrée standard. Sortie : liste de vrai/faux.
const fs = require("fs"), src = fs.readFileSync(__dirname + "/../js/safe-zone.js", "utf8");
const a = src.indexOf("const SZS="), b = src.indexOf("/* Période protégée", a), c = src.indexOf("const SPN="), d = src.indexOf("const nsOn=", c);
const { szText, spT } = new Function(src.slice(c, d) + "const spT=t=>SPN.test(t)||SPW.test(t);" + src.slice(a, b) + ";return{szText,spT}")();
const titres = JSON.parse(fs.readFileSync(0, "utf8"));
console.log(JSON.stringify(titres.map((t) => !szText({}, t, true) && !spT(t))));
