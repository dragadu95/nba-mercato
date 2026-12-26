/* Pick & Scroll · My Progress : ce que le lecteur connaît déjà, pour toutes les rubriques (gardé sur l'appareil, rien n'est envoyé) */
/* Identifiants communs : a:article · sc:score · mc:carte de match · fm:feuille · v:vidéo YouTube · vm:vidéo d'un match · b:brief · r:dossier du Radar.
   Un score connu ne vaut ni la feuille ni la vidéo. Rien n'est « terminé » parce qu'il a seulement été affiché.
   Entrée : e = « p » commencé, « f » terminé, « i » ignoré ; n = profondeur (1 titre et résumé, 3 texte entier) ; s = empreinte du contenu vu ; t = date. */
const PG=(function(){
  const CLE="nba:progres",PAUSE=30*60e3,GARDE=60*864e5,MAX=3000;
  let D=null,dirty=false;
  const vide=()=>({v:1,c:{},actif:0,ref:0});
  const sain=o=>{if(!o||typeof o!="object"||Array.isArray(o)||o.v!=1||!o.c||typeof o.c!="object"||Array.isArray(o.c))return null;
    for(const k in o.c){const x=o.c[k];if(!x||typeof x!="object"||!["p","f","i"].includes(x.e))delete o.c[k]}
    o.actif=+o.actif||0;o.ref=+o.ref||0;return o};
  const lire=()=>{try{return sain(JSON.parse(localStorage.getItem(CLE)))}catch(e){return null}};
  const ecrire=()=>{dirty=false;const K=Object.keys(D.c),lim=Date.now()-GARDE;
    K.forEach(k=>{if((D.c[k].t||0)<lim)delete D.c[k]});
    const R=Object.keys(D.c);if(R.length>MAX)R.sort((a,b)=>(D.c[a].t||0)-(D.c[b].t||0)).slice(0,R.length-MAX).forEach(k=>delete D.c[k]);
    try{localStorage.setItem(CLE,JSON.stringify(D))}catch(e){}};
  /* reprise des anciens historiques : rien n'est perdu, rien n'est effacé */
  function migrer(){const o=vide(),t=Date.now(),met=(k,n)=>{o.c[k]={e:"f",n,t}};
    try{for(const id of LUS)met("a:"+id,3)}catch(e){}
    const cu=lsObj("nba:catchup");
    for(const k in cu.seen||{}){const m=/^([mvs])-(.+)$/.exec(k);if(m)met({m:"mc:",v:"vm:",s:"fm:"}[m[1]]+m[2],1);else if(!/^(brief|perfs|flash)$/.test(k)&&!o.c["a:"+k])met("a:"+k,1)}
    let v=null;try{v=JSON.parse(localStorage.getItem("nba:visite"))}catch(e){}
    const prev=Date.parse(MON.prev||"")||(v&&Date.parse(v.dernier+"T06:00:00"))||0;
    o.actif=prev&&prev<t?prev:0;return o}
  D=lire();if(!D){D=migrer()}
  /* un « passage » finit après 30 minutes sans activité : un rafraîchissement ou un changement d'onglet n'en ouvre pas un autre */
  function passage(){const t=Date.now();if(D.actif&&t-D.actif>PAUSE)D.ref=D.actif;D.actif=t;ecrire()}
  passage();
  const hach=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
  const net=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
  const matchDe=k=>{const [d,h]=String(k).split("|");return CAL&&((CAL.jours||{})[d]||[]).find(x=>x.dom==h)};
  /* empreinte du contenu tel qu'il est aujourd'hui ; null = on ne sait pas, on ne conclut rien */
  function emp(id){const i=id.indexOf(":"),type=id.slice(0,i),k=id.slice(i+1);
    if(type=="a"){const o=items.find(x=>x.id==k);if(!o)return null;
      return o._sig||(o._sig=hach(net(o._t!==undefined?o._t:o.titre)+"|"+net(o._r!==undefined?o._r:o.resume)+"|"+[].concat(o.rumeur||[]).map(r=>r.degre+(r.statut||"")).join()))}
    if(type=="sc"){const x=matchDe(k);return x&&x.sExt!=null&&x.sDom!=null?x.sExt+"-"+x.sDom:null}
    if(type=="fm"){const f=FEU[k];return f?(f.partiel?"p":"c")+f.sExt+"-"+f.sDom:null}
    return null}
  function etat(id,s){const x=D.c[id];if(!x)return"neuf";const c=s===undefined?emp(id):s;
    if(c!=null){if(x.s==null){x.s=c;dirty=true}else if(x.s!=c)return"maj"}
    return x.e=="f"?"fini":x.e=="i"?"ignore":"partiel"}
  function note(id,e,n=0,s){const c=s===undefined?emp(id):s,avant=etat(id,c),x=D.c[id]||{e:"p",n:0};
    if(avant=="maj"){x.e="p";x.n=0}
    const rang={p:1,i:2,f:3},ne=rang[e]>rang[x.e]?e:x.e,nn=Math.max(x.n||0,n),change=!D.c[id]||x.e!=ne||x.n!=nn||x.s!=c||avant=="maj";
    D.c[id]={e:ne,n:nn,t:Date.now(),...(x.lu?{lu:1}:{}),...(x.k?{k:x.k}:{})};
    /* les thèmes d'un article sont gardés avec lui : ils servent aux recommandations, même après son retrait */
    if(id.slice(0,2)=="a:"){const o=items.find(z=>"a:"+z.id==id);if(o&&window.RECO_THEMES)D.c[id].k=RECO_THEMES(o)}if(c!=null)D.c[id].s=c;
    if(change){ecrire();peindre(id)}}
  /* « connu » : inutile de le reproposer. Terminé ou ignoré, ou bien déjà découvert à la profondeur demandée, et inchangé depuis. */
  function connu(id,n=1,s){const e=etat(id,s);if(e=="neuf"||e=="maj")return false;const x=D.c[id];return x.e=="i"||(x.n||0)>=n}
  /* même événement repris par un autre article : connu, sauf s'il est arrivé après la consultation (évolution) */
  function connuArticle(o,n=1){if(connu("a:"+o.id,n))return true;if(etat("a:"+o.id)=="maj")return false;
    const g=EV.get(o.id);if(!g)return false;const ne=parisOf(new Date().toISOString());
    return g.some(y=>{const x=D.c["a:"+y.id];return y.id!=o.id&&x&&connu("a:"+y.id,n)&&String(o.ajouteLe||o.date)<=parisOf(new Date(x.t).toISOString())})}
  const etiquette=(id,s)=>{const e=etat(id,s);return e=="maj"?'<b class="pg maj">Actualisé</b>':e=="partiel"&&D.c[id].lu?'<b class="pg">Commencé</b>':""};
  /* les cartes déjà à l'écran suivent, sans redessiner la page */
  function peindre(id){if(id.slice(0,2)!="a:")return;const k=id.slice(2),e=etat(id);
    document.querySelectorAll("[data-o]").forEach(el=>{if(el.dataset.o!=k)return;el.classList.toggle("lu",e=="fini");const b=el.querySelector(".s,.m");if(!b)return;const v=b.querySelector(".pg");if(v)v.remove();b.insertAdjacentHTML("afterbegin",etiquette(id))})}
  function effacer(){D=vide();D.actif=Date.now();ecrire();
    try{LUS.clear();localStorage.removeItem("nba:lus");SEENS.clear();localStorage.removeItem("nba:stseen")}catch(e){}
    if(window.cuOublie)cuOublie()}
  /* ---- Ce qui est réellement à l'écran, seconde par seconde ---- */
  let quoi="",sec=0;
  const commence=id=>{note(id,"p",0);if(D.c[id]&&!D.c[id].lu){D.c[id].lu=1;ecrire();peindre(id)}};
  function tic(){if(dirty)ecrire();if(document.hidden)return;
    let cle="";const rd=!$("rd").hidden&&openId,fm=!$("fmd").hidden&&fmKey,rr=$("rrOv")&&!$("rrOv").hidden&&window.radarCle,sv=!$("sv").hidden&&ST[stI]&&ST[stI].sl[slI];
    cle=sv?"sv"+stI+":"+slI:rd?"rd"+openId:fm?"fm"+fmKey:rr?"rr"+window.radarCle:"";
    if(cle!=quoi){quoi=cle;sec=0}if(cle)sec++;
    if(AUM&&AUE&&AUE.ended)note("b:"+AUM.date,"f",3,null);
    document.querySelectorAll("iframe[src*='youtube-nocookie.com/embed/']").forEach(f=>{const m=/embed\/([\w-]{11})/.exec(f.src);if(m&&f.getClientRects().length&&sec%5==0)note("v:"+m[1],"p",1,null)});
    if(sv){if(sec>=3&&!$("sv").querySelector("[data-strev]")){if(sv.id)note("a:"+sv.id,"p",1);else if(sv.rk)note("sc:"+sv.rk,"f",3)}}
    else if(rd){const o=article(openId),el=$("rd");if(!o||$("rdC").querySelector(".szbox"))return;
      if(sec==1)commence("a:"+o.id);
      if(sec>=3)note("a:"+o.id,"p",1);
      const besoin=Math.min(25,Math.max(5,Math.round(words(o)/10))),bas=el.scrollTop+el.clientHeight>=el.scrollHeight-120;
      if(sec>=besoin&&bas){note("a:"+o.id,"f",3);marqueLu(o.id)}}
    else if(fm){const f=FEU[fmKey];if(!f||$("fmC").querySelector(".szbox"))return;
      if(sec>=2)note("sc:"+fmKey,"f",3);
      if(sec>=2)note("fm:"+fmKey,"p",1);
      if(sec>=10&&!f.partiel)note("fm:"+fmKey,"f",3)}
    else if(rr){const r=window.radarInfo&&radarInfo(window.radarCle);if(!r)return;
      if(sec>=5){note("r:"+window.radarCle,"f",3,r.sig);r.arts.forEach(a=>note("a:"+a,"p",1))}}}
  setInterval(tic,1000);
  /* un score dévoilé à la demande est un score connu */
  document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-rv],[data-sz],[data-mrev],[data-rps],[data-cu=reveal],[data-strev]");if(!t)return;
    let k=t.dataset.sz||t.dataset.mrev||t.dataset.v||"";
    if(t.hasAttribute("data-rv"))k=(t.closest(".rc")||{dataset:{}}).dataset.rk||"";
    if(t.hasAttribute("data-rps"))k=(t.closest(".rpr")||{dataset:{}}).dataset.k||"";
    if(t.hasAttribute("data-strev"))k=((ST[stI]||{sl:[]}).sl[slI]||{}).rk||"";
    if(/^\d{4}-\d\d-\d\d\|/.test(k))note("sc:"+k,"f",3)},true);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){D.actif=Date.now();ecrire()}else{const r=D.ref;passage();if(D.ref!=r)try{rerender()}catch(e){}}});
  let dernier=Date.now();
  document.addEventListener("click",()=>{if(Date.now()-dernier>60e3){dernier=Date.now();D.actif=dernier;ecrire()}},true);
  addEventListener("pagehide",()=>{D.actif=Date.now();ecrire()});
  addEventListener("storage",e=>{if(e.key==CLE){const n=lire();if(n)D=n}});
  return{etat,note,connu,connuArticle,etiquette,emp,effacer,
    historique:()=>D.c,
    ref:()=>D.ref,
    /* date du dernier passage, à l'heure de Paris, comparable aux dates des données */
    refParis:()=>D.ref?parisOf(new Date(D.ref).toISOString()):""}})();
