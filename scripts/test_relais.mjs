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
// ---- alertes ----
const magasin = () => {
  const m = new Map(), ecritures = [], durees = new Map();
  return { m, ecritures, durees, get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null),
    put: async (k, v, o) => { ecritures.push(k); m.set(k, v); if (o && o.expirationTtl) durees.set(k, o.expirationTtl); }, delete: async (k) => { m.delete(k); },
    list: async ({ prefix, limit, cursor }) => { const tout = [...m.keys()].filter((k) => k.startsWith(prefix)).sort(), d = +(cursor || 0);
      return { keys: tout.slice(d, d + limit).map((name) => ({ name })), list_complete: d + limit >= tout.length, cursor: String(d + limit) }; } };
};
const envois = [];
let publie = { jours: { "2026-12-31": [9, 8] }, articles: [] }, matchs = [];
globalThis.fetch = async (url, o) => {
  if (String(url).includes("nuit.json")) return json(publie);
  if (String(url).includes("balldontlie")) return json({ data: matchs });
  envois.push({ url: String(url), o });
  return new Response("", { status: String(url).includes("mort") ? 410 : 201 });
};
const P = (await import("data:text/javascript," + encodeURIComponent(code + "\n//push"))).default;
const ABOS = magasin(), env = { ABOS, BALLDONTLIE_KEY: "cle-fictive" };
const appel = async (chemin, corps, origine = "https://pickandscroll.fr", e = env) => {
  const r = await P.fetch(new Request("https://relais.exemple" + chemin, { method: corps === undefined ? "GET" : "POST", body: corps, headers: { origin: origine } }), e);
  return { statut: r.status, corps: JSON.parse(await r.text()) };
};
const S = crypto.subtle, B = (x) => Buffer.from(x).toString("base64url"), D = (x) => new Uint8Array(Buffer.from(x, "base64url")), O = (t) => new TextEncoder().encode(t);
const ua = await S.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
const uaPub = new Uint8Array(await S.exportKey("raw", ua.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16));
const derive = async (sel, ikm, info, n) => new Uint8Array(await S.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sel, info }, await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
/* ce que ferait le navigateur à la réception */
async function lit(corps) {
  const sel = corps.slice(0, 16), n = corps[20], as = corps.slice(21, 21 + n), secret = corps.slice(21 + n);
  const commun = new Uint8Array(await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", as, { name: "ECDH", namedCurve: "P-256" }, false, []) }, ua.privateKey, 256));
  const ikm = await derive(auth, commun, new Uint8Array([...O("WebPush: info\0"), ...uaPub, ...as]), 32);
  const k = await S.importKey("raw", await derive(sel, ikm, O("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]);
  const clair = new Uint8Array(await S.decrypt({ name: "AES-GCM", iv: await derive(sel, ikm, O("Content-Encoding: nonce\0"), 12) }, k, secret));
  return JSON.parse(new TextDecoder().decode(clair.slice(0, -1)));
}
verifie((await appel("/push/cle", undefined, undefined, {})).corps.cle === null, "sans stockage : alertes éteintes");
verifie((await appel("/push/abonner", '{"endpoint":"https://web.push.apple.com/x"}', undefined, {})).statut === 404, "sans stockage : aucun abonnement");
const cle = (await appel("/push/cle")).corps.cle;
verifie(cle.length === 87 && (await appel("/push/cle")).corps.cle === cle, "clé publique créée une fois");
const dossier = (e, choix = { nuit: true }, plus = {}) => JSON.stringify({ endpoint: e, keys: { p256dh: B(uaPub), auth: B(auth) }, choix, ...plus });
const ab = (e, choix, plus, o) => appel("/push/abonner", dossier(e, choix, plus), o);
for (const mauvais of ["https://exemple.com/x", "http://web.push.apple.com/x", "https://web.push.apple.com.exemple.com/x", "https://web.push.apple.com/" + "x".repeat(700), ""])
  verifie((await ab(mauvais)).statut === 400, "adresse refusée : " + mauvais.slice(0, 50));
verifie((await appel("/push/abonner", '{"endpoint":"https://web.push.apple.com/a"}')).statut === 400, "clés du navigateur exigées");
verifie((await ab("https://web.push.apple.com/a", undefined, undefined, "https://exemple.com")).statut === 403, "autre site refusé");
await ab("https://web.push.apple.com/nuit", { nuit: true }, { equipes: ["Miami Heat"], joueurs: ["Victor Wembanyama"] });
verifie([...ABOS.m.values()].some((v) => v.includes("/nuit") && !v.includes("Wembanyama") && !v.includes("Heat")), "favoris non gardés sans alerte qui en a besoin");
const avant = ABOS.ecritures.length;
await ab("https://web.push.apple.com/nuit", { nuit: true });
verifie(ABOS.ecritures.length === avant, "abonnement inchangé : aucune écriture");
await ab("https://web.push.apple.com/moi", { moi: true }, { joueurs: ["Victor Wembanyama"], equipes: ["Miami Heat"] });
await ab("https://web.push.apple.com/art", { articles: true });
await ab("https://web.push.apple.com/fin", { fin: true }, { matchs: ["Boston Celtics"] });
await ab("https://web.push.apple.com/mort", { nuit: true });
const passe = async () => { envois.length = 0; let p; await P.scheduled({}, env, { waitUntil: (x) => (p = x) }); await p;
  const r = {}; for (const e of envois) r[e.url.split("/").pop()] = await lit(e.o.body); return r; };
maintenant = Date.parse("2027-01-01T04:00:00Z"); verifie(Object.keys(await passe()).length === 0, "5 h à Paris : on ne réveille personne");
maintenant = Date.parse("2027-01-01T06:30:00Z"); verifie(Object.keys(await passe()).length === 0, "7 h 30, résultats incomplets : on attend");
publie = { jours: { "2026-12-31": [9, 9] }, articles: [] }; maintenant += 300000;
let r = await passe();
verifie(Object.keys(r).sort().join() === "mort,nuit" && /Ta nuit NBA est prête/.test(r.nuit.corps), "la nuit : seulement pour ceux qui l'ont choisie, message lisible par leur navigateur");
const e = envois[0], [, jwt, k] = e.o.headers.Authorization.match(/^vapid t=([^,]+), k=(.+)$/), [h, c, sig] = jwt.split(".");
const pub = await S.importKey("raw", D(k), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
verifie(k === cle && await S.verify({ name: "ECDSA", hash: "SHA-256" }, pub, D(sig), O(h + "." + c)) && JSON.parse(Buffer.from(c, "base64url")).aud === new URL(e.url).origin, "signature valide pour le bon service");
verifie(e.o.headers["content-encoding"] === "aes128gcm" && !Buffer.from(e.o.body).includes("NBA"), "message chiffré");
verifie(![...ABOS.m.values()].some((v) => v.includes("/mort")), "abonnement éteint retiré");
maintenant += 300000; verifie(Object.keys(await passe()).length === 0, "une seule alerte par nuit");
// matchs terminés
matchs = [match({ status: "Final", status_state: "final", home_team: { id: 2, full_name: "Miami Heat" } })];
maintenant += 300000; r = await passe();
verifie(Object.keys(r).join() === "fin" && /Boston Celtics – Miami Heat/.test(r.fin.corps) && !/\d/.test(r.fin.corps), "fin de match : l'abonné concerné, sans score");
maintenant += 300000; verifie(Object.keys(await passe()).length === 0, "même match : pas de redite");
// articles : le premier passage ne fait qu'enregistrer
const art = (id, plus) => ({ id, titre: "", equipes: [], joueurs: [], ...plus });
publie.articles = [art("vieux")]; maintenant += 300000; verifie(Object.keys(await passe()).length === 0, "anciens articles jamais annoncés");
publie.articles = [art("n1", { titre: "Wemby forfait", joueurs: ["Victor Wembanyama"] }), art("vieux")]; maintenant += 300000; r = await passe();
verifie(r.moi.titre === "Du nouveau sur Victor Wembanyama" && r.moi.url === "./#/article/n1" && r.art.corps === "Wemby forfait" && !r.nuit && !r.fin, "articles : suivis et nouveautés");
publie.articles = [art("n2"), ...publie.articles]; maintenant += 300000; verifie(Object.keys(await passe()).length === 0, "moins de 3 h : l'article attend");
maintenant += 3 * 36e5; r = await passe(); verifie(r.art.corps === "Un nouvel article à lire." && !r.moi, "puis il part, titre masqué s'il pourrait dévoiler un résultat");
// beaucoup d'abonnés : par paquets, chacun une fois
const modele = [...ABOS.m.entries()].find(([, v]) => v.includes("/nuit\""));
for (let i = 0; i < 60; i++) ABOS.m.set("a:m" + i, modele[1].replace("https://web.push.apple.com/nuit", "https://fcm.googleapis.com/fcm/send/n" + i));
maintenant = Date.parse("2027-01-02T09:30:00Z"); publie = { jours: { "2027-01-01": [6, 5] }, articles: [] }; matchs = [];
const vus = [];
for (let i = 0; i < 5; i++, maintenant += 300000) { envois.length = 0; let p; await P.scheduled({}, env, { waitUntil: (x) => (p = x) }); await p; verifie(envois.length <= 25, "au plus 25 par passage"); vus.push(...envois.map((x) => x.url)); }
verifie(vus.length === 61 && new Set(vus).size === 61, "après 10 h, résultats partiels : tout le monde une fois (" + vus.length + ")");
await appel("/push/desabonner", dossier("https://web.push.apple.com/nuit"));
verifie(![...ABOS.m.values()].some((v) => v.includes("/nuit\"")), "désabonnement effacé");

// ---- protection des abonnements
await ab("https://web.push.apple.com/moi2", { nuit: true });
const autreSecret = JSON.stringify({ endpoint: "https://web.push.apple.com/moi2", keys: { p256dh: B(uaPub), auth: "x".repeat(22) }, choix: { articles: true } });
verifie((await appel("/push/abonner", autreSecret)).statut === 403 && (await appel("/push/desabonner", autreSecret)).statut === 403
  && (await appel("/push/desabonner", JSON.stringify({ endpoint: "https://web.push.apple.com/moi2" }))).statut === 403, "sans le secret du navigateur : ni modification ni effacement");
verifie((await appel("/push/desabonner", dossier("https://web.push.apple.com/inconnu"))).statut === 200, "effacer un absent : réussi");
const fausse = JSON.stringify({ endpoint: "https://web.push.apple.com/faux", keys: { p256dh: "B".repeat(87), auth: B(auth) }, choix: { nuit: true } });
verifie((await appel("/push/abonner", fausse)).statut === 400, "clé de navigateur impossible : refusée");
const cleMoi2 = [...ABOS.m.entries()].find(([, v]) => v.includes("/moi2"));
const dureeAvant = ABOS.ecritures.length; await ab("https://web.push.apple.com/moi2", { nuit: true });
verifie(ABOS.ecritures.length === dureeAvant, "rien de neuf : aucune écriture");
maintenant += 31 * 864e5; await ab("https://web.push.apple.com/moi2", { nuit: true });
verifie(ABOS.ecritures.length === dureeAvant + 1 && ABOS.durees.get(cleMoi2[0]) === 180 * 86400, "revu après un mois : l'effacement automatique est repoussé");
// plafond d'inscriptions par jour
let refus = 0;
for (let i = 0; i < 60; i++) if ((await ab("https://web.push.apple.com/foule" + i, { nuit: true })).statut === 429) refus++;
verifie(refus === 10, "au plus 50 inscriptions neuves par jour (" + refus + " refus)");
verifie((await ab("https://web.push.apple.com/moi2", { articles: true })).statut === 200, "un abonné déjà inscrit peut toujours changer ses choix");
// plafond total
for (let i = 0; i < 1000; i++) ABOS.m.set("a:z" + i, "{}");
maintenant += 864e5;
verifie((await ab("https://web.push.apple.com/plein", { nuit: true })).statut === 429, "au-delà de 1 000 abonnés : fermé");
for (let i = 0; i < 1000; i++) ABOS.m.delete("a:z" + i);
// cadence par visiteur
const rafale = async () => (await P.fetch(new Request("https://relais.exemple/push/abonner", { method: "POST", body: "{}", headers: { origin: "https://pickandscroll.fr", "cf-connecting-ip": "192.0.2.1" } }), env)).status;
const statuts = []; for (let i = 0; i < 25; i++) statuts.push(await rafale());
verifie(statuts.filter((s) => s === 429).length === 5, "au plus 20 demandes par visiteur en dix minutes");
// suivi : des nombres, aucune adresse
const etatPublic = (await appel("/push/etat")).corps;
verifie(etatPublic.passage && etatPublic.envois.some((x) => x.genre === "nuit" && x.ok >= 61) && etatPublic.envois.some((x) => x.retires === 1), "suivi des envois");
verifie(!/https|apple|fcm|p256dh|Wemb/.test(JSON.stringify(etatPublic)), "le suivi ne contient aucune adresse ni préférence");
// la clé d'envoi n'est jamais recréée par-dessus des abonnements
const gardee = ABOS.m.get("vapid"); ABOS.m.delete("vapid");
verifie((await appel("/push/cle")).statut === 502 && !ABOS.m.has("vapid"), "clé disparue : pas de paire neuve");
ABOS.m.set("vapid", gardee);
// règle unique de la nuit (champ « nuit » publié par le site)
const seul = magasin(), env2 = { ABOS: seul, BALLDONTLIE_KEY: "cle-fictive" };
seul.m.set("vapid", gardee); seul.m.set("a:u", modele[1].replace("/nuit", "/u"));
const passe2 = async () => { envois.length = 0; let p; await P.scheduled({}, env2, { waitUntil: (x) => (p = x) }); await p; return envois.length ? lit(envois[0].o.body) : null; };
maintenant = Date.parse("2027-03-01T07:00:00Z"); // 8 h à Paris
publie = { jours: {}, articles: [], nuit: { d: "2027-02-28", resultats: 5, total: 5, prete: false } };
verifie((await passe2()) === null, "résultats là mais rédaction pas passée : on attend");
publie.nuit.prete = true; maintenant += 300000;
verifie(/est prête/.test((await passe2()).corps), "nuit complète : « prête »");
seul.m.set("envoi", "{}"); maintenant = Date.parse("2027-03-01T09:35:00Z"); publie.nuit = { d: "2027-02-28", resultats: 4, total: 5, prete: false };
verifie(/encore incomplète/.test((await passe2()).corps), "après 10 h 30 : annoncée incomplète");
seul.m.set("envoi", "{}"); publie.nuit = { d: "2027-02-27", resultats: 5, total: 5, prete: true };
verifie((await passe2()) === null, "état d'une autre nuit : ignoré");

console.log("test_relais :", ok, "vérifications ok");
