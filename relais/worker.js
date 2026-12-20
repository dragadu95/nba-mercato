// Relais « scores en direct » de NBA Mercato (Cloudflare Worker, offre gratuite). Aucune IA.
// Il garde la clé BALLDONTLIE secrète et interroge la source au plus une fois toutes les 30 s,
// quel que soit le nombre de lecteurs. Secret à créer : BALLDONTLIE_KEY.
const SITES = ["https://dragadu95.github.io", "https://pickandscroll.fr", "https://www.pickandscroll.fr"];
const DUREE = 30; // secondes
const NOMS = { "Los Angeles Clippers": "LA Clippers", "LA Lakers": "Los Angeles Lakers" };
let memoire = { quand: 0, corps: null };

const jourET = (decalage) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(Date.now() + decalage * 864e5));

function convertir(g) {
  const nom = (t) => NOMS[t && t.full_name] || (t && t.full_name) || "";
  const fini = g.status_state === "final" || String(g.status).toLowerCase() === "final";
  const direct = !fini && (g.status_state === "in_progress" || g.period > 0);
  if (!fini && !direct) return null; // match pas commencé
  return {
    date: String(g.date).slice(0, 10), ext: nom(g.visitor_team), dom: nom(g.home_team),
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
      memoire.corps = JSON.stringify({ maj: new Date().toISOString(), matchs });
    } catch (e) {
      console.log(String(e));
      if (!memoire.corps) return reponse('{"erreur":"source indisponible","matchs":[]}', 502, requete.headers.get("origin") || "");
    }
    return reponse(memoire.corps, 200, requete.headers.get("origin") || ""); // en cas de panne : derniers scores connus, datés par « maj »
  },
};
