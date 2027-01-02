// Relais « scores en direct » de NBA Mercato (Cloudflare Worker, offre gratuite). Aucune IA.
// Il garde la clé BALLDONTLIE secrète et interroge la source au plus une fois toutes les 30 s,
// quel que soit le nombre de lecteurs. Secret à créer : BALLDONTLIE_KEY.
const SITES = ["https://dragadu95.github.io", "https://pickandscroll.fr", "https://www.pickandscroll.fr"];
const DUREE = 30; // secondes
// empreinte du code, écrite par scripts/versions.py : « /match?version » dit quelle version tourne réellement
const VERSION = "2fc2402d";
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

/* ---- Alertes du matin (Web Push) ----
   Dormant tant que le stockage KV « ABOS » n’est pas lié. On ne garde que l’adresse d’envoi donnée par le navigateur.
   La notification part sans contenu : le texte, sans aucun score, est écrit dans sw.js. */
const POUSSE = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const PAR_PASSAGE = 40; // l’offre gratuite limite un passage à 50 appels sortants
const b64 = (octets) => btoa(String.fromCharCode(...new Uint8Array(octets))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64t = (texte) => b64(new TextEncoder().encode(texte));

/* la paire de clés est créée au premier besoin et gardée dans le stockage : aucun secret à fabriquer à la main */
async function cles(env) {
  let c = await env.ABOS.get("vapid", "json");
  if (!c) {
    const p = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    c = { privee: await crypto.subtle.exportKey("jwk", p.privateKey), publique: b64(await crypto.subtle.exportKey("raw", p.publicKey)) };
    await env.ABOS.put("vapid", JSON.stringify(c));
  }
  return c;
}

const empreinte = async (texte) => "a:" + b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texte)));

async function abonnement(requete, env, chemin, origine) {
  if (!SITES.includes(origine)) return reponse('{"erreur":"origine refusée"}', 403, origine);
  let adresse = "";
  try { const t = await requete.text(); if (t.length < 1000) adresse = String(JSON.parse(t).endpoint || ""); } catch {}
  if (adresse.length > 600 || !POUSSE.test(adresse)) return reponse('{"erreur":"demande invalide"}', 400, origine);
  const k = await empreinte(adresse);
  if (chemin === "/push/desabonner") await env.ABOS.delete(k);
  else if ((await env.ABOS.get(k)) !== adresse) await env.ABOS.put(k, adresse); // déjà connue : aucune écriture
  return reponse('{"ok":true}', 200, origine);
}

async function signature(c, cible) {
  const corps = b64t(JSON.stringify({ typ: "JWT", alg: "ES256" })) + "." +
    b64t(JSON.stringify({ aud: cible, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITES[1] }));
  const cle = await crypto.subtle.importKey("jwk", c.privee, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return corps + "." + b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cle, new TextEncoder().encode(corps)));
}

const heureParis = () => +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date(Date.now()));

/* un passage : au plus 40 envois ; le passage suivant reprend où celui-ci s’est arrêté. Une alerte par nuit. */
async function alertes(env) {
  if (!env.ABOS || heureParis() < 7 || heureParis() >= 13) return;
  const nuit = jourET(-1), etat = (await env.ABOS.get("envoi", "json")) || {};
  if (etat.nuit === nuit && etat.fini) return;
  if (etat.nuit !== nuit) {
    // la nuit est-elle prête sur le site ? Avant 10 h on attend tous les résultats, ensuite un seul suffit.
    const r = await lire(SITES[1] + "/nuit.json?n=" + nuit);
    if (!r.ok) return;
    const [total, finis] = ((await r.json()).jours || {})[nuit] || [0, 0];
    if (!finis || (finis < total && heureParis() < 10)) return;
  }
  const page = await env.ABOS.list({ prefix: "a:", limit: PAR_PASSAGE, cursor: etat.nuit === nuit ? etat.curseur : undefined });
  // noté avant l’envoi : une panne en cours de route ne fait jamais sonner deux fois
  await env.ABOS.put("envoi", JSON.stringify({ nuit, curseur: page.cursor, fini: page.list_complete }));
  if (!page.keys.length) return;
  const c = await cles(env), jetons = new Map();
  await Promise.all(page.keys.map(async ({ name }) => {
    try {
      const adresse = await env.ABOS.get(name);
      if (!adresse || !POUSSE.test(adresse)) return;
      const cible = new URL(adresse).origin;
      if (!jetons.has(cible)) jetons.set(cible, signature(c, cible));
      const r = await lire(adresse, { method: "POST", headers: { Authorization: `vapid t=${await jetons.get(cible)}, k=${c.publique}`, TTL: "21600" } });
      if (r.status === 404 || r.status === 410) await env.ABOS.delete(name); // abonnement éteint
      else if (!r.ok) console.log("alerte refusée : " + r.status);
    } catch (e) { console.log("alerte : " + e); }
  }));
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
