/* Pick & Scroll · Résultats de la nuit et liste « À revoir ce matin » */
/* résultats de la nuit */
const trow=(t,sc,w,fin)=>`<div class="row ${fin?(w?"win":"lose"):""}">${COL[t]?ecu(t,32):`<span class="ab">${esc(AB[t]||String(t).slice(0,3).toUpperCase())}</span>`}<button class="tn nm" type="button" data-team="${esc(t)}" aria-label="Page de l'équipe : ${esc(t)}">${esc(shortT(t))}</button>${sc===undefined?"":`<span class="sc">${sc==null?"":sc}</span>`}</div>`;
function videoFor(m,d){d=String(d||m.date||(J.scores||{}).date||"").slice(0,10);if(!d)return-1;
  const paire=v=>{const s=String(v.match||"");return s.includes(m.dom)&&s.includes(m.ext)},jour=v=>String(v.date||v.publie||"").slice(0,10);
  const i=vids.findIndex(v=>paire(v)&&jour(v)==d);if(i>=0)return i;
  const d1=new Date(Date.parse(d)+864e5).toISOString().slice(0,10),rejoue=((CAL&&CAL.jours&&CAL.jours[d1])||[]).some(x=>[x.ext,x.dom].includes(m.dom)&&[x.ext,x.dom].includes(m.ext));
  return rejoue?-1:vids.findIndex(v=>paire(v)&&jour(v)==d1)}
/* ---- À revoir ce matin : matchs de la nuit classés par intérêt, sans le score (stats/interet.json) ---- */
let INT=null,INTKO=false;
const NIV={0:"Match",5:"Incontournable",4:"Excellent match",3:"Bon match",2:"Résumé suffisant",1:"Peut attendre"};
async function revoir(){
  const R=$("rvRow");
  try{if(!INT){const r=await fetch("stats/interet.json",{cache:"no-cache"});if(!r.ok)throw 0;INT=await r.json();try{if($("sv").hidden)$("stw").innerHTML=rail()}catch(e){}}INTKO=false}catch(e){INTKO=true;R.hidden=true;document.body.classList.add("norev");return}
  intProv();
  /* notes de la nuit affichée seulement ; sinon on garde les pastilles de résultats d'avant */
  const L=((INT&&INT.nuits)||{})[J.scores&&J.scores.date]||[];
  if(!L.length){R.hidden=true;document.body.classList.add("norev");return}
  const suivi=x=>repereSuivi([x.ext,x.dom],MON.players.filter(n=>[x.ext,x.dom].includes(teamOfPlayer(n)))),rang=x=>{const s=suivi(x);return s.includes("joueur")?2:s?1:0};
  R.innerHTML=[...neutre(L)].sort((a,b)=>rang(b)-rang(a)).map(x=>{x=voile(x);const n=x.niveau,f="🔥".repeat(n),g="🔥".repeat(5-n),fk=feuilleKey(x.k.split("|")[0],{dom:x.dom,ext:x.ext});
    return `<article class="rc${n>=4?" top":""}${RV.has(x.k)?" on":""}" data-rk="${esc(x.k)}"><p class="rh"><span>${suivi(x)||esc(NIV[n])}</span><span class="fl" role="img" aria-label="${n} sur 5"><b>${f}</b><i>${g}</i></span></p><p class="vs">${ecu(x.ext,26)}${esc(shortT(x.ext))}<em>contre</em>${ecu(x.dom,26)}${esc(shortT(x.dom))}</p>${x.accroche?`<p class="ac">${esc(x.accroche)}</p>`:""}<div class="ft"><p class="tg">${x.tags.map(t=>`<span class="t${esc(t[1])}">${esc(t[0])}</span>`).join("")}</p><button class="bt sbtn" type="button" data-rv="${esc(x.k)}">Voir le score</button></div><p class="rv">${esc(x.sExt)} – ${esc(x.sDom)}${fk?`<button class="bt" type="button" data-fm="${esc(fk)}">Feuille de match →</button>`:""}</p></article>`}).join("")+`<article class="rc cls"><button type="button" data-go="stats">Classement<br>&amp; leaders →</button></article>`;
  R.hidden=false;document.body.classList.remove("norev");
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-rv]");if(b){const c=b.closest(".rc");c.classList.add("on");RV.add(c.dataset.rk)}});
(function(){const b=$("nsp");let on=true;try{on=localStorage.getItem("nba:nospoil")!="0"}catch(e){}
  const ap=()=>{document.body.classList.toggle("nospoil",on);b.textContent=on?"🛡 Safe Zone activée":"Safe Zone désactivée";b.setAttribute("aria-pressed",!on);const f=$("szPill");f.innerHTML=on?"<span>🛡 <i>Scores masqués</i></span><b>Afficher</b>":"<span>Scores visibles</span><b>Masquer</b>";f.setAttribute("aria-pressed",on)};ap();$("szPill").addEventListener("click",()=>b.click());/* il n'apparaît que lorsqu'on remonte la page : il ne recouvre plus la lecture */
  let y0=scrollY;addEventListener("scroll",()=>{const y=scrollY,d=y-y0;if(Math.abs(d)<6&&y>300)return;y0=y;$("szPill").classList.toggle("off",y<=300||d>0||["mon","radar","search"].includes(view))},{passive:true});
  b.addEventListener("click",()=>{on=!on;RV.clear();ap();try{localStorage.setItem("nba:nospoil",on?"1":"0")}catch(e){}rerender();szSuite()})})();
let SZO=false;
document.addEventListener("click",e=>{const b=e.target.closest("[data-szl]");if(!b)return;SZL=+b.dataset.szl;try{localStorage.setItem("nba:szl",SZL)}catch(x){}RV.clear();rerender();revoir();szSuite()});
document.addEventListener("click",e=>{if(e.target.closest("#szG")){SZO=!SZO;szCfg()}});
function szCfg(){document.body.classList.toggle("immersion",imm());document.querySelectorAll("[data-szl]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.szl==SZL));if(nsOn())$("nsp").textContent=imm()?"🛡 Immersion totale":"🛡 Safe Zone activée";const box=$("szCfg");if(!box)return;const g=$("szG");g.hidden=!nsOn();g.setAttribute("aria-expanded",SZO);box.hidden=!nsOn()||!SZO;if(!nsOn())return;
  const sel=$("szP"),perso=SZP>2;if(document.activeElement!==$("szN")){sel.value=perso?"n":String(SZP);$("szN").value=perso?SZP:3}$("szNl").hidden=!perso;
  if(!CAL){$("szML").innerHTML="<p>Calendrier en cours de chargement.</p>";return}
  const ref=dkey((J.scores||{}).date||""),N=Object.keys(CAL.jours).filter(d=>d<=ref&&szDans(d)&&CAL.jours[d].some(x=>x.sExt!=null)).sort().reverse();
  $("szML").innerHTML=N.length?N.slice(0,3).map(d=>`<p><b>${esc(nightLabel(d))}</b><br>${CAL.jours[d].map(x=>esc(shortT(x.ext)+" – "+shortT(x.dom))).join(" · ")}</p>`).join("")+(N.length>3?`<p>Et ${N.length-3} soirées plus anciennes.</p>`:""):"<p>Aucun match joué dans la période.</p>"}
function szRegler(n){SZP=n;try{localStorage.setItem("nba:szp",String(n))}catch(e){}RV.clear();PHC={k:"",m:new Map()};rerender();renderGames();szSuite();szCfg()}
document.addEventListener("change",e=>{if(e.target.id=="szP")szRegler(e.target.value=="n"?3:+e.target.value);else if(e.target.id=="szN"){const n=Math.round(+e.target.value);szRegler(Math.max(3,Math.min(12,n||3)))}});
function szSuite(){try{szCfg();if(view=="stats")stats();if(view=="daily")dailyPage();if(window.radarRefresh)radarRefresh();if(!$("rd").hidden&&openId)openRd(openId);if(!$("fmd").hidden&&fmKey)openFm(fmKey)}catch(e){}}
/* bandeau au-dessus de « La nuit » quand les résultats affichés ne sont pas ceux de la nuit dernière */
function bandeauNuit(){const b=$("nmatch"),e=etatNuit();b.hidden=!e;if(!e){b.innerHTML="";return}
  const n=nightLabel(String((J.scores||{}).date||"")).replace("Nuit du","du"),suite=e=="vide"?prochainMatch():"";
  const t={vide:"Pas de match la nuit dernière",encours:"Matchs en cours cette nuit",attente:"Résultats en cours de mise à jour"}[e];
  b.innerHTML=`<b>${t}</b><span>${suite?esc(suite)+". ":""}${n?"Dernière nuit affichée : "+esc(n)+".":""}</span>`}
function renderGames(){
  sur(bandeauNuit);
  try{soir()}catch(e){console.error(e)}
  try{watchApercu()}catch(e){console.error(e)}
  /* tant que le calendrier n'est pas arrivé, la liste de secours de data.json peut être partielle : on n'affiche
     ni nombre ni match provisoire. Si le calendrier est en panne (CALKO), le secours est montré comme avant. */
  if(!CAL&&!CALKO){$("games").innerHTML=`<p class="nogame nattend" role="status">Chargement des matchs de la nuit…</p>`;return}
  const s=J.scores||{};games=Array.isArray(s.matchs)?s.matchs.filter(x=>x&&x.dom&&x.ext):[];
  const num=v=>v!==""&&v!=null&&Number.isFinite(+v)?+v:null;
  $("nH").innerHTML=games.length?`La nuit`:`Les <span>résultats</span>`;
  let h=games.map(m=>{const a=num(m.sExt),b=num(m.sDom),fin=a!=null&&b!=null,vi=videoFor(m,s.date);
    const fk=feuilleKey(s.date,m);const rk=s.date+"|"+m.dom,open=RV.has(rk);return `<article class="game${fk?" cl":""}${open?" rev":""}" data-k="${esc(rk)}"${fk?` data-fm="${esc(fk)}" role="button" tabindex="0" aria-label="Box score : ${esc(shortT(m.ext))} – ${esc(shortT(m.dom))}"`:""}>${vi>=0?`<span class="vb" aria-hidden="true">▶</span>`:""}<p class="st"><span>${esc(m.note||"Saison régulière")}</span><span>${fin?"Terminé":esc(m.att||"")}</span></p>${trow(m.ext,a,fin&&a>b,fin)}${trow(m.dom,b,fin&&b>a,fin)}${m.top?`<p class="tp">${(()=>{const n=byLast(String(m.top).split(/[\s,]/)[0]);return n&&portraitOf(n)?avatar(n,"",28):""})()}<span>${esc(m.top)}</span></p>`:""}${vi>=0?`<button class="pl" type="button" data-v="${vi}"><i>▶</i>Voir le résumé</button><p class="fr">${esc(vids[vi].chaine||"")}</p>`:""}${feuilleKey(s.date,m)?`<button class="fm" type="button" data-fm="${esc(feuilleKey(s.date,m))}">Feuille de match →</button>`:""}${fin&&!open&&nsOn()?`<button type="button" class="szrow" data-sz="${esc(rk)}">Voir le score</button>`:""}</article>`}).join("");
  const so=J.soir||{},S=Array.isArray(so.matchs)?so.matchs.filter(x=>x&&x.dom&&x.ext):[];
  const pending=(!so.date||(s.date&&so.date<s.date))?[]:S.filter(x=>!games.some(g=>g.dom==x.dom&&g.ext==x.ext&&s.date&&so.date&&s.date>=so.date));
  h+=pending.map(m=>`<article class="game soon" data-k="${esc(so.date+"|"+m.dom)}"><p class="st"><span>${esc(m.note||"Saison régulière")}</span><span>À venir</span></p><p class="hr">${esc(m.heure?"Cette nuit · "+heureFr(m.heure):"Cette nuit")}</p>${trow(m.ext,null,false,false)}${trow(m.dom,null,false,false)}<p class="fr">${esc(m.diffuseur?m.diffuseur+" · ":"")}heure de Paris · ${esc(shortT(m.dom))} à domicile</p></article>`).join("");
  $("nH").innerHTML=games.length?`La nuit`:pending.length?`Cette nuit <span>en NBA</span>`:`Les <span>résultats</span>`;
  if(J.classement)h+=`<article class="game stats"><p class="st" style="justify-content:center">${esc(s.date?nightLabel(s.date):"")}</p><p class="b">Classement<br>&amp; leaders</p><button type="button" data-go="stats">Voir les stats</button></article>`;
  $("games").innerHTML=(CALKO&&!games.length?`<p class="nogame" role="status">Scores momentanément indisponibles.</p>`:"")+h||`<p class="nogame">Pas de match cette nuit.</p>`;
  dedoublonner();
}
