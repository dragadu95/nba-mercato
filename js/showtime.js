/* Pick & Scroll · NBA Showtime : la bonne vidéo, au bon endroit. Le catalogue est videos/archive.json (scripts/videos.py).
   Aucun lecteur n'est chargé avant un toucher. Sans vidéo pertinente, rien ne s'affiche. */
const ST_LIB={top10:"Top 10",dunks:"Dunks",perf:"Performance",actions:"Actions",resume:"Résumé",dribbles:"Dribbles",passes:"Passes",tirs:"Tirs",defense:"Défense",interview:"Interview",debat:"Analyse",emission:"Émission",docu:"Reportage"},
  ST_POIDS={top10:9,dunks:7,perf:7,actions:6,resume:6,dribbles:6,passes:6,tirs:6,defense:6,debat:5,interview:4,docu:3,emission:2},
  ST_GROUPE={top10:"Highlights",actions:"Highlights",perf:"Highlights",resume:"Highlights",dunks:"Dunks",dribbles:"Dribbles",passes:"Passes",tirs:"Tirs",defense:"Défense",interview:"Interviews",debat:"Analyses",emission:"Émissions",docu:"Reportages"},
  ST_JEU=["top10","dunks","perf","actions","resume","dribbles","passes","tirs","defense"],ST_PAROLE=["debat","interview","emission","docu"],
  ST_PROFIL={dunker:"Dunker",shooter:"Shooter",passeur:"Passeur",defenseur:"Défenseur",cercle:"Défenseur",inter:"Défenseur",dribbleur:"Dribbleur",rebondeur:"Rebondeur",polyvalent:"Polyvalent",role:"Rookie",rookie:"Rookie",souscote:"Sous les radars",explosion:"En explosion"};
const ST_LIRE='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4.5v15l12-7.5Z" fill="currentColor"/></svg>';
let SHW={periode:"nuit",plus:{}},STA=[];
const stCat=v=>v.match?"resume":v.cat;
/* un résumé court n'est pas un résumé long : la durée connue le dit, sinon rien n'est précisé */
const stType=v=>{const c=stCat(v),d=v.duree||VDUR[v.youtubeId]||0;return c=="resume"&&d?d<300?"Résumé court":d>=480?"Résumé long":"Résumé":c=="actions"?"Extraits":c=="perf"?"Performance individuelle":ST_LIB[c]};
const stGroupe=v=>v.compil||v.ancien?"Archives":ST_GROUPE[stCat(v)];
const stVue=id=>typeof PG!="undefined"&&vueVideo(id);
/* de qui la vidéo parle : l'équipe du joueur ou la franchise qui publie ; l'adversaire n'en est pas le sujet */
const stSujet=v=>v.match?v.equipes||[]:v.equipe||v.franchise?[v.equipe,v.franchise].filter(Boolean):(v.equipes||[]).filter(t=>t!=v.adversaire);
const stDuMatch=(v,k)=>!!k&&(v.match==k||v.rencontre==k);
async function stListe(){const A=await loadARC(),vu=new Set();return A.filter(v=>{if(!v||!(v.cat||v.match)||v.lecture!==true||VBAD[v.youtubeId]||!SOURCES.includes(v.chaine)||SANS_LECTEUR.includes(v.chaine)||vu.has(v.youtubeId))return false;vu.add(v.youtubeId);return true}).filter(stUnique)}
/* deux vidéos du même joueur, du même match et du même type racontent la même chose : la française d'abord, sinon la plus complète */
function stUnique(v,i,L){const cle=x=>stCat(x)=="resume"&&(x.match||x.rencontre)?"r|"+(x.match||x.rencontre):(x.joueurs||[]).length&&(x.evenement||x.rencontre)&&!x.compil?[...x.joueurs].map(kn).sort().join()+"|"+(x.rencontre||x.evenement).slice(0,10)+"|"+stCat(x):"",k=cle(v);if(!k)return true;
  const G=L.filter(x=>cle(x)==k);if(G.length<2)return true;const n=x=>(x.langue=="fr"?1e4:0)+Math.min(600,x.duree||0);return G.slice().sort((a,b)=>n(b)-n(a)||a.youtubeId.localeCompare(b.youtubeId))[0]===v}
const stPrep=()=>stListe().then(L=>{STA=L}).catch(()=>{});
/* My Catch Up : au plus 1 vidéo en 5 min, 3 en 15 min, 5 en 25 min, aucune en 2 min ; tous emplacements confondus */
const stMax=m=>m>=25?5:m>=15?3:m>=5?1:0;
const stRun=()=>{const r=window.cuRun&&cuRun();return r?(r.stv||(r.stv={}),r):null};
/* déjà dans le programme (ailleurs que dans cet emplacement), comme étape vidéo, ou déjà regardée */
const stPris=(run,v,ici)=>stVue(v.youtubeId)||!!run&&(run.stv[v.youtubeId]!=null&&run.stv[v.youtubeId]!==ici||window.cuProg&&cuProg().some(i=>i.rc&&i.rc.youtubeId==v.youtubeId));
/* le Top 10 de la nuit, toujours présent en 15 et 25 minutes, même déjà regardé : le plus récent, jamais une compilation, jamais plus vieux que 3 jours */
const stTop=A=>(A||STA).filter(v=>v.cat=="top10"&&!v.compil&&!v.ancien&&!VBAD[v.youtubeId]&&stAge(v)<=3.5).sort((a,b)=>String(b.evenement||b.publie).localeCompare(String(a.evenement||a.publie)))[0]||null;
function stSelection(m,noms){const top=m>=15?stTop():null,L=stComplement(m,noms,top);return top?[top,...L]:L}
function stComplement(m,noms,top){const run=stRun(),max=(top?-1:0)+stMax(m)-(run?Object.values(run.stv).filter(c=>c!="ecran").length:0);if(max<=0)return[];
  if(run&&run.stsel)return run.stsel.map(id=>STA.find(v=>v.youtubeId==id)).filter(v=>v&&v!=top&&!VBAD[v.youtubeId]&&stDansPeriode(v)).slice(0,max);
  const L=STA.filter(v=>(v.cat||v.match)&&!v.ancien&&!v.compil&&!VBAD[v.youtubeId]&&stDansPeriode(v)&&v!=top&&!stPris(run,v,"ecran")&&(m>=25||ST_JEU.includes(stCat(v))));
  return stDiverse(L,max,{joueurs:noms||[]})}
function stEcran(m,noms){const L=stSelection(m,noms),run=stRun();if(run&&!run.stsel){run.stsel=L.map(v=>v.youtubeId);L.forEach(v=>run.stv[v.youtubeId]="ecran")}
  return`<h2>NBA Showtime</h2><p class="cu-s">En option, hors durée du programme.${L[0]&&L[0].cat=="top10"&&L[0].evenement&&!stDeLaNuit(L[0])?" Le Top 10 de la dernière nuit n'est pas encore publié : voici le précédent.":""}</p>${L.map((v,n)=>stCarte(v,!n)).join("")}`}
/* la nuit de référence : la dernière nuit publiée par le site ; une vidéo n'est « de la nuit » que si l'événement l'est, jamais d'après sa seule date de mise en ligne */
const stNuit=()=>typeof J=="object"&&J.scores&&J.scores.date?dkey(J.scores.date):"";
/* la soirée dont parle une vidéo : l'événement quand il est connu, sinon la veille de sa mise en ligne (les images d'une nuit NBA paraissent le lendemain à Paris) */
const stSoiree=v=>v.evenement||String(v.match||v.rencontre||"").split("|")[0]||new Date(Date.parse(parisOf(v.publie).slice(0,10))-864e5).toISOString().slice(0,10);
/* My Catch Up ne propose que les images des nuits que l'on rattrape ; seul le dernier Top 10 publié fait exception, annoncé comme tel */
const stDansPeriode=v=>{const n=(window.cuNuits?cuNuits():[])[0]||stNuit();return!n||!v.compil&&!v.ancien&&stSoiree(v)>=n};
const stDeLaNuit=v=>{const n=stNuit();if(v.compil||v.ancien)return false;if(!n)return stAge(v)<=1.6;if(v.evenement)return v.evenement>=n;const q=parisOf(v.publie).slice(0,10);return v.cat!="top10"&&q>n};
const stNuitTxt=d=>"nuit du "+longDate(d);
const stAge=v=>(Date.now()-new Date(v.evenement?v.evenement+"T23:00:00Z":v.publie).getTime())/864e5;
const stA=(v,n)=>(v.joueurs||[]).some(j=>kn(j)==kn(n));
function stScore(v,c){let s=ST_POIDS[stCat(v)]||0;
  if((c.joueurs||[]).some(n=>stA(v,n)))s+=50;
  if(c.match&&v.match==c.match)s+=60;else if(stDuMatch(v,c.match))s+=55;
  s+=stSujet(v).filter(t=>(c.equipes||[]).includes(t)).length*12;
  if(c.profil&&(v.profils||[]).includes(c.profil))s+=25;
  if((c.prefs||[]).includes(stCat(v)))s+=15;
  if(typeof MON!="undefined"&&((v.joueurs||[]).some(n=>MON.players.includes(n))||stSujet(v).some(t=>MON.teams.includes(t))))s+=8;
  return s+(v.langue=="fr"?9:0)+Math.max(0,20-stAge(v)*3)}
const stTri=(L,c)=>[...L].sort((a,b)=>stScore(b,c)-stScore(a,c)||String(b.publie).localeCompare(String(a.publie)));
/* à pertinence proche, on change de joueur, de franchise, de type et de source */
function stDiverse(L,n,c){const reste=[...L],pris=[];
  const note=v=>stScore(v,c)-pris.reduce((s,p)=>s+((v.joueurs||[]).some(j=>stA(p,j))?30:0)+(v.franchise&&v.franchise==p.franchise?8:0)+(stCat(v)==stCat(p)?6:0)+(v.chaine==p.chaine?3:0),0);
  while(reste.length&&pris.length<n){let k=0,m=-1e9;reste.forEach((v,i)=>{const s=note(v);if(s>m){m=s;k=i}});pris.push(reste.splice(k,1)[0])}
  return pris}
/* titre écrit par le site, jamais celui de YouTube (il peut donner le résultat). Sous Safe Zone : ni joueur, ni équipe. */
function stTitre(v){const c=stCat(v);if(szProt(v.publie)){if(imm())return"Vidéo NBA";const q=v.evenement||v.rencontre&&v.rencontre.split("|")[0]||"",le=q?" · "+jourC({date:q}):"",E=v.equipe&&v.adversaire?[v.equipe,v.adversaire]:(v.equipes||[]).length==2?v.equipes:[],aff=E.length==2?[...E].sort().map(shortT).join(" – "):"";
    /* l'affiche et la date situent la vidéo ; ni joueur, ni vainqueur, ni performance. Un match cité dans un entretien d'après-match resterait muet : on ne donne que la date. */
    return c=="resume"?(aff?"Résumé : "+aff:"Résumé d'un match")+le:c=="top10"?"Le Top 10 des actions"+le:c=="interview"?"Interview NBA"+le:ST_JEU.includes(c)?"Actions choisies"+(aff?" : "+aff:"")+le:ST_LIB[c]+" NBA"+le}
  const j=(v.joueurs||[]).slice(0,2).join(" et "),de=j&&(/^[aeiouyéè]/i.test(j)?"d'":"de ")+j,m=(v.equipes||[]).length==2?v.equipes.map(shortT).join(" – "):"",d=v.evenement?" du "+longDate(v.evenement):"",
    face=v.adversaire&&v.equipe?" ("+shortT(v.equipe)+" – "+shortT(v.adversaire)+")":"",th=(v.profils||[]).includes("dunker")?" des dunks":(v.profils||[]).includes("dribbleur")?" des dribbles":(v.profils||[]).includes("defenseur")?" des actions défensives":" des actions";
  /* un titre plus parlant quand la vidéo ou la feuille de match l'établit ; jamais le résultat */
  const seul=(v.joueurs||[]).length==1?v.joueurs[0]:"";
  if(seul&&ST_JEU.includes(c)&&c!="resume"&&!v.compil&&!v.ancien){const de1=(/^[aeiouyéè]/i.test(seul)?"d'":"de ")+seul,y=String(v.titre||"");
    if(/game[- ]?winner|buzzer|clutch/i.test(y))return"Le moment décisif "+de1+face;if(/career[- ]high/i.test(y))return"Le record en carrière "+de1+face;
    const g=c=="perf"&&FEUok&&v.evenement&&jMatchs(seul).find(q=>q.d==v.evenement);if(g&&!enCoulisses(g.d)&&+g.j.pts>=20)return seul+" : "+g.j.pts+" points"+(+g.j.trb>=10?", "+g.j.trb+" rebonds":+g.j.ast>=10?", "+g.j.ast+" passes":"")+face}
  if(c=="top10")return"Le Top 10"+(j?" "+de:th)+(v.compil?" de la saison ou de l'année":d);
  if(v.compil||v.ancien)return j?"Compilation : "+j:"Compilation "+(c=="dunks"?"de dunks":"NBA");
  if(c=="dunks")return j?"Les dunks "+de:"Les dunks à voir";
  if(c=="actions")return j?"Les actions "+de+face:m?"Les actions de "+m:"Les meilleures actions"+d;
  if(c=="perf")return j?"La performance "+de+face:"Une performance à voir"+d;
  if(c=="resume")return m?"Le résumé de "+m:"Le résumé du match";
  if(c=="dribbles"||c=="passes"||c=="tirs"||c=="defense"){const q={dribbles:"Les dribbles",passes:"Les passes décisives",tirs:"Les tirs",defense:"La défense"}[c];return j?q+" "+de+face:q+d}
  if(c=="interview"){const ou=/walk[- ]?off|on[- ]court/i.test(v.titre)?" au bord du terrain":/practice|shootaround/i.test(v.titre)?" à l'entraînement":"";return j?j+" en interview"+ou+(ou?"":face):"Interview NBA"+ou+d}
  if(c=="debat")return j?"Analyse autour "+de:m?"Analyse : "+m:"Débat et analyse NBA"+d;
  if(c=="emission")return j?"Émission avec "+j:"L'émission NBA"+d;
  return j?"Reportage : "+j:"Reportage NBA"}
const stDuree=s=>s?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):"";
function stSource(v){const q=dkey(v.publie),m=v.rencontre&&v.rencontre.split("|")[0];
  return esc(v.chaine)+(q?" · "+(v.ancien||v.compil?"compilation ou archive, ":"")+"mis en ligne le "+esc(longDate(q)):"")+(m&&!szProt(v.publie)?" · match du "+esc(longDate(m)):"")+(v.langue=="en"?" · en anglais":v.langue=="fr"?" · en français":"")}
/* Safe Zone : un visuel neutre à la place de la miniature ; le portrait seulement là où le joueur est déjà nommé */
function stCarte(v,principal,pourquoi,joueur){const cache=szProt(v.publie),t=stTitre(v),c=stCat(v),d=stDuree(v.duree||VDUR[v.youtubeId]),ph=cache&&joueur?portraitOf(canon(joueur)):null;
  const fond=!cache?`https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg`:ph?esc(ph.url):"";
  return`<article class="st-c${principal?" st-1":""}"><div class="st-v"><button type="button" class="st-img${cache?ph?" st-portrait":" st-neutre":""}" data-rpe="${esc(v.youtubeId)}" data-t="${esc(t)}" aria-label="Lire : ${esc(t)}"${fond?` style="background-image:url(${fond})"`:""}><i aria-hidden="true">${ST_LIRE}</i>${cache&&!ph?`<u>${imm()?"NBA":esc(ST_LIB[c])}</u>`:""}${d?`<span>${d}</span>`:""}</button></div><div class="st-t"><b>${esc(t)}</b><small>${cache&&imm()?"":`<em>${esc(stType(v))}</em> · `}${stSource(v)} · <a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a></small>${pourquoi&&!cache?`<small class="st-why">${esc(pourquoi)}</small>`:""}${cache?`<small class="st-why">Safe Zone : miniature masquée${ph&&ph.credit?" · "+credit(ph,true):""}</small>`:""}</div></article>`}
const stTete='<h3 class="st-h">NBA Showtime</h3>';
const stBloc=(L,why,max,joueur)=>L.slice(0,max||3).map((v,n)=>stCarte(v,!n,why&&why(v),joueur)).join("");
const stListeAttr=v=>String(v||"").split("|").filter(Boolean);
/* ---- chaque emplacement : un <div data-shw="..."> que ce fichier remplit, ou laisse caché ---- */
const ST_VUES={
  joueur(el,A){const n=el.dataset.n,L=stTri(A.filter(v=>stA(v,n)),{joueurs:[n]});if(!L.length)return"";
    const G=[...new Set(L.map(stGroupe))],g=G.includes(el.dataset.g)?el.dataset.g:"",V=g?L.filter(v=>stGroupe(v)==g):L,tout=el.dataset.tout=="1";
    return stTete+(G.length>1?`<div class="mchips">${["",...G].map(x=>`<button type="button" class="mchip${x==g?" on":""}" data-stg="${x}" aria-pressed="${x==g}">${x||"Pour toi"}</button>`).join("")}</div>`:"")+stBloc(V,null,tout?V.length:4,n)+(V.length>4&&!tout?`<button type="button" class="tmore" data-stt>Voir les ${V.length} vidéos</button>`:"")},
  profil(el,A){const n=el.dataset.n,p=el.dataset.p,q=p=="cercle"||p=="inter"?"defenseur":p=="role"?"rookie":p,L=stTri(A.filter(v=>stA(v,n)&&ST_JEU.includes(stCat(v))),{joueurs:[n],profil:q});
    return L.length?stTete+stBloc(L,v=>(v.profils||[]).includes(q)?"Illustre son profil "+(ST_PROFIL[p]||""):"Pour le voir jouer",2,n):""},
  liste(el,A){const J=stListeAttr(el.dataset.n),E=stListeAttr(el.dataset.e),C=stListeAttr(el.dataset.c),k=el.dataset.k||"",strict=el.dataset.strict=="1",depuis=el.dataset.neuf=="1"&&typeof PG!="undefined"?PG.ref():0;
    let L=stTri(A.filter(v=>(!C.length||C.includes(stCat(v)))&&(stDuMatch(v,k)||J.some(n=>stA(v,n))||(strict?E.length==2&&!J.length&&(v.equipes||[]).length==2&&E.every(t=>v.equipes.includes(t))&&stAge(v)<=3:stSujet(v).some(t=>E.includes(t))))),{joueurs:J,equipes:E,match:k});
    const neuf=v=>depuis&&Date.parse(v.publie)>depuis;if(depuis)L=[...L.filter(neuf),...L.filter(v=>!neuf(v))];
    return L.length?stTete+stBloc(L,v=>{const n=J.find(n=>stA(v,n));return neuf(v)?"Nouveau depuis ta dernière visite":stDuMatch(v,k)?"Le match dont il est question":n?"À propos de "+n:""},+el.dataset.max||2):""},
  /* My Catch Up : toujours en complément, hors durée du programme. 2 min : rien. 5 : une action. 15 : actions et résumés, et la parole sur une info. 25 : tout. */
  opt(el,A){const m=+el.dataset.m,J=stListeAttr(el.dataset.n),k=el.dataset.k||"",P=stListeAttr(el.dataset.p);if(!stMax(m))return"";
    const run=el.closest("#cu")?stRun():null,ici=run?String((run.ids||[])[run.idx]):"",garde=m>=15?stTop(A):null; /* la place du Top 10 est réservée */
    if(run&&!Object.values(run.stv).includes(ici)&&Object.keys(run.stv).length>=stMax(m)-(garde&&!run.stv[garde.youtubeId]?1:0))return"";
    const jeu=v=>ST_JEU.includes(stCat(v)),libre=A.filter(v=>stAge(v)<=4&&!v.ancien&&!v.compil&&v!=garde&&!stPris(run,v,ici));
    let L=libre.filter(v=>(m>=25||jeu(v)||m>=15&&P.includes(stCat(v)))&&(stDuMatch(v,k)||J.some(n=>stA(v,n)))),top=false;
    if(!L.length&&el.dataset.top=="1"){L=libre.filter(v=>v.cat=="top10"&&stDeLaNuit(v));top=true}
    L=stTri(L,{joueurs:J,match:k,prefs:P});if(!L.length)return"";
    if(run){for(const id in run.stv)if(run.stv[id]===ici)delete run.stv[id];run.stv[L[0].youtubeId]=ici}
    return`<h3 class="st-h">NBA Showtime · en option, hors durée</h3>`+stCarte(L[0],true,top?"L'incontournable de la nuit":stDuMatch(L[0],k)?"Le match que tu viens de voir":"En lien avec cette info")},
  /* fin des longs programmes : une vidéo de plus, sur un sujet du programme, si la limite n'est pas atteinte */
  fin(el,A){const m=+el.dataset.m,J=stListeAttr(el.dataset.n),run=stRun();if(!run||m<15)return"";const mis=Object.keys(run.stv).find(k=>run.stv[k]=="fin");if(!mis&&Object.keys(run.stv).length>=stMax(m))return"";
    const L=mis?A.filter(v=>v.youtubeId==mis):stTri(A.filter(v=>!v.ancien&&!v.compil&&stAge(v)<=7&&!stPris(run,v,"fin")&&(v.joueurs||[]).length<=2&&J.some(n=>stA(v,n))),{joueurs:J});if(!L.length)return"";run.stv[L[0].youtubeId]="fin";window.cuSauve&&cuSauve();return stCarte(L[0])},
  page(el,A){const periode=SHW.periode,frais=A.filter(v=>!v.compil&&!v.ancien),recent=frais.length?Math.min(...frais.map(stAge)):0,
      P=periode=="archives"?A.filter(v=>v.compil||v.ancien||stAge(v)>7):periode=="semaine"?A.filter(v=>stAge(v)<=7):(L=>L.length?L:frais.filter(v=>v.cat!="top10"&&stAge(v)<=recent+.8))(frais.filter(stDeLaNuit)),
      actuel=P.filter(v=>periode=="archives"||!v.compil&&!v.ancien),vu=new Set(),S={};
    const prendre=(cle,L,n,c)=>{const libres=L.filter(v=>!vu.has(v.youtubeId)),choix=stDiverse(libres,SHW.plus[cle]?libres.length:n,c||{});choix.forEach(v=>vu.add(v.youtubeId));S[cle]={L:choix,reste:libres.length-choix.length}};
    const cat=(...C)=>actuel.filter(v=>C.includes(stCat(v))),monJ=typeof MON!="undefined"?MON.players:[],monE=typeof MON!="undefined"?MON.teams:[];
    prendre("top",cat("top10"),periode=="nuit"?1:2);
    /* pas encore de Top 10 pour cette nuit : le précédent reste proposé, sous son vrai nom et sa vraie date */
    const vieuxTop=periode=="nuit"&&!S.top.L.length?stTop(A):null;if(vieuxTop){S.top={L:[vieuxTop],reste:0};vu.add(vieuxTop.youtubeId)}
    prendre("fav",actuel.filter(v=>monJ.some(n=>stA(v,n))||stSujet(v).some(t=>monE.includes(t))),3,{joueurs:monJ,equipes:monE});
    prendre("fr",actuel.filter(v=>(v.joueurs||[]).some(n=>FRA.some(f=>kn(f)==kn(n)))),3);
    prendre("perf",cat("perf"),4);
    prendre("actions",cat("actions","dunks","dribbles","passes","tirs","defense","resume"),4);
    prendre("parole",cat(...ST_PAROLE),3);
    prendre("arch",periode=="nuit"?[]:P.filter(v=>v.compil||v.ancien),3);
    const sec=([cle,t],n)=>S[cle].L.length?`<h3 class="tsec">${t}</h3>`+S[cle].L.map((v,i)=>stCarte(v,!n&&!i)).join("")+(S[cle].reste?`<button type="button" class="tmore" data-stm="${cle}">Voir ${S[cle].reste} de plus</button>`:""):"";
    const html=[["top",periode!="nuit"?"Les Top 10":vieuxTop?"Le dernier Top 10 publié"+(vieuxTop.evenement?" · "+stNuitTxt(vieuxTop.evenement):""):"Le Top 10 de la nuit"],["perf","Les performances incontournables"],["actions","Les meilleures actions"],["fr","Le coin des Français"],["parole","Analyses et interviews"],["fav","Mes joueurs et équipes"],["arch","Compilations et archives"]].filter(x=>S[x[0]].L.length).map(sec).join("");
    return`<div class="mchips">${[["nuit","Dernière nuit"],["semaine","Cette semaine"],["archives","Archives"]].map(([k,l])=>`<button type="button" class="mchip${periode==k?" on":""}" data-stp="${k}" aria-pressed="${periode==k}">${l}</button>`).join("")}</div>`+(html||'<p class="empty">Pas de vidéo sur cette période.</p>')}};
async function stRemplir(el){const f=ST_VUES[el.dataset.shw];if(!f)return;let A=await stListe();if(!el.isConnected)return;
  /* jamais deux fois la même vidéo sur un même écran */
  const ecran=el.closest("#cu,#fmd,#rd,.view")||document.body,pris=new Set([...ecran.querySelectorAll('[data-rpe],[data-cu="video"],a[href*="watch?v="],iframe[src*="/embed/"]')].filter(x=>!el.contains(x)&&!x.closest("#stPage")&&!(x.closest("#apSh")&&!el.closest("#vHome"))).map(x=>x.dataset.rpe||x.dataset.v||((x.getAttribute("href")||x.getAttribute("src")||"").match(/(?:v=|embed\/)([\w-]{11})/)||[])[1]));
  const top=el.closest("#cu")?stTop(A):null;
  A=A.filter(v=>!pris.has(v.youtubeId)&&(!el.closest("#cu")||v===top||stDansPeriode(v)));const h=f(el,A);el.innerHTML=h;el.hidden=!h&&!el.closest("#stPage")}
const stTout=()=>document.querySelectorAll("[data-shw]").forEach(stRemplir);
new MutationObserver(M=>M.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!=1)return;(n.matches("[data-shw]")?[n]:[...n.querySelectorAll("[data-shw]")]).forEach(stRemplir)}))).observe(document.body,{childList:true,subtree:true});
/* emplacement vide à glisser dans une page */
const stZone=(vue,o)=>`<div class="st" data-shw="${vue}" ${Object.entries(o).map(([k,v])=>`data-${k}="${esc(Array.isArray(v)?v.join("|"):v==null?"":v)}"`).join(" ")} hidden></div>`;
/* la carte « Top 10 de la nuit » n'est proposée qu'une fois, sur le premier écran du programme */
/* sous une info : seuls les joueurs que son titre nomme (nom complet, nom de famille ou surnom courant) */
const ST_SURNOMS={lebron:"LeBron James",giannis:"Giannis Antetokounmpo"};
function stNommes(o){const brut=String(o&&(o._t||o.titre)||"");let t=[brut,brut.replace(/['’]/g," ")].map(x=>" "+nomCle(x)+" ").join("|");
  const L=(o&&o.joueurs)||[],oui=new Set(L.filter(n=>t.includes(" "+nomCle(n)+" ")));
  oui.forEach(n=>t=t.split(" "+nomCle(n)+" ").join(" | "));
  const S=Object.entries(Object.assign({},ALIAS,ST_SURNOMS)).filter(([k])=>k.length>2);
  L.forEach(n=>{const fam=nomCle(n).split(" ").slice(1).join(" ");if((fam&&t.includes(" "+fam+" "))||S.some(([k,v])=>kn(v)==kn(n)&&t.includes(" "+nomCle(k)+" ")))oui.add(n)});
  return L.filter(n=>oui.has(n))}
function stCu(i,min,prem){if(!stMax(min))return"";const x=i.x,o=i.o,d=x&&(i.nuit||String(x.k).split("|")[0]),k=d?d+"|"+x.dom:"";
  /* sous un match : ses images ; sous une info : la parole et l'analyse passent devant */
  return stZone("opt",{m:min,k,n:stNommes(o),top:prem?1:0,p:x?"resume|perf|actions":"debat|interview"})}
function stOnglet(k){if(k===true)k="st";if(!k)k="m";const s=k=="st",v=$("vVideos");if(!v)return;v.classList.toggle("st-on",s);v.classList.toggle("oa-on",k=="oa");if(k=="oa")oaRemplir($("oaPage").firstElementChild);setTimeout(dlSet);v.querySelectorAll("[data-sto]").forEach(b=>{const on=b.dataset.sto==k;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});if(s)stRemplir($("stPage").firstElementChild)}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-sto],[data-stp],[data-stg],[data-stm],[data-stt]");if(!t)return;
  if(t.dataset.sto!=null){stOnglet(t.dataset.sto);dlSet();return}
  const z=t.closest("[data-shw]");if(t.dataset.stp){SHW.periode=t.dataset.stp;SHW.plus={}}else if(t.dataset.stm)SHW.plus[t.dataset.stm]=true;else if(t.dataset.stt!=null)z.dataset.tout="1";else{z.dataset.g=t.dataset.stg;z.dataset.tout=""}stRemplir(z)});
/* compteur anonyme de lectures (Umami, sans cookie) : « cu/showtime-lecture » */
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest(".st-img")&&window.cuPing)cuPing("showtime-lecture")});
$("nsp")&&$("nsp").addEventListener("click",()=>setTimeout(stTout,0));
