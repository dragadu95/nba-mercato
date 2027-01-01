/* Pick & Scroll · Centre de match */
/* Ce qui complète la feuille, d'où qu'on l'ouvre : match gardé, progression, intérêt, scénario et évolution du score.
   Tout vient des données déjà chargées ; une information absente n'est pas remplacée. */
const MG=(()=>{const CLE="nba:matchs";
  const lire=()=>{try{const L=JSON.parse(localStorage.getItem(CLE));return Array.isArray(L)?L.filter(x=>x&&/^\d{4}-\d\d-\d\d\|./.test(x.k)):[]}catch(e){return[]}};
  let L=lire();
  addEventListener("storage",e=>{if(e.key==CLE)L=lire()});
  return{liste:()=>L.slice(),a:k=>L.some(x=>x.k==k),
    basculer(k,ext,dom){L=this.a(k)?L.filter(x=>x.k!=k):[{k,ext,dom,t:Date.now()}].concat(L).slice(0,40);try{localStorage.setItem(CLE,JSON.stringify(L))}catch(e){}return this.a(k)}}})();
const mgEquipes=k=>{const [d,dom]=k.split("|"),x=((CAL&&CAL.jours||{})[d]||[]).find(y=>y&&y.dom==dom)||FEU[k]||directDe(k);return x?{ext:x.ext,dom:x.dom}:null};
const mgBouton=(k,on)=>`<button type="button" class="cm-g" data-mg="${esc(k)}" aria-pressed="${on}">${on?"✓ Match gardé":"＋ Garder pour plus tard"}</button>`;
/* faits tirés des seuls quarts-temps : on parle donc des pauses, jamais d'un instant précis du match */
function cmScenario(ext,dom,E,D){
  const N=Math.min(E.length,D.length);if(N<2||E.slice(0,N).concat(D.slice(0,N)).some(v=>v==null||!Number.isFinite(+v)))return[];
  const S=[shortT(ext),shortT(dom)],per=i=>i<4?(i+1)+(i?"e":"er")+" quart-temps":"la prolongation";
  let a=0,b=0,av=0,ch=0;const creux=[0,0];let pic={e:0};
  for(let i=0;i<N;i++){a+=+E[i];b+=+D[i];const s=Math.sign(a-b);if(i<N-1){creux[0]=Math.max(creux[0],b-a);creux[1]=Math.max(creux[1],a-b)}
    if(s&&av&&s!=av)ch++;if(s)av=s;const e=Math.abs(+E[i]-+D[i]);if(e>pic.e)pic={e,i,q:+E[i]>+D[i]?0:1,x:Math.max(+E[i],+D[i]),y:Math.min(+E[i],+D[i])}}
  const g=a>b?0:1,F=[];
  if(creux[g]>=8)F.push(`Les ${S[g]} comptaient ${creux[g]} points de retard à une pause avant de s'imposer.`);
  const mi=+E[0]+ +E[1]-(+D[0]+ +D[1]);if(N>=4&&Math.abs(mi)>=12)F.push(`À la mi-temps, les ${S[mi>0?0:1]} menaient de ${Math.abs(mi)} points.`);
  if(ch>=2)F.push(`La tête a changé ${ch} fois d'une pause à l'autre.`);
  if(pic.e>=8)F.push(`Plus gros écart sur une période : ${pic.x}-${pic.y} pour les ${S[pic.q]} au ${per(pic.i)}.`);
  if(N>4)F.push(`Il a fallu ${N==5?"une prolongation":(N-4)+" prolongations"}.`);
  return F}
function cmInteret(k){const [d,dom]=k.split("|"),x=((INT&&INT.nuits||{})[d]||[]).find(y=>y&&y.dom==dom);if(!x||!x.niveau)return"";
  return`<section class="fm-card cm-int"><h3>Intérêt du match</h3><div class="fm-in"><p class="cm-n"><b>${esc(NIV[x.niveau]||"Match")}</b><span role="img" aria-label="${+x.niveau} sur 5">${"🔥".repeat(+x.niveau)}</span></p>${x.accroche?`<p>${esc(x.accroche)}</p>`:""}</div></section>`}
function cmProgres(k){const [d,dom]=k.split("|"),x=((CAL&&CAL.jours||{})[d]||[]).find(y=>y&&y.dom==dom)||FEU[k];if(!x)return"";
  const vi=videoFor({dom:x.dom,ext:x.ext},d),A=items.filter(o=>{const g=matchDe(o,calIdx());return g&&g.d==d&&g.x.dom==dom}),lus=A.filter(o=>PG.etat("a:"+o.id)=="fini").length,
    L=[["Score",PG.connu("sc:"+k,1)],["Feuille",PG.etat("fm:"+k)=="fini"]];
  if(vi>=0)L.push(["Résumé vidéo",vueVideo(vids[vi].youtubeId)]);
  if(A.length)L.push([`Articles ${lus}/${A.length}`,lus==A.length]);
  return`<section class="fm-card cm-pg"><h3>Ta progression</h3><ul>${L.map(([l,ok])=>`<li class="${ok?"ok":""}"><i aria-hidden="true">${ok?"✓":"○"}</i>${esc(l)}<span class="sr"> : ${ok?"vu":"à voir"}</span></li>`).join("")}</ul></section>`}
/* appelé après chaque dessin de la feuille : type = avant, direct, apres ou masque */
function centre(k,type){const c=$("fmC"),E=mgEquipes(k);if(!c||!E)return;
  c.querySelectorAll(".cm-bar,.cm-int,.cm-sc,.cm-pg,.cm-ev").forEach(e=>e.remove());
  const bar=`<div class="cm-bar">${mgBouton(k,MG.a(k))}</div>`,h=c.querySelector(".fh");
  if(h)h.insertAdjacentHTML("afterend",bar);else c.insertAdjacentHTML("beforeend",bar);
  if(type!="apres")return;
  const m=FEU[k],b=c.querySelector(".fmb");if(!m||!b||fmTab!="d")return;
  const Q=m.quarts&&m.quarts.equipes,A=Q?Q[m.ext]||[]:[],B=Q?Q[m.dom]||[]:[],F=cmScenario(m.ext,m.dom,A,B);
  let haut=cmInteret(k);
  if(F.length)haut+=`<section class="fm-card cm-sc"><h3>Le scénario</h3><div class="fm-in"><ul>${F.map(f=>`<li>${esc(f)}</li>`).join("")}</ul><p class="fpn">Établi à partir des scores par quart-temps.</p></div></section>`;
  const premier=b.querySelector(".fm-card");
  if(premier)premier.insertAdjacentHTML("afterend",haut);else b.insertAdjacentHTML("afterbegin",haut);
  if(A.length>1&&B.length>1){const [c0,c1]=lvCouleurs(m),g=lvCourbe({ext:m.ext,dom:m.dom,quarts:{ext:A,dom:B}},c0,c1);
    const sc=b.querySelector(".cm-sc")||premier;if(g&&sc)sc.insertAdjacentHTML("afterend",g.replace("lv-graph","lv-graph cm-ev"))}
  const src=b.querySelector(".fmsrc");(src?src:b.lastElementChild).insertAdjacentHTML(src?"beforebegin":"afterend",cmProgres(k))}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-mg]");if(!b)return;const k=b.dataset.mg,E=mgEquipes(k)||{},on=MG.basculer(k,E.ext,E.dom);
  document.querySelectorAll("[data-mg]").forEach(x=>{if(x.dataset.mg==k){x.setAttribute("aria-pressed",on);x.textContent=on?"✓ Match gardé":"＋ Garder pour plus tard"}});
  if(view=="mon")sur(()=>monKeep())});
