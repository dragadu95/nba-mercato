/* Règles d'évolution du Radar : node scripts/test_radar.js */
const EVO=require("../js/radar-evolution.js"),assert=require("assert");
const E=(degre,o={})=>Object.assign({degre,vieux:"",dest:["Miami Heat"],sources:["Insider A"]},o);
const N=(degre,o={})=>Object.assign({degre,equipes:["Milwaukee Bucks","Miami Heat"]},o);
const M=EVO.mouvement;
assert.equal(M(E("pourrait"),E("intéressé"),[N("intéressé")]),"progression");
assert.equal(M(E("attendu"),E("intéressé"),[N("intéressé")]),"recul","degré plus faible, même destination");
assert.equal(M(E("attendu"),E("intéressé",{dest:["Miami Heat","Utah Jazz"]}),[N("intéressé",{equipes:["Milwaukee Bucks","Utah Jazz"]})]),"info","une autre destination plus faible n'est pas un recul");
assert.equal(M(E("attendu"),E("pourrait"),[]),"stable","le temps qui passe n'est pas un recul");
assert.equal(M(E("intéressé"),E("intéressé",{vieux:"abandonnée"}),[N("intéressé",{statut:"abandonnee"})]),"recul");
assert.equal(M(E("intéressé",{vieux:"contredite"}),E("intéressé",{vieux:"contredite"}),[]),"stable");
assert.equal(M(E("intéressé"),E("intéressé"),[N("intéressé")]),"stable","une reprise du même insider ne change rien");
assert.equal(M(E("intéressé"),E("intéressé",{sources:["Insider A","insider a"]}),[N("intéressé")]),"stable");
assert.equal(M(E("intéressé"),E("intéressé",{sources:["Insider A","Insider B"]}),[N("intéressé")]),"info");
assert.equal(M(E("attendu"),E("officiel"),[N("officiel")]),"officiel");
assert.equal(M(E("officiel"),E("officiel"),[N("officiel")]),"stable");
assert.equal(M(null,E("pourrait"),[N("pourrait")]),"nouveau");
assert.equal(M(null,E("pourrait"),[]),"stable","sans article daté, aucun historique fabriqué");
assert.equal(M(E("pourrait"),null,[]),"aucun");
assert.equal(EVO.sources(["A","a ","B","Source non précisée",""]),2);
/* placement : stable, sans recouvrement, personne de perdu */
const nodes=Array.from({length:30},(_,i)=>({cle:"joueur-"+i,degre:["pourrait","intéressé","attendu"][i%3]}));
const max={pourrait:5,"intéressé":5,attendu:4};
for(const W of [300,375,440]){const memo={},a=EVO.placer(nodes,W,memo,max);
  const b=EVO.placer([...nodes].reverse().sort((x,y)=>nodes.indexOf(x)-nodes.indexOf(y)),W,{...memo},max);
  assert.deepEqual(b.pos.map(p=>[p.d.cle,p.a]),a.pos.map(p=>[p.d.cle,p.a]),"disposition stable "+W);
  a.pos.forEach((p,i)=>a.pos.slice(i+1).forEach(q=>assert(Math.hypot(p.x-q.x,p.y-q.y)*W/100>=46,"recouvrement à "+W)));
  assert.equal(a.pos.length+Object.values(a.reste).reduce((s,l)=>s+l.length,0),30,"aucun dossier perdu à "+W);
  /* un nouveau venu ne déplace pas ceux qui sont là */
  const c=EVO.placer(nodes.concat({cle:"zzz",degre:"pourrait"}),W,{...memo},max);
  a.pos.forEach(p=>assert.equal(c.pos.find(q=>q.d.cle==p.d.cle).a,p.a,"déplacement d'un dossier existant"))}
console.log("Radar, évolution : règles vérifiées");
