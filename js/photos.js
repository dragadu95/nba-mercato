/* Pick & Scroll · Photos, couleurs des équipes, écussons */
/* photos (charte, section 2) */
const hsh=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
const phW=u=>window.innerWidth<700?String(u).replace(/\/1280px-/,"/960px-"):u;
const phSet=(u,z=1)=>/\/1280px-/.test(u)?` srcset="${[500,960,1280].map(w=>esc(vign(u,w))+" "+w+"w").join(", ")}" sizes="(max-width:700px) ${Math.round(92*z)}vw, ${Math.round(640*z)}px"`:"";
/* cadrage sur le visage (une et grands formats) : photos/choisis.json, clé « cadrages » */
let CADRES={};
const cadre=p=>{const c=p&&CADRES[p.lien];if(!c||![c.x,c.y,c.z,c.r].every(v=>typeof v=="number"&&isFinite(v))||c.z<1||c.r<=0)return"";
  const w=1/c.z,h=w*9/16/c.r,b=(v,m)=>Math.min(Math.max(v,0),Math.max(1-m,0)),x=b(c.x-w/2,w),y=b(c.y-h*.35,h);if(h>1)return"";
  return ` class="cad" style="--cw:${(100/w).toFixed(2)}%;--cl:${(-100*x/w).toFixed(2)}%;--ct:${(-100*y/h).toFixed(2)}%"`};
const phImg=p=>`<img class="bg" src="${esc(vign(p.url,500))}" alt="" aria-hidden="true" loading="lazy" onerror="this.remove()"><img${cadre(p)} src="${esc(phW(p.url))}"${phSet(p.url,cadre(p)?CADRES[p.lien].z:1)} data-full="${esc(p.url)}" alt="${esc(p.alt||"")}" loading="lazy" decoding="async" onerror="if(this.dataset.full&&this.currentSrc!=this.dataset.full){this.removeAttribute('srcset');this.src=this.dataset.full;this.dataset.full='';return}var b=this.closest('[data-ph]');if(b)b.querySelectorAll('.ph,.cr,.credit').forEach(function(x){x.remove()})">`;
/* couleurs d'équipes (données factuelles, aucun logo) : [principale, secondaire] */
const COL={"Atlanta Hawks":["#c8102e","#fdb927"],"Boston Celtics":["#007a33","#ba9653"],"Brooklyn Nets":["#111111","#777d84"],"Charlotte Hornets":["#1d1160","#00788c"],"Chicago Bulls":["#ce1141","#111111"],"Cleveland Cavaliers":["#860038","#fdbb30"],"Dallas Mavericks":["#00538c","#b8c4ca"],"Denver Nuggets":["#0e2240","#fec524"],"Detroit Pistons":["#c8102e","#1d42ba"],"Golden State Warriors":["#1d428a","#ffc72c"],"Houston Rockets":["#ce1141","#c4ced4"],"Indiana Pacers":["#002d62","#fdbb30"],"LA Clippers":["#c8102e","#1d428a"],"Los Angeles Lakers":["#552583","#fdb927"],"Memphis Grizzlies":["#5d76a9","#12173f"],"Miami Heat":["#98002e","#f9a01b"],"Milwaukee Bucks":["#00471b","#eee1c6"],"Minnesota Timberwolves":["#0c2340","#78be20"],"New Orleans Pelicans":["#0c2340","#c8102e"],"New York Knicks":["#006bb6","#f58426"],"Oklahoma City Thunder":["#007ac1","#ef3b24"],"Orlando Magic":["#0077c0","#c4ced4"],"Philadelphia 76ers":["#006bb6","#ed174c"],"Phoenix Suns":["#1d1160","#e56020"],"Portland Trail Blazers":["#e03a3e","#111111"],"Sacramento Kings":["#5a2d81","#63727a"],"San Antonio Spurs":["#111111","#c4ced4"],"Toronto Raptors":["#ce1141","#111111"],"Utah Jazz":["#002b5c","#f9a01b"],"Washington Wizards":["#002b5c","#e31837"]};
/* écusson maison d'une équipe (SVG dessiné pour le site : bouclier, bande aux couleurs du club, sigle) */
function ecu(t,size){const c=COL[t];if(!c)return"";const z=size||28,a=c[0],b=c[1],ab=AB[t]||String(t).slice(0,3).toUpperCase();
  const m=/^#?([0-9a-f]{6})$/i.exec(a);const L=m?(()=>{const v=parseInt(m[1],16);return(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255})():0;const fg=L>.6?"#111":"#fff";const id="e"+hsh(t+z);
  return `<svg class="ecu" width="${z}" height="${Math.round(z*1.12)}" viewBox="0 0 40 45" role="img" aria-label="Écusson ${esc(shortT(t))}"><defs><clipPath id="${id}"><path d="M20 1.5 37.5 6.5V22c0 11-7.6 18.4-17.5 21.5C10.1 40.4 2.5 33 2.5 22V6.5Z"/></clipPath></defs><g clip-path="url(#${id})"><rect width="40" height="45" fill="${a}"/><path d="M-2 31 42 19V27L-2 39Z" fill="${b}"/></g><path d="M20 1.5 37.5 6.5V22c0 11-7.6 18.4-17.5 21.5C10.1 40.4 2.5 33 2.5 22V6.5Z" fill="none" stroke="${b}" stroke-width="2.2"/><text x="20" y="${ab.length>3?21:22}" text-anchor="middle" font-size="${ab.length>3?10:13}" fill="${fg}">${esc(ab)}</text></svg>`}
function teamVis(T,cls,label,seed,name){T=(T||[]).filter(t=>COL[t]).slice(0,2);if(!T.length)return"";const vr=T.length>1?"":" v"+(seed?hsh(seed)%3:0);const big=vr==" v2"&&name?String(name).split(" ").pop():(AB[T[0]]||"");
  const a=COL[T[0]],b=T[1]?COL[T[1]]:null;
  const st=b?`--t1:${a[0]};--t2:${b[0]}`:`--t1:${a[0]};--s1:${a[1]}`;
  return `<span class="${cls} tv${b?" duo":vr}" style="${st}" role="img" aria-label="${esc((label?label+" · ":"")+T.map(shortT).join(" contre "))}"><span class="ab" aria-hidden="true">${esc(big)}</span>${b?`<span class="ab2" aria-hidden="true">${esc(AB[T[1]]||"")}</span><span class="vs" aria-hidden="true">vs</span>`:""}${label?`<span class="lb" aria-hidden="true">${esc(label)}</span>`:""}</span>`}
/* visuel d'un article : photo libre de l'article, sinon couleurs des équipes, sinon photo générique (grands formats) */
/* choix d'une photo par article : parmi les photos libres des joueurs cités, les récentes d'abord et la moins déjà utilisée */
let PHC={k:"",m:new Map()};
/* année d'une photo (date, sinon année écrite dans le titre du fichier) ; les photos universitaires passent en dernier */
const phAn=x=>{if(!x)return 0;const m=/20[12]\d/.exec(String(x.date||""))||/(?:^|\D)(20[12]\d)(?=\D|\d{4}\D|$)/.exec(String(x.titre||""));return m?+(m[1]||m[0]):0};
const phFac=x=>/villanova|ucla|duke|kentucky|kansas|gonzaga|arkansas|alabama|michigan|arizona|baylor|auburn|tennessee|uconn|connecticut|north carolina|wildcats|bruins|ncaa|college|university|nike hoop|mcdonald/i.test(x&&x.titre||"")||/neon tommy/i.test(x&&x.auteur||"");
const phRang=x=>phFac(x)?0:phAn(x)||1;
/* les plus récentes d'abord ; à défaut, les autres */
/* Les seuls joueurs qui peuvent illustrer un article : ceux que le titre nomme ; si le titre ne nomme personne,
   le premier joueur de l'article. Jamais de repli sur un autre : sans photo du sujet, on montre les couleurs du club. */
function sujets(o){const J=(o&&o.joueurs)||[],n=t=>" "+String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()+" ",T=n(o&&o.titre);
  const sansSuf=j=>n(j).replace(/ (jr|sr|ii|iii|iv) $/," ");
  const pos=j=>{const c=sansSuf(j),i=T.indexOf(c);if(i>=0)return i;
    const d=c.trim().split(" ").pop(),k=T.indexOf(" "+d+" ");return J.some(x=>x!==j&&sansSuf(x).endsWith(" "+d+" "))?-1:k};
  /* « Sans Brunson… » : Brunson n'est pas le sujet. « Peterson absent… » : il l'est, sauf si un autre joueur est nommé */
  const ecarte=i=>/ (sans|ni|prive de|privee de|prives de)$/.test(T.slice(0,i)),absent=i=>/^ (?:[a-z]+ ){0,3}?(toujours absente? |absente? |forfait )/.test(T.slice(i));
  const N=J.map(j=>[pos(j),j]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]),V=N.filter(x=>!ecarte(x[0])),P=V.filter(x=>!absent(x[0]));
  const L=(P.length?P:V).map(x=>x[1]);
  if(L.length)return L.includes(J[0])?[J[0],...L.filter(x=>x!==J[0])]:L;   /* le choix de la rédaction prime s’il est nommé */
  const ex=new Set(N.map(x=>x[1]));return J.filter(x=>!ex.has(x)).slice(0,1)}
function phPool(o){for(const j of sujets(o)){const L=photosOf(j);if(!L.length)continue;
    const max=Math.max(...L.map(phRang)),R=L.filter(x=>phRang(x)>=Math.max(max-1,Math.min(max,1))),q=portraitOf(j),A=R.filter(x=>!q||x.lien!=q.lien);
    return(A.length?A:R).sort((a,b)=>phRang(b)-phRang(a))}
  return[]}
function libreOf(o){const k=items.length+"|"+Object.keys(PT).length;
  if(PHC.k!==k){const m=new Map(),n=new Map();
    for(const a of [...items].sort((x,y)=>String(y.date||"").localeCompare(String(x.date||""))||String(x.id).localeCompare(String(y.id)))){
      let best=null;for(const x of phPool(a))if(!best||(n.get(x.lien)||0)<(n.get(best.lien)||0))best=x;
      if(best){n.set(best.lien,(n.get(best.lien)||0)+1);m.set(a.id,best)}}
    PHC={k,m}}
  return o&&(PHC.m.get(o.id)||phPool(o)[0])||null}
/* Safe Zone : la photo d'un joueur peut trahir le match, on la remplace par les couleurs des équipes */
const szImg=o=>!!o&&szProt(o.date)&&!RV.has(o.id)&&(o.genre=="recap"||szSens(o));
function media(o,cls,label){if(szImg(o))return{h:teamVis((o.equipes||[]).slice(0,2),cls,label,o.id),p:null};const p=o&&o.photo;if(p&&okUrl(p.url))return{h:`<span class="${cls}">${phImg(p)}</span>`,p};
  const pt=libreOf(o);if(pt)return{h:`<span class="${cls}">${phImg(pt)}</span>`,p:pt};
  const sl=(isGrand(o)||o.une)&&(o.equipes||[]).map(t=>SAL[t]).find(x=>x&&okUrl(x.url)&&x.credit);if(sl)return{h:`<span class="${cls}">${phImg(sl)}</span>`,p:sl};
  const T=(o&&o.equipes||[]).filter(t=>COL[t]);if(T.length)return{h:teamVis(T.length>1&&!/match/.test((o.categories||[]).join(" "))?T.slice(0,1):T,cls,label,o.id,sujets(o)[0]),p:null};
  if(o&&isGrand(o)&&bank.length){const b=bank[hsh(o.id)%bank.length];return{h:`<span class="${cls}">${phImg(b)}</span>`,p:b}}
  return{h:"",p:null}}
/* portraits (photothèque, licence libre vérifiée) */
const initials=n=>String(n||"").split(/\s+/).filter(w=>!/^(jr|sr|ii|iii|iv)\.?$/i.test(w)).map(w=>w[0]).slice(0,2).join("").toUpperCase();
let CHOIX={};
const portraitOf=n=>{const f=PT[n];if(f&&f.portrait&&okUrl(f.portrait.url)&&!phPartagees().has(f.portrait.lien))return f.portrait;
  /* sinon : photo de la photothèque choisie à la main (photos/choisis.json), cadrée sur le visage */
  const c=CHOIX[n],p=c&&photosOf(n).find(x=>x.lien==c.lien);return p?Object.assign({},p,{cadre:c}):null};
/* miniature Wikimedia à la largeur utile ; l'original reste en secours */
function vign(u,w){u=String(u);if(/\/\d+px-/.test(u))return u.replace(/\/\d+px-/,"/"+w+"px-");
  const m=/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/([^\/?]+\.(?:jpe?g|png))(\?.*)?$/i.exec(u);
  return m?`https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${m[3]}/${w}px-${m[3]}`:u}
function avatar(n,team,size){const p=portraitOf(n),c=COL[team]||null;
  return `<span class="av" style="--s:${size||36}px${c?`;--t1:${c[0]}`:""}"${p?` title="${esc(p.credit)}"`:""} aria-hidden="true">${esc(initials(n))}${p?`<img src="${esc(vign(p.url,p.cadre?960:120))}" data-full="${esc(p.url)}" alt="" loading="lazy" decoding="async"${p.cadre?` style="transform:scale(${+p.cadre.zoom}) translate(${50-p.cadre.x}%,${50-p.cadre.y}%)"`:""} onerror="if(this.dataset.full){this.src=this.dataset.full;this.dataset.full=''}else this.remove()">`:""}</span>`}
const byLast=n=>{const k=Object.keys(PT).find(x=>x.split(" ").filter(w=>!/^(jr|sr|ii|iii|iv)\.?$/i.test(w)).pop()==n);return k||""};
const credit=(p,link)=>p&&p.credit?(link&&okUrl(p.lien)?`<a href="${esc(okUrl(p.lien))}" target="_blank" rel="noopener">${esc(p.credit)}</a>`:esc(p.credit)):"";

/* stat clé d'un grand format (1re ligne de l'encadré) */
const keyStat=g=>{for(const l of ((g.papier&&g.papier.encadre||{}).lignes||[]).slice(0,3)){const m=/^([+\-−]?\d[\d,.]*(?:[-–]\d+|(?:er|re|ème|e)\b)?)\s*(?::\s*)?(.*)$/.exec(l||"");if(m&&m[1].length<=6&&!/^(er\s)?(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\b/i.test(m[2])){const u=/^(M\$|Md\$|%|pts?|points?)\s*:?\s*(.*)$/i.exec(m[2]);return u?{n:m[1]+(u[1]=="%"?"":" ")+u[1],t:u[2].replace(/^./,c=>c.toUpperCase())}:{n:m[1],t:m[2]}}}return null};

/* vignettes et fiches joueurs : uniquement les photos de la photothèque, créditées */
const sized=(u,w)=>vign(u,w);
const jImg=(p,w,alt)=>`<img src="${esc(sized(p.url,w))}" data-full="${esc(p.url)}" alt="${esc(alt||p.alt||"")}" loading="lazy" onerror="if(this.dataset.full&&this.src!=this.dataset.full){this.src=this.dataset.full;this.dataset.full=''}else{this.closest('.vg,figure').remove()}">`;
/* une photo où figure un autre joueur ne représente personne : on ne sait pas qui est à l'image */
let PHM={k:null,s:new Set()};
const phMots=n=>String(n||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(w=>!/^(jr|sr|ii|iii|iv)$/.test(w));
/* même personne : « Cam » et « Cameron Johnson », « Yang Hansen » et « Hansen Yang » ; pas Ausar et Amen Thompson */
const phMeme=(a,b)=>{const x=phMots(a),y=phMots(b);return[...x].sort().join(" ")===[...y].sort().join(" ")||x[x.length-1]===y[y.length-1]&&(x[0].startsWith(y[0])||y[0].startsWith(x[0]))};
function phPartagees(){if(PHM.k===PT)return PHM.s;const par=new Map(),s=new Set(),noms=Object.keys(PT).map(n=>[n," "+phMots(n).join(" ")+" "]);
  for(const n of Object.keys(PT)){const f=PT[n];if(!f)continue;for(const x of[f.portrait,f.aucune?null:f,...(f.autres||[])]){if(!x||!x.lien)continue;
    const q=par.get(x.lien);if(q&&!phMeme(q,n))s.add(x.lien);else par.set(x.lien,n);
    const t=" "+phMots(String(x.titre||"").replace(/^File:|\.(jpe?g|png)$/gi,"")).join(" ")+" ";if(noms.some(([m,c])=>t.includes(c)&&!phMeme(m,n)))s.add(x.lien)}}
  PHM={k:PT,s};return s}
function photosOf(n){const f=PT[n];if(!f)return[];const L=[f.portrait,f.aucune?null:f,...(Array.isArray(f.autres)?f.autres:[])],seen=new Set();
  return L.filter(x=>{if(!x||!okUrl(x.url)||!x.credit||phPartagees().has(x.lien))return false;const k=String(x.titre||x.lien).replace(/_/g," ").replace(/\s*\((cropped[^)]*|\d)\)/gi,"").toLowerCase();return!seen.has(k)&&seen.add(k)})}
/* petite vignette : le portrait (visage bien visible) s'il est au moins aussi récent que la photo en match */
function thumb(o){if(szImg(o))return"";let p=libreOf(o);const q=p&&portraitOf(p.joueur||sujets(o)[0]);if(q&&q.credit&&phRang(q)>=phRang(p))p=q;const n=p&&(p.joueur||sujets(o)[0]);if(!p)return"";
  return `<span class="vg" title="${esc(p.credit)}">${jImg(p,250,n)}<small>${esc([p.auteur,p.licence].filter(Boolean).join(" · ").slice(0,60))}</small></span>`}
const hasPlayer=n=>photosOf(n).length>0||items.some(o=>(o.joueurs||[]).includes(n));
let EFF={};
const colOf=T=>{T=(T||[]).filter(t=>COL[t]);return T.length>1?{s:`--t1:${COL[T[0]][0]};--t2:${COL[T[1]][0]}`,d:1,ab:AB[T[0]]}:T.length?{s:`--t1:${COL[T[0]][0]};--t2:${COL[T[0]][1]}`,d:0,ab:AB[T[0]]}:{s:"",d:0,ab:""}};
