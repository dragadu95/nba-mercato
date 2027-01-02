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
// lecteurs simultanés : personne ne reçoit une réponse vide pendant la récupération
const lent = async (url) => { await new Promise((r) => setTimeout(r, 20));
  return url.includes("/stats") ? json({ data: [], meta: {} }) : json({ data: [match()] }); };
a = await relais(lent);
const feuilles = await Promise.all(Array.from({ length: 50 }, () => a.demander("/match?d=2026-12-31&dom=Miami%20Heat")));
verifie(feuilles.every((r) => r.statut === 200 && r.corps.equipes), "50 lecteurs d'une feuille : tous servis");
verifie(a.appels.filter((u) => u.includes("/stats")).length === 1, "une seule lecture de la feuille");
a = await relais(lent);
const tous = await Promise.all(Array.from({ length: 200 }, () => a.demander()));
verifie(tous.every((r) => r.statut === 200 && r.corps.matchs.length === 1) && a.appels.length === 1, "200 premiers lecteurs : tous servis, un appel");
// échec de la feuille : les suivants reçoivent la même erreur (pas « match hors direct »), sans nouvel appel
a = await relais((url) => (url.includes("/stats") ? json({}, 500) : json({ data: [match()] })));
const e1 = await a.demander("/match?d=2026-12-31&dom=Miami%20Heat"), e2 = await a.demander("/match?d=2026-12-31&dom=Miami%20Heat");
verifie(e1.statut === 502 && e2.statut === 502 && a.appels.filter((u) => u.includes("/stats")).length === 1, "feuille en panne : 502 partagé");
// montée en charge simulée : dix minutes, 100 lecteurs toutes les 5 s, scores et une feuille
a = await relais((url) => (url.includes("/stats") ? json({ data: [], meta: {} }) : json({ data: [match()] })));
for (let t = 0; t < 120; t++, maintenant += 5000)
  await Promise.all(Array.from({ length: 100 }, (_, i) => a.demander(i % 2 ? "/" : "/match?d=2026-12-31&dom=Miami%20Heat")));
verifie(a.appels.filter((u) => u.includes("/games")).length <= 20 && a.appels.filter((u) => u.includes("/stats")).length <= 20,
  "12 000 demandes en 10 min : au plus 2 appels de chaque sorte par minute (" + a.appels.length + ")");
const v = await a.demander("/match?version=1");
verifie(v.statut === 200 && /^[0-9a-f]{8}$/.test(v.corps.version), "version annoncée, sans autre donnée");
// ---- alertes du matin ----
const magasin = () => {
  const m = new Map(), ecritures = [];
  return { m, ecritures, get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null),
    put: async (k, v) => { ecritures.push(k); m.set(k, v); }, delete: async (k) => { m.delete(k); },
    list: async ({ prefix, limit, cursor }) => { const tout = [...m.keys()].filter((k) => k.startsWith(prefix)).sort(), d = +(cursor || 0);
      return { keys: tout.slice(d, d + limit).map((name) => ({ name })), list_complete: d + limit >= tout.length, cursor: String(d + limit) }; } };
};
const envois = [];
let nuitPubliee = { "2026-12-31": [9, 8] };
globalThis.fetch = async (url, o) => {
  if (String(url).includes("nuit.json")) return json({ jours: nuitPubliee });
  envois.push({ url: String(url), o });
  return new Response("", { status: String(url).includes("mort") ? 410 : 201 });
};
const P = (await import("data:text/javascript," + encodeURIComponent(code + "\n//push"))).default;
const ABOS = magasin(), env = { ABOS };
const appel = async (chemin, corps, origine = "https://pickandscroll.fr", e = env) => {
  const r = await P.fetch(new Request("https://relais.exemple" + chemin, { method: corps === undefined ? "GET" : "POST", body: corps, headers: { origin: origine } }), e);
  return { statut: r.status, corps: JSON.parse(await r.text()) };
};
verifie((await appel("/push/cle", undefined, undefined, {})).corps.cle === null, "sans stockage : alertes éteintes");
verifie((await appel("/push/abonner", '{"endpoint":"https://web.push.apple.com/x"}', undefined, {})).statut === 404, "sans stockage : aucun abonnement");
const cle = (await appel("/push/cle")).corps.cle;
verifie(cle.length === 87 && (await appel("/push/cle")).corps.cle === cle, "clé publique créée une fois");
const ab = (a, o) => appel("/push/abonner", JSON.stringify({ endpoint: a }), o);
for (const mauvais of ["https://exemple.com/x", "http://web.push.apple.com/x", "https://web.push.apple.com.exemple.com/x", "https://web.push.apple.com/" + "x".repeat(700), ""])
  verifie((await ab(mauvais)).statut === 400, "adresse refusée : " + mauvais.slice(0, 50));
verifie((await ab("https://web.push.apple.com/a", "https://exemple.com")).statut === 403, "autre site refusé");
for (let i = 0; i < 90; i++) await ab("https://fcm.googleapis.com/fcm/send/" + i);
await ab("https://web.push.apple.com/mort");
const avant = ABOS.ecritures.length;
await ab("https://web.push.apple.com/mort");
verifie(ABOS.ecritures.length === avant, "abonnement déjà connu : aucune écriture");
const passe = async () => { let p; await P.scheduled({}, env, { waitUntil: (x) => (p = x) }); await p; };
maintenant = Date.parse("2027-01-01T04:00:00Z"); await passe();
verifie(envois.length === 0, "5 h à Paris : on ne réveille personne");
maintenant = Date.parse("2027-01-01T06:30:00Z"); await passe();
verifie(envois.length === 0, "7 h 30, résultats incomplets : on attend");
nuitPubliee = { "2026-12-31": [9, 9] }; await passe();
verifie(envois.length === 40, "premier passage : 40 envois");
const e = envois[0], [, jwt, k] = e.o.headers.Authorization.match(/^vapid t=([^,]+), k=(.+)$/), [h, c, sig] = jwt.split(".");
const o64 = (x) => Buffer.from(x, "base64url");
const pub = await crypto.subtle.importKey("raw", o64(k), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
verifie(k === cle && !e.o.body && await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, o64(sig), new TextEncoder().encode(h + "." + c)), "envoi vide, signature valide");
verifie(JSON.parse(o64(c)).aud === new URL(e.url).origin, "signature destinée au bon service");
await passe(); await passe(); await passe();
verifie(envois.length === 91 && new Set(envois.map((x) => x.url)).size === 91, "tout le monde une fois, jamais deux");
verifie(![...ABOS.m.values()].includes("https://web.push.apple.com/mort"), "abonnement éteint retiré");
await appel("/push/desabonner", JSON.stringify({ endpoint: "https://fcm.googleapis.com/fcm/send/0" }));
verifie(![...ABOS.m.values()].includes("https://fcm.googleapis.com/fcm/send/0"), "désabonnement effacé");
maintenant = Date.parse("2027-01-02T09:30:00Z"); nuitPubliee = { "2027-01-01": [6, 5] }; envois.length = 0; await passe();
verifie(envois.length === 40, "après 10 h, résultats partiels : l’alerte part");

console.log("test_relais :", ok, "vérifications ok");
