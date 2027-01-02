// Relais « scores en direct » de NBA Mercato (Cloudflare Worker, offre gratuite). Aucune IA.
// Il garde la clé BALLDONTLIE secrète et interroge la source au plus une fois toutes les 30 s,
// quel que soit le nombre de lecteurs. Secret à créer : BALLDONTLIE_KEY.
const SITES = ["https://dragadu95.github.io", "https://pickandscroll.fr", "https://www.pickandscroll.fr"];
const DUREE = 30; // secondes
// empreinte du code, écrite par scripts/versions.py : « /match?version » dit quelle version tourne réellement
const VERSION = "89b8e4e1";
const NOMS = { "Los Angeles Clippers": "LA Clippers", "LA Lakers": "Los Angeles Lakers" };
let memoire = { quand: 0, corps: null };
let memMatchs = { quand: 0, liste: null }; // réponse brute de la source, partagée entre le score et les feuilles
const memFeuilles = new Map(); // id du match -> { quand, corps }

const DELAI = 8000; // au-delà, la source est considérée en panne : on sert la dernière donnée connue
let pause = 0; // après un refus 429, plus aucun appel avant cette heure

const lire = (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(DELAI) });

async function source(env, chemin, params) {
  if (Date.now() < pause) throw new Error("source en pause (quota)");
  const r = await lire("https://api.balldontlie.io/v1/" + chemin + "?" + new URLSearchParams(params), {
    headers: { Authorization: env.BALLDONTLIE_KEY },
  });
  if (r.status === 429) {
    const s = Number(r.headers.get("retry-after"));
    pause = Date.now() + Math.min(300, s > 0 ? s : 60) * 1000;
  }
  if (!r.ok) throw new Error("source " + r.status);
  const j = await r.json();
  if (!j || !Array.isArray(j.data)) throw new Error("réponse illisible");
  return j;
}

let enCours = null; // demandes simultanées : un seul appel à la source, partagé

async function matchsBruts(env) {
  if (memMatchs.liste && Date.now() - memMatchs.quand < DUREE * 1000) return memMatchs.liste;
  enCours = enCours || source(env, "games", [["dates[]", jourET(-1)], ["dates[]", jourET(0)], ["per_page", "100"]])
    .then((r) => { memMatchs = { quand: Date.now(), liste: r.data }; return r.data; })
    .finally(() => { enCours = null; });
  return enCours;
}

const CHAMPS = { pts: "pts", trb: "reb", ast: "ast", stl: "stl", blk: "blk", tov: "turnover", pf: "pf", fg: "fgm", fga: "fga",
  fg3: "fg3m", fg3a: "fg3a", ft: "ftm", fta: "fta", plus_minus: "plus_minus" };

/* un joueur n'est listé que s'il a du temps de jeu ; une valeur absente de la source reste absente */
function feuille(g, lignes) {
  const nom = (t) => NOMS[t && t.full_name] || (t && t.full_name) || "";
  /* la source met 0 dans les quarts-temps pas encore joués : on ne les transmet pas */
  const periodes = (c) => [1, 2, 3, 4].map((i) => (i <= g.period ? g[c + "_q" + i] : null)).concat([1, 2, 3].map((i) => g[c + "_ot" + i]).filter((n, i) => n != null && i + 5 <= g.period));
  const equipe = (t) => ({
    equipe: nom(t),
    joueurs: lignes.filter((s) => s.team && s.team.id === t.id && s.player && !/^0*(:00)?$/.test(String(s.min || ""))).map((s) => {
      const j = { joueur: (s.player.first_name + " " + s.player.last_name).trim(), mp: String(s.min) };
      for (const [k, v] of Object.entries(CHAMPS)) if (s[v] != null) j[k] = +s[v];
      return j;
    }),
  });
  return { ...convertir(g), quarts: { ext: periodes("visitor"), dom: periodes("home") }, equipes: [equipe(g.visitor_team), equipe(g.home_team)] };
}

/* feuille en direct : seulement pour un match de la liste courante, une seule lecture de la source par tranche de 30 s */
async function direct(env, date, dom) {
  const nom = (t) => NOMS[t && t.full_name] || (t && t.full_name) || "";
  const g = (await matchsBruts(env)).find((x) => String(x.date).slice(0, 10) === date && nom(x.home_team) === dom);
  if (!g || !convertir(g)) return null;
  const c = memFeuilles.get(g.id);
  if (c && Date.now() - c.quand < (convertir(g).fini && c.fini ? 300 : DUREE) * 1000) return c.attente;
  const place = { quand: Date.now(), corps: c ? c.corps : null, fini: c ? c.fini : false };
  memFeuilles.set(g.id, place);
  // tous ceux qui arrivent pendant la récupération attendent son résultat (ou son échec), sans nouvel appel
  place.attente = lireFeuille(env, g, place);
  if (memFeuilles.size > 40) memFeuilles.delete(memFeuilles.keys().next().value);
  return place.attente;
}

async function lireFeuille(env, g, place) {
  try {
    let lignes = [], curseur = null;
    for (let i = 0; i < 3; i++) {
      const r = await source(env, "stats", [["game_ids[]", g.id], ["per_page", "100"]].concat(curseur ? [["cursor", curseur]] : []));
      lignes = lignes.concat(r.data);
      curseur = r.meta && r.meta.next_cursor;
      if (!curseur) break;
    }
    place.corps = JSON.stringify({ maj: new Date().toISOString(), ...feuille(g, lignes) });
    place.fini = convertir(g).fini;
  } catch (e) {
    console.log(String(e));
    if (!place.corps) throw e;
  }
  return place.corps;
}

// Résumés vidéo : flux publics des deux seules chaînes autorisées par la charte (mêmes que scripts/videos.py), sans clé.
const CHAINES = { "Prime Video Sport France": "UCAbK-X3uoh2v9ytK4K0J3_Q", "NBA Extra - beIN SPORTS France": "UCcMGbm0EYWh1SZZ8MsM75tw" };
const EQUIPES = { "Atlanta Hawks": "hawks", "Boston Celtics": "celtics", "Brooklyn Nets": "nets", "Charlotte Hornets": "hornets",
  "Chicago Bulls": "bulls", "Cleveland Cavaliers": "cavaliers|cavs", "Dallas Mavericks": "mavericks|mavs", "Denver Nuggets": "nuggets",
  "Detroit Pistons": "pistons", "Golden State Warriors": "warriors", "Houston Rockets": "rockets", "Indiana Pacers": "pacers",
  "LA Clippers": "clippers", "Los Angeles Lakers": "lakers", "Memphis Grizzlies": "grizzlies", "Miami Heat": "heat",
  "Milwaukee Bucks": "bucks", "Minnesota Timberwolves": "timberwolves|wolves", "New Orleans Pelicans": "pelicans",
  "New York Knicks": "knicks", "Oklahoma City Thunder": "thunder", "Orlando Magic": "magic", "Philadelphia 76ers": "76ers|sixers",
  "Phoenix Suns": "suns", "Portland Trail Blazers": "blazers|trail blazers", "Sacramento Kings": "kings",
  "San Antonio Spurs": "spurs", "Toronto Raptors": "raptors", "Utah Jazz": "jazz", "Washington Wizards": "wizards" };
let memVideos = { quand: 0, liste: [] };
let videosEnCours = null;
const controle = new Map(); // youtubeId -> lecture possible dans la page (oEmbed)

const texte = (s) => String(s || "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();

function videos() {
  if (videosEnCours) return videosEnCours;
  if (Date.now() - memVideos.quand < 300 * 1000) return Promise.resolve(memVideos.liste);
  memVideos.quand = Date.now();
  videosEnCours = lireVideos().finally(() => { videosEnCours = null; });
  return videosEnCours;
}

async function lireVideos() {
  const limite = Date.now() - 3 * 864e5, liste = [];
  for (const [chaine, id] of Object.entries(CHAINES)) {
    try {
      const r = await lire("https://www.youtube.com/feeds/videos.xml?channel_id=" + id);
      if (!r.ok) throw new Error("flux " + r.status);
      for (const e of (await r.text()).split("<entry>").slice(1)) {
        const vid = (/<yt:videoId>([\w-]{11})<\/yt:videoId>/.exec(e) || [])[1];
        const titre = texte((/<title>([^<]*)<\/title>/.exec(e) || [])[1]);
        const publie = (/<published>([^<]+)<\/published>/.exec(e) || [])[1] || "";
        if (!vid || !(Date.parse(publie) > limite) || !/(résumé|\s@\s|\bvs\b)/i.test(titre)) continue;
        const equipes = Object.keys(EQUIPES).filter((n) => new RegExp("\\b(" + EQUIPES[n] + ")\\b", "i").test(titre));
        if (equipes.length) liste.push({ youtubeId: vid, titre, chaine, publie, equipes, lecture: true });
      }
    } catch (e) { console.log(chaine + " : " + e); }
  }
  liste.sort((a, b) => b.publie.localeCompare(a.publie));
  let appels = 0;
  for (const v of liste) {
    if (controle.has(v.youtubeId) || appels >= 20) continue;
    appels++;
    try {
      const r = await lire("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + v.youtubeId));
      if (r.ok) controle.set(v.youtubeId, (await r.json()).author_name === v.chaine);
      else if ([401, 403, 404].includes(r.status)) controle.set(v.youtubeId, false);
    } catch (e) { console.log(String(e)); }
  }
  const ok = liste.filter((v) => controle.get(v.youtubeId) === true);
  if (ok.length || !memVideos.liste.length) memVideos.liste = ok; // en cas de panne : dernière liste connue
  return memVideos.liste;
}


const jourET = (decalage) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(Date.now() + decalage * 864e5));

function convertir(g) {
  const nom = (t) => NOMS[t && t.full_name] || (t && t.full_name) || "";
  const fini = g.status_state === "final" || String(g.status).toLowerCase() === "final";
  const direct = !fini && (g.status_state === "in_progress" || g.period > 0);
  if (!fini && !direct) return null; // match pas commencé
  // score par quart-temps (fourni par l'offre gratuite), seulement pour un match fini et complet
  const quarts = (c) => [1, 2, 3, 4].map((i) => g[c + "_q" + i]).concat([1, 2, 3].map((i) => g[c + "_ot" + i]).filter((n) => n != null));
  const qExt = quarts("visitor"), qDom = quarts("home");
  const q = fini && qExt.concat(qDom).every((n) => Number.isFinite(n)) ? { ext: qExt, dom: qDom } : undefined;
  return {
    q, date: String(g.date).slice(0, 10), ext: nom(g.visitor_team), dom: nom(g.home_team),
    sExt: g.visitor_team_score, sDom: g.home_team_score, fini,
    periode: g.period || 0, temps: String(g.time || "").trim(), statut: String(g.status || ""),
  };
}

function reponse(corps, statut = 200, origine = "") {
  return new Response(corps, {
    status: statut,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": (SITES.includes(origine) ? origine : SITES[0]),
      "cache-control": statut === 200 ? `public, max-age=${DUREE}` : "no-store",
      "x-content-type-options": "nosniff",
      vary: "origin",
    },
  });
}

let scoresEnCours = null;
async function scores(env) {
  try {
    const matchs = (await matchsBruts(env)).map(convertir).filter(Boolean);
    memoire.corps = JSON.stringify({ maj: new Date().toISOString(), matchs, videos: await videos() });
  } catch (e) {
    console.log(String(e));
  }
  return memoire.corps; // en cas de panne : derniers scores connus, datés par « maj »
}

/* ---- Alertes (Web Push) ----
   Dormantes tant que le stockage KV « ABOS » n’est pas lié. Chacun choisit : la nuit est prête, nouveaux articles,
   ses équipes et joueurs, fin de ses matchs. Gardés : l’adresse d’envoi et ses clés, les choix, et les équipes et
   joueurs suivis seulement si un choix en a besoin. Aucune alerte ne contient de score. */
const POUSSE = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const PAR_PASSAGE = 25; // limites de l’offre gratuite (appels sortants, temps de calcul) : le passage suivant reprend la suite
const RONDES = 3, ECART = 3 * 36e5; // articles : au plus 3 envois par jour, espacés d’au moins 3 heures
const octets = (t) => new TextEncoder().encode(t);
const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deb64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const colle = (...L) => { const r = new Uint8Array(L.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of L) { r.set(x, i); i += x.length; } return r; };
const EC = { name: "ECDH", namedCurve: "P-256" };

/* la paire de clés est créée au premier besoin et gardée dans le stockage : aucun secret à fabriquer à la main */
async function cles(env) {
  let c = await env.ABOS.get("vapid", "json");
  if (!c) {
    // une paire neuve rendrait muets tous les abonnements existants : on ne la recrée jamais par-dessus eux
    if ((await env.ABOS.list({ prefix: "a:", limit: 1 })).keys.length) throw new Error("clé d'envoi introuvable alors que des abonnements existent");
    const p = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    c = { privee: await crypto.subtle.exportKey("jwk", p.privateKey), publique: b64(await crypto.subtle.exportKey("raw", p.publicKey)) };
    await env.ABOS.put("vapid", JSON.stringify(c));
  }
  return c;
}

const empreinte = async (texte) => "a:" + b64(await crypto.subtle.digest("SHA-256", octets(texte)));
const noms = (L, n) => (Array.isArray(L) ? L.filter((x) => typeof x === "string" && x && x.length <= 60).slice(0, n) : []);

function fiche(d) {
  const e = String(d.endpoint || ""), p = String((d.keys || {}).p256dh || ""), a = String((d.keys || {}).auth || "");
  if (e.length > 600 || !POUSSE.test(e) || !/^[\w-]{87}$/.test(p) || !/^[\w-]{22}$/.test(a)) return null;
  const c = d.choix || {}, t = { nuit: c.nuit === true, articles: c.articles === true, moi: c.moi === true, fin: c.fin === true };
  return { e, p, a, t, eq: t.moi ? noms(d.equipes, 30) : [], j: t.moi ? noms(d.joueurs, 40) : [], m: t.fin ? noms(d.matchs, 30) : [] };
}

/* contre les abus : adresse d'un vrai service d'envoi, clés valides, cadence par visiteur, plafonds par jour et au total.
   Modifier ou supprimer un abonnement demande sa clé secrète « auth », que seul le navigateur abonné connaît. */
const GARDE = 180 * 86400; // secondes : un abonnement jamais revu pendant six mois s'efface tout seul
const NEUFS_PAR_JOUR = 50, ABONNES_MAX = 1000, CADENCE = 20, FENETRE = 10 * 60e3;
const passages = new Map(); // adresse IP -> instants ; en mémoire de l'instance seulement, jamais enregistrée
function tropVite(ip) {
  if (!ip) return false;
  const t = Date.now(), L = (passages.get(ip) || []).filter((x) => t - x < FENETRE);
  L.push(t);
  passages.set(ip, L.slice(-CADENCE - 1));
  if (passages.size > 2000) passages.delete(passages.keys().next().value);
  return L.length > CADENCE;
}

async function abonnement(requete, env, chemin, origine) {
  if (!SITES.includes(origine)) return reponse('{"erreur":"origine refusée"}', 403, origine);
  if (tropVite(requete.headers.get("cf-connecting-ip"))) return reponse('{"erreur":"trop de demandes"}', 429, origine);
  let d = {};
  try { const t = await requete.text(); if (t.length < 6000) d = JSON.parse(t) || {}; } catch {}
  const adresse = String(d.endpoint || "");
  if (adresse.length > 600 || !POUSSE.test(adresse)) return reponse('{"erreur":"demande invalide"}', 400, origine);
  const k = await empreinte(adresse), ancien = await env.ABOS.get(k, "json");
  if (ancien && ancien.a !== String((d.keys || {}).auth || "")) return reponse('{"erreur":"modification refusée"}', 403, origine);
  if (chemin === "/push/desabonner") {
    if (ancien) await env.ABOS.delete(k);
    return reponse('{"ok":true}', 200, origine);
  }
  const f = fiche(d);
  if (!f) return reponse('{"erreur":"demande invalide"}', 400, origine);
  if (!ancien) {
    try { await crypto.subtle.importKey("raw", deb64(f.p), EC, false, []); } catch { return reponse('{"erreur":"demande invalide"}', 400, origine); }
    const jour = jourET(0), q = (await env.ABOS.get("quota", "json")) || {}, n = q.jour === jour ? q.n : 0;
    if (n >= NEUFS_PAR_JOUR || !(await env.ABOS.list({ prefix: "a:", limit: ABONNES_MAX })).list_complete)
      return reponse('{"erreur":"inscriptions momentanément fermées"}', 429, origine);
    await env.ABOS.put("quota", JSON.stringify({ jour, n: n + 1 }));
  }
  const { le, ...avant } = ancien || {};
  // rien de neuf : aucune écriture, sauf une fois par mois pour repousser l'effacement automatique
  if (JSON.stringify(avant) !== JSON.stringify(f) || !(Date.now() - le < 30 * 864e5))
    await env.ABOS.put(k, JSON.stringify({ ...f, le: Date.now() }), { expirationTtl: GARDE });
  return reponse('{"ok":true}', 200, origine);
}

/* suivi des envois, sans aucune adresse : date, genre, nombres. Lu par « /push/etat » et par le contrôle du site. */
async function noter(env, envoi, n) {
  if (!n.ok && !n.refus && !n.retires) return;
  try {
    const L = (await env.ABOS.get("suivi", "json")) || [];
    let x = L.find((e) => e.id === envoi.id);
    if (!x) L.push((x = { id: envoi.id, le: new Date(Date.now()).toISOString(), genre: envoi.genre, ok: 0, refus: 0, retires: 0 }));
    x.ok += n.ok; x.refus += n.refus; x.retires += n.retires;
    await env.ABOS.put("suivi", JSON.stringify(L.slice(-30)));
  } catch (e) { console.log("suivi : " + e); }
}

async function signature(c, cible) {
  const corps = b64(octets(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." +
    b64(octets(JSON.stringify({ aud: cible, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITES[1] })));
  const cle = await crypto.subtle.importKey("jwk", c.privee, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return corps + "." + b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cle, octets(corps)));
}

const derive = async (sel, matiere, info, n) => new Uint8Array(await crypto.subtle.deriveBits(
  { name: "HKDF", hash: "SHA-256", salt: sel, info }, await crypto.subtle.importKey("raw", matiere, "HKDF", false, ["deriveBits"]), n * 8));

/* chiffrement du message pour ce seul navigateur (RFC 8291, aes128gcm) : le service d’envoi ne peut pas le lire */
async function chiffre(f, texte) {
  const ua = deb64(f.p), paire = await crypto.subtle.generateKey(EC, true, ["deriveBits"]);
  const as = new Uint8Array(await crypto.subtle.exportKey("raw", paire.publicKey));
  const commun = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", ua, EC, false, []) }, paire.privateKey, 256));
  const ikm = await derive(deb64(f.a), commun, colle(octets("WebPush: info\0"), ua, as), 32);
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const cle = await crypto.subtle.importKey("raw", await derive(sel, ikm, octets("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const clair = colle(octets(texte), new Uint8Array([2]));
  const secret = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: await derive(sel, ikm, octets("Content-Encoding: nonce\0"), 12) }, cle, clair));
  return colle(sel, new Uint8Array([0, 0, 16, 0, as.length]), as, secret);
}

const simple = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* ce que reçoit un abonné pour un envoi donné, ou rien si cela ne le concerne pas */
function message(f, envoi) {
  if (envoi.genre === "nuit") return f.t.nuit ? { titre: "Pick & Scroll", corps: (envoi.complete === false ? "Ta nuit NBA est disponible, encore incomplète." : "Ta nuit NBA est prête.") + " Aucun score ici.", url: "./", tag: "nuit" } : null;
  if (envoi.genre === "fin") {
    if (!f.t.fin) return null;
    const L = envoi.liste.filter(([ext, dom]) => f.m.includes(ext) || f.m.includes(dom));
    if (!L.length) return null;
    return { titre: "Pick & Scroll", corps: (L.length === 1 ? `${L[0][0]} – ${L[0][1]} : le match est terminé.` : `${L.length} de tes matchs sont terminés.`) + " Aucun score ici.", url: "./", tag: "fin" };
  }
  const suivis = f.j.map(simple);
  if (f.t.moi) for (const a of envoi.liste) {
    const qui = a.joueurs.find((n) => suivis.includes(simple(n))) || a.equipes.find((n) => f.eq.includes(n));
    if (qui) return { titre: "Du nouveau sur " + qui, corps: a.titre || "Un article à lire sur Pick & Scroll.", url: "./#/article/" + encodeURIComponent(a.id), tag: "moi" };
  }
  if (!f.t.articles) return null;
  const a = envoi.liste.find((x) => x.titre) || envoi.liste[0];
  return { titre: "Nouveau sur Pick & Scroll", corps: a.titre || "Un nouvel article à lire.", url: "./#/article/" + encodeURIComponent(a.id), tag: "articles" };
}

const heureParis = () => +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date(Date.now()));

const hhmmParis = () => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(Date.now()));

/* y a-t-il quelque chose à annoncer ? Dans l’ordre : la nuit, les matchs terminés, les articles. */
async function nouveaute(env, etat) {
  const h = heureParis(), nuit = jourET(-1), jour = jourET(0);
  let pub = null;
  try { const r = await lire(SITES[1] + "/nuit.json?n=" + Date.now()); if (r.ok) pub = await r.json(); } catch (e) { console.log(String(e)); }
  if (pub && h < 13 && etat.nuit !== nuit) {
    const n = pub.nuit;
    if (n) {
      // même règle que l'accueil : nuit complète, ou à partir de 10 h 30 avec au moins un résultat (et le message le dit)
      if (n.d === nuit && n.resultats > 0 && (n.prete || hhmmParis() >= "10:30")) { etat.nuit = nuit; return { genre: "nuit", complete: !!n.prete }; }
    } else {
      const [total, finis] = (pub.jours || {})[nuit] || [0, 0];
      if (finis && (finis >= total || h >= 10)) { etat.nuit = nuit; return { genre: "nuit" }; }
    }
  }
  try {
    const finis = (await matchsBruts(env)).map(convertir).filter((m) => m && m.fini).map((m) => [m.ext, m.dom, m.date + "|" + m.dom]);
    const vus = etat.finis, neufs = vus ? finis.filter((m) => !vus.includes(m[2])) : [];
    etat.finis = [...new Set([...(vus || []), ...finis.map((m) => m[2])])].slice(-60);
    if (neufs.length) return { genre: "fin", liste: neufs.map(([ext, dom]) => [ext, dom]) };
  } catch (e) { console.log(String(e)); }
  const articles = (pub && Array.isArray(pub.articles) ? pub.articles : []).filter((a) => a && a.id && Array.isArray(a.equipes) && Array.isArray(a.joueurs));
  if (!articles.length) return null;
  if (!etat.vus) { etat.vus = articles.map((a) => a.id); return null; } // premier passage : rien d’ancien n’est annoncé
  const neufs = articles.filter((a) => !etat.vus.includes(a.id));
  const r = etat.ronde && etat.ronde.jour === jour ? etat.ronde : { jour, n: 0, le: 0 };
  if (!neufs.length || r.n >= RONDES || Date.now() - r.le < ECART) return null; // ils attendent le prochain envoi
  etat.vus = [...etat.vus, ...neufs.map((a) => a.id)].slice(-300);
  etat.ronde = { jour, n: r.n + 1, le: Date.now() };
  return { genre: "articles", liste: neufs.slice(0, 10) };
}

/* un passage toutes les 5 minutes, de 7 h à 23 h à Paris */
async function alertes(env) {
  if (!env.ABOS || heureParis() < 7 || heureParis() >= 23) return;
  const avant = (await env.ABOS.get("envoi")) || "{}", etat = JSON.parse(avant);
  const envoi = etat.encours || (await nouveaute(env, etat));
  if (envoi && !envoi.id) envoi.id = Date.now();
  etat.passage = new Date(Date.now()).toISOString().slice(0, 13); // preuve de vie, une écriture par heure au plus
  let page = null;
  if (envoi) {
    page = await env.ABOS.list({ prefix: "a:", limit: PAR_PASSAGE, cursor: envoi.curseur });
    etat.encours = page.list_complete ? undefined : { ...envoi, curseur: page.cursor };
  }
  // noté avant l’envoi : une panne en cours de route ne fait jamais sonner deux fois
  const apres = JSON.stringify(etat);
  if (apres !== avant) await env.ABOS.put("envoi", apres);
  if (!page || !page.keys.length) return;
  const c = await cles(env), jetons = new Map();
  const n = { ok: 0, refus: 0, retires: 0 };
  for (const { name } of page.keys) {
    try {
      const f = await env.ABOS.get(name, "json"), m = f && POUSSE.test(f.e) ? message(f, envoi) : null;
      if (!m) continue;
      const cible = new URL(f.e).origin;
      if (!jetons.has(cible)) jetons.set(cible, await signature(c, cible));
      const r = await lire(f.e, { method: "POST", body: await chiffre(f, JSON.stringify(m)), headers: {
        Authorization: `vapid t=${jetons.get(cible)}, k=${c.publique}`, TTL: "21600", "content-encoding": "aes128gcm", "content-type": "application/octet-stream" } });
      if (r.status === 404 || r.status === 410) { await env.ABOS.delete(name); n.retires++; } // abonnement éteint
      else if (r.ok) n.ok++;
      else { n.refus++; console.log("alerte refusée : " + r.status); }
    } catch (e) { n.refus++; console.log("alerte : " + e); }
  }
  await noter(env, envoi, n);
}

export default {
  async scheduled(evenement, env, ctx) {
    ctx.waitUntil(alertes(env).catch((e) => console.log("alertes : " + e)));
  },
  async fetch(requete, env, ctx) {
    /* si le premier lecteur s'en va, la récupération continue pour ceux qui l'attendent */
    const tenir = (p) => { ctx?.waitUntil?.(p.catch(() => {})); return p; };
    const chemin = new URL(requete.url).pathname;
    if (chemin.startsWith("/push/")) {
      const o = requete.headers.get("origin") || "";
      try {
        if (chemin === "/push/cle" && requete.method === "GET") return reponse(JSON.stringify({ cle: env.ABOS ? (await cles(env)).publique : null }), 200, o);
        if (chemin === "/push/etat" && requete.method === "GET" && env.ABOS) {
          const s = JSON.parse((await env.ABOS.get("envoi")) || "{}"), L = (await env.ABOS.get("suivi", "json")) || [];
          return reponse(JSON.stringify({ passage: s.passage || null, envois: L.map(({ id, ...x }) => x) }), 200, o);
        }
        if (env.ABOS && requete.method === "POST" && (chemin === "/push/abonner" || chemin === "/push/desabonner")) return await abonnement(requete, env, chemin, o);
      } catch (e) {
        console.log(String(e));
        return reponse('{"erreur":"alertes indisponibles"}', 502, o);
      }
      return reponse('{"erreur":"demande invalide"}', 404, o);
    }
    if (requete.method !== "GET") return reponse('{"erreur":"GET seulement"}', 405, requete.headers.get("origin") || "");
    const url = new URL(requete.url), origine = requete.headers.get("origin") || "";
    if (url.pathname === "/match") {
      if (url.searchParams.has("version")) return reponse(JSON.stringify({ version: VERSION }), 200, origine);
      const date = url.searchParams.get("d") || "", dom = url.searchParams.get("dom") || "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Object.hasOwn(EQUIPES, dom)) return reponse('{"erreur":"demande invalide"}', 400, origine);
      try {
        const corps = await tenir(direct(env, date, dom));
        return corps ? reponse(corps, 200, origine) : reponse('{"erreur":"match hors direct"}', 404, origine);
      } catch (e) {
        console.log(String(e));
        return reponse('{"erreur":"source indisponible"}', 502, origine);
      }
    }
    // celui qui lance la récupération l'attend ; les autres reçoivent la donnée précédente, ou attendent s'il n'y en a pas
    let attente = memoire.corps ? null : scoresEnCours;
    if (!scoresEnCours && (!memoire.quand || Date.now() - memoire.quand >= DUREE * 1000)) {
      memoire.quand = Date.now();
      attente = scoresEnCours = tenir(scores(env).finally(() => { scoresEnCours = null; }));
    }
    const corps = attente ? await attente : memoire.corps;
    if (!corps) return reponse('{"erreur":"source indisponible","matchs":[]}', 502, origine);
    return reponse(corps, 200, origine);
  },
};
