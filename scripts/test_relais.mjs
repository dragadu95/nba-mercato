// Relais des scores en direct (relais/worker.js) face aux pannes de la source. Aucun appel réseau.
import { readFileSync } from "node:fs";

const code = readFileSync(new URL("../relais/worker.js", import.meta.url), "utf8");
let ok = 0;
const verifie = (c, quoi) => { if (!c) { console.error("ÉCHEC : " + quoi); process.exit(1); } ok++; };
let maintenant = Date.parse("2027-01-01T02:00:00Z");
Date.now = () => maintenant;
console.log = ((log) => (...a) => (String(a[0]).startsWith("test_") ? log(...a) : 0))(console.log);

let n = 0;
async function relais(source) {
  const appels = [];
  globalThis.fetch = async (url, o) => {
    if (String(url).includes("youtube.com")) return new Response("", { status: 404 });
    appels.push(String(url));
    return source(String(url), o);
  };
  const m = await import("data:text/javascript," + encodeURIComponent(code + "\n//" + n++));
  const demander = async (chemin = "/") => {
    const r = await m.default.fetch(new Request("https://relais.exemple" + chemin, { headers: { origin: "https://pickandscroll.fr" } }), { BALLDONTLIE_KEY: "cle-fictive" });
    const texte = await r.text();
    return { statut: r.status, corps: JSON.parse(texte), texte, entetes: r.headers };
  };
  return { demander, appels };
}
const match = (plus) => ({ id: 1, date: "2026-12-31", status: "3rd Qtr", status_state: "in_progress", period: 3, time: "Q3 4:00",
  home_team: { id: 2, full_name: "Miami Heat" }, visitor_team: { id: 3, full_name: "Boston Celtics" }, home_team_score: 70, visitor_team_score: 66, ...plus });
const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), { status, headers });

// panne d'emblée : erreur claire, rien d'interne, jamais mise en cache
for (const [quoi, faute] of [["429", () => json({}, 429)], ["500", () => json({}, 500)], ["503", () => json({}, 503)],
  ["réponse illisible", () => new Response("<html>")], ["réponse partielle", () => json({ meta: {} })],
  ["délai dépassé", () => { throw new DOMException("x", "TimeoutError"); }], ["source injoignable", () => { throw new TypeError("fetch failed"); }]]) {
  const r = await (await relais(faute)).demander();
  verifie(r.statut === 502 && r.corps.matchs.length === 0, quoi + " : 502 sans match inventé");
  verifie(!r.texte.includes("cle-fictive") && !/stack|balldontlie/i.test(r.texte) && r.entetes.get("cache-control") === "no-store", quoi + " : aucun détail interne, pas de cache");
}
// cache périmé : la dernière donnée connue reste, avec son heure
let panne = false;
let a = await relais(() => (panne ? json({}, 500) : json({ data: [match()] })));
const premier = (await a.demander()).corps;
panne = true; maintenant += 600000;
const vieux = (await a.demander()).corps;
verifie(vieux.maj === premier.maj && vieux.matchs[0].sDom === 70, "panne : derniers scores connus, datés");
// 429 : plus aucun appel pendant la durée demandée
a = await relais(() => json({}, 429, { "retry-after": "120" }));
await a.demander(); maintenant += 60000; await a.demander();
verifie(a.appels.length === 1, "429 : pause respectée");
maintenant += 70000; await a.demander();
verifie(a.appels.length === 2, "429 : nouvel essai après la pause");
// plusieurs lecteurs en même temps : un seul appel
a = await relais(async () => { await new Promise((r) => setTimeout(r, 20)); return json({ data: [match()] }); });
await Promise.all([a.demander(), a.demander(), a.demander("/match?d=2026-12-31&dom=Miami%20Heat")]);
verifie(a.appels.filter((u) => u.includes("/games")).length === 1, "demandes simultanées dédupliquées");
// statuts : reporté non affiché, interrompu gardé en direct, terminé marqué
for (const [quoi, plus, attendu] of [["reporté", { status: "Postponed", status_state: "postponed", period: 0 }, null],
  ["interrompu", { status: "Delayed", status_state: "delayed", period: 2 }, false], ["terminé", { status: "Final", status_state: "final", period: 4 }, true]]) {
  const r = await (await relais(() => json({ data: [match(plus)] }))).demander();
  verifie(attendu === null ? r.corps.matchs.length === 0 : r.corps.matchs[0].fini === attendu, "match " + quoi);
}
// paramètres : rien d'autre que les deux demandes prévues
a = await relais(() => json({ data: [match()] }));
for (const q of ["/match?d=x&dom=Miami%20Heat", "/match?d=2026-12-31&dom=constructor", "/match?d=2026-12-31&dom=https://exemple.com"])
  verifie((await a.demander(q)).statut === 400, "demande refusée : " + q);
verifie(a.appels.length === 0, "aucun appel pour une demande refusée");
console.log("test_relais :", ok, "vérifications ok");
