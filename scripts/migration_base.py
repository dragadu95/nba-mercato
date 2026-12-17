#!/usr/bin/env python3
"""Lit les JSON actuels (data.json, stats/*.json, videos/*.json, photos/joueurs.json) et construit la base
selon base/schema.sql. Sert à tester le schéma : base SQLite jetable dans /tmp, avec des contrôles d'intégrité.
Usage : python3 scripts/migration_base.py [chemin_sortie.db]"""
import json, sqlite3, pathlib, sys, os
R = pathlib.Path(__file__).resolve().parent.parent
out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/nba_mercato_test.db"
DUMP = R / "base" / "historique.sql"   # copie texte de la base : c'est elle qui est versionnée (diffs minuscules, historique conservé)
if os.path.exists(out): os.remove(out)
J = lambda p: json.load(open(R / p, encoding="utf-8"))
RU = lambda a: ([a["rumeur"]] if isinstance(a.get("rumeur"), dict) else list(a.get("rumeur") or []))  # une rumeur ou une liste de rumeurs
D, FE, CAL, EFF, INT = J("data.json"), J("stats/feuilles.json"), J("stats/calendrier.json"), J("stats/effectifs.json"), J("stats/interet.json")
VID = J("videos/recentes.json").get("videos", [])
ARC = J("videos/archive.json").get("videos", [])
PH = J("photos/joueurs.json")["joueurs"]
db = sqlite3.connect(out)
if DUMP.exists():
    db.executescript(DUMP.read_text(encoding="utf-8"))   # on repart de l'historique : rien n'est supprimé
else:
    db.executescript((R / "base/schema.sql").read_text(encoding="utf-8"))
db.execute("PRAGMA foreign_keys=OFF")
ins = lambda t, row: db.execute(f"INSERT OR REPLACE INTO {t} VALUES ({','.join('?'*len(row))})", row)
j = lambda o: json.dumps(o, ensure_ascii=False) if o is not None else None

# équipes (codes depuis les feuilles)
codes = {e["equipe"]: e["code"] for m in FE["matchs"].values() for e in m["equipes"]}
eq = set(codes)
for m in CAL["jours"].values():
    for x in m: eq |= {x["ext"], x["dom"]}
for a in D["articles"]:
    eq |= set(a.get("equipes", []))
for nom in sorted(eq): ins("equipes", (nom, codes.get(nom), nom.split()[-1]))

# joueurs
jo = set(EFF["joueurs"]) | {x["joueur"] for m in FE["matchs"].values() for e in m["equipes"] for x in e["joueurs"]}
for a in D["articles"]: jo |= set(a.get("joueurs", []))
for r in [r for a in D["articles"] for r in RU(a)]: jo |= set(r.get("joueurs", []))
for n in sorted(jo):
    e = EFF["joueurs"].get(n, {}); p = PH.get(n, {})
    ins("joueurs", (n, e.get("equipe"), e.get("date"), e.get("matchs")))
    for typ, ph in (("action", p if p.get("url") else None), ("portrait", p.get("portrait"))):
        if ph and ph.get("url"):
            ins("photos_joueurs", (n, typ, ph["url"], ph.get("lien"), ph.get("auteur"), ph.get("licence"), ph.get("licenceUrl"), ph.get("titre"), ph.get("date"), p.get("verifie")))

# matchs
for jour in CAL["jours"].values():
    for x in jour:
        mid = f'{x["date"]}|{x["dom"]}'
        ins("matchs", (mid, x["date"], x.get("dateParis"), x.get("heure"), x["ext"], x["dom"], x.get("sExt"), x.get("sDom"), x.get("prolongation"), x.get("note"), x.get("box"), bool(x.get("feuille"))))
nb = 0
for k, m in FE["matchs"].items():
    if not db.execute("SELECT 1 FROM matchs WHERE id=?", (k,)).fetchone():
        ins("matchs", (k, m["date"], None, None, m["ext"], m["dom"], m.get("sExt"), m.get("sDom"), m.get("prolongation"), m.get("note"), m.get("lien"), True))
    for team, L in (m.get("quarts", {}).get("equipes") or {}).items():
        for per, v in zip(m["quarts"]["periodes"], L): ins("scores_periode", (k, team, per, v))
    for e in m["equipes"]:
        for x in e["joueurs"]:
            ins("lignes_box", (k, x["joueur"], e["equipe"], x.get("titulaire"), x.get("mp"), *[x.get(c) for c in "pts trb ast stl blk tov pf fg fga fg3 fg3a".split()])); nb += 1
        t = e.get("total") or {}
        ins("totaux_equipe", (k, e["equipe"], *[t.get(c) for c in "pts trb ast stl blk tov fg fga fg3 fg3a ft fta".split()]))
for nuit, L in INT["nuits"].items():
    for x in L: ins("interet_match", (x["k"], x.get("niveau"), x.get("note"), x.get("accroche"), j(x.get("tags"))))
for k, v in D["diffuseurs"].items():
    d, e = k.split("|", 1); ins("diffuseurs", (d, e, v))
for v in VID + ARC:
    if v.get("youtubeId"): ins("videos", (v["youtubeId"], v.get("titre"), v.get("chaine"), v.get("match"), (v.get("publie") or v.get("date") or "")[:10], None, v.get("lecture"), v in ARC))

# articles et rumeurs
dos = {}
for a in D["articles"]:
    ins("articles", (a["id"], a["titre"], a.get("resume"), a["date"], a.get("ajouteLe"), a.get("genre"), a.get("format"), a.get("source"), a.get("langue"), a.get("url"), bool(a.get("une")), j(a.get("fiche")), j(a.get("papier")), "publie", None))
    for t in ("article_categories", "article_equipes", "article_joueurs", "article_sources"): db.execute(f"DELETE FROM {t} WHERE article_id=?", (a["id"],))
    for (rid,) in db.execute("SELECT id FROM rumeurs WHERE article_id=?", (a["id"],)).fetchall():
        db.execute("DELETE FROM rumeur_equipes WHERE rumeur_id=?", (rid,)); db.execute("DELETE FROM rumeur_joueurs WHERE rumeur_id=?", (rid,))
    db.execute("DELETE FROM rumeurs WHERE article_id=?", (a["id"],))
    for c in a.get("categories", []): ins("article_categories", (a["id"], c))
    for e in a.get("equipes", []): ins("article_equipes", (a["id"], e))
    for p in a.get("joueurs", []): ins("article_joueurs", (a["id"], p))
    S = list(a.get("papier", {}).get("sources", [])) + list((a.get("fiche") or {}).get("sources", []))
    for i, s in enumerate(S): ins("article_sources", (a["id"], s.get("nom"), s.get("url"), i))
    for n, r in enumerate(RU(a)):
        dos.setdefault(r["dossier"], a["date"]); dos[r["dossier"]] = min(dos[r["dossier"]], a["date"])
        rid = f'{a["id"]}#{r["dossier"]}#{n}'
        db.execute("INSERT INTO rumeurs(id,article_id,dossier_id,degre,insider,media) VALUES (?,?,?,?,?,?)", (rid, a["id"], r["dossier"], r["degre"], r.get("insider"), r.get("media")))
        for e in r.get("equipes", []): ins("rumeur_equipes", (rid, e))
        for p in r.get("joueurs", []): ins("rumeur_joueurs", (rid, p))
for d, c in dos.items(): ins("dossiers", (d, c))
db.commit()

# contrôles d'intégrité : aucune référence orpheline
db.execute("PRAGMA foreign_keys=ON")
bad = db.execute("PRAGMA foreign_key_check").fetchall()
print("lignes box :", nb)
for t in ["equipes", "joueurs", "matchs", "lignes_box", "articles", "article_sources", "dossiers", "rumeurs", "interet_match", "videos", "diffuseurs", "photos_joueurs"]:
    print(f"{t:16}", db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0])
print("références orphelines :", len(bad), bad[:5])
# historique d'un dossier : exemple
for r in db.execute("SELECT d.id, COUNT(*) FROM dossiers d JOIN rumeurs r ON r.dossier_id=d.id GROUP BY d.id ORDER BY 2 DESC LIMIT 3"): print("dossier", r)

db.commit()
with open(DUMP, "w", encoding="utf-8") as f:
    for l in db.iterdump(): f.write(l + "\n")
print("historique.sql :", round(DUMP.stat().st_size / 1e6, 2), "Mo")
