/* Pick & Scroll · Onglet Équipe et navigation */
/* ---- P4 · onglet Équipe : l'équipe choisie est mémorisée dans le navigateur ---- */
let teamPick=false,teamAll=false;
function teamPicker(){return `<div class="tpk"><section class="pick" aria-labelledby="tpH"><h3 id="tpH">Quelle équipe ?</h3><p>Le bouton Équipe (dans Stats) s'ouvrira ensuite directement sur elle : ses infos, ses vidéos, ses matchs, sa story. Tu peux en changer à tout moment ; ton choix reste dans ton navigateur.</p><div class="g">${TEAMS.map(t=>{const c=COL[t]||["#333","#666"];return `<button type="button" class="tm" data-tpick="${esc(t)}" aria-pressed="${t==curTeam}" style="--t1:${c[0]};--t2:${c[1]}"><i aria-hidden="true">${esc(AB[t])}</i>${esc(shortT(t))}</button>`}).join("")}</div></section></div>`}
function teamBar(t,h){const A=items.filter(o=>(o.equipes||[]).includes(t)&&!isGrand(o)&&o.fiche).length,N=items.filter(o=>(o.equipes||[]).includes(t)).length,V=vids.filter(v=>String(v.match||"").includes(t)).length;return `${h.includes("<h2>")?"":`<h2 class="tname">${esc(t)}</h2>`}<div class="tjump" role="navigation" aria-label="Aller à"><button type="button" data-tjump="Les dernières infos">Infos <b>${N}</b></button>${V?`<button type="button" data-tjump="Vidéos">Vidéos <b>${V}</b></button>`:""}<button type="button" data-tjump="Prochains matchs">Matchs</button></div><div class="tbar">${A?`<button type="button" class="stbtn" data-tstory="${esc(t)}"><i aria-hidden="true">▶</i>La story ${esc(shortT(t))}</button>`:""}<button type="button" data-tchange>Changer d'équipe</button></div>`}
function teamVids(t){const V=vids.map((v,i)=>[v,i]).filter(([v])=>String(v.match||"").includes(t));if(!V.length)return"";
  return `<h3 class="tsec">Vidéos · ${V.length}</h3>`+(V.length?`<div class="tvids">${V.map(([v,i])=>`<div class="vc"><button class="vplay" type="button" data-vp="${i}" aria-label="Lire la vidéo : ${vt(v)}" ${vth(v)}></button><p>${vt(v)}</p><small>${esc(v.chaine||"YouTube")} · <a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener">ouvrir sur YouTube</a></small></div>`).join("")}</div>`:`<p class="empty" style="padding:8px 0;text-align:left">Pas de résumé vidéo pour l'instant : il arrive après son prochain match.</p>`)}
function teamNextTV(t){if(CAL)return"";const today=new Date().toISOString().slice(0,10),D=J.diffuseurs||{};
  const K=Object.keys(D).filter(k=>k.split("|")[1]==t&&k.split("|")[0]>=today).sort().slice(0,3);if(!K.length)return"";
  return `<h3 class="tsec">Prochains matchs à la télé</h3><div class="tnext">${K.map(k=>{const d=k.split("|")[0];return `<p><b>${esc(new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}).replace(J1,"1er "))}</b> · à domicile · ${esc(D[k])}</p>`}).join("")}</div>`}
function gameSlide(m,sc){const c=colOf([m.ext,m.dom]),a=artFor(m),we=+m.sExt>+m.sDom,vi=videoFor(m,(sc||{}).date);
  return{c,k:"La nuit",rk:cleMatch(sc.date,m.dom),h:`<p class="k">${esc(m.note||"Saison régulière")} · ${esc(nightLabel(sc.date))}</p><div class="score"><div class="${we?"":"l"}"><span>${esc(shortT(m.ext))}</span><b>${esc(m.sExt)}</b></div><div class="${we?"l":""}"><span>${esc(shortT(m.dom))}</span><b>${esc(m.sDom)}</b></div></div>${m.top?`<p class="rs">Meilleur marqueur : <b>${esc(m.top)}</b></p>`:""}<div class="act">${vi>=0?`<button type="button" data-stvid="${vi}">▶ Le résumé</button>`:""}${a?`<button type="button" class="${vi>=0?"g":""}" data-stread="${esc(a.id)}">Lire la fiche</button>`:""}<button type="button" class="g" data-stteam="${esc(m.dom)}">${esc(shortT(m.dom))}</button></div><p class="ai">Scores : ${esc(sc.source||"")}.${vi>=0?` Vidéo : ${esc(vids[vi].chaine||"")}, lue depuis YouTube.`:""}</p>`}}
function teamStory(t){const sc=J.scores||{},g=(sc.matchs||[]).find(m=>m&&(m.dom==t||m.ext==t)&&m.sExt!=null&&m.sDom!=null);
  const A=items.filter(o=>(o.equipes||[]).includes(t)&&(o.fiche||isGrand(o))).sort(byDate).slice(0,8);
  const c=COL[t]||["#333","#666"],sl=[];if(g)sl.push(gameSlide(g,sc));A.forEach(o=>sl.push(newsSlide(o,shortT(t))));
  return{id:"eq-"+t,t:shortT(t),ic:{s:`--t1:${c[0]};--t2:${c[1]}`,d:0,ab:AB[t]},sl}}
document.addEventListener("click",e=>{
  const ta=e.target.closest("[data-tall]");if(ta){const y=scrollY,top=ta.getBoundingClientRect().top;teamAll=!teamAll;teamPage();if(!teamAll){const H=[...document.querySelectorAll("#tC .tsec")].find(x=>x.textContent.startsWith("Résultats de la saison"));if(H)H.scrollIntoView({block:"start"})}else scrollTo(0,y);const b=document.querySelector("[data-tall]");b&&b.focus({preventScroll:true});return}
  const p=e.target.closest("[data-tpick]");if(p){curTeam=p.dataset.tpick;teamPick=false;teamAll=false;teamPage();scrollTo(0,0);return}
  const j=e.target.closest("[data-tjump]");if(j){const H=[...document.querySelectorAll("#tC .tsec")].find(x=>x.textContent.startsWith(j.dataset.tjump));if(H){H.style.scrollMarginTop="70px";H.scrollIntoView({behavior:"smooth"});H.tabIndex=-1;H.focus({preventScroll:true})}return}
  if(e.target.closest("[data-tchange]")){teamPick=true;teamPage();scrollTo(0,0);return}
  const s=e.target.closest("[data-tstory]");if(s){const S=teamStory(s.dataset.tstory);if(S.sl.length){ST=[S];stOpen(0)}return}
  const v=e.target.closest("[data-stvid]");if(v&&!$("sv").hidden){e.stopPropagation();const i=+v.dataset.stvid;stClose(1);go("home");setTimeout(()=>play(i),50);return}},true);

/* navigation */
const VIEWS={home:"vHome",videos:"vVideos",list:"vList",stats:"vStats",search:"vSearch",team:"vTeam",player:"vPlayer",radar:"vRadar",mon:"vMon",daily:"vDaily"};
function go(v,c){if(v=="radar"&&view!="radar"&&window.cuPing)cuPing("radar-vu");if(v!="home"&&!qGo&&$("q").value){$("q").value="";$("q").dispatchEvent(new Event("input"))}
  if(v=="stats"){stVoulu=nsOn()?"k":"";if(!nsOn())try{const t=localStorage.getItem("nba:cltab");stTab=t=="l"||t=="k"?t:"c"}catch(e){}}view=v;if(v=="list"&&c)cat=c;if($("lRetire")&&(v!="list"||cat!="tout"))$("lRetire").remove();if(v=="team"&&c){if(c!=curTeam)teamAll=false;curTeam=c;teamPick=false}
  Object.values(VIEWS).forEach(id=>$(id).hidden=true);$(VIEWS[v]).hidden=false;
  document.querySelectorAll(".tab").forEach(t=>{if(t.dataset.go==v||(v=="team"&&t.dataset.go=="stats"))t.setAttribute("aria-current","page");else t.removeAttribute("aria-current")});
  if(v=="list")list();if(v=="videos")vlist();if(v=="stats")stats();if(v=="search")search();if(v=="team")teamPage();if(v=="player")playerPage();if(v=="radar")radarPage();if(v=="mon")monPage();if(v=="daily"){dailyPage()}scrollTo(0,0);dlSet()}
function fermerTout(){let f=false;if(!$("rd").hidden){hideRd();f=true}
  if(!$("fmd").hidden){$("fmd").hidden=true;f=true}const r=$("rrOv");if(r&&!r.hidden){r.hidden=true;f=true}
  if(window.cuFermer&&cuFermer())f=true;if(f){document.body.style.overflow="";try{history.replaceState(null,"")}catch(x){}dlSet()}}
document.addEventListener("click",e=>{
  if(e.target.closest("a"))return;
  const fmb=e.target.closest("[data-fm]");if(fmb){openFm(fmb.dataset.fm);return}
  const tm=e.target.closest("[data-team]");if(tm){fermerTout();go("team",tm.dataset.team);return}
  const jb=e.target.closest("[data-jback]");if(jb){if(history.state&&history.state.pl)history.back();else go(prevView);return}
  const ds=e.target.closest("[data-dossier]");if(ds){fermerTout();try{history.replaceState(null,"")}catch(x){}go("radar");if(window.radarDossier)radarDossier(ds.dataset.dossier);return}
  const pl=e.target.closest("[data-player]");if(pl){fermerTout();if(view!="player"){prevView=view;try{history.pushState({pl:1},"")}catch(x){}}curPlayer=canon(pl.dataset.player);FJ={onglet:"actu",cat:"",n:curPlayer};go("player");return}
  const t=e.target.closest("[data-go]");if(t){go(t.dataset.go);return}
  const c=e.target.closest("[data-cat]");if(c){go("list",c.dataset.cat);return}
  const ch=e.target.closest("[data-c]");if(ch){cat=ch.dataset.c;list();return}
  const vp=e.target.closest("[data-vp]");if(vp){playInline(vp);return}
  const rf=e.target.closest("[data-rpf]");if(rf){RPF=rf.dataset.rpf;replayPage();return}
  const rs=e.target.closest("[data-rps]");if(rs){rs.hidden=true;const sp=rs.nextElementSibling;if(sp)sp.hidden=false;return}
  const re=e.target.closest("[data-rpe]");if(re){const f=document.createElement("iframe");f.referrerPolicy="strict-origin-when-cross-origin";const og=location.origin&&location.origin!="null"?"&origin="+encodeURIComponent(location.origin):"";f.src="https://www.youtube-nocookie.com/embed/"+re.dataset.rpe+"?autoplay=1&rel=0&playsinline=1&enablejsapi=1"+og;f.title=re.dataset.t||"Vidéo";f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.className="rpe";const c=re.closest(".rpr");re.replaceWith(f);return}
  const rv=e.target.closest("[data-rpv]");if(rv){const t=document.querySelector(`#vlist [data-vp="${rv.dataset.rpv}"]`);if(t){t.scrollIntoView({block:"center",behavior:"smooth"});playInline(t)}return}
  const v=e.target.closest("[data-v]");if(v){play(+v.dataset.v);return}
  const o=e.target.closest("[data-o]");if(o){openRd(o.dataset.o)}});
addEventListener("popstate",e=>{if(view=="player"&&!/^#\/joueur\//.test(location.hash)&&!(e.state&&(e.state.pl||e.state.rd)))go(prevView)});
$("q").addEventListener("input",()=>{if(view!="home"&&$("q").value){qGo=true;go("home");qGo=false}search()});
$("logoHome").addEventListener("click",()=>{$("q").value="";$("team").value="";$("q").dispatchEvent(new Event("input"));go("home")});
$("q").addEventListener("keydown",e=>{const f=document.querySelector("#sTeam .sg");if(e.key=="ArrowDown"&&f){e.preventDefault();f.focus()}else if(e.key=="Enter"&&f){e.preventDefault();f.click()}});
document.addEventListener("keydown",e=>{const s=e.target&&e.target.closest&&e.target.closest(".sg");if(!s)return;const L=[...s.parentElement.querySelectorAll(".sg")],i=L.indexOf(s);
  if(e.key=="ArrowDown"){e.preventDefault();(L[i+1]||L[i]).focus()}else if(e.key=="ArrowUp"){e.preventDefault();i?L[i-1].focus():(s.closest("#monSug")?$("monIn"):$("q")).focus()}else if(e.key=="Escape"){(s.closest("#monSug")?$("monIn"):$("q")).focus()}});$("team").addEventListener("change",search);
$("team").innerHTML+=TEAMS.map(t=>`<option>${esc(t)}</option>`).join("");
