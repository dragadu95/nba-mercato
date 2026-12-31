/* Pick & Scroll · À revoir */
/* ---- Smart Replay : les matchs des derniers soirs classés par intérêt, sans le score tant qu'on ne le demande pas ---- */
let RPF="vid",ARC=null;
async function loadARC(){if(ARC)return avecDirect();try{const r=await fetch("videos/archive.json?t="+Date.now(),{cache:"no-store"});if(r.ok){const j=await r.json();ARC=(j&&Array.isArray(j.videos)?j.videos:[]).filter(v=>v&&/^[A-Za-z0-9_-]{11}$/.test(String(v.youtubeId||"")))}}catch(e){}return avecDirect()}
/* résumés publiés depuis la dernière mise à jour : ceux que le relais lit sur les flux des chaînes */
function avecDirect(){const A=ARC||[],vu=new Set(A.map(v=>v.youtubeId));return A.concat(DIRV.filter(v=>!vu.has(v.youtubeId))).map(v=>SANS_LECTEUR.includes(v.chaine)?Object.assign({},v,{lecture:"lien"}):v)}
/* ces chaînes bloquent la lecture hors de YouTube (constaté le 30 décembre 2026) : un lien, jamais de lecteur */
const SANS_LECTEUR=["NBA Extra - beIN SPORTS France","beIN SPORTS France"];
/* liste fermée des chaînes, par priorité : la même que scripts/videos.py. Une autre chaîne n'est jamais affichée. */
const SOURCES=["Prime Video Sport France","NBA Extra - beIN SPORTS France","beIN SPORTS France","NBA Europe","NBA","New York Knicks","Phoenix Suns","Milwaukee Bucks","Atlanta Hawks","Portland Trail Blazers","Indiana Pacers","Washington Wizards","Memphis Grizzlies","LA Clippers","Brooklyn Nets","Charlotte Hornets","Chicago Bulls","Cleveland Cavaliers","Golden State Warriors","New Orleans Pelicans","Philadelphia 76ers","Oklahoma City Thunder","Utah Jazz","Minnesota Timberwolves","Denver Nuggets","Orlando Magic","San Antonio Spurs","Toronto Raptors","Boston Celtics","Los Angeles Lakers","Dallas Mavericks","Houston Rockets","Miami HEAT","Sacramento Kings"];
/* le résumé d'un match : celui que le programme a rattaché à ce match précis, sinon un titre « Résumé / @ / vs » qui cite les deux équipes, publié dans les deux jours. Le meilleur : chaîne prioritaire, puis vrai résumé. */
const PAS_RESUME=/interview|press conference|media|post[- ]?game|player highlights|\b\d+[ -]?(?:pts|points)\b|\bsound\b/i;
function recapOf(d,x,A){const t0=new Date(d+"T00:00:00Z").getTime();let best=null;
  const franchises=SOURCES.indexOf("New York Knicks");
  for(const v of A){const r=SOURCES.indexOf(v.chaine);if(r<0||v.lecture===false)continue;
    /* une franchise ne publie que des extraits et des interviews : jamais un résumé ; un type reconnu autre qu'un résumé non plus */
    if(r>=franchises||v.cat&&v.cat!="resume"||PAS_RESUME.test(v.titre||""))continue;
    if(v.match){if(v.match!=d+"|"+x.dom)continue}
    else{if(!/(résumé|\s@\s|\bvs\b)/i.test(v.titre||"")||/replay\s*-\s*nba extra/i.test(v.titre||""))continue;
      const dp=(new Date(String(v.publie||"").slice(0,10)+"T00:00:00Z").getTime()-t0)/864e5;if(!(dp>=0&&dp<=2))continue;
      const e=v.equipes||[];if(!e.includes(x.ext)||!e.includes(x.dom))continue}
    /* d'abord ce qui se lit sur le site, puis le vrai résumé, puis la chaîne prioritaire */
    const sc=(v.lecture===true?100:0)+(/résumé|highlights|recap/i.test(v.titre)?10:0)-r;if(!best||sc>best.sc)best={v,sc}}
  return best&&best.v}
/* sans vidéo : l'article du site qui raconte ce match (les deux équipes, daté du lendemain), sinon rien */
function decryptage(d,x){const j=new Date(Date.parse(d)+864e5).toISOString().slice(0,10);return items.filter(o=>!isGrand(o)&&catsOf(o).includes("matchs")&&(o.equipes||[]).length==2&&o.equipes.includes(x.ext)&&o.equipes.includes(x.dom)&&[d,j].includes(dkey(o.date))&&(o.fiche||o.resume)).sort((a,b)=>dkey(b.date).localeCompare(dkey(a.date))||words(b)-words(a))[0]||null}
/* sous chaque vidéo : la chaîne et l'original. Le titre YouTube n'est jamais repris, il peut donner le résultat. */
const sourceVideo=v=>v?`<small class="pg-l">Source : ${esc(v.chaine||"YouTube")} · <a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener noreferrer">ouvrir sur YouTube ↗</a></small>`:"";
async function loadINT(){if(INT)return INT;try{const r=await fetch("stats/interet.json?t="+Date.now(),{cache:"no-store"});if(r.ok)INT=await r.json()}catch(e){}intProv();return INT}
/* vidéo et feuille sont suivies séparément : le score connu ne vaut ni l'une ni l'autre */
const vueVideo=id=>PG.etat("v:"+id)=="fini";
function vuMatch(x,vi){const id=vi>=0?vids[vi].youtubeId:x.rc&&x.rc.youtubeId,f=PG.etat("fm:"+x.k);
  const L=[id&&(vueVideo(id)||PG.etat("vm:"+x.k)=="fini")?"✓ Vidéo vue":"",f=="fini"?"✓ Feuille consultée":f=="maj"?"Feuille actualisée":"",nsOn()&&PG.etat("sc:"+x.k)=="fini"?"Score déjà connu":""].filter(Boolean);if(!L.length&&nsOn())L.push("À découvrir");return L.length?`<small class="pg-l">${L.join(" · ")}</small>`:""}
async function replayPage(){const box=$("rpl");if(!box)return;const I=await loadINT(),AR=await loadARC();if(view!="videos")return;
  const RPJ=3,N0=(I&&I.nuits)||{},td=new Date();td.setHours(0,0,0,0);const ds=Object.keys(N0).filter(d=>{const [y,m,j]=d.split("-").map(Number);return Math.round((td-new Date(y,m-1,j))/864e5)<=RPJ}).sort().reverse(),N={};ds.forEach(d=>N[d]=N0[d]);if(!ds.length){box.hidden=true;return}
  const mine=monOn()&&MON.teams.length?new Set(MON.teams):null;
  if(imm()&&RPF=="top")RPF="all";
  const GOUTS_=x=>/^(sus|off|perf)$/.test(RPF)&&gout(x,RPF);
  const keep=x=>RPF=="vid"?!!x.rc:RPF=="top"?x.niveau>=4:GOUTS_(x)?true:RPF=="mon"?!!mine&&(mine.has(x.ext)||mine.has(x.dom)):!/^(sus|off|perf)$/.test(RPF);
  /* goûts : lus dans les étiquettes calculées du match ; indisponibles en immersion totale, où elles sont masquées */
  const GOUTS={sus:["Suspense",/serré|prolongation|remontée/i],off:["Offensif",/offensif/i],perf:["Grosse perf",/perf/i]},gout=(x,k)=>x.tags.some(t=>GOUTS[k][1].test(t[0]));
  if(imm()&&GOUTS[RPF])RPF="all";
  const chip=(k,l)=>`<button type="button" class="mchip${RPF==k?" on":""}" data-rpf="${k}" aria-pressed="${RPF==k}">${l}</button>`;
  const sp=nsOn(),mien=x=>mine&&(mine.has(x.ext)||mine.has(x.dom))?1:0;
  ds.forEach(d=>N[d].forEach(x=>{x.rc=recapOf(d,x,AR)||null}));
  const nv=ds.reduce((a,d)=>a+N[d].filter(x=>x.rc).length,0),nt=ds.reduce((a,d)=>a+N[d].length,0);
  const days=ds.map(d=>{const L=imm()?neutre(N[d].filter(keep)):[...N[d]].filter(keep).sort((a,b)=>mien(b)-mien(a)||b.niveau-a.niveau||b.note-a.note);if(!L.length)return"";
    return `<h3 class="rpd">${esc(dayLabel(d))}</h3>`+L.map(x=>{x=voile(x);const n=x.niveau,vi=videoFor({dom:x.dom,ext:x.ext},d),fk=feuilleKey(d,{dom:x.dom,ext:x.ext});
      return `<article class="rpr${n>=4?" top":""}" data-k="${esc(x.k)}"><div class="rpt"><span class="rpn">${esc(NIV[n])}</span>${n?`<span class="fl" role="img" aria-label="${n} sur 5"><b>${"🔥".repeat(n)}</b><i>${"🔥".repeat(5-n)}</i></span>`:""}</div><p class="vs">${ecu(x.ext,26)}${esc(shortT(x.ext))}<em>contre</em>${ecu(x.dom,26)}${esc(shortT(x.dom))}</p>${x.accroche?`<p class="ac">${esc(x.accroche)}</p>`:""}<div class="rpf"><span class="tg">${x.tags.map(t=>`<span class="t${esc(t[1])}">${esc(t[0])}</span>`).join("")}</span>${vi>=0?`<button type="button" class="bt" data-rpv="${vi}">Regarder sur Pick &amp; Scroll</button>`:x.rc&&x.rc.lecture===true&&!VBAD[x.rc.youtubeId]?`<button type="button" class="bt" data-rpe="${esc(x.rc.youtubeId)}" data-t="${esc(x.rc.titre||"")}">Regarder sur Pick &amp; Scroll</button>`:x.rc?`<a class="bt" href="https://www.youtube.com/watch?v=${esc(x.rc.youtubeId)}" target="_blank" rel="noopener noreferrer">Regarder sur YouTube ↗</a>${x.rc.lecture=="lien"?"":`<span class="rpx">Lecture sur le site non garantie : ouverture sur YouTube</span>`}`:(o=>o?`<button type="button" class="bt rplire" data-o="${esc(o.id)}">Lire le décryptage du match</button><span class="rpx">Pas de résumé vidéo officiel pour ce match</span>`:`<span class="rpx">Pas de résumé vidéo officiel pour ce match</span>`)(decryptage(d,x))}${sp?`<button type="button" class="bt" data-rps>Voir le score</button><span class="rps" hidden>${esc(x.sExt)} – ${esc(x.sDom)}</span>`:`<span class="rps">${esc(x.sExt)} – ${esc(x.sDom)}</span>`}${fk?`<button type="button" class="bt" data-fm="${esc(fk)}">Feuille de match →</button>`:""}${vuMatch(x,vi)}${sourceVideo(vi>=0?vids[vi]:x.rc)}</div></article>`}).join("")}).join("");
  box.innerHTML=`<div class="vh"><h2>À revoir</h2><p>${imm()?"Les matchs des 3 derniers jours, sans score ni indice sur leur déroulement.":"Les matchs des 3 derniers jours, du plus au moins intéressant, sans le score tant que tu ne le demandes pas."}</p></div><div class="mchips">${chip("vid","Avec vidéo · "+nv)}${chip("all","Tous · "+nt)}${imm()?"":chip("top","À ne pas rater")+Object.entries(GOUTS).filter(([k])=>ds.some(d=>N[d].some(x=>gout(x,k)))).map(([k,[l]])=>chip(k,l)).join("")}${mine?chip("mon","Mes équipes"):""}</div>${days||'<p class="empty">Aucun match pour ce filtre.</p>'}${imm()?"":`<p class="fpn">L'intérêt est estimé à partir du score par quart-temps, de la prolongation et des grosses performances ; tant que la feuille de match manque, à partir du seul score final. C'est un guide, pas une garantie.</p>`}`;box.hidden=false;
  /* une vidéo déjà proposée dans une carte n'est pas répétée plus bas */
  let reste=0;document.querySelectorAll("#vlist .vc").forEach(c=>{const b=c.querySelector("[data-vp]"),deja=!!(b&&box.querySelector('[data-rpv="'+b.dataset.vp+'"]'));c.hidden=deja;if(!deja)reste++});
  const vide=!reste;$("vhN").hidden=$("vlist").hidden=vide;if(vide)$("vMaj").hidden=true}
function vlist(){replayPage();if(window.cuGardes)cuGardes();{const m=QUAL&&QUAL.jeux&&QUAL.jeux.videos,e=$("vMaj");if(e){e.hidden=!(m&&m.maj);if(!e.hidden)e.textContent="Liste des vidéos relevée le "+fraiche(m.maj)+(m.statut=="en_retard"?" (en retard)":"")}}$("vlist").innerHTML=vids.map((v,i)=>`<div class="vc"><button class="vplay" type="button" data-vp="${i}" aria-label="Lire la vidéo : ${vt(v)}" ${vth(v)}></button><p>${vt(v)}</p><small>${vueVideo(v.youtubeId)?"✓ Vue · ":""}${vm(v)} · ${esc(v.chaine||"YouTube")} · <a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener">ouvrir sur YouTube</a></small></div>`).join("")||'<p class="empty"><b>Pas de vidéo pour l\'instant</b>Les résumés arrivent après les matchs.</p>'}
function playInline(b){const v=vids[+b.dataset.vp];if(!v)return;const f=document.createElement("iframe");f.referrerPolicy="strict-origin-when-cross-origin";const og=location.origin&&location.origin!="null"?"&origin="+encodeURIComponent(location.origin):"";f.src="https://www.youtube-nocookie.com/embed/"+v.youtubeId+"?autoplay=1&rel=0&playsinline=1&enablejsapi=1"+og;f.title=vtx(v)||"Vidéo";f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;b.replaceWith(f)}
