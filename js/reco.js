/* Pick & Scroll · Recommandations de My Catch Up : tout le barème est ici, calculé sur l'appareil, sans IA.
   Score = importance + favoris + fraîcheur + habitudes. Chaque score garde le détail de ses points (parts). */
const RECO=(function(){
  const REGLES={
    rubrique:{blessures:22,mercato:18,francais:18,draft:14,autre:12},
    majeur:24,absenceLongue:10,performance:20,une:25,joueurEnVue:3,joueurEnVueMax:18,francais:12,
    rumeur:{officiel:20,attendu:8,pourrait:-10},source:8,parJourDAge:-12,favori:45,dejaPropose:-15,dejaProposeAvant:-70,
    match:{niveau:14,favori:45,perf45:20,perf38:10},
    /* habitudes : au moins 3 contenus terminés sur 2 jours différents, jamais une interaction isolée */
    habitude:{minimum:3,jours:2,max:18,part:36,delaisse:-8},
    /* en dessous, une actu n'entre pas, même s'il reste du temps (par format) */
    seuil:{2:60,5:26,15:24,30:18},
    /* à partir de tant d'infos personnalisées pour une générale, la suivante est générale */
    bulle:2};
  const MAJEUR=/transfert|échangé|échange officiel|coupé|licencié|limogé|suspend|saison terminée|forfait pour la saison|rupture|opéré|opération|retraite|record|expansion|prolong|signe |vote/i,
    SEMAINES=/plusieurs semaines|plusieurs mois|au moins une semaine|indisponible/i,FIABLE=/^(AP|Associated Press|NBA\.com|ESPN|ABC News|Reuters|The Athletic)/,
    EXCEPT=/\b(4[5-9]|[5-9]\d) points\b|triple-double|quadruple-double/i;
  const THEMES={matchs:"les matchs",videos:"les vidéos",mercato:"le mercato",stats:"les statistiques",blessures:"les blessures",francais:"les Français",rookies:"les rookies",grands:"les grands formats"};
  const texte=o=>(o._t!==undefined?o._t:o.titre)+" "+(o._r!==undefined?o._r:o.resume);
  /* les thèmes d'un contenu */
  const themesDe=o=>{const c=catsOf(o),L=[];if(isGrand(o))L.push("grands");for(const k of ["mercato","blessures","francais","matchs"])if(c.includes(k))L.push(k);if(c.includes("draft"))L.push("rookies");return L};
  window.RECO_THEMES=themesDe;
  /* ---- Habitudes, lues dans l'historique de My Progress (aucun autre suivi) ---- */
  function habitudes(){const faits={},ignores={},vus=new Set();
    for(const [id,x] of Object.entries(PG.historique())){const i=id.indexOf(":"),type=id.slice(0,i),k=id.slice(i+1);
      const T=type=="a"?x.k||[]:type=="mc"||type=="sc"?["matchs"]:type=="v"?["videos"]:type=="fm"?["stats"]:type=="r"?["mercato"]:[];
      for(const t of T){const u=t+"|"+(type=="mc"||type=="sc"?"match|"+k:id);if(vus.has(u))continue;
        if(x.e=="f"){vus.add(u);(faits[t]=faits[t]||[]).push(new Date(x.t).toDateString())}else if(x.e=="i"){vus.add(u);ignores[t]=(ignores[t]||0)+1}}}
    const H=REGLES.habitude,total=Math.max(1,Object.values(faits).reduce((a,L)=>a+L.length,0)),P={};
    for(const t in THEMES){const L=faits[t]||[],n=ignores[t]||0;
      if(n>=H.minimum&&n>2*L.length)P[t]=H.delaisse;
      else if(L.length>=H.minimum&&new Set(L).size>=H.jours)P[t]=Math.min(H.max,Math.round(H.part*L.length/total))}
    return P}
  /* le thème le plus fort d'un contenu, parmi les habitudes P */
  const habitude=(P,T)=>{let best=null,v=0;for(const t of T){const p=P[t]||0;if(p>v){v=p;best=t}}
    if(best)return{t:best,v};const m=Math.min(0,...T.map(t=>P[t]||0));return{t:null,v:m}};
  /* ---- Incontournable : passe devant les favoris et les habitudes ---- */
  function incontournable(x){if(x.type=="news"){const o=x.o,r=o.rumeur&&o.rumeur.degre;return r=="officiel"||!o.rumeur&&MAJEUR.test(texte(o))||!imm()&&EXCEPT.test(texte(o))||!!o.une}
    if(x.type=="match"||x.type=="video")return!imm()&&(x.pts>=45||x.x.niveau>=5);
    return false}
  function noterActu(o,{jour,fav,P,pop,propose}){const R=REGLES,c=catsOf(o),t=texte(o),age=Math.max(0,Math.round((Date.parse(jour)-Date.parse(dkey(o.date)))/864e5)),r=o.rumeur&&o.rumeur.degre,parts={};
    const plus=(k,v)=>{if(v)parts[k]=(parts[k]||0)+v};
    plus("rubrique",R.rubrique[["blessures","mercato","francais","draft"].find(k=>c.includes(k))||"autre"]);
    /* rubrique cochée dans Mon NBA (seulement si la priorité aux favoris est active) */
    if(fav!==undefined&&typeof cuBoost=="function"&&cuBoost()&&(MON.cats||[]).some(k=>c.includes(k)))plus("préférence",8);
    if(MAJEUR.test(t))plus("fait majeur",R.majeur);if(SEMAINES.test(t))plus("absence longue",R.absenceLongue);
    if(!imm()&&EXCEPT.test(t))plus("performance",R.performance);
    if(o.une)plus("à la une",R.une);
    plus("joueurs en vue",Math.min(R.joueurEnVueMax,Math.max(0,...(o.joueurs||[]).map(p=>pop[p]||0))*R.joueurEnVue));
    if(c.includes("francais"))plus("Français",R.francais);
    if(r)plus("degré de rumeur",R.rumeur[r]||0);
    if(FIABLE.test(o.source||""))plus("source",R.source);
    plus("âge",age*R.parJourDAge);
    if(fav)plus("favori",R.favori);
    let h=habitude(P,themesDe(o));if(h.v<0&&incontournable({type:"news",o}))h={t:null,v:0};plus("habitude",h.v);
    if(propose)plus("déjà proposé",propose<jour?R.dejaProposeAvant:R.dejaPropose);
    return{score:Object.values(parts).reduce((a,v)=>a+v,0),parts,theme:h.t}}
  function noterMatch(x,{pts,fav,P,theme}){const M=REGLES.match,parts={};
    const h=habitude(P,[theme]);
    if(imm()){if(fav)parts.favori=M.favori}
    else{parts["intérêt"]=x.niveau*M.niveau+x.note;if(fav)parts.favori=M.favori;if(pts>=45)parts.performance=M.perf45;else if(pts>=38)parts.performance=M.perf38}
    if(h.v)parts.habitude=h.v;
    return{score:Object.values(parts).reduce((a,v)=>a+v,0),parts,theme:h.t}}
  /* ---- Pourquoi ce contenu : une seule raison, courte, sans résultat ---- */
  function raison(x,fav){const o=x.o,depuis=PG.refParis();
    if(o&&PG.etat("a:"+o.id)=="maj")return o.rumeur?"Rumeur actualisée":"Actualisé";
    if(x.x&&PG.etat("sc:"+x.x.k)=="maj")return"Actualisé";
    if(fav){const p=o&&(o.joueurs||[]).find(j=>MON.players.includes(j))||x.x&&MON.players.find(p=>x.top&&x.top.includes(p.split(" ").pop())),
        t=(o?o.equipes||[]:[x.x.ext,x.x.dom]).find(e=>MON.teams.includes(e));
      if(p)return"Tu suis "+p;if(t)return"Ton équipe : "+shortT(t)}
    if(o){const r=o.rumeur&&o.rumeur.degre;
      if(r=="officiel")return"Annonce officielle";
      if(!o.rumeur&&MAJEUR.test(texte(o)))return"Fait marquant";
      if(!nsOn()&&EXCEPT.test(texte(o)))return"Performance incontournable";
      if(depuis&&String(o.ajouteLe||"")>depuis)return"Nouveau depuis ton passage"}
    else{if(!nsOn()&&x.pts>=45)return"Performance incontournable";
      if(!imm()&&x.x.niveau>=5)return"Match à ne pas manquer"}
    if(x.theme)return"Tu suis souvent "+THEMES[x.theme];
    if(o&&o.une)return"À la une";
    if(o&&catsOf(o).includes("francais"))return"Un Français concerné";
    return""}
  return{REGLES,THEMES,MAJEUR,EXCEPT,themesDe,habitudes,habitude,incontournable,noterActu,noterMatch,raison}})();
