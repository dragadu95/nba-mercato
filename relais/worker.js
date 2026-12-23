// Relais « scores en direct » de NBA Mercato (Cloudflare Worker, offre gratuite). Aucune IA.
// Il garde la clé BALLDONTLIE secrète et interroge la source au plus une fois toutes les 30 s,
// quel que soit le nombre de lecteurs. Secret à créer : BALLDONTLIE_KEY.
const SITES = ["https://dragadu95.github.io", "https://pickandscroll.fr", "https://www.pickandscroll.fr"];
const DUREE = 30; // secondes
const NOMS = { "Los Angeles Clippers": "LA Clippers", "LA Lakers": "Los Angeles Lakers" };
let memoire = { quand: 0, corps: null };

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
const controle = new Map(); // youtubeId -> lecture possible dans la page (oEmbed)

const texte = (s) => String(s || "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();

async function videos() {
  if (Date.now() - memVideos.quand < 300 * 1000) return memVideos.liste;
  memVideos.quand = Date.now();
  const limite = Date.now() - 3 * 864e5, liste = [];
  for (const [chaine, id] of Object.entries(CHAINES)) {
    try {
      const r = await fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + id);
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
      const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + v.youtubeId));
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
      "cache-control": `public, max-age=${DUREE}`,
    },
  });
}

export default {
  async fetch(requete, env) {
    if (requete.method !== "GET") return reponse('{"erreur":"GET seulement"}', 405, requete.headers.get("origin") || "");
    if (memoire.corps && Date.now() - memoire.quand < DUREE * 1000) return reponse(memoire.corps, 200, requete.headers.get("origin") || "");
    memoire.quand = Date.now(); // réservé tout de suite : pas deux appels simultanés à la source
    try {
      const q = new URLSearchParams([["dates[]", jourET(-1)], ["dates[]", jourET(0)], ["per_page", "100"]]);
      const r = await fetch("https://api.balldontlie.io/v1/games?" + q, { headers: { Authorization: env.BALLDONTLIE_KEY } });
      if (!r.ok) throw new Error("source " + r.status);
      const matchs = (await r.json()).data.map(convertir).filter(Boolean);
      memoire.corps = JSON.stringify({ maj: new Date().toISOString(), matchs, videos: await videos() });
    } catch (e) {
      console.log(String(e));
      if (!memoire.corps) return reponse('{"erreur":"source indisponible","matchs":[]}', 502, requete.headers.get("origin") || "");
    }
    return reponse(memoire.corps, 200, requete.headers.get("origin") || ""); // en cas de panne : derniers scores connus, datés par « maj »
  },
};
