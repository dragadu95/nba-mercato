/* Pick & Scroll · Brief audio et écoute des stories */
/* ---- Brief audio du matin : fichier MP3 généré chaque jour (voix libre Piper), sans score ---- */
let AUM=null,AUE=null;
const mmss=t=>{t=Math.max(0,Math.round(t||0));return Math.floor(t/60)+":"+String(t%60).padStart(2,"0")};
async function loadAUM(){const pd=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"});
  try{const r=await fetch("audio/brief.json?t="+Date.now(),{cache:"no-store"});if(r.ok){const m=await r.json();if(m&&m.date==pd)AUM={date:m.date,coupure:m.coupure||0,duree:m.duree||Math.max(20,(m.mots||60)/2.8)}}}catch(e){}
  aubRefresh()}
function aubRefresh(){try{if($("sv").hidden)$("stw").innerHTML=rail()}catch(e){}}
function aubSeek(r){if(!AUM)return;if(!AUE)aubToggle();const go=()=>{AUE.currentTime=r?AUM.coupure:0;if(AUE.paused)AUE.play().catch(()=>{})};if(AUE.readyState>0)go();else AUE.addEventListener("loadedmetadata",go,{once:true})}
function aubToggle(){if(!AUM)return;
  if(!AUE){AUE=new Audio("audio/brief.mp3?d="+AUM.date);AUE.preload="auto";["play","pause","ended","loadedmetadata"].forEach(ev=>AUE.addEventListener(ev,aubRefresh));AUE.addEventListener("timeupdate",()=>{if(AUE.paused)return;const s=document.querySelector(".aubt small"),f=document.querySelector(".aubf");if(s)s.textContent=mmss(AUE.currentTime)+" / "+mmss(AUE.duration);if(f&&AUE.duration)f.style.width=(AUE.currentTime/AUE.duration*100).toFixed(1)+"%"});AUE.addEventListener("error",()=>{AUM=null;AUE=null;aubRefresh()})}
  if(AUE.paused){if(AUE.ended)AUE.currentTime=0;AUE.play().catch(()=>{})}else AUE.pause()}
/* ---- Écoute : lecture à voix haute des stories avec la synthèse vocale du téléphone (gratuit, rien n'est envoyé) ---- */
let AU=false,AUV=null;
const auOK=()=>"speechSynthesis" in window&&typeof SpeechSynthesisUtterance=="function";
function auVoice(){if(AUV)return AUV;const V=speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang));
  const sc=v=>{const n=(v.name+" "+(v.voiceURI||"")).toLowerCase();let x=0;if(/fr[-_]fr/i.test(v.lang))x+=4;else if(/fr[-_](ca|be|ch)/i.test(v.lang))x+=1;
    if(/premium|enhanced|améliorée|amelioree|neural|natural|online|wavenet|studio/.test(n))x+=12;if(/google/.test(n))x+=5;if(/compact|eloquence|espeak|novelty|grandma|grandpa|rocko|shelley|flo |sandy|reed/.test(n))x-=10;if(v.localService)x+=1;return x};
  AUV=V.sort((a,b)=>sc(b)-sc(a))[0]||null;return AUV}
if(auOK()){try{speechSynthesis.onvoiceschanged=()=>{AUV=null}}catch(e){}}
function auText(s,sl,hide){const d=document.createElement("div");
  if(hide){return (slI==0?(s.t||"")+". ":"")+(sl.tm?shortT(sl.tm[0])+" contre "+shortT(sl.tm[1])+". Résultat masqué.":"Résultat masqué.")}
  d.innerHTML=sl.h;d.querySelectorAll("button,a,small,.act,.wm,svg,img").forEach(x=>x.remove());
  return (s.t&&slI==0?s.t+". ":"")+[...d.querySelectorAll("p,h1,h2,h3,li")].filter(x=>!x.classList.contains("cr")&&!x.closest(".who")).map(x=>x.textContent.trim()).filter(t=>t&&!/^(rédigé par|source\s*:|photo\s*:|crédit|indice calculé|le score n'est pas affiché)/i.test(t)).join(". ").replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu,"").replace(/\s·\s/g,", ").replace(/\s+/g," ").replace(/\.\s*\./g,".")}
function auStop(){try{speechSynthesis.cancel()}catch(e){}}
function auSay(txt){auStop();if(!txt)return stNext();const v=auVoice(),P=(txt.match(/[^.!?:;]+[.!?:;]?/g)||[txt]).map(x=>x.trim()).filter(x=>x.length>1);let fin=false;const nx=()=>{if(fin)return;fin=true;if(AU&&!$("sv").hidden&&!stPaused)setTimeout(stNext,450)};
  P.forEach((t,i)=>{const u=new SpeechSynthesisUtterance(t);u.lang=v?v.lang:"fr-FR";if(v)u.voice=v;u.rate=.96;u.pitch=1;if(i==P.length-1)u.onend=nx;u.onerror=e=>{if(e&&(e.error=="canceled"||e.error=="interrupted"))return;AU=false;auBtn();nx()};speechSynthesis.speak(u)})}
function auBtn(){const b=$("stAu");if(b){b.setAttribute("aria-pressed",AU);b.textContent=AU?"🔊":"🔈";b.setAttribute("aria-label",AU?"Arrêter la lecture à voix haute":"Écouter à voix haute")}}
function stShow(){const s=ST[stI],sl=s&&s.sl[slI];if(!sl)return stClose();const v=$("sv"),hideS=nsOn()&&sl.sp&&!REVS.has(stI+":"+slI)&&!(sl.rk&&RV.has(sl.rk)),bodyS=hideS?`<p class="k">${esc(s.t)}</p>${sl.tm?`<h2>${esc(shortT(sl.tm[0]))} – ${esc(shortT(sl.tm[1]))}</h2><p class="rs">Résultat masqué. Tu peux l'afficher ou passer au suivant.</p>`:`<h2>Résultat masqué</h2><p class="rs">Cet écran révèle un score. Tu peux l'afficher ou passer au suivant.</p>`}<div class="act"><button type="button" data-strev>Afficher</button></div>`:sl.h;
  try{SEENS.add(dkey((J.scores||{}).date||"")+s.id);localStorage.setItem("nba:stseen",JSON.stringify([...SEENS]))}catch(e){}
  v.innerHTML=`<div class="fr${sl.c.d?" duo":""}" style="${sl.c.s}"><span class="wm" aria-hidden="true">${esc(sl.c.ab||"")}</span><div class="bars" aria-hidden="true">${s.sl.map((x,i)=>`<i class="${i<slI?"done":""}"><b${i==slI?' id="stbar"':""}></b></i>`).join("")}</div><div class="top"><p>${esc(s.t)}<small>${slI+1}/${s.sl.length}</small></p>${auOK()?`<button type="button" class="pz" id="stAu" aria-pressed="${AU}" aria-label="${AU?"Arrêter la lecture à voix haute":"Écouter à voix haute"}">${AU?"🔊":"🔈"}</button>`:""}<button type="button" class="pz" id="stPz" aria-label="${stPaused?"Reprendre":"Pause"}">${stPaused?"▶":"❚❚"}</button><button type="button" class="x" id="stX" aria-label="Fermer les stories">✕</button></div><button type="button" class="tapl" id="stP" aria-label="Écran précédent"></button><button type="button" class="tapr" id="stN" aria-label="Écran suivant"></button><div class="ct" aria-live="polite">${bodyS}</div></div><button type="button" class="nav pv" id="stP2" aria-label="Précédent">‹</button><button type="button" class="nav nx" id="stN2" aria-label="Suivant">›</button>`;
  if(AU&&auOK()){clearTimeout(stT);const b=$("stbar");if(b){b.style.transition="none";b.style.width="100%"}auSay(auText(s,sl,hideS))}else stTimer(DUR)}
function stTimer(ms){clearTimeout(stT);const b=$("stbar");if(!b)return;
  if(RM||stPaused){b.style.transition="none";b.style.width=RM&&!stPaused?"100%":(100*(1-ms/DUR))+"%";if(RM)return;return}
  b.style.transition="none";b.style.width=(100*(1-ms/DUR))+"%";b.offsetWidth;b.style.transition=`width ${ms}ms linear`;b.style.width="100%";stT0=Date.now();stLeft=ms;stT=setTimeout(stNext,ms)}
function stNext(){const s=ST[stI];if(slI<s.sl.length-1)slI++;else if(stI<ST.length-1){stI++;slI=0}else return stClose();stShow()}
function stPrev(){if(slI>0)slI--;else if(stI>0){stI--;slI=ST[stI].sl.length-1}stShow()}
function stOpen(i){stLast=document.activeElement;stI=i;slI=0;stPaused=false;$("sv").hidden=false;document.body.style.overflow="hidden";stShow();$("stX").focus();try{history.pushState({st:1},"")}catch(e){}}
function stClose(stay){clearTimeout(stT);AU=false;auStop();if($("sv").hidden)return;$("sv").hidden=true;$("sv").innerHTML="";document.body.style.overflow="";home();if(history.state&&history.state.st)try{stay?history.replaceState(null,""):history.back()}catch(e){}if(!stay&&stLast&&stLast.focus)try{stLast.focus()}catch(e){}}
addEventListener("popstate",()=>{if(!$("sv").hidden){clearTimeout(stT);AU=false;auStop();$("sv").hidden=true;$("sv").innerHTML="";document.body.style.overflow="";home()}});
function stPause(){stPaused=!stPaused;if(stPaused){clearTimeout(stT);stLeft=Math.max(0,stLeft-(Date.now()-stT0));const b=$("stbar");if(b){const w=getComputedStyle(b).width;b.style.transition="none";b.style.width=w}}else stTimer(stLeft||DUR);const p=$("stPz");if(p){p.textContent=stPaused?"▶":"❚❚";p.setAttribute("aria-label",stPaused?"Reprendre":"Pause")}}
document.addEventListener("click",e=>{const ab=e.target.closest&&e.target.closest("[data-aub]");if(ab){aubToggle();return}const as=e.target.closest&&e.target.closest("[data-aubs]");if(as){aubSeek(as.dataset.aubs=="1");return}const v=$("sv");
  const o=e.target.closest("[data-st]");if(o){e.stopPropagation();stOpen(+o.dataset.st);return}
  if(v.hidden||!v.contains(e.target))return;
  if(e.target.closest("a"))return;
  const rv=e.target.closest("[data-strev]");if(rv){e.stopPropagation();REVS.add(stI+":"+slI);const k=ST[stI].sl[slI].rk;if(k){RV.add(k);rerender();renderGames()}stShow();return}const r=e.target.closest("[data-stread]");if(r){const id=r.dataset.stread;e.stopPropagation();stClose(1);openRd(id);return}
  const tm=e.target.closest("[data-stteam]");if(tm){const t=tm.dataset.stteam;e.stopPropagation();stClose(1);go("team",t);return}
  if(e.target.closest("[data-aub]")){}const id=(e.target.closest("button")||{}).id;if(id=="stX")stClose();else if(id=="stN"||id=="stN2")stNext();else if(id=="stP"||id=="stP2")stPrev();else if(id=="stPz"){if(AU){AU=false;auStop();auBtn();stTimer(DUR)}else stPause()}else if(id=="stAu"){e.stopPropagation();AU=!AU;if(AU){stPaused=false;stShow()}else{auStop();auBtn();stTimer(DUR)}}},true);
document.addEventListener("keydown",e=>{if((e.key=="Enter"||e.key==" ")&&e.target.matches&&e.target.matches(".game.cl")){e.preventDefault();openFm(e.target.dataset.fm);return}if($("sv").hidden)return;if(e.key=="Escape")stClose();else if(e.key=="ArrowRight")stNext();else if(e.key=="ArrowLeft")stPrev();else if(e.key==" "&&!e.target.closest("button")){e.preventDefault();stPause()}});
