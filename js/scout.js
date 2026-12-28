/* Pick & Scroll · NBA Scout : Choisir, Révéler, Comprendre, Observer. Tout est calculé sur l'appareil à partir des
   feuilles de match et des fiches existantes : aucun appel payant, aucune note inventée. Données : nba:scout. */
const SCK="nba:scout",SC={vue:"choisir",nom:"",onglet:"",stat:""};
const scPropre=e=>{e=e&&typeof e=="object"?e:{};const obj=x=>x&&typeof x=="object"?x:{},D=/^\d{4}-\d\d-\d\d$/,obs={},dec={};
  for(const [n,o] of Object.entries(obj(e.obs)))if(o&&D.test(o.depuis)&&Array.isArray(o.matchs)&&o.base&&typeof o.base=="object")obs[n]={...o,le:D.test(o.le)?o.le:o.depuis,duree:o.duree>0?+o.duree:5,k:SCM[o.k]?o.k:"pts",src:String(o.src||"NBA Scout"),e:String(o.e||""),matchs:o.matchs.filter(m=>m&&D.test(m.d))};
  for(const [n,x] of Object.entries(obj(e.dec)))if(x&&D.test(x.date))dec[n]={date:x.date,tag:String(x.tag||""),type:String(x.type||""),signal:String(x.signal||""),e:String(x.e||"")};
  return{v:2,obs,dec,prio:e.prio&&e.prio.nom?e.prio:null,trio:e.trio&&Array.isArray(e.trio.L)?e.trio:null}};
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
    (J_[n]=J_[n]||[]).push({d:m.date,e:E.equipe,min:+t[0]+(+t[1]||0)/60,...Object.fromEntries(["pts","trb","ast","stl","blk","tov","fg3","fg3a","fga","fta"].map(k=>[k,num(j[k])]))})}))});
  for(const n in J_)J_[n].sort((a,b)=>a.d.localeCompare(b.d));return SCI={f:FEU,c:tenues,j:J_,fin}}
const scMatchs=n=>scIndex().j[n]||[];
/* moyennes et rapports : un match sans la donnée est ignoré, jamais compté comme zéro */
const scMoy=(L,k)=>{const V=L.filter(x=>x[k]!=null);return V.length?V.reduce((a,x)=>a+x[k],0)/V.length:null};
const scSom=(L,k)=>L.some(x=>x[k]!=null)?L.reduce((a,x)=>a+(x[k]||0),0):null;
const sc36=(L,...K)=>{const V=L.filter(x=>K.every(k=>x[k]!=null)),m=V.reduce((a,x)=>a+x.min,0);return m?V.reduce((a,x)=>a+K.reduce((s,k)=>s+x[k],0),0)*36/m:null};
function scMesures(L){const d=(a,b)=>a!=null&&b?a/b:null,pts=scSom(L,"pts"),fga=scSom(L,"fga"),V=L.filter(x=>x.pts!=null&&x.trb!=null&&x.ast!=null);
  return{n:L.length,min:scMoy(L,"min"),pts:scMoy(L,"pts"),trb:scMoy(L,"trb"),ast:scMoy(L,"ast"),stl:scMoy(L,"stl"),blk:scMoy(L,"blk"),tov:scMoy(L,"tov"),fg3:scMoy(L,"fg3"),fg3a:scMoy(L,"fg3a"),fga:scMoy(L,"fga"),
    pra:V.length?V.reduce((a,x)=>a+x.pts+x.trb+x.ast,0)/V.length:null,pra36:sc36(L,"pts","trb","ast"),pts36:sc36(L,"pts"),trb36:sc36(L,"trb"),ast36:sc36(L,"ast"),stl36:sc36(L,"stl"),blk36:sc36(L,"blk"),def36:sc36(L,"stl","blk"),
    ts:d(pts,fga!=null?2*(fga+.44*(scSom(L,"fta")||0)):0),p3:d(scSom(L,"fg3"),scSom(L,"fg3a")),apt:d(scSom(L,"ast"),scSom(L,"tov"))}}
const SCM={pts:["Points","pts"],trb:["Rebonds","reb"],ast:["Passes","passes"],stl:["Interceptions","int"],blk:["Contres","ctr"],fg3:["Tirs à 3 points réussis","à 3 pts"],min:["Minutes","min"]};
const scMetrique=cat=>({rebondeur:"trb",passeur:"ast",dribbleur:"ast",contreur:"blk",defenseur:"stl",shooter:"fg3"})[cat]||"pts";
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
  dunker:{ind:["pts","min"],txt:"Les dunks ne sont pas comptés dans les feuilles : le verdict porte sur sa production globale.",ok:(m,b)=>m.pra==null?null:tient(m.pra,b.pra)},
  dribbleur:{ind:["ast","tov"],txt:"Le dribble ne se mesure pas : le verdict porte sur sa production globale.",ok:(m,b)=>m.pra==null?null:tient(m.pra,b.pra)}};
/* le profil suivi vient du signal qui a motivé la découverte */
function scProfilDe(n){const e=scEtat(),jour=Object.entries(dpEtat().jours).sort().reverse().find(([,x])=>x.nom==n),d=e.dec[n],f=scFiche(n);
  let c=jour?jour[1].cat:d?d.type:"";c={contreur:"defenseur",espoir:"explosion",radar:"souscote",surprise:""}[c]??c;
  if(c=="rookie")c="role";if(c=="defenseur"){const s=f&&dpSpec(f);if(s=="cercle"||s=="inter")c=s}
  if(SCP[c])return c;const s=f&&dpSpec(f);return s=="cercle"||s=="inter"?s:"souscote"}
/* le dernier match comparé à l'habitude (au moins 5 matchs avant lui) */
function scSignal(n,k){const L=scMatchs(n);if(L.length<6)return null;const d=L[L.length-1],av=L.slice(0,-1),h=scMoy(av,k);return d[k]==null||h==null?null:{v:d[k],h,n:av.length,d:d.d,k}}
/* la statistique la plus remarquable du dernier match : celle de la catégorie si elle dépasse l'habitude, sinon le plus fort écart */
function scFort(n,k){const s=scSignal(n,k);if(s&&s.v>s.h)return s;
  const L=["pts","trb","ast"].map(x=>scSignal(n,x)).filter(x=>x&&x.v>x.h&&x.v-x.h>=1.5).sort((a,b)=>b.v/(b.h+1)-a.v/(a.h+1));return L[0]||s}
/* la saison est « vivante » si la dernière feuille a moins de 10 jours : sinon intersaison, aucun signal */
const scVivant=()=>{const f=scIndex().fin;return!!f&&Date.parse(dpJour())-Date.parse(f)<=10*864e5};
/* ---- Sous les radars : trois joueurs par jour, figés pour la journée ---- */
const scHache=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const scAbsent=n=>(Array.isArray(J.absences)?J.absences:[]).some(a=>a&&canon(a.joueur||"")==n&&dkey(a.date_match)>=dpJour());
/* renouvelé une fois par nuit consolidée (celle que montre l'application), stable le reste de la journée */
function scTrio(){if(!FEUok||!scVivant())return[];const e=scEtat(),jour=dpJour(),cle=scIndex().fin;
  if(e.trio&&e.trio.cle==cle)return e.trio.L;
  const W=watchCalc(),pris=new Set([...Object.values(dpEtat().jours).map(x=>x.nom),...Object.keys(e.dec),...Object.keys(e.obs)]),hier=new Set(e.trio?e.trio.L.map(x=>x.n):[]);
  const choix=L=>{const libres=L.filter(x=>!pris.has(x.n)&&!scAbsent(x.n)),neufs=libres.filter(x=>!hier.has(x.n)),P=(neufs.length?neufs:libres).slice(0,6);
    if(!P.length)return null;const x=P[scHache(cle+P.map(y=>y.n).join())%P.length];pris.add(x.n);return x};
  const type=x=>x.cat=="special"?/3 points/.test(x.lib)?"shooter":/contres|interceptions/.test(x.lib)?"defenseur":/reb/.test(x.lib)?"rebondeur":/pass/.test(x.lib)?"passeur":"souscote":{explosion:"explosion",revelation:"explosion",role:"role",retour:"scoreur",radar:"souscote"}[x.cat]||"scoreur";
  const carte=(tag,x,signal)=>x&&{n:x.n,e:x.e,tag,signal,type:x.s?"scoreur":type(x)};
  const prog=choix(W.filter(x=>["explosion","role","revelation","retour"].includes(x.cat))),sous=choix(W.filter(x=>["radar","special"].includes(x.cat)));
  /* la surprise : un dernier match très au-dessus de son habitude, chez un joueur peu en vue */
  const S=Object.keys(scIndex().j).map(n=>{const s=scSignal(n,"pts"),L=scMatchs(n);return s&&s.d>=scIndex().fin&&s.h<14&&s.n>=8&&s.v>=s.h+8?{n,e:L[L.length-1].e,ecart:s.v-s.h,s}:null}).filter(Boolean).sort((a,b)=>b.ecart-a.ecart||a.n.localeCompare(b.n));
  const sur=choix(S.length?S:W);
  const L=[carte("En progression",prog,prog&&`${prog.val} ${prog.lib} : ${prog.cadre}`),carte("Sous-coté",sous,sous&&`${sous.val} ${sous.lib} : ${sous.cadre}`),
    carte("La surprise",sur,sur&&(sur.s?`${dpN(sur.s.v,0)} points au dernier match, contre ${dpN(sur.s.h)} d'habitude`:`${sur.val} ${sur.lib} : ${sur.cadre}`))].filter(Boolean);
  if(L.length){e.trio={cle,L};scEcrire(e)}return L}
/* une carte « sous les radars » devient une découverte quand on l'ouvre ou qu'on l'observe */
function scDecouvrir(n){const e=scEtat(),t=((e.trio||{}).L||[]).find(x=>x.n==n);if(!t||e.dec[n])return;e.dec[n]={date:dpJour(),tag:t.tag,type:t.type||"",signal:t.signal,e:t.e};scEcrire(e)}
/* ---- Observation : les cinq prochains matchs réellement disputés après l'activation ---- */
const scMaintenant=()=>Date.parse(new Date().toLocaleString("sv-SE",{timeZone:"Europe/Paris"}).replace(" ","T")+"Z");
function scObserver(n,src){scDecouvrir(n);const e=scEtat();if(e.obs[n])return;const L=scMatchs(n),av=L.slice(-10),avant=L.slice(0,-5),o=(e.dec[n]||{}),jour=Object.values(dpEtat().jours).find(x=>x.nom==n)||{};
  const base=scMesures(av);if(avant.length>=3)base.avant=scMesures(avant).pra;
  const cat=jour.cat||o.type||"";
  e.obs[n]={depuis:scIndex().fin||dpJour(),le:dpJour(),t:scMaintenant(),src,signal:o.signal||o.tag||DPN[cat]||"",type:scProfilDe(n),k:scMetrique(cat),duree:5,base,matchs:[],e:(L[L.length-1]||{}).e||teamOfPlayer(n)||""};scEcrire(e);dpMesure("scout_observer")}
/* un match commencé avant l'activation ne compte pas, même publié plus tard */
function scApres(o,m){if(m.d<=o.depuis)return false;if(!o.t)return true;const x=(CAL&&CAL.jours[m.d]||[]).find(g=>g.ext==m.e||g.dom==m.e);
  if(x&&x.dateParis){const t=Date.parse(x.dateParis+"T"+String(x.heure||"").replace("h",":").padStart(5,"0")+":00Z");if(!isNaN(t))return t>o.t}
  return Date.parse(m.d+"T23:00:00Z")+36e5>o.t}
/* les matchs observés sont recopiés dans l'observation : une purge ou un changement de saison ne les efface pas */
function scSuivre(){if(!FEUok)return;const e=scEtat();let change=false;
  for(const [n,o] of Object.entries(e.obs)){const vus=new Set(o.matchs.map(m=>m.d));for(const m of scMatchs(n)){if(o.matchs.length>=o.duree)break;if(!vus.has(m.d)&&scApres(o,m)){o.matchs.push(m);change=true}}
    o.matchs.sort((a,b)=>a.d.localeCompare(b.d))}
  if(change)scEcrire(e)}
function scStatut(o){const n=o.matchs.length;if(!n)return["aobs","À observer"];if(n<o.duree)return["obs","Sous observation"];
  const m=scMesures(o.matchs),b=o.base,P=SCP[o.type]||SCP.souscote;
  /* observations créées avant les profils : on juge la statistique suivie, comme au moment de leur création */
  if(!o.type){const v=m[o.k];return!b.n||v==null?["insuf","Données insuffisantes"]:v>=b[o.k]*1.1&&v>b[o.k]&&m.min>=b.min*.85?["ok","Signal confirmé"]:["non","Signal non confirmé"]}
  const r=!(b.n>=3)||scSom(o.matchs,"min")<10*n?null:P.ok(m,b,o.matchs);
  return r==null?["insuf","Données insuffisantes"]:r?["ok","Signal confirmé"]:["non","Signal non confirmé"]}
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
/* ---- écrans ---- */
const scFiche=n=>DPD&&DPD.joueurs.find(f=>f.nom==n);
/* en Safe Zone, un chiffre d'un match récent reste masqué tant qu'on ne le demande pas */
const scVoile=()=>nsOn()&&!RV.has("scout");
const scMasque=()=>`<button type="button" class="mchip" data-sz="scout">🛡 Chiffres masqués : afficher</button>`;
const scVisuel=(n,e,cl)=>`<span class="sc-vis ${cl||""}">${dpVisuel(n,e,(scFiche(n)||{}).numero)}</span>`;
const scRetour=(vue,t)=>`<p class="sc-ret"><button type="button" data-scvue="${vue}" aria-label="Retour">←</button><span>${esc(t)}</span></p>`;
function scChoisir(){const e=dpEtat(),x=e.jours[dpJour()],E=scEtat(),T=FEUok?scTrio():null,prio=(E.prio||{}).jour==dpJour()?E.prio.nom:"",n=Object.keys(E.obs).length;
  const cats=DPC.filter(c=>!["espoir","radar","contreur","surprise"].includes(c[0])),tuile=(c,cl)=>`<button type="button" class="dp-cat ${cl||""}" data-dpsel="${c[0]}" aria-pressed="${DPsel==c[0]}"${dpListe(c[0]).length?"":" disabled"}>${DPI[c[0]]}<span>${c[1]}</span></button>`;
  const pick=!DPD?`<p class="empty">Les fiches sont momentanément indisponibles. <button type="button" class="mchip" data-dpretry>Réessayer</button></p>`:x?`<div class="dp-rev${DPanim?" go":""}"><button type="button" class="dp-card dp-c-${esc(x.cat)}" data-scnom="${esc(x.nom)}" data-scvue="reveler">${dpVisuel(x.nom,x.equipe,(scFiche(x.nom)||{}).numero)}<span class="dp-k">${DPN[x.cat]}</span><b>${esc(x.nom)}</b><small>${esc([x.poste,x.equipe].filter(Boolean).join(" · "))}</small><span class="dp-voir">Revoir ma découverte</span></button></div><p class="dp-next" role="timer">Prochaine découverte dans <b id="dpCd"></b></p>`
    :`<div class="dp-grid sc-grid">${cats.map(c=>tuile(c)).join("")}</div>${tuile(DPC.find(c=>c[0]=="surprise"),"sc-surprise")}
      <button type="button" class="dp-go" data-dpcat="${esc(DPsel)}"${DPsel?"":" disabled"}>Révéler mon joueur →</button>`;
  const cl={"En progression":"prog","Sous-coté":"sous","La surprise":"sur"},choisi=T&&T.find(t=>t.n==prio);
  const radars=T===null?`<p class="fpn" role="status">Chargement des feuilles de match…</p>`:!T.length?`<p class="fpn" role="status">${scVivant()?"Aucun signal assez solide aujourd'hui : il faut plusieurs matchs pour comparer.":"Pas de match récent : les signaux reviennent avec la saison."}</p>`
    :`<div class="sc-trio">${T.map(t=>`<div class="sc-t ${cl[t.tag]||""}${prio==t.n?" prio":""}"><button type="button" class="sc-tm" data-scnom="${esc(t.n)}" data-scfiche>${scVisuel(t.n,t.e,"petit")}<span><b>${esc(t.n)}</b><em>${esc(t.tag)}</em><small>${scVoile()?"Signal masqué par la Safe Zone":esc(t.signal)}</small></span></button>${E.obs[t.n]?`<span class="sc-o" title="Observé">✓</span>`:`<button type="button" class="sc-o" data-scprio="${esc(t.n)}" aria-pressed="${prio==t.n}" aria-label="Choisir ${esc(t.n)} à observer en priorité">${prio==t.n?"●":"○"}</button>`}</div>`).join("")}</div>
      ${choisi&&!E.obs[choisi.n]?`<button type="button" class="dp-go" data-scobs="${esc(choisi.n)}">Observer ${esc(choisi.n)} →</button>`:""}${scVoile()?scMasque():""}`;
  return`<div class="sc-ban">${DPHERO}<div><i>Pick &amp; Scroll</i><h2>Découvrir<br><b>NBA Scout</b></h2><span>Découvre-les avant tout le monde.</span></div></div>
  <h3 class="msec">Daily Pick</h3>${pick}
  <h3 class="msec">Sous les radars</h3><p class="sc-sous">3 talents · consulte-les, puis choisis celui à observer</p>${radars}
  <button type="button" class="dp-ligne" data-scvue="coll"><span><b>Ma collection</b><small>${dpCollection().length} découvert${dpCollection().length>1?"s":""} · ${n} observé${n>1?"s":""}</small></span><span aria-hidden="true">›</span></button>`}
/* origine d'une découverte : le tirage du jour, ou l'un des trois « sous les radars » */
function scOrigine(n){const d=Object.entries(dpEtat().jours).sort().reverse().find(([,x])=>x.nom==n);if(d)return{src:"Daily Pick",cat:d[1].cat,tag:DPN[d[1].cat],e:d[1].equipe};
  const v=scEtat().dec[n];if(v)return{src:"Sous les radars",cat:"",tag:v.tag,e:v.e,signal:v.signal};
  const t=((scEtat().trio||{}).L||[]).find(x=>x.n==n);if(t)return{src:"Sous les radars",cat:"",tag:t.tag,e:t.e,signal:t.signal};
  const o=scEtat().obs[n];return{src:o?o.src:"NBA Scout",cat:"",tag:"",e:o?o.e:(scFiche(n)||{}).equipe||""}}
function scReveler(){const n=SC.nom,o=scOrigine(n),f=scFiche(n),s=FEUok?scFort(n,scMetrique(o.cat)):null,k=s?s.k:"pts",sp=(o.cat=="defenseur"||o.cat=="contreur")&&f?dpSpec(f):"";
  let bloc;
  if(!FEUok)bloc=`<p class="fpn" role="status">Chargement des feuilles de match…</p>`;
  else if(!s)bloc=`<p>Pas encore assez de matchs joués pour comparer : au moins 6 sont nécessaires.</p>`;
  else if(scVoile())bloc=scMasque();
  else bloc=`<div class="sc-cmp"><b>${dpN(s.v,0)} ${SCM[k][1]}</b><span><strong>${dpN(s.h)}</strong> d'habitude</span></div><p>${s.v>s.h?"Au-dessus de son habitude":"Pas de pic à son dernier match"} : match du ${esc(dpDate(s.d))}, comparé à sa moyenne sur les ${s.n} précédents.</p>`;
  return scRetour("choisir",o.src+(o.tag?" · "+o.tag:""))+`<h2 class="sc-h">Ta découverte</h2>
  <div class="sc-carte${DPanim?" go":""}">${dpVisuel(n,o.e,(f||{}).numero)}<div><b>${esc(n)}</b><em>${esc(o.tag||o.src)}</em>${sp?` <i class="sc-spec">${DPSPEC[sp][0]}</i>`:""}<small>${esc([f&&(f.postes||[])[0],o.e].filter(Boolean).join(" · "))}</small></div></div>
  <section class="dp-bloc"><h3>Pourquoi lui aujourd'hui ?</h3>${bloc}${f&&o.cat?dpRaison(f,o.cat):""}</section>
  <button type="button" class="dp-go" data-scnom="${esc(n)}" data-scfiche>Découvrir son profil →</button>`}
function scCourbe(L,k){if(L.length<2)return`<p class="fpn">Il faut au moins deux matchs joués pour tracer une évolution.</p>`;const V=L.map(x=>x[k]),mx=Math.max(1,...V),X=i=>24+i*(312/(L.length-1)),Y=v=>104-v/mx*80,P=V.map((v,i)=>X(i).toFixed(1)+","+Y(v).toFixed(1)).join(" ");
  return`<svg viewBox="0 0 360 134" role="img" aria-label="${SCM[k][0]} sur les ${L.length} derniers matchs : ${V.map(v=>dpN(v,0)).join(", ")}"><path d="M14 104H346" stroke="var(--line)"/><polygon points="24,104 ${P} 336,104" fill="var(--o)" opacity=".16"/><polyline points="${P}" fill="none" stroke="var(--o)" stroke-width="2.5"/>${L.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x[k])}" r="4.5" fill="var(--o)"/><text x="${X(i)}" y="${Y(x[k])-10}" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">${dpN(x[k],0)}</text><text x="${X(i)}" y="124" text-anchor="middle" fill="var(--mut)" font-size="10">${esc(x.d.slice(8)+"/"+x.d.slice(5,7))}</text>`).join("")}</svg>`}
/* « Son évolution » vit dans la fiche joueur (onglet Évolution), pour les seuls joueurs découverts */
const scDecouvert=n=>!!scEtat().obs[n]||dpCollection().some(x=>x.nom==n);
const scProg=o=>{const f=o.matchs.length;return`<div class="sc-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${o.duree}" aria-valuenow="${f}" aria-label="${f} matchs sur ${o.duree}">${Array.from({length:o.duree},(_,i)=>`<i class="${i<f?"on":""}"></i>`).join("")}<span>${f} match${f>1?"s":""} sur ${o.duree}</span></div>`};
function scBloc(n){if(!scDecouvert(n))return"";
  if(!FEUok){ensureFeu().then(()=>{if(FEUok&&view=="player"&&curPlayer==n)playerPage()});return`<p class="fpn" role="status">Chargement des feuilles de match…</p>`}
  scSuivre();const o=scOrigine(n),f=scFiche(n),obs=scEtat().obs[n],profil=obs&&obs.type||scProfilDe(n),P=SCP[profil]||SCP.souscote,L=scMatchs(n),cinq=L.slice(-5),e=(L[L.length-1]||{}).e||o.e||teamOfPlayer(n);
  const k=SCM[SC.stat]?SC.stat:scMetrique(o.cat),voile=scVoile(),F=scForces(f),pm=prochain(e);
  /* référence : avant la découverte si le joueur est observé, sinon les matchs qui précèdent les cinq derniers */
  const suivi=obs&&obs.matchs.length,ref=obs?obs.base:scMesures(L.slice(0,-5)),rec=scMesures(suivi?obs.matchs:cinq),titres=suivi?["Depuis la découverte","Avant"]:["5 derniers","Avant"];
  const ligne=(t,a,b,fm)=>`<tr><th scope="row">${t}</th><td>${fm(a)}</td><td>${ref.n>=3?fm(b):"–"}</td></tr>`;
  const table=(t,K)=>`<table class="sc-tab"><caption>${t}</caption><thead><tr><th></th><th>${titres[0]}</th><th>${titres[1]}</th></tr></thead><tbody>${K.map(x=>ligne(SCI_[x][0],rec[x],ref[x],SCI_[x][1])).join("")}</tbody></table>`;
  const chiffres=!L.length?`<p class="fpn">Aucun match joué dans les feuilles disponibles.</p>`:voile?scMasque()
    :`<div class="sc-stats" role="group" aria-label="Statistique du graphique">${Object.keys(SCM).map(x=>`<button type="button" class="mchip" data-scstat="${x}" aria-pressed="${x==k}">${x=="fg3"?"3 pts":SCM[x][0]}</button>`).join("")}</div>
      <section class="dp-bloc"><h3>${SCM[k][0]} · ${cinq.length} dernier${cinq.length>1?"s":""} match${cinq.length>1?"s":""}</h3>${scCourbe(cinq,k)}</section>
      ${table("Ce qu'on suit chez lui",P.ind)}<p class="fpn">${P.txt}</p>${table("Production sur 36 minutes",["pts36","trb36","ast36"])}`;
  const arts=items.filter(x=>(x.joueurs||[]).includes(n)).sort(byDate).slice(0,3),abs=scAbsent(n);
  return`<div class="sc"><h3 class="msec">Son évolution</h3>${abs?`<p class="fpn" role="status">Absence annoncée : les matchs manqués ne comptent pas.</p>`:""}${chiffres}
  <div class="sc-act">${obs?`${scProg(obs)}<button type="button" class="dp-go" data-scvue="coll" data-sconglet="observes">✓ Observé : voir le suivi</button>`:`<button type="button" class="dp-go" data-scobs="${esc(n)}">Observer ses 5 prochains matchs</button>`}</div>
  ${F&&!voile?`<section class="dp-bloc"><h3>Points forts et faibles</h3><p><b>Forts :</b> ${F.fort.length?esc(F.fort.join(", ")):"aucun nettement au-dessus de la ligue"}</p><p><b>À travailler :</b> ${F.faible.length?esc(F.faible.join(", ")):"aucun nettement en dessous"}</p><p class="fpn">Saison ${dpAn(F.an)} : parmi les 20 % du haut ou du bas des joueurs à 10 matchs ou plus.</p></section>`:""}
  ${arts.length?`<h3 class="msec">Articles associés</h3>${arts.map(a=>`<button type="button" class="dp-ligne" data-o="${esc(a.id)}"><span><b>${voile?"Article lié (titre masqué)":esc(a.titre)}</b><small>${esc(a.source||"Pick & Scroll")}</small></span><span aria-hidden="true">›</span></button>`).join("")}`:""}
  ${pm?`<h3 class="msec">Prochain match</h3>${pm}`:""}</div>`}
function scOuvrir(n){scDecouvrir(n);const o=scOrigine(n);SC.stat="";if(view!="player"){prevView=view;try{history.pushState({pl:1},"")}catch(x){}}
  SC.nom=n;curPlayer=n;FJ={onglet:"evolution",cat:o.src=="Daily Pick"?o.cat:"",n};go("player");scrollTo(0,0)}
function scObserves(){const E=Object.entries(scEtat().obs).map(([n,o])=>[n,o,o.matchs.length>=o.duree]).sort((a,b)=>a[2]-b[2]||b[1].le.localeCompare(a[1].le));
  if(!E.length)return`<p class="empty"><b>Aucun joueur observé</b>Choisis un joueur sous les radars, ou ouvre un profil découvert et appuie sur « Observer ses 5 prochains matchs ».</p>`;
  const cartes=E.map(([n,o,fini])=>{const[cl,st]=scStatut(o),fait=o.matchs.length,m=scMesures(o.matchs),P=SCP[o.type]||SCP.souscote,suivi=MON.players.includes(n);
    return`<div class="sc-ob"><button type="button" class="sc-tm" data-scnom="${esc(n)}" data-scfiche>${scVisuel(n,o.e,"petit")}<span><b>${esc(n)}</b><small>${esc([o.src,o.signal&&o.src!="Daily Pick"?"":o.signal].filter(Boolean).join(" · "))}${scAbsent(n)?" · absence annoncée":""}</small><em class="sc-st ${cl}">${scVoile()&&fini?"Cycle terminé":st}</em></span></button>
    ${scProg(o)}
    ${fait&&!scVoile()?`<p class="fpn">${P.ind.map(k=>`${SCI_[k][0]} : ${SCI_[k][1](m[k])}${o.base[k]!=null?" (avant : "+SCI_[k][1](o.base[k])+")":""}`).join(" · ")}</p>`:""}
    <div class="sc-act2">${fini?`<button type="button" class="mchip" data-scplus="${esc(n)}">Prolonger de 5 matchs</button>`:""}${fini||suivi?`<button type="button" class="mchip" data-follow="${esc(n)}" aria-pressed="${suivi}">${suivi?"★ Suivi dans Mon NBA":"☆ Suivre dans Mon NBA"}</button>`:""}<button type="button" class="mchip" data-scstop="${esc(n)}">Arrêter</button></div></div>`}).join("");
  const ev=scVoile()?[]:scEvolutions();
  return cartes+(scVoile()?scMasque():"")+(ev.length?`<h3 class="msec">Dernières évolutions</h3>${scListeEv(ev)}`:"")}
const scListeEv=ev=>`<ul class="sc-ev">${ev.map(x=>`<li><b>${esc(dpDate(x.d))} · ${esc(x.n)}</b><span>${esc(x.t)}</span></li>`).join("")}</ul>`;
function scColl(){const O=Object.values(scEtat().obs),ok=O.filter(o=>scStatut(o)[0]=="ok").length,tab=SC.onglet||(O.length?"observes":"decouverts");
  return scRetour("choisir","NBA Scout")+`<h2 class="sc-h">Ma collection</h2><div class="sc-kpi">${[["Découverts",dpCollection().length],["Observés",O.length],["Signaux confirmés",scVoile()?"–":ok]].map(([l,v])=>`<div><b>${v}</b><small>${l}</small></div>`).join("")}</div>
  <div class="sttabs sc-tabs">${[["decouverts","Découverts"],["observes","Observés"]].map(([k,l])=>`<button type="button" data-sconglet="${k}" aria-pressed="${tab==k}">${l}</button>`).join("")}</div>${tab=="observes"?scObserves():dpCollHTML()}`}
function scoutHTML(){if(FEUok)scSuivre();else ensureFeu().then(()=>{if(FEUok&&view=="daily"){scSuivre();dailyPage()}});
  return SC.vue=="coll"?scColl():SC.vue=="reveler"&&SC.nom?scReveler():scChoisir()}
function scAller(vue,nom){SC.vue=vue;if(nom)SC.nom=nom;dailyPage();scrollTo(0,0)}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-scvue],[data-scfiche],[data-scprio],[data-scobs],[data-sconglet],[data-scplus],[data-scstop],[data-scstat]");if(!t)return;const d=t.dataset;
  if(d.scstat){SC.stat=d.scstat;const y=scrollY;playerPage();scrollTo(0,y);return}
  if(d.scprio){const s=scEtat();s.prio={jour:dpJour(),nom:d.scprio};scEcrire(s);dailyPage();return}
  if(d.scobs){scObserver(d.scobs,scOrigine(d.scobs).src);SC.onglet="observes";if(view!="daily")go("daily");scAller("coll");return}
  if("scfiche" in d){scOuvrir(d.scnom);return}
  if(d.scplus){const s=scEtat();if(s.obs[d.scplus]){s.obs[d.scplus].duree+=5;scEcrire(s)}dailyPage();return}
  if(d.scstop){const s=scEtat();delete s.obs[d.scstop];scEcrire(s);dailyPage();return}
  if(d.sconglet)SC.onglet=d.sconglet;
  if(d.scvue){if(view!="daily")go("daily");scAller(d.scvue,d.scnom);return}
  dailyPage()});
/* dans My Catch Up, avec les performances : ce qui a changé chez les joueurs observés pendant la période */
function scCatchUp(i){if(nsOn()||!FEUok)return"";scSuivre();const dates=new Set(i.L.map(y=>y.nuit||(y.x.k||"").split("|")[0])),ev=scEvolutions().filter(x=>dates.has(x.d)).slice(0,3);return ev.length?`<div class="sc"><p class="cu-s">NBA Scout · tes joueurs observés</p>${scListeEv(ev)}</div>`:""}
