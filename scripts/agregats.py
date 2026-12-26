#!/usr/bin/env python3
"""Source de vérité unique des statistiques (programme sans IA, aucune requête externe).

Tout part des feuilles de match (stats/feuilles.json) et du calendrier. Ce script écrit :
 - stats/moyennes.json : moyennes par joueur (fiches joueurs) ;
 - stats/leaders.json  : classements par catégorie (rubrique Leaders et pages statiques) ;
 - stats/qualite.json  : fraîcheur de chaque jeu de données, état de chaque soirée, anomalies.

Règles (les seules du site) :
 - saison régulière : la finale de la NBA Cup, les matchs de Play-In et tout match au-delà du 82e ne comptent pas ;
 - un joueur « a joué » un match si la feuille lui donne un temps de jeu ;
 - leaders : au moins 70 % des matchs de son équipe ; moyennes arrondies à une décimale par ce script
   (la page affiche la valeur écrite, elle ne recalcule rien) ;
 - une donnée absente reste absente : rien n'est estimé.
"""
import datetime as dt
import json
import os
import re
import unicodedata
from collections import Counter
from zoneinfo import ZoneInfo

import matin

PARIS, ET = ZoneInfo("Europe/Paris"), ZoneInfo("America/New_York")
SOURCE = "Basketball-Reference (Sports Reference)"
CATS = [("pts", "Points", "Points par match", "pts/m", "pts"), ("reb", "Rebonds", "Rebonds par match", "reb/m", "trb"),
        ("pd", "Passes", "Passes décisives par match", "pd/m", "ast"), ("ct", "Contres", "Contres par match", "ct/m", "blk"),
        ("int", "Interceptions", "Interceptions par match", "int/m", "stl"),
        ("3pts", "3 pts", "Tirs à 3 points réussis par match", "3pts/m", "fg3")]
COMPTES = ("pts", "trb", "ast", "stl", "blk", "tov", "fg", "fga", "fg3", "fg3a", "ft", "fta")


def lire(chemin, defaut=None):
    try:
        with open(chemin, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return defaut


def ecrire(chemin, obj, compact=False):
    tmp = chemin + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, **({"separators": (",", ":")} if compact else {"indent": 1}))
    os.replace(tmp, chemin)  # jamais de fichier à moitié écrit


def cle_nom(n):
    n = unicodedata.normalize("NFD", n or "")
    return "".join(c for c in n if not unicodedata.combining(c)).lower().replace("’", "'").strip()


def finales_cup(jours):
    """La finale est le seul match « NBA Cup » de sa journée en décembre (quarts et demies vont par deux ou plus)."""
    out = set()
    for d, L in jours.items():
        cup = [m for m in L if "Cup" in (m.get("note") or "")]
        if d[5:7] == "12" and len(cup) == 1:
            out.add(f'{d}|{cup[0]["dom"]}')
    return out


def reguliers(feuilles, jours):
    """Feuilles comptées dans la saison régulière, dans l'ordre des dates."""
    hors, joues, out = finales_cup(jours), Counter(), []
    for k, m in sorted(feuilles.items(), key=lambda t: (t[1].get("date", ""), t[0])):
        if k in hors or "Play-In" in (m.get("note") or ""):
            continue
        if joues[m["dom"]] >= 82 or joues[m["ext"]] >= 82:
            continue
        joues[m["dom"]] += 1
        joues[m["ext"]] += 1
        out.append(m)
    return out


def cumuls(matchs):
    J, equipes = {}, Counter()
    for m in matchs:
        for e in m.get("equipes", []):
            equipes[e["equipe"]] += 1
            for j in e.get("joueurs", []):
                q = str(j.get("mp") or "").split(":")
                if len(q) != 2:
                    continue
                c = J.setdefault(cle_nom(j["joueur"]), dict({k: 0 for k in COMPTES}, nom=j["joueur"], g=0, sec=0, id=""))
                c["g"] += 1
                c["sec"] += int(q[0]) * 60 + int(q[1])
                c["equipe"], c["code"], c["dernier"] = e["equipe"], e["code"], m["date"]
                c["id"] = j.get("id") or c["id"]
                for k in COMPTES:
                    c[k] += j.get(k) or 0
    return J, equipes


def moyenne(total, matchs):
    return round(total / matchs, 1)


def moyennes(J, maj):
    out = {}
    for cle, c in sorted(J.items()):
        g = c["g"]
        v = {k: moyenne(c[k], g) for k in ("pts", "trb", "ast", "stl", "blk")}
        fg2a = c["fga"] - c["fg3a"]
        v["t3"] = round(100 * c["fg3"] / c["fg3a"], 1) if c["fg3a"] >= 25 else None
        v["t2"] = round(100 * (c["fg"] - c["fg3"]) / fg2a, 1) if fg2a >= 40 else None
        out[cle] = {"id": c["id"] or re.sub(r"[^a-z0-9]+", "-", cle).strip("-"), "nom": c["nom"], "equipe": c["equipe"],
                    "dernier": c["dernier"], "g": g, "mn": round(c["sec"] / 60 / g, 1), "v": v}
    return {"maj": maj, "source": SOURCE, "regle": "saison régulière (hors finale de la NBA Cup)", "joueurs": out}


def leaders(J, equipes, francais, maj):
    cats = []
    for cid, nom, libelle, unite, k in CATS:
        eligibles = [c for c in J.values() if c["g"] >= 0.7 * equipes[c["equipe"]]]
        top = sorted(eligibles, key=lambda c: (-c[k] / c["g"], c["nom"]))[:5]
        lignes = []
        for c in top:
            ligne = {"joueur": c["nom"], "code": c["code"], "equipe": c["equipe"], "val": moyenne(c[k], c["g"])}
            if c["nom"] in francais:
                ligne["fr"] = True
            lignes.append(ligne)
        if len(lignes) == 5:
            cats.append({"id": cid, "nom": nom, "libelle": libelle, "unite": unite, "top": lignes})
    return {"maj": maj, "source": SOURCE, "note": "moyenne par match, saison régulière", "cats": cats}


def feuille_complete(f):
    """Les points des joueurs doivent redonner le score final de chaque équipe."""
    if len(f.get("equipes", [])) != 2:
        return False
    score = {f["dom"]: f.get("sDom"), f["ext"]: f.get("sExt")}
    return all(sum(j.get("pts") or 0 for j in e["joueurs"]) == score.get(e["equipe"]) for e in f["equipes"])


def soirees(jours, feuilles, maintenant, depuis=""):
    """État de chaque soirée commencée : confirmée, provisoire (score sans feuille complète) ou indisponible."""
    limite = (maintenant.astimezone(ET) - dt.timedelta(hours=6)).date().isoformat()
    out = {}
    for d in sorted(jours):
        L = [m for m in jours[d] if not re.search(r"postpon|ppd", m.get("note") or "", re.I)]
        if d > limite or not L or (d == limite and all(m.get("sExt") is None for m in L)):
            continue
        sans_score = [m for m in L if m.get("sExt") is None or m.get("sDom") is None]
        sans_feuille = [m for m in L if m not in sans_score and d >= depuis  # avant « depuis », aucune feuille n'est attendue
                        and not ((f := feuilles.get(f'{d}|{m["dom"]}')) and feuille_complete(f))]
        statut = "indisponible" if sans_score else "provisoire" if sans_feuille else "confirmee"
        out[d] = {"statut": statut, "matchs": len(L), "scores": len(L) - len(sans_score),
                  "feuilles": 0 if d < depuis else len(L) - len(sans_score) - len(sans_feuille),
                  "manque": [f'{m["ext"]} @ {m["dom"]}' for m in sans_score + sans_feuille]}
    return out


def qualite(racine, maintenant):
    r = lambda p, d=None: lire(os.path.join(racine, p), d)
    cal, feu = r("stats/calendrier.json", {}), r("stats/feuilles.json", {})
    jours, feuilles = cal.get("jours", {}), feu.get("matchs", {})
    anomalies = []
    nuits = soirees(jours, feuilles, maintenant, feu.get("depuis", ""))
    for d in list(nuits)[-10:]:  # Morning Ready : couverture détaillée et état de chaque nuit récente
        m = matin.nuit(d, jours, racine, maintenant)
        nuits[d].update({k: v for k, v in m.items() if k != "date"})
        anomalies += [f"soirée du {d} : scores contradictoires ({x})" for x in m["conflits"]]
        anomalies += [f"soirée du {d} : match en double ({x})" for x in m["doublons"]]
        if m["recommandations"] < m["scores"]:
            anomalies.append(f"soirée du {d} : recommandations en retard")
    for d, n in nuits.items():
        if n["statut"] != "confirmee":
            anomalies.append(f'soirée du {d} {n["statut"]} : {", ".join(n["manque"])}')
    ids = [a.get("id") for a in r("data.json", {}).get("articles", [])]
    anomalies += [f"article en double : {i}" for i, n in Counter(ids).items() if n > 1]
    cl = r("stats/classement.json", {})
    bilan = {}
    for m in reguliers(feuilles, jours):
        g, p = (m["dom"], m["ext"]) if m["sDom"] > m["sExt"] else (m["ext"], m["dom"])
        bilan.setdefault(g, [0, 0])[0] += 1
        bilan.setdefault(p, [0, 0])[1] += 1
    for x in cl.get("est", []) + cl.get("ouest", []):
        # feuilles partielles (« depuis ») : le classement ne peut pas être recalculé à partir d'elles
        if bilan and not feu.get("depuis") and [x["v"], x["d"]] != bilan.get(x["equipe"], [0, 0]):
            anomalies.append(f'classement différent des feuilles : {x["equipe"]} {x["v"]}-{x["d"]} / {bilan.get(x["equipe"])}')
    # fraîcheur de chaque jeu de données et délai au-delà duquel il est jugé en retard (heures)
    jeux = {}
    for nom, fichier, champ, delai in (
            ("articles", "data.json", None, 30), ("calendrier", "stats/calendrier.json", "maj", 30),
            ("feuilles", "stats/feuilles.json", "maj", 30), ("classement", "stats/classement.json", "maj", 72),
            ("videos", "videos/recentes.json", "maj", 30), ("audio", "audio/brief.json", "date", 36),
            ("photos", "photos/joueurs.json", "maj", 72)):
        j = r(fichier)
        if j is None:
            jeux[nom] = {"maj": None, "statut": "indisponible"}
            anomalies.append(f"{nom} : fichier absent ou illisible")
            continue
        if nom == "articles":
            v = max((a.get("ajouteLe") or a.get("date") or "" for a in j.get("articles", [])), default="")
        else:
            v = str(j.get(champ) or "")
        statut = "a_jour"
        try:
            t = dt.datetime.fromisoformat(v.replace("Z", "+00:00"))
            if len(v) == 10:
                t = t.replace(hour=23, minute=59)
            if not t.tzinfo:
                t = t.replace(tzinfo=PARIS)
            if (maintenant - t).total_seconds() / 3600 > delai:
                statut = "en_retard"
                anomalies.append(f"{nom} : dernière mise à jour {v}")
        except ValueError:
            statut = "indisponible"
            anomalies.append(f"{nom} : date de mise à jour illisible")
        jeux[nom] = {"maj": v or None, "statut": statut}
    courante = matin.nuit(matin.cible(jours, maintenant), jours, racine, maintenant) if jours else None
    return {"genere": maintenant.astimezone(PARIS).strftime("%Y-%m-%dT%H:%M"), "jeux": jeux, "matin": courante,
            "soirees": dict(list(nuits.items())[-10:]), "anomalies": anomalies}


def main(racine=None):
    racine = racine or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    p = lambda x: os.path.join(racine, x)
    feu = lire(p("stats/feuilles.json"))
    cal = lire(p("stats/calendrier.json"))
    maintenant = dt.datetime.now(PARIS)
    if feu and cal and feu.get("matchs"):
        matchs = reguliers(feu["matchs"], cal["jours"])
        maj = max(m["date"] for m in feu["matchs"].values())
        J, equipes = cumuls(matchs)
        anciens = lire(p("stats/leaders.json"), {})
        francais = {x["joueur"] for c in anciens.get("cats", []) for x in c["top"] if x.get("fr")}
        try:
            from saison import FRANCAIS
            francais |= FRANCAIS
        except Exception:
            pass  # sans le lecteur HTML : les drapeaux déjà connus suffisent
        M, L = moyennes(J, maj), leaders(J, equipes, francais, maj)
        source, depuis = feu.get("source") or SOURCE, feu.get("depuis")
        M["source"] = L["source"] = source
        if depuis:
            M["depuis"] = L["depuis"] = depuis
            L["note"] = "moyenne par match depuis le %d décembre" % int(depuis[8:10])
        ecrire(p("stats/moyennes.json"), M, compact=True)
        nuits = sorted({m["date"] for m in feu["matchs"].values()})[-3:]
        ecrire(p("stats/feuilles-recentes.json"), {"maj": feu.get("maj"), "matchs": {k: m for k, m in feu["matchs"].items() if m["date"] in nuits}}, compact=True)
        if len(L["cats"]) == len(CATS):
            ecrire(p("stats/leaders.json"), L)
    else:
        print("feuilles ou calendrier illisibles : les dernières moyennes valides sont conservées")
    q = qualite(racine, maintenant)
    ecrire(p("stats/qualite.json"), q)
    rapport = ["## Qualité des données " + q["genere"], "", "| Jeu | Mise à jour | État |", "|---|---|---|"]
    rapport += [f'| {n} | {j["maj"]} | {j["statut"]} |' for n, j in q["jeux"].items()]
    rapport += ["", f'{len(q["anomalies"])} anomalie(s)'] + [f"- {a}" for a in q["anomalies"]]
    print("\n".join(rapport))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("\n".join(rapport) + "\n")


if __name__ == "__main__":
    main()
