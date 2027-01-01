/* Pick & Scroll · NBA Scout : Choisir, Révéler, Comprendre, Observer. Tout est calculé sur l'appareil à partir des
   feuilles de match et des fiches existantes : aucun appel payant, aucune note inventée. Données : nba:scout. */
const SCK="nba:scout",SC={vue:"choisir",nom:"",onglet:"",stat:""};
const scPropre=e=>{e=e&&typeof e=="object"?e:{};const obj=x=>x&&typeof x=="object"?x:{},D=/^\d{4}-\d\d-\d\d$/,obs={},dec={};
  for(const [n,o] of Object.entries(obj(e.obs)))if(o&&D.test(o.depuis)&&Array.isArray(o.matchs)&&o.base&&typeof o.base=="object")obs[n]={...o,le:D.test(o.le)?o.le:o.depuis,duree:o.duree>0?+o.duree:5,k:SCM[o.k]?o.k:"pts",src:String(o.src||"NBA Scout"),e:String(o.e||""),matchs:o.matchs.filter(m=>m&&D.test(m.d)),cycles:(Array.isArray(o.cycles)?o.cycles:[]).filter(c=>c&&typeof c.st=="string").map(c=>({n:+c.n||5,st:c.st.slice(0,40)}))};
  for(const [n,x] of Object.entries(obj(e.dec)))if(x&&D.test(x.date))dec[n]={date:x.date,tag:String(x.tag||""),type:String(x.type||""),signal:String(x.signal||""),e:String(x.e||""),...(D.test(x.d)?{d:x.d}:{})};
  return{v:2,obs,dec,prio:e.prio&&e.prio.nom?e.prio:null,trio:e.trio&&Array.isArray(e.trio.L)?e.trio:null,vus:Object.fromEntries(Object.entries(obj(e.vus)).filter(([,d])=>D.test(d)))}};
function scLire(){let e={};try{e=JSON.parse(localStorage.getItem(SCK))||{}}catch(x){}return scPropre(e)}
let SCmem=null;
const scEtat=()=>SCmem||scLire(),scEcrire=e=>{SCmem=null;try{localStorage.setItem(SCK,JSON.stringify(e))}catch(x){SCmem=e}};
const scObserve=n=>!!scEtat().obs[n];
const scExport=()=>{const e=scEtat();return{obs:e.obs,dec:e.dec}};
/* l'import n'ajoute que ce qui manque */
function scImporter(x){const e=scEtat();let n=0;for(const k of["dec","obs"])for(const nom in x[k])if(!e[k][nom]){e[k][nom]=x[k][nom];n++}scEcrire(e);return n}
/* ---- les matchs réellement joués, du plus ancien au plus récent ; une nuit encore en coulisses n'est pas lue ---- */
let SCI={f:null,c:"",j:null,fin:""};
function scIndex(){const tenues=CAL?[...new Set(Object.values(FEU||{}).map(m=>m.date))].filter(enCoulisses).join():"";if(SCI.f===FEU&&SCI.c==tenues&&SCI.j)return SCI;
  const M=Object.values(FEU||{}),cup={},J_={};let fin="";const num=v=>v==null||v===""?null:+v;
  M.forEach(m=>{if(m.note=="NBA Cup"&&String(m.date).slice(5,7)=="12")cup[m.date]=(cup[m.date]||0)+1});
  M.forEach(m=>{if(m.note=="NBA Cup"&&cup[m.date]==1||m.partiel||tenues.includes(m.date))return;if(m.date>fin)fin=m.date;(m.equipes||[]).forEach(E=>(E.joueurs||[]).forEach(j=>{if(!j.mp||j.mp=="0:00")return;const t=String(j.mp).split(":"),n=canon(j.joueur);
    (J_[n]=J_[n]||[]).push({d:m.date,e:E.equipe,min:+t[0]+(+t[1]||0)/60,...Object.fromEntries(["pts","trb","ast","stl","blk","tov","fg3","fg3a","fga","fta"].map(k=>[k,num(j[k])])),def:num(j.stl)==null||num(j.blk)==null?null:num(j.stl)+num(j.blk)})}))});
  for(const n in J_)J_[n].sort((a,b)=>a.d.localeCompare(b.d));return SCI={f:FEU,c:tenues,j:J_,fin}}
const scMatchs=n=>scIndex().j[n]||[];
/* Données suffisantes : un match sans la donnée est ignoré, jamais compté comme zéro. Une moyenne exige la donnée
   sur 6 matchs sur 10 ; un calcul par 36 minutes, 40 minutes jouées ; une efficacité, 15 tirs tentés (10 à 3 points). */
const SCREF=5,SCBASE=10;
const scConnus=(L,...K)=>{const V=L.filter(x=>K.every(k=>x[k]!=null));return V.length&&V.length>=.6*L.length?V:[]};
const scMoy=(L,k)=>{const V=scConnus(L,k);return V.length?V.reduce((a,x)=>a+x[k],0)/V.length:null};
const scSom=(L,...K)=>{const V=scConnus(L,...K);return V.length?V.reduce((a,x)=>a+x[K[0]],0):null};
const sc36=(L,...K)=>{const V=scConnus(L,...K),m=V.reduce((a,x)=>a+x.min,0);return m>=40?V.reduce((a,x)=>a+K.reduce((s,k)=>s+x[k],0),0)*36/m:null};
function scMesures(L){const pts=scSom(L,"pts","fga","fta"),fga=scSom(L,"fga","pts","fta"),fta=scSom(L,"fta","pts","fga"),m3=scSom(L,"fg3","fg3a"),a3=scSom(L,"fg3a","fg3"),pa=scSom(L,"ast","tov"),bp=scSom(L,"tov","ast"),V=scConnus(L,"pts","trb","ast"),
    tirs=fga==null?0:fga+.44*fta;
  return{n:L.length,min:scMoy(L,"min"),pts:scMoy(L,"pts"),trb:scMoy(L,"trb"),ast:scMoy(L,"ast"),stl:scMoy(L,"stl"),blk:scMoy(L,"blk"),def:scMoy(L,"def"),tov:scMoy(L,"tov"),fg3:scMoy(L,"fg3"),fg3a:scMoy(L,"fg3a"),fga:scMoy(L,"fga"),
    pra:V.length?V.reduce((a,x)=>a+x.pts+x.trb+x.ast,0)/V.length:null,pra36:sc36(L,"pts","trb","ast"),pts36:sc36(L,"pts"),trb36:sc36(L,"trb"),ast36:sc36(L,"ast"),stl36:sc36(L,"stl"),blk36:sc36(L,"blk"),def36:sc36(L,"stl","blk"),
    ts:tirs>=15?pts/(2*tirs):null,p3:a3>=10?m3/a3:null,apt:bp?pa/bp:null}}
const SCM={pts:["Points","pts"],trb:["Rebonds","reb"],ast:["Passes","passes"],stl:["Interceptions","int"],blk:["Contres","ctr"],fg3:["Tirs à 3 points réussis","à 3 pts"],def:["Contres + interceptions","ctr + int"],min:["Minutes","min"]};
/* chez un défenseur, la statistique montrée suit sa spécialisation */
const scMetrique=(cat,n)=>{if(cat=="defenseur"||cat=="contreur"||cat=="cercle"||cat=="inter"){const f=n&&scFiche(n),s=cat=="cercle"||cat=="inter"?cat:f?dpSpec(f):"";return s=="cercle"?"blk":s=="inter"?"stl":"def"}
  return({rebondeur:"trb",passeur:"ast",dribbleur:"ast",shooter:"fg3"})[cat]||"pts"};
/* ---- Critères de suivi, propres à chaque profil ---- */
const scPc=v=>v==null?"–":Math.round(v*100)+" %",scN=v=>v==null?"–":dpN(v);
const SCI_={pts:["Points",scN],ts:["Efficacité au tir (TS)",scPc],fg3a:["3 pts tentés",scN],p3:["Réussite à 3 pts",scPc],ast:["Passes",scN],apt:["Passes par ballon perdu",scN],tov:["Balles perdues",scN],
  blk36:["Contres sur 36 min",scN],stl36:["Interceptions sur 36 min",scN],def36:["Contres + interceptions sur 36 min",scN],trb:["Rebonds",scN],trb36:["Rebonds sur 36 min",scN],min:["Minutes",scN],fga:["Tirs tentés",scN],
  pra:["Points + rebonds + passes",scN],pra36:["Production sur 36 min",scN],pts36:["Points",scN],ast36:["Passes",scN]};
const tient=(a,b,r=.95)=>a!=null&&b!=null&&a>=b*r;
/* chaque règle répond vrai, faux, ou null quand les données ne permettent pas de juger */
const SCP={
  scoreur:{ind:["pts","ts"],txt:"Il garde son niveau de points sans perdre en efficacité.",ok:(m,b)=>m.pts==null||b.pts==null?null:tient(m.pts,b.pts)&&(m.ts==null||b.ts==null||m.ts>=b.ts-.05)},
  shooter:{ind:["fg3a","p3"],txt:"Au moins 35 % à 3 points avec un volume conservé (15 tentatives ou plus sur la période).",ok:(m,b,L)=>scSom(L,"fg3a")<15||m.p3==null?null:m.p3>=Math.max(.35,(b.p3||0)-.04)&&tient(m.fg3a,b.fg3a,.8)},
  passeur:{ind:["ast","apt"],txt:"Il garde son volume de passes et perd peu de ballons.",ok:(m,b)=>m.ast==null||b.ast==null?null:tient(m.ast,b.ast,.9)&&(m.apt==null||m.apt>=1.8)},
  cercle:{ind:["blk36","trb36"],txt:"Il garde son rythme de contres à temps de jeu égal.",ok:(m,b)=>m.blk36==null?null:tient(m.blk36,b.blk36,.9)&&m.blk36>=1},
  inter:{ind:["stl36","min"],txt:"Il garde son rythme d'interceptions à temps de jeu égal.",ok:(m,b)=>m.stl36==null?null:tient(m.stl36,b.stl36,.9)&&m.stl36>=1},
  defenseur:{ind:["def36","min"],txt:"Il reste présent sur les contres et les interceptions.",ok:(m,b)=>m.def36==null?null:tient(m.def36,b.def36,.9)&&m.def36>=1.8},
  rebondeur:{ind:["trb","trb36"],txt:"Il garde son rythme aux rebonds, ramené au temps de jeu.",ok:(m,b)=>m.trb36==null?null:tient(m.trb36,b.trb36)&&tient(m.trb,b.trb,.85)},
  role:{ind:["min","fga"],txt:"Le temps de jeu et les tirs de son nouveau rôle se maintiennent.",ok:(m,b)=>m.min==null?null:tient(m.min,b.min)&&(m.fga==null||tient(m.fga,b.fga,.9))&&m.min>=18},
  explosion:{ind:["pra","min"],txt:"Il reste au-dessus de son ancienne habitude, sur la plupart des matchs.",ok:(m,b,L)=>{const a=b.avant!=null?b.avant:b.pra;if(m.pra==null||a==null)return null;return tient(m.pra,a,1.15)&&L.filter(x=>x.pts+x.trb+x.ast>a).length>=L.length*.6}},
  souscote:{ind:["pra36","ts"],txt:"Il reste productif et efficace rapporté à son temps de jeu.",ok:(m,b)=>m.pra36==null?null:tient(m.pra36,b.pra36)&&(m.ts==null||b.ts==null||m.ts>=b.ts-.05)},
  polyvalent:{ind:["pts","trb","ast"],txt:"Il contribue toujours dans les trois secteurs.",ok:(m,b)=>{const K=["pts","trb","ast"];return K.some(k=>m[k]==null||b[k]==null)?null:K.every(k=>tient(m[k],b[k],.8))&&K.filter(k=>tient(m[k],b[k])).length>=2}},
  surprise:{ind:["pts","pra36"],txt:"Il fait mieux que son niveau d'avant le match qui l'a fait ressortir, sur la plupart des matchs.",ok:(m,b,L)=>{const a=b.avantPts;if(a==null||m.pts==null)return null;const V=L.filter(x=>x.pts!=null);return m.pts>=a*1.2&&m.pts>=a+2&&V.filter(x=>x.pts>a).length>=V.length*.6}},
  dunker:{ind:["pts","min"],txt:"Les dunks ne sont pas comptés dans les feuilles : le verdict porte sur sa production globale.",ok:(m,b)=>m.pra==null?null:tient(m.pra,b.pra)},
  dribbleur:{ind:["ast","tov"],txt:"Le dribble ne se mesure pas : le verdict porte sur sa production globale.",ok:(m,b)=>m.pra==null?null:tient(m.pra,b.pra)}};
/* le profil suivi vient du signal qui a motivé la découverte */
function scProfilDe(n){const e=scEtat(),jour=Object.entries(dpEtat().jours).sort().reverse().find(([,x])=>x.nom==n),d=e.dec[n],f=scFiche(n);
  let c=jour?jour[1].cat:d?d.type:"";c={contreur:"defenseur",espoir:"explosion",radar:"souscote",surprise:""}[c]??c;
  if(c=="rookie")c="role";if(c=="defenseur"){const s=f&&dpSpec(f);if(s=="cercle"||s=="inter")c=s}
  if(!jour&&d&&d.type=="surprise")return"surprise";
  if(SCP[c])return c;const s=f&&dpSpec(f);return s=="cercle"||s=="inter"?s:"souscote"}
/* le dernier match comparé à l'habitude (au moins 5 matchs avant lui) */
function scSignal(n,k){const L=scMatchs(n);if(L.length<SCREF+1)return null;const d=L[L.length-1],av=L.slice(0,-1),h=scMoy(av,k);return d[k]==null||h==null?null:{v:d[k],h,n:av.length,d:d.d,k}}
/* la statistique la plus remarquable du dernier match : celle de la catégorie si elle dépasse l'habitude, sinon le plus fort écart */
function scFort(n,k){const s=scSignal(n,k);if(s&&s.v>s.h)return s;
  const L=["pts","trb","ast"].map(x=>scSignal(n,x)).filter(x=>x&&x.v>x.h&&x.v-x.h>=1.5).sort((a,b)=>b.v/(b.h+1)-a.v/(a.h+1));return L[0]||s}
/* la saison est « vivante » si la dernière feuille a moins de 10 jours : sinon intersaison, aucun signal */
const scVivant=()=>{const f=scIndex().fin;return!!f&&Date.parse(dpJour())-Date.parse(f)<=10*864e5};
/* ---- Sous les radars : trois joueurs par jour, figés pour la journée ---- */
const scHache=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const scAbsent=n=>(Array.isArray(J.absences)?J.absences:[]).some(a=>a&&canon(a.joueur||"")==n&&dkey(a.date_match)>=dpJour());
/* renouvelé une fois par nuit consolidée (celle que montre l'application), stable le reste de la journée */
function scTrio(){if(!FEUok||!scVivant())return[];const e=scEtat(),cle=scEdition();
  if(e.trio&&e.trio.cle==cle)return e.trio.L;
  const W=watchCalc(),pris=new Set([...Object.values(dpEtat().jours).map(x=>x.nom),...Object.keys(e.dec),...Object.keys(e.obs)]),veille=e.trio?e.trio.L.map(x=>x.n):[],
    /* un joueur déjà proposé ne revient pas avant dix jours, tant qu'il en reste d'autres */
    hier=new Set([...veille,...Object.keys(e.vus).filter(n=>Date.parse(dpJour())-Date.parse(e.vus[n])<10*864e5)]);
  const choix=L=>{const libres=L.filter(x=>!pris.has(x.n)&&!scAbsent(x.n)),neufs=libres.filter(x=>!hier.has(x.n)),P=(neufs.length?neufs:libres).slice(0,6);
    if(!P.length)return null;const x=P[scHache(cle+P.map(y=>y.n).join())%P.length];pris.add(x.n);return x};
  const type=x=>x.cat=="special"?/3 points/.test(x.lib)?"shooter":/contres|interceptions/.test(x.lib)?"defenseur":/reb/.test(x.lib)?"rebondeur":/pass/.test(x.lib)?"passeur":"souscote":{explosion:"explosion",revelation:"explosion",role:"role",retour:"scoreur",radar:"souscote"}[x.cat]||"scoreur";
  /* ce qui le rend intéressant, dit avec précision : un inconnu n'est pas un joueur établi dont le rôle change */
  /* une précision seulement quand elle apprend quelque chose */
  const nature=x=>x.s?"dernier match":{revelation:"jeune joueur",special:"spécialiste",retour:"retour en forme"}[x.cat]||"";
  const carte=(tag,x,signal)=>x&&{n:x.n,e:x.e,tag,signal,nature:nature(x),...(x.s?{}:{quoi:x.quoi}),type:x.s?"surprise":type(x),...(x.s?{d:x.s.d}:{})};
  /* sous-exposé : peu cité par le site, moins de 14 points par match, sans distinction majeure, pas un vétéran établi */
  const discret=n=>{const f=scFiche(n);const P=(f&&f.palmares||[]).concat(f&&DPL&&DPL[f.id]&&DPL[f.id].liste||[]),pts=scMoy(scMatchs(n),"pts");
    return RECO.cite(n)<5&&!((ageDe(n)||f&&f.naissance&&dpAge(f.naissance))>=31)&&!(pts>=14)&&!P.some(x=>/All-Star|All-NBA|MVP|Rookie de l|Sixi|6e homme|Sixth/i.test(x.titre||""))},C_=W.filter(x=>discret(x.n)),parmi=(...K)=>C_.filter(x=>K.includes(x.cat));
  /* trois signaux : un nouveau rôle (minutes), une progression (production sur 5 à 10 matchs), une révélation (jeune joueur, spécialiste, ou dernier match très au-dessus de l'habitude) */
  const S=Object.keys(scIndex().j).filter(discret).map(n=>{const s=scSignal(n,"pts"),L=scMatchs(n);return s&&s.d>=scIndex().fin&&s.h<14&&s.n>=8&&s.v>=s.h+8?{n,e:L[L.length-1].e,ecart:s.v-s.h,s}:null}).filter(Boolean).sort((a,b)=>b.ecart-a.ecart||a.n.localeCompare(b.n));
  const role=choix(parmi("role"))||choix(parmi("radar")),prog=choix(parmi("explosion","retour")),rev=choix(parmi("revelation"))||choix(S)||choix(parmi("special"));
  const dit=x=>x&&(x.s?`${dpN(x.s.v,0)} points au dernier match, contre ${dpN(x.s.h)} d'habitude`:`${x.val} ${x.lib} : ${x.cadre}`);
  const L=[carte("Révélation",rev,dit(rev)),carte("En progression",prog,dit(prog)),carte(role&&role.cat=="radar"?"Mérite plus de minutes":"Nouveau rôle",role,dit(role))].filter(Boolean);
  /* feuilles pas encore arrivées : on montre sans figer */
  if(L.length&&scAJour()){e.trio={cle,L};L.forEach(x=>e.vus[x.n]=dpJour());for(const n in e.vus)if(Date.parse(dpJour())-Date.parse(e.vus[n])>30*864e5)delete e.vus[n];scEcrire(e)}return L}
/* une carte « sous les radars » devient une découverte quand on l'ouvre ou qu'on l'observe */
function scDecouvrir(n){const e=scEtat(),t=((e.trio||{}).L||[]).find(x=>x.n==n);if(!t||e.dec[n])return;e.dec[n]={date:scEdition(),tag:t.tag,type:t.type||"",signal:t.signal,e:t.e,...(t.d?{d:t.d}:{})};scEcrire(e)}
/* ---- Observation : les cinq prochains matchs réellement disputés après l'activation ---- */
const scMaintenant=()=>Date.parse(new Date().toLocaleString("sv-SE",{timeZone:"Europe/Paris"}).replace(" ","T")+"Z");
/* niveau antérieur au match qui a fait la surprise (au moins 5 matchs) */
function scAvantSurprise(base,L,d){const A=L.filter(x=>x.d<d).slice(-SCBASE);if(A.length>=SCREF){const m=scMesures(A);base.avantPts=m.pts;base.avant36=m.pra36}return base}
function scObserver(n,src){scDecouvrir(n);const e=scEtat();if(e.obs[n])return;const L=scMatchs(n),av=L.slice(-SCBASE),avant=L.slice(0,-5).slice(-SCBASE),o=(e.dec[n]||{}),jour=Object.values(dpEtat().jours).find(x=>x.nom==n)||{};
  const base=scMesures(av);if(avant.length>=SCREF)base.avant=scMesures(avant).pra;if(o.type=="surprise")scAvantSurprise(base,L,o.d||(L[L.length-1]||{}).d||"");
  const cat=jour.cat||o.type||"";
  e.obs[n]={depuis:scIndex().fin||dpJour(),le:dpJour(),t:scMaintenant(),src,signal:o.signal||o.tag||DPN[cat]||"",type:o.type=="surprise"&&!jour.cat?"surprise":scProfilDe(n),k:scMetrique(cat,n),duree:5,base,matchs:[],e:(L[L.length-1]||{}).e||teamOfPlayer(n)||""};scEcrire(e);dpMesure("scout_observer")}
/* un match commencé avant l'activation ne compte pas, même publié plus tard */
function scApres(o,m){if(m.d<=o.depuis)return false;if(!o.t)return true;const x=(CAL&&CAL.jours[m.d]||[]).find(g=>g.ext==m.e||g.dom==m.e);
  if(x&&x.dateParis){const t=Date.parse(x.dateParis+"T"+String(x.heure||"").replace("h",":").padStart(5,"0")+":00Z");if(!isNaN(t))return t>o.t}
  return Date.parse(m.d+"T23:00:00Z")+36e5>o.t}
/* les matchs observés sont recopiés dans l'observation : une purge ou un changement de saison ne les efface pas */
function scSuivre(){if(!FEUok)return;const e=scEtat();let change=false;
  /* les surprises observées avant cette règle sont jugées sur le niveau d'avant leur pic */
  for(const [n,o] of Object.entries(e.obs))if(o.type=="scoreur"&&o.src=="Sous les radars"&&/au dernier match/.test(o.signal||"")){const L=scMatchs(n).filter(x=>x.d<=o.depuis);if(L.length){o.type="surprise";scAvantSurprise(o.base,L,L[L.length-1].d);change=true}}
  for(const [n,o] of Object.entries(e.obs)){const vus=new Set(o.matchs.map(m=>m.d));for(const m of scMatchs(n)){if(o.matchs.length>=o.duree)break;if(!vus.has(m.d)&&scApres(o,m)){o.matchs.push(m);change=true}}
    o.matchs.sort((a,b)=>a.d.localeCompare(b.d))}
  if(change)scEcrire(e)}
function scStatut(o){const n=o.matchs.length;if(!n)return["aobs","À observer"];if(n<o.duree)return["obs","Sous observation"];
  const m=scMesures(o.matchs),b=o.base,P=SCP[o.type]||SCP.souscote;
  /* observations créées avant les profils : on juge la statistique suivie, comme au moment de leur création */
  if(!o.type){const v=m[o.k];return!(b.n>=SCREF)||v==null||b[o.k]==null||!(scSom(o.matchs,"min")>=10*n)?["insuf","Données insuffisantes"]:v>=b[o.k]*1.1&&v>b[o.k]&&m.min>=b.min*.85?["ok","Signal confirmé"]:["non","Signal non confirmé"]}
  const r=!(b.n>=SCREF)||!(scSom(o.matchs,"min")>=10*n)?null:P.ok(m,b,o.matchs);
  return r==null?["insuf","Données insuffisantes"]:r?["ok","Signal confirmé"]:["non","Signal non confirmé"]}
/* la référence affichée : pour une surprise, le niveau d'avant le pic */
const scRef=o=>o.type=="surprise"?{...o.base,pts:o.base.avantPts??null,pra36:o.base.avant36??null}:o.base;
function scEvolutions(){const out=[];for(const [n,o] of Object.entries(scEtat().obs)){const b=o.base,L=o.matchs;if(!b.n)continue;
  L.forEach(m=>{let t="";const k=o.k;if(m[k]!=null&&b[k]!=null&&m[k]>=b[k]*1.5&&m[k]-b[k]>=(k=="pts"?6:2))t=`${dpN(m[k],0)} ${SCM[k][1]}, contre ${dpN(b[k])} avant la découverte`;
    else if(b.min!=null&&m.min>=b.min+6)t=`Temps de jeu en hausse : ${dpN(m.min,0)} min, contre ${dpN(b.min,0)}`;else if(b.min!=null&&m.min<=b.min-8)t=`Temps de jeu en baisse : ${dpN(m.min,0)} min, contre ${dpN(b.min,0)}`;
    if(t)out.push({n,d:m.d,t})})}return out.sort((a,b)=>b.d.localeCompare(a.d)).slice(0,6)}
/* ---- Points forts et faibles : rang parmi les joueurs de la saison (au moins 10 matchs) ---- */
const SCF=[["pts","Scoring"],["reb","Rebond"],["ast","Passe"],["stl","Interceptions"],["blk","Contre"],["fg_pct","Adresse au tir"],["fg3_pct","Adresse à 3 points"],["ft_pct","Lancers francs"]];
function scForces(f){if(!f)return null;const x=dpRef(dpSaisons(f));if(!x||x.gp<10)return null;
  const tous=DPD.joueurs.map(g=>dpSaisons(g).find(s=>s.an==x.an)).filter(s=>s&&s.gp>=10);if(tous.length<30)return null;const fort=[],faible=[];
  for(const [k,l] of SCF){if(x[k]==null||k=="fg3_pct"&&!(x.fg3a>=2))continue;const V=tous.filter(s=>s[k]!=null&&(k!="fg3_pct"||s.fg3a>=2)).map(s=>+s[k]),p=V.filter(v=>v<+x[k]).length/V.length;
    if(p>=.8)fort.push(l);else if(p<=.2)faible.push(l)}
  return{fort,faible,an:x.an}}
/* la barre du bas ramène toujours à l'écran principal */
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest('[data-go="daily"]'))SC.vue="choisir"},true);
/* bandeau : dessin original (ballon, lignes de terrain, coups de pinceau), aucun joueur ni marque */
const SCHERO=`<svg viewBox="0 0 360 170" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><radialGradient id="schl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb066"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient><linearGradient id="schb" x1="0" x2="1"><stop offset="0" stop-color="#ff5a1f" stop-opacity="0"/><stop offset=".55" stop-color="#ff5a1f"/><stop offset="1" stop-color="#ff8a3d"/></linearGradient></defs><rect width="360" height="170" fill="#0d0b0a"/><circle cx="300" cy="62" r="130" fill="url(#schl)" opacity=".55"/>
<g fill="url(#schb)"><path d="M150 138L214 118 228 122 300 92 296 100 362 74 362 112 318 124 330 126 262 146 268 150 190 162 204 152 148 156Z" opacity=".9"/><path d="M220 40L292 16 286 24 362 2 362 20 300 38 312 40 236 60Z" opacity=".45"/></g>
<g fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="1.5"><path d="M180 170C190 80 290 40 360 52M232 170v-44h128M262 126a34 34 0 0 1 68 0"/></g>
<g transform="translate(286 78)"><circle r="52" fill="#e8641e"/><circle r="52" fill="url(#schl)" opacity=".35"/><g fill="none" stroke="#140d0a" stroke-width="3"><path d="M-52 0h104M0-52v104M-37-37c28 22 28 52 0 74M37-37c-28 22-28 52 0 74"/><circle r="52"/></g></g>
<g fill="#ff8a3d"><circle cx="196" cy="96" r="2.500"/><circle cx="214" cy="88" r="1.500"/><circle cx="344" cy="146" r="3"/><circle cx="226" cy="24" r="2"/></g></svg>`;
/* ---- écrans ---- */
const scFiche=n=>DPD&&DPD.joueurs.find(f=>f.nom==n);
/* en Safe Zone, un chiffre d'un match récent reste masqué tant qu'on ne le demande pas */
const scVoile=()=>nsOn()&&!RV.has("scout");
const scMasque=()=>`<button type="button" class="mchip" data-sz="scout">🛡 Chiffres masqués : afficher</button>`;
const scVisuel=(n,e,cl)=>`<span class="sc-vis ${cl||""}">${dpVisuel(n,e,(scFiche(n)||{}).numero)}</span>`;
const scRetour=(vue,t)=>`<p class="sc-ret"><button type="button" data-scvue="${vue}" aria-label="Retour">←</button><span>${esc(t)}</span></p>`;
function scChoisir(){const e=dpEtat(),jour=scEdition(),x=e.jours[jour],E=scEtat(),T=FEUok?scTrio():null,prio=(E.prio||{}).jour==jour?E.prio.nom:"",n=Object.keys(E.obs).length;
  const cats=DPC.filter(c=>!["espoir","radar","contreur","surprise"].includes(c[0])),tuile=(c,cl)=>`<button type="button" class="dp-cat ${cl||""}" data-dpsel="${c[0]}" aria-pressed="${DPsel==c[0]}"${dpListe(c[0]).length?"":" disabled"}>${DPI[c[0]]}<span>${c[1]}${c[0]=="dunker"||c[0]=="dribbleur"?"<small>Choix éditorial</small>":""}</span></button>`;
  const pick=!DPD?`<p class="empty">Les fiches sont momentanément indisponibles. <button type="button" class="mchip" data-dpretry>Réessayer</button></p>`:x?`<div class="dp-rev${DPanim?" go":""}"><button type="button" class="dp-card dp-c-${esc(x.cat)}" data-scnom="${esc(x.nom)}" data-scvue="reveler">${dpVisuel(x.nom,x.equipe,(scFiche(x.nom)||{}).numero)}<span class="dp-k">${DPN[x.cat]}</span><b>${esc(x.nom)}</b><small>${esc([x.poste,x.equipe].filter(Boolean).join(" · "))}</small><span class="dp-voir">Revoir ma découverte</span></button></div><p class="dp-next" id="dpCd" data-jour="${jour}">Nouvelle découverte après les résultats de la prochaine nuit</p>`
    :`<div class="dp-grid sc-grid">${cats.map(c=>tuile(c)).join("")}</div>${tuile(DPC.find(c=>c[0]=="surprise"),"sc-surprise")}
      ${DPsel=="dunker"||DPsel=="dribbleur"?`<p class="fpn" role="status">${DPsel=="dunker"?"Les dunks ne sont pas mesurés":"Le dribble n'est pas mesuré"} par les données disponibles : cette liste est un choix éditorial.</p>`:DPsel=="surprise"?`<p class="fpn" role="status">Tirage au hasard, avec plus de chances pour les joueurs qui marquent moins.</p>`:""}
      <button type="button" class="dp-go" data-dpcat="${esc(DPsel)}"${DPsel?"":" disabled"}>Révéler mon joueur →</button>`;
  const cl={"En progression":"prog","Nouveau rôle":"sous","Mérite plus de minutes":"sous","Révélation":"sur","Sous-coté":"sous","La surprise":"sur"},choisi=T&&T.find(t=>t.n==prio);
  const radars=T===null?`<p class="fpn" role="status">Chargement des feuilles de match…</p>`:!T.length?`<p class="fpn" role="status">${scVivant()?"Aucun signal assez solide aujourd'hui : il faut plusieurs matchs pour comparer.":"Pas de match récent : les signaux reviennent avec la saison."}</p>`
    :`<div class="sc-trio">${T.map(t=>`<div class="sc-t ${cl[t.tag]||""}${prio==t.n?" prio":""}"><button type="button" class="sc-tm" data-scnom="${esc(t.n)}" data-scfiche>${scVisuel(t.n,t.e,"petit")}<span><b>${esc(t.n)}</b><i class="sc-club">${esc([(((scFiche(t.n)||{}).postes)||[])[0],shortT(t.e)].filter(Boolean).join(" · "))}</i><em>${esc(t.tag)}${t.nature?` · <i class="sc-nat">${esc(t.nature)}</i>`:""}</em><small>${scVoile()?"Signal masqué par la Safe Zone":esc(t.quoi?t.quoi+" ("+t.signal.split(" : ").pop()+")":t.signal)}</small></span></button>${E.obs[t.n]?`<span class="sc-o" title="Observé">✓</span>`:`<button type="button" class="sc-o" data-scprio="${esc(t.n)}" aria-pressed="${prio==t.n}" aria-label="Choisir ${esc(t.n)} à observer en priorité">${prio==t.n?"●":"○"}</button>`}</div>`).join("")}</div>
      ${choisi&&!E.obs[choisi.n]?`<button type="button" class="dp-go" data-scobs="${esc(choisi.n)}">Observer ${esc(choisi.n)} →</button>`:""}${scVoile()?scMasque():""}`;
  /* ce qui a bougé chez les joueurs observés : avancement et tendance, le plus avancé d'abord */
  const O_=Object.entries(E.obs).sort((a,b)=>b[1].matchs.length-a[1].matchs.length||b[1].le.localeCompare(a[1].le)).slice(0,3),suivis=O_.length?`<h3 class="msec">Tes joueurs observés</h3>${O_.map(([n,o])=>{const T_=scVoile()?null:scTendance(o),f=o.matchs.length,fini=f>=o.duree;return`<button type="button" class="dp-ligne" data-scvue="coll" data-sconglet="observes"><span><b>${esc(n)}</b><small>${f} match${f>1?"s":""} sur ${o.duree}${scVoile()?"":fini?" · "+esc(scStatut(o)[1].toLowerCase()):T_?` · ${esc(T_.t.toLowerCase())} (${esc(SCI_[T_.k][0].toLowerCase())})`:f?" · trop tôt pour conclure":" · en attente de son prochain match"}</small></span><span aria-hidden="true">›</span></button>`}).join("")}`:"";
  return`<div class="sc-ban">${SCHERO}<div><i>Pick &amp; Scroll</i><h2>Découvrir<br><b>NBA Scout</b></h2><span>Découvre-les avant tout le monde.</span></div></div>
  ${suivis}<h3 class="msec">Daily Pick</h3>${pick}
  <h3 class="msec">Sous les radars</h3><p class="sc-sous">${T&&T.length?`${T.length} talent${T.length>1?"s":""}${T.length<3?" aujourd'hui : pas d'autre signal assez solide":""} · `:""}consulte${T&&T.length==1?"-le":"-les"}, puis choisis celui à observer</p>${radars}
  ${pulseZone({voir:"jeunes",max:3})}
  <button type="button" class="dp-ligne" data-scvue="coll"><span><b>Ma collection</b><small>${dpCollection().length} découvert${dpCollection().length>1?"s":""} · ${n} observé${n>1?"s":""}</small></span><span aria-hidden="true">›</span></button>`}
/* origine d'une découverte : le tirage du jour, ou l'un des trois « sous les radars » */
function scOrigine(n){const d=Object.entries(dpEtat().jours).sort().reverse().find(([,x])=>x.nom==n);if(d)return{src:"Daily Pick",cat:d[1].cat,tag:DPN[d[1].cat],e:d[1].equipe};
  const v=scEtat().dec[n];if(v)return{src:"Sous les radars",cat:"",tag:v.tag,e:v.e,signal:v.signal};
  const t=((scEtat().trio||{}).L||[]).find(x=>x.n==n);if(t)return{src:"Sous les radars",cat:"",tag:t.tag,e:t.e,signal:t.signal};
  const o=scEtat().obs[n];return{src:o?o.src:"NBA Scout",cat:"",tag:"",e:o?o.e:(scFiche(n)||{}).equipe||""}}
/* son temps de jeu récent face à celui d'avant : 5 matchs contre les 5 à 10 précédents */
function scMinutes(n){if(!FEUok||scVoile())return"";const L=scMatchs(n),a=scMoy(L.slice(-5),"min"),b=scMoy(L.slice(0,-5).slice(-SCBASE),"min");if(L.length<10||a==null||b==null)return"";
  return`<p>Temps de jeu : <b>${dpN(a)} min</b> sur ses 5 derniers matchs, contre ${dpN(b)} avant${a-b>=3?" : son rôle grandit":b-a>=3?" : son rôle diminue":""}.</p>`}
function scReveler(){const n=SC.nom,o=scOrigine(n),f=scFiche(n),s=FEUok?scFort(n,scMetrique(o.cat,n)):null,k=s?s.k:"pts",sp=(o.cat=="defenseur"||o.cat=="contreur")&&f?dpSpec(f):"";
  let bloc;
  if(!FEUok)bloc=`<p class="fpn" role="status">Chargement des feuilles de match…</p>`;
  else if(!s)bloc=`<p><b>Données insuffisantes</b> : il faut au moins 6 matchs joués et renseignés pour comparer.</p>`;
  else if(scVoile())bloc=scMasque();
  else bloc=`<div class="sc-cmp"><b>${dpN(s.v,0)} ${SCM[k][1]}</b><span><strong>${dpN(s.h)}</strong> d'habitude</span></div><p>${s.v>s.h?"Au-dessus de son habitude":"Pas de pic à son dernier match"} : match du ${esc(dpDate(s.d))}, comparé à sa moyenne sur les ${s.n} précédents.</p>`;
  return scRetour("choisir",o.src+(o.tag?" · "+o.tag:""))+`<h2 class="sc-h">Ta découverte</h2>
  <div class="sc-carte${DPanim?" go":""}">${dpVisuel(n,o.e,(f||{}).numero)}<div><b>${esc(n)}</b><em>${esc(o.tag||o.src)}</em>${sp?` <i class="sc-spec">${DPSPEC[sp][0]}</i>`:""}<small>${esc([f&&(f.postes||[])[0],o.e].filter(Boolean).join(" · "))}</small></div></div>
  <section class="dp-bloc"><h3>Pourquoi lui aujourd'hui ?</h3>${bloc}${f&&o.cat?dpRaison(f,o.cat):""}${scMinutes(n)}</section>
  ${prochain(o.e||teamOfPlayer(n))}
  ${stZone("profil",{n,p:scProfilDe(n)})}${oaZone("scout",{n,max:2})}<button type="button" class="dp-go" data-scnom="${esc(n)}" data-scfiche>Découvrir son profil →</button>`}
function scCourbe(L,k){const C=L.map((x,i)=>({x,i,v:x[k]})).filter(p=>p.v!=null);if(C.length<2)return`<p class="fpn">Données insuffisantes : il faut au moins deux matchs renseignés.</p>`;
  const mx=Math.max(1,...C.map(p=>p.v)),X=i=>24+i*(312/(L.length-1)),Y=v=>104-v/mx*80,P=C.map(p=>X(p.i).toFixed(1)+","+Y(p.v).toFixed(1)).join(" ");
  return`<svg viewBox="0 0 360 134" role="img" aria-label="${SCM[k][0]} sur les ${L.length} derniers matchs : ${L.map(x=>x[k]==null?"non renseigné":dpN(x[k],0)).join(", ")}"><path d="M14 104H346" stroke="var(--line)"/><polygon points="${X(C[0].i)},104 ${P} ${X(C[C.length-1].i)},104" fill="var(--o)" opacity=".16"/><polyline points="${P}" fill="none" stroke="var(--o)" stroke-width="2.5"/>${L.map((x,i)=>`${x[k]==null?`<text x="${X(i)}" y="100" text-anchor="middle" fill="var(--mut)" font-size="13">–</text>`:`<circle cx="${X(i)}" cy="${Y(x[k])}" r="4.5" fill="var(--o)"/><text x="${X(i)}" y="${Y(x[k])-10}" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">${dpN(x[k],0)}</text>`}<text x="${X(i)}" y="124" text-anchor="middle" fill="var(--mut)" font-size="10">${esc(x.d.slice(8)+"/"+x.d.slice(5,7))}</text>`).join("")}</svg>`}
/* « Son évolution » vit dans la fiche joueur (onglet Évolution), pour les seuls joueurs découverts */
const scDecouvert=n=>!!scEtat().obs[n]||dpCollection().some(x=>x.nom==n);
const scProg=o=>{const f=o.matchs.length;return`<div class="sc-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${o.duree}" aria-valuenow="${f}" aria-label="${f} matchs sur ${o.duree}">${Array.from({length:o.duree},(_,i)=>`<i class="${i<f?"on":""}"></i>`).join("")}<span>${f} match${f>1?"s":""} sur ${o.duree}</span></div>`};
function scBloc(n){if(!scDecouvert(n))return"";
  if(!FEUok){ensureFeu().then(()=>{if(FEUok&&view=="player"&&curPlayer==n)playerPage()});return`<p class="fpn" role="status">Chargement des feuilles de match…</p>`}
  scSuivre();const o=scOrigine(n),f=scFiche(n),obs=scEtat().obs[n],profil=obs&&obs.type||scProfilDe(n),P=SCP[profil]||SCP.souscote,L=scMatchs(n),cinq=L.slice(-5),e=(L[L.length-1]||{}).e||o.e||teamOfPlayer(n);
  const k=SCM[SC.stat]?SC.stat:scMetrique(obs&&(obs.type=="cercle"||obs.type=="inter"||obs.type=="defenseur")?obs.type:o.cat||(profil=="cercle"||profil=="inter"||profil=="defenseur"?profil:""),n),voile=scVoile(),F=scForces(f),pm=prochain(e);
  /* référence : avant la découverte si le joueur est observé, sinon les matchs qui précèdent les cinq derniers */
  const suivi=obs&&obs.matchs.length,ref=obs?scRef(obs):scMesures(L.slice(0,-5).slice(-SCBASE)),rec=scMesures(suivi?obs.matchs:cinq),titres=suivi?[`Depuis (${obs.matchs.length} m.)`,"Avant"]:[`${cinq.length} derniers`,"Avant"];
  const ligne=(t,a,b,fm)=>`<tr><th scope="row">${t}</th><td>${fm(a)}</td><td>${ref.n>=SCREF?fm(b):"–"}</td></tr>`;
  const table=(t,K)=>`<table class="sc-tab"><caption>${t}</caption><thead><tr><th></th><th>${titres[0]}</th><th>${titres[1]}</th></tr></thead><tbody>${K.map(x=>ligne(SCI_[x][0],rec[x],ref[x],SCI_[x][1])).join("")}</tbody></table>`;
  const chiffres=!L.length?`<p class="fpn">Aucun match joué dans les feuilles disponibles.</p>`:voile?scMasque()
    :`<div class="sc-stats" role="group" aria-label="Statistique du graphique">${Object.keys(SCM).map(x=>`<button type="button" class="mchip" data-scstat="${x}" aria-pressed="${x==k}">${x=="fg3"?"3 pts":x=="def"?"Ctr + int":SCM[x][0]}</button>`).join("")}</div>
      <section class="dp-bloc"><h3>${SCM[k][0]} · ${cinq.length} dernier${cinq.length>1?"s":""} match${cinq.length>1?"s":""}</h3>${scCourbe(cinq,k)}</section>
      ${table("Ce qu'on suit chez lui",P.ind)}<p class="fpn">${P.txt} « – » : données insuffisantes${ref.n<SCREF?" (moins de 5 matchs de référence)":""}.</p>${table("Production sur 36 minutes",["pts36","trb36","ast36"])}`;
  const arts=items.filter(x=>(x.joueurs||[]).includes(n)).sort(byDate).slice(0,3),abs=scAbsent(n);
  return`<div class="sc"><h3 class="msec">Son évolution</h3>${abs?`<p class="fpn" role="status">Absence annoncée : les matchs manqués ne comptent pas.</p>`:""}${chiffres}
  <div class="sc-act">${obs?`${scProg(obs)}<button type="button" class="dp-go" data-scvue="coll" data-sconglet="observes">✓ Observé : voir le suivi</button>`:`<button type="button" class="dp-go" data-scobs="${esc(n)}">Observer ses 5 prochains matchs</button>`}</div>
  ${F&&!voile?`<section class="dp-bloc"><h3>Points forts et faibles</h3><p><b>Forts :</b> ${F.fort.length?esc(F.fort.join(", ")):"aucun nettement au-dessus de la ligue"}</p><p><b>À travailler :</b> ${F.faible.length?esc(F.faible.join(", ")):"aucun nettement en dessous"}</p><p class="fpn">Saison ${dpAn(F.an)} : parmi les 20 % du haut ou du bas des joueurs à 10 matchs ou plus.</p></section>`:""}
  ${arts.length?`<h3 class="msec">Articles associés</h3>${arts.map(a=>`<button type="button" class="dp-ligne" data-o="${esc(a.id)}"><span><b>${voile?"Article lié (titre masqué)":esc(a.titre)}</b><small>${esc(a.source||"Pick & Scroll")}</small></span><span aria-hidden="true">›</span></button>`).join("")}`:""}
  ${pm?`<h3 class="msec">Prochain match</h3>${pm}`:""}</div>`}
function scOuvrir(n){scDecouvrir(n);const o=scOrigine(n);SC.stat="";if(view!="player"){prevView=view;try{history.pushState({pl:1},"")}catch(x){}}
  SC.nom=n;curPlayer=n;FJ={onglet:"evolution",cat:o.src=="Daily Pick"?o.cat:"",n};go("player");scrollTo(0,0)}
/* la direction, sur la première statistique suivie : au moins 3 matchs observés, 5 de référence, 10 minutes de jeu en moyenne */
function scTendance(o){const L=o.matchs,k=(SCP[o.type]||SCP.souscote).ind[0],m=scMesures(L),b=scRef(o);if(L.length<3||!(o.base.n>=SCREF)||m[k]==null||!b[k]||!(m.min>=10))return null;
  const r=m[k]/b[k];return{t:r>=1.1?"En progression":r<=.9?"En recul":"Stable",k,prov:L.length<o.duree}}
/* sur la fiche d'un joueur observé : où en est l'observation */
function scLien(n){const o=scEtat().obs[n];return o?`<button type="button" class="dp-ligne" data-scvue="coll" data-sconglet="observes"><span><b>NBA Scout · ${scVoile()&&o.matchs.length>=o.duree?"cycle terminé":esc(scStatut(o)[1].toLowerCase())}</b><small>${o.matchs.length} match${o.matchs.length>1?"s":""} sur ${o.duree}</small></span><span aria-hidden="true">›</span></button>`:""}
function scCarte([n,o]){const[cl,st]=scStatut(o),fait=o.matchs.length,fini=fait>=o.duree,m=scMesures(o.matchs),b=scRef(o),P=SCP[o.type]||SCP.souscote,suivi=MON.players.includes(n),voile=scVoile(),
    chiffres=P.ind.map(k=>`${SCI_[k][0]} : ${SCI_[k][1](m[k])}${b[k]!=null?" (avant : "+SCI_[k][1](b[k])+")":""}`).join(" · "),
    concl=cl=="ok"?"Le signal tient":cl=="non"?"Le signal ne s'est pas confirmé":"Impossible de conclure de façon fiable";
  return`<div class="sc-ob ${fini?cl:""}"><button type="button" class="sc-tm" data-scnom="${esc(n)}" data-scfiche>${scVisuel(n,o.e,"petit")}<span><b>${esc(n)}</b><small>${esc([o.src,o.signal&&o.src!="Daily Pick"?"":o.signal].filter(Boolean).join(" · "))}${scAbsent(n)?" · absence annoncée":""}</small><em class="sc-st ${voile&&fini?"":cl}">${voile&&fini?"Cycle terminé":st}</em></span></button>
    ${scProg(o)}
    ${(T=>T&&!voile?`<p class="sc-tend"><b>${T.t}</b> · ${esc(SCI_[T.k][0].toLowerCase())}${T.prov?" · tendance provisoire":""}</p>`:"")(scTendance(o))}${fait<o.duree?prochain(o.e||teamOfPlayer(n)):""}
    ${voile||!fait?"":fini?`<p class="sc-concl"><b>${concl}</b> après ${fait} matchs.</p><p class="fpn">${chiffres}</p>`:`<p class="fpn">${chiffres}</p>`}
    ${(o.cycles||[]).length&&!voile?`<p class="fpn">Cycles précédents : ${o.cycles.map(c=>`${c.n} matchs, ${esc(c.st.toLowerCase())}`).join(" ; ")}.</p>`:""}
    <div class="sc-act2">${fini?`<button type="button" class="mchip" data-scplus="${esc(n)}">Prolonger de 5 matchs</button>`:""}${fini||suivi?`<button type="button" class="mchip" data-follow="${esc(n)}" aria-pressed="${suivi}">${suivi?"★ Suivi dans Mon NBA":"☆ Suivre dans Mon NBA"}</button>`:""}<button type="button" class="mchip" data-scstop="${esc(n)}">Arrêter</button></div></div>`}
function scObserves(){const E=Object.entries(scEtat().obs).sort((a,b)=>b[1].le.localeCompare(a[1].le));
  if(!E.length)return`<p class="empty"><b>Aucun joueur observé</b>Choisis un joueur sous les radars, ou ouvre un profil découvert et appuie sur « Observer ses 5 prochains matchs ».</p>`;
  const actifs=E.filter(([n,o])=>o.matchs.length<o.duree),finis=E.filter(([n,o])=>o.matchs.length>=o.duree),ev=scVoile()?[]:scEvolutions(),titre=t=>`<h3 class="msec">${t}</h3>`;
  return(actifs.length?titre("Observations en cours")+actifs.map(x=>scCarte(x)+stZone("liste",{n:[x[0]],max:1})+oaZone("scout",{n:x[0],max:1})).join(""):"")+(ev.length?titre("Dernières évolutions")+scListeEv(ev):"")+(finis.length?titre("Conclusions")+finis.map(scCarte).join(""):"")+pulseZone({n:E.map(x=>x[0]),max:3})+(scVoile()?scMasque():"")}
const scListeEv=ev=>`<ul class="sc-ev">${ev.map(x=>`<li><b>${esc(dpDate(x.d))} · ${esc(x.n)}</b><span>${esc(x.t)}</span></li>`).join("")}</ul>`;
function scColl(){const O=Object.values(scEtat().obs),V=O.map(o=>scStatut(o)[0]),ok=V.filter(x=>x=="ok").length,non=V.filter(x=>x=="non").length,actifs=O.filter(o=>o.matchs.length<o.duree).length,tab=SC.onglet||(O.length?"observes":"decouverts");
  return scRetour("choisir","NBA Scout")+`<h2 class="sc-h">Ma collection</h2><div class="sc-kpi">${[["Découverts",dpCollection().length],["En cours",actifs],["Confirmés",scVoile()?"–":ok],["Non confirmés",scVoile()?"–":non]].map(([l,v])=>`<div><b>${v}</b><small>${l}</small></div>`).join("")}</div>
  <div class="sttabs sc-tabs">${[["decouverts","Découverts"],["observes","Observés"]].map(([k,l])=>`<button type="button" data-sconglet="${k}" aria-pressed="${tab==k}">${l}</button>`).join("")}</div>${tab=="observes"?scObserves():dpCollHTML()}`}
function scoutHTML(){if(FEUok)scSuivre();else ensureFeu().then(()=>{if(FEUok&&view=="daily"){scSuivre();dailyPage()}});
  return SC.vue=="coll"?scColl():SC.vue=="reveler"&&SC.nom?scReveler():scChoisir()}
function scAller(vue,nom){SC.vue=vue;if(nom)SC.nom=nom;dailyPage();scrollTo(0,0)}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-scvue],[data-scfiche],[data-scprio],[data-scobs],[data-sconglet],[data-scplus],[data-scstop],[data-scstat]");if(!t)return;const d=t.dataset;
  if(d.scstat){SC.stat=d.scstat;const y=scrollY;playerPage();scrollTo(0,y);return}
  if(d.scprio){const s=scEtat();s.prio={jour:scEdition(),nom:d.scprio};scEcrire(s);dailyPage();return}
  if(d.scobs){scObserver(d.scobs,scOrigine(d.scobs).src);SC.onglet="observes";if(view!="daily")go("daily");scAller("coll");return}
  if("scfiche" in d){scOuvrir(d.scnom);return}
  if(d.scplus){const s=scEtat();const o=s.obs[d.scplus];if(o){(o.cycles=o.cycles||[]).push({n:o.duree,st:scStatut(o)[1]});o.duree+=5;scEcrire(s)}dailyPage();return}
  if(d.scstop){const s=scEtat();delete s.obs[d.scstop];scEcrire(s);dailyPage();return}
  if(d.sconglet)SC.onglet=d.sconglet;
  if(d.scvue){if(view!="daily")go("daily");scAller(d.scvue,d.scnom);return}
  dailyPage()});
/* dans My Catch Up, avec les performances : ce qui a changé chez les joueurs observés pendant la période */
function scCatchUp(i){if(nsOn()||!FEUok)return"";scSuivre();const dates=new Set(i.L.map(y=>y.nuit||(y.x.k||"").split("|")[0])),ev=scEvolutions().filter(x=>dates.has(x.d)).slice(0,3);return ev.length?`<div class="sc"><p class="cu-s">NBA Scout · tes joueurs observés</p>${scListeEv(ev)}</div>`:""}
/* L'édition du jour (Daily Pick et recommandations) est datée du matin qui suit la dernière nuit consolidée, avec les
   mêmes règles que Morning Ready : nuit complète, ou 12 h après la fin attendue du dernier match. Sans match, elle
   change à 8 h (heure de Paris). */
const scVeille=d=>new Date(Date.parse(d+"T12:00:00Z")-864e5).toISOString().slice(0,10);
function scEdition(){const auj=dpJour(),heure=new Date(maintenantParis()).getUTCHours();if(!CAL)return heure>=8?auj:scVeille(auj);
  const nuit=scVeille(auj),L=joues(nuit);if(!L.length)return heure>=8?auj:scVeille(auj);
  return aJour(nuit)||maintenantParis()-Math.max(...L.map(x=>finAttendue(nuit,x)))>432e5?auj:nuit}
/* les feuilles de la dernière nuit avec des matchs sont-elles arrivées ? */
function scAJour(){if(!CAL)return false;const e=scEdition(),d=Object.keys(CAL.jours).filter(k=>k<e&&joues(k).length).sort().pop();return!d||scIndex().fin>=d||maintenantParis()-Math.max(...joues(d).map(x=>finAttendue(d,x)))>1296e5}
