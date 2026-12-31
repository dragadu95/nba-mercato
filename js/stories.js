/* Pick & Scroll · Stories */
/* ---- P3 · La nuit en 30 secondes : stories plein écran ---- */
let ST=[],stI=0,slI=0,stT=null,stPaused=false,stT0=0,stLeft=0,stLast=null;const DUR=7000;
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
let SEENS=new Set();try{SEENS=new Set(JSON.parse(localStorage.getItem("nba:stseen")||"[]"))}catch(e){}
/* une story n'est « vue » qu'au dernier écran ; un contenu nouveau la rallume */
const cleStory=s=>dkey((J.scores||{}).date||"")+s.id+"#"+s.sl.map(x=>x.id||x.rk||"").join();
function artFor(m){return items.filter(o=>!isGrand(o)&&(o.equipes||[]).includes(m.dom)&&(o.equipes||[]).includes(m.ext)).sort(byDate)[0]}
function newsSlide(o,k){const c=colOf(o.equipes),j=(o.joueurs||[]).find(n=>portraitOf(n)),p=j&&portraitOf(j);
  return{c,k,id:o.id,sz:szSens(o),h:`${p?`<div class="who"><img src="${esc(vign(p.url,250))}" loading="lazy" alt="${esc(p.alt||j)}" onerror="this.remove()"><div><b>${esc(j)}</b><p class="cr"><a href="${esc(okUrl(p.lien))}" target="_blank" rel="noopener">${esc(p.credit)}</a></p></div></div>`:""}<p class="k">${esc(k)} · ${esc(dayLabel(dkey(o.date)))} ${etiq(o)}</p><h2>${esc(o.titre)}</h2><p class="rs">${esc(o.resume)}</p><div class="act"><button type="button" data-stread="${esc(o.id)}">${isGrand(o)?"Lire · "+mins(o)+" min":"Lire la fiche"}</button></div><p class="ai">Rédigé par Claude (IA) à partir de ${esc(o.source)} et d'autres sources citées dans la fiche.</p>`}}
/* Brief du matin : 5 écrans au plus, tous tirés de données du site ; un écran sans donnée sûre n'est pas affiché */
function briefStory(L,G){const sl=[],sc=J.scores||{},last=dkey(sc.date||"");
  const une=L.filter(o=>o.une).sort(byDate)[0]||L.filter(isGrand).sort(byDate)[0];
  if(une){const x=newsSlide(une,"À la une");x.sp=spT(une.titre+" "+une.resume);sl.push(x)}
  let best=null;for(const m of G){const t=String(m.top||""),re=/([^,]+?) (\d+) pts/g;let q;while(q=re.exec(t)){const v=+q[2];if(!best||v>best.v)best={v,n:q[1].trim(),m}}}
  if(best)sl.push({c:colOf([best.m.ext,best.m.dom]),k:"Brief",sp:true,tm:[best.m.ext,best.m.dom],h:`<p class="k">Performance de la nuit</p><h2>${esc(best.n)}</h2><p class="rs">${best.v} points · ${esc(shortT(best.m.ext))} – ${esc(shortT(best.m.dom))}</p><p class="ai">Source : feuilles de match, ${esc(sc.source||"")}.</p>`});
  const N=(INT&&INT.nuits&&INT.nuits[last])||[],top=imm()?[...N].sort((a,b)=>String(a.dom).localeCompare(String(b.dom)))[0]:[...N].sort((a,b)=>b.niveau-a.niveau||b.note-a.note)[0];
  if(top)sl.push({c:colOf([top.ext,top.dom]),k:"Brief",sp:false,h:`<p class="k">${imm()?"Un match de la nuit":"Le match à revoir"}</p><h2>${esc(shortT(top.ext))} contre ${esc(shortT(top.dom))}</h2><p class="rs">${imm()?"Ouvre-le quand tu veux":esc(NIV[top.niveau]||"")+" · "+"🔥".repeat(top.niveau)+"<br>"+esc(top.accroche||"")}</p><div class="act"><button type="button" class="g" data-stteam="${esc(top.dom)}">Page ${esc(shortT(top.dom))}</button></div><p class="ai">Le score n'est pas affiché ici. Indice calculé à partir ${top.final?"du score final":"des scores par quart-temps"}.</p>`});
  const hors=L.filter(o=>!isGrand(o)&&o.fiche&&(catsOf(o).includes("mercato")||catsOf(o).includes("blessures")))[0];
  if(hors){const x=newsSlide(hors,"Hors terrain");x.sp=SPN.test(hors.titre+" "+hors.resume);sl.push(x)}
  const su=surprise(last);
  if(su)sl.push({c:colOf([su.w,su.l]),k:"Brief",sp:true,tm:[su.w,su.l],h:`<p class="k">Surprise de la nuit</p><h2>${esc(shortT(su.w))} s'impose contre ${esc(shortT(su.l))}</h2><p class="rs">${esc(shortT(su.w))} avait un bilan de ${su.ww}-${su.wl}, ${esc(shortT(su.l))} de ${su.lw}-${su.ll}.</p><p class="ai">Calculé sur les résultats du calendrier : écart de bilan d'au moins 25 points, 10 matchs joués minimum.</p>`});
  return sl.slice(0,5)}
function surprise(last){if(!CAL||!last)return null;const W={},P={};
  Object.keys(CAL.jours).filter(d=>d<last).forEach(d=>CAL.jours[d].forEach(x=>{if(x.sExt==null||x.sDom==null)return;const w=x.sExt>x.sDom?x.ext:x.dom;W[w]=(W[w]||0)+1;P[x.ext]=(P[x.ext]||0)+1;P[x.dom]=(P[x.dom]||0)+1}));
  let b=null;(CAL.jours[last]||[]).forEach(x=>{if(x.sExt==null||x.sDom==null)return;const w=x.sExt>x.sDom?x.ext:x.dom,l=w==x.ext?x.dom:x.ext;if((P[w]||0)<10||(P[l]||0)<10)return;const g=(W[l]||0)/P[l]-(W[w]||0)/P[w];if(g>=.25&&(!b||g>b.g))b={w,l,g,ww:W[w]||0,wl:P[w]-(W[w]||0),lw:W[l]||0,ll:P[l]-(W[l]||0)}});return b}
