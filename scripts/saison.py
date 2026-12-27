#!/usr/bin/env python3
"""Calendrier, feuilles de match et classement SANS Basketball-Reference.

 - calendrier, scores, quarts-temps et classement : BALLDONTLIE (offre gratuite, secret BALLDONTLIE_KEY) ;
 - feuilles de match (branche « donnees ») : le rattrapage BALLDONTLIE (scripts/rattrapage_bdl.py, du 20 octobre
   au 25 décembre 2026), puis les fichiers API-NBA mis de côté chaque jour par scripts/collecte_feuilles.py.
   Tant que la feuille API-NBA d'un match terminé manque, celle de BALLDONTLIE (offre All-Star) la remplace :
   elle est disponible dès la fin du match, sans désigner les titulaires.
Rien n'est repris des anciens fichiers. Écrit stats/calendrier.json, feuilles.json et classement.json.
Usage : python3 scripts/saison.py <dossier de la branche « donnees »>
"""
import datetime as dt
import glob
import json
import os
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from collections import Counter
from zoneinfo import ZoneInfo

import identites

ET, PARIS = ZoneInfo("America/New_York"), ZoneInfo("Europe/Paris")
SAISON = 2026
DOSSIER = "stats"
BDL, APINBA = "BALLDONTLIE", "API-NBA (API-Sports)"
DEPUIS = "2026-12-25"  # première soirée pour laquelle nous avons les feuilles de match
FRANCAIS = {"Victor Wembanyama", "Zaccharie Risacher", "Alexandre Sarr", "Bilal Coulibaly", "Joan Beringer", "Maxime Raynaud",
            "Noah Penda", "Rudy Gobert", "Nolan Traoré", "Tidjane Salaün", "Guerschon Yabusele", "Moussa Diabaté",
            "Ousmane Dieng", "Mouhamed Gueye", "Pacôme Dadiet", "Yanic Konan Niederhäuser", "Noa Essengue", "Nicolas Batum"}
NOMS = {"Los Angeles Clippers": "LA Clippers", "LA Lakers": "Los Angeles Lakers"}


def nom(t):
    t = (t or "").strip()
    return NOMS.get(t, t)


def cle(n):
    n = unicodedata.normalize("NFD", n or "")
    return "".join(c for c in n if c.isalnum()).lower()


def num(v):
    try:
        return int(str(v).strip())
    except Exception:
        return None


PAS = 4  # secondes entre deux appels : 15 par minute au plus, le reste du quota va au direct (même clé)
_dernier = [0.0]


def appel_bdl(cle_api, chemin, p):
    req = urllib.request.Request("https://api.balldontlie.io/v1/%s?%s" % (chemin, urllib.parse.urlencode(p, doseq=True)),
                                 headers={"Authorization": cle_api, "User-Agent": "PickAndScroll/1.0"})
    for essai in range(3):
        time.sleep(max(0.0, _dernier[0] + PAS - time.monotonic()))
        _dernier[0] = time.monotonic()
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:
            # trace de la cause (429 = quota dépassé) et du quota annoncé par la source, sans la clé
            h = getattr(e, "headers", None)
            print("BILAN appel %s : échec %d (%s %s, quota/min %s)" % (chemin, essai + 1, type(e).__name__,
                  getattr(e, "code", ""), h.get("x-ratelimit-limit") if h else None), flush=True)
            if essai == 2:
                raise
            time.sleep(61)


def lire_balldontlie(cle_api):
    tous, curseur = [], None
    for page in range(40):
        p = {"seasons[]": SAISON, "per_page": 100}
        if curseur:
            p["cursor"] = curseur
        try:
            d = appel_bdl(cle_api, "games", p)
        except Exception as e:
            sys.exit("BALLDONTLIE indisponible (%s) : rien n'est écrit" % type(e).__name__)
        tous += d["data"]
        curseur = (d.get("meta") or {}).get("next_cursor")
        if not curseur:
            return tous
    sys.exit("BALLDONTLIE : liste incomplète, rien n'est écrit")


def lire_stats(cle_api, ids):
    """Lignes joueurs des matchs demandés. Une panne n'arrête rien : ces feuilles seront redemandées."""
    lignes = []
    try:
        for i in range(0, len(ids), 8):
            curseur = None
            for page in range(5):
                p = {"game_ids[]": ids[i:i + 8], "per_page": 100}
                if curseur:
                    p["cursor"] = curseur
                d = appel_bdl(cle_api, "stats", p)
                lignes += d["data"]
                curseur = (d.get("meta") or {}).get("next_cursor")
                if not curseur:
                    break
    except Exception as e:
        print("BILAN stats BALLDONTLIE indisponibles (%s)" % type(e).__name__)
    return lignes


def match(g):
    """Un match BALLDONTLIE au format du calendrier du site."""
    fini = str(g.get("status", "")).lower() == "final"
    x = {"date": str(g["date"])[:10], "heureET": "", "heure": "", "dateParis": "",
         "ext": nom(g["visitor_team"]["full_name"]), "dom": nom(g["home_team"]["full_name"]),
         "sExt": g.get("visitor_team_score") if fini else None, "sDom": g.get("home_team_score") if fini else None,
         "prolongation": "", "note": "", "box": "", "feuille": False}
    try:
        h = dt.datetime.fromisoformat(str(g.get("datetime") or g.get("status")).replace("Z", "+00:00"))
        e, p = h.astimezone(ET), h.astimezone(PARIS)
        x["heureET"] = "%d:%02d%s" % (e.hour % 12 or 12, e.minute, "p" if e.hour >= 12 else "a")
        x["heure"], x["dateParis"] = p.strftime("%Hh%M"), p.date().isoformat()
    except Exception:
        pass
    if fini:
        per = [k for k in ("q1", "q2", "q3", "q4", "ot1", "ot2", "ot3")
               if g.get("home_" + k) is not None and g.get("visitor_" + k) is not None]
        if len(per) >= 4:
            noms = ["Q1", "Q2", "Q3", "Q4", "Prol.", "Prol. 2", "Prol. 3"][:len(per)]
            x["quarts"] = {"periodes": noms, "equipes": {x["ext"]: [g["visitor_" + k] for k in per],
                                                         x["dom"]: [g["home_" + k] for k in per]}}
            if len(per) > 4:
                x["prolongation"] = "OT" if len(per) == 5 else "%dOT" % (len(per) - 4)
    return x


def marquer_finale_cup(matchs):
    """La finale de la NBA Cup est le seul match en plus des 82 : les deux équipes qui en ont 83 et se
    rencontrent seules un soir de décembre."""
    n = Counter()
    for x in matchs:
        n[x["ext"]] += 1
        n[x["dom"]] += 1
    soirs = Counter(x["date"] for x in matchs)
    seules = [x for x in matchs if x["date"][5:7] == "12" and soirs[x["date"]] == 1 and n[x["ext"]] >= 83 and n[x["dom"]] >= 83]
    if len(seules) == 1:
        seules[0]["note"] = "NBA Cup"
    return len(seules) == 1


def classement(matchs, conference):
    finis = [x for x in matchs if x["sExt"] is not None and x["note"] != "NBA Cup"]
    bilan = {e: [0, 0] for e in conference}
    conf = {e: [0, 0] for e in conference}
    diff = Counter()
    for x in finis:
        g, p = (x["ext"], x["dom"]) if x["sExt"] > x["sDom"] else (x["dom"], x["ext"])
        bilan[g][0] += 1
        bilan[p][1] += 1
        if conference[g] == conference[p]:
            conf[g][0] += 1
            conf[p][1] += 1
        diff[g] += abs(x["sExt"] - x["sDom"])
        diff[p] -= abs(x["sExt"] - x["sDom"])
    pct = lambda vd: vd[0] / (sum(vd) or 1)
    res = {}
    for c, k in (("East", "est"), ("West", "ouest")):
        equipes = [e for e in conference if conference[e] == c]

        def rang(e):
            # à égalité : confrontations entre ex æquo, puis bilan de conférence, puis différence de points
            ex = {a for a in equipes if pct(bilan[a]) == pct(bilan[e])}
            h = [0, 0]
            for x in finis:
                if x["ext"] in ex and x["dom"] in ex and e in (x["ext"], x["dom"]):
                    gagnant = x["ext"] if x["sExt"] > x["sDom"] else x["dom"]
                    h[0 if gagnant == e else 1] += 1
            return (-pct(bilan[e]), -pct(h) if sum(h) else -0.5, -pct(conf[e]), -diff[e], e)

        res[k] = [{"equipe": e, "v": bilan[e][0], "d": bilan[e][1]} for e in sorted(equipes, key=rang)]
    return res


def minutes(v):
    v = str(v or "").strip()
    if not v or v in ("0", "0:00", "00:00", "-"):
        return ""
    return v if ":" in v else v + ":00"


def equipes_feuille(lignes, noms_match, canon):
    par = {e: [] for e in noms_match}
    for l in lignes:
        eq = nom((l.get("team") or {}).get("name"))
        p = l.get("player") or {}
        j = " ".join(x for x in (p.get("firstname"), p.get("lastname")) if x).strip()
        if eq not in par or not j:
            continue
        j = canon.get(cle(j), j)  # même orthographe (accents) que le reste du site
        mp = minutes(l.get("min"))
        if not mp:
            par[eq].append({"joueur": j, "titulaire": False, "absent": "Did Not Play"})
            continue
        ligne = {"joueur": j, "titulaire": bool(l.get("pos")), "mp": mp,
                 "plus_minus": str(l.get("plusMinus") or "").strip()}
        for k, s in (("pts", "points"), ("trb", "totReb"), ("ast", "assists"), ("stl", "steals"), ("blk", "blocks"),
                     ("tov", "turnovers"), ("pf", "pFouls"), ("fg", "fgm"), ("fga", "fga"), ("fg3", "tpm"),
                     ("fg3a", "tpa"), ("ft", "ftm"), ("fta", "fta")):
            ligne[k] = num(l.get(s))
        par[eq].append(ligne)
    res = []
    for eq, js in par.items():
        joue = [x for x in js if "absent" not in x]
        if len(joue) < 5:
            return None
        if sum(x["titulaire"] for x in joue) != 5:  # postes non renseignés : ordre de la feuille
            for i, x in enumerate(joue):
                x["titulaire"] = i < 5
        js.sort(key=lambda x: (not x["titulaire"], "absent" in x))
        total = {k: sum((x.get(k) or 0) for x in joue)
                 for k in ("pts", "trb", "ast", "stl", "blk", "tov", "fg", "fga", "fg3", "fg3a", "ft", "fta")}
        res.append({"code": "", "equipe": eq, "joueurs": js, "total": total})
    return res


def equipes_rattrapage(lignes, noms_match, canon):
    """Feuille d'après BALLDONTLIE. La source n'indique pas les titulaires : aucun n'est désigné."""
    par = {e: [] for e in noms_match}
    for l in lignes:
        eq = nom(l["team"]["full_name"])
        j = " ".join(x for x in (l["player"].get("first_name"), l["player"].get("last_name")) if x).strip()
        if eq not in par or not j:
            continue
        j = canon.get(cle(j), j)
        mp = minutes(l.get("min"))
        if not mp:
            par[eq].append({"joueur": j, "titulaire": False, "absent": "Did Not Play"})
            continue
        pm = num(l.get("plus_minus"))
        ligne = {"joueur": j, "titulaire": False, "mp": mp, "plus_minus": "" if pm is None else "%+d" % pm if pm else "0"}
        for k, s in (("pts", "pts"), ("trb", "reb"), ("ast", "ast"), ("stl", "stl"), ("blk", "blk"), ("tov", "turnover"),
                     ("pf", "pf"), ("fg", "fgm"), ("fga", "fga"), ("fg3", "fg3m"), ("fg3a", "fg3a"), ("ft", "ftm"), ("fta", "fta")):
            ligne[k] = num(l.get(s))
        par[eq].append(ligne)
    res = []
    for eq, js in par.items():
        joue = sorted((x for x in js if "absent" not in x), key=lambda x: -int(x["mp"].split(":")[0]))
        if len(joue) < 5:
            return None
        total = {k: sum((x.get(k) or 0) for x in joue)
                 for k in ("pts", "trb", "ast", "stl", "blk", "tov", "fg", "fga", "fg3", "fg3a", "ft", "fta")}
        res.append({"code": "", "equipe": eq, "joueurs": joue + [x for x in js if "absent" in x], "total": total})
    return res


def top(eq):
    out = []
    for e in eq:
        b = sorted((j for j in e["joueurs"] if j.get("pts") is not None), key=lambda j: -j["pts"])
        if b:
            n = [w for w in b[0]["joueur"].split() if w.lower().rstrip(".") not in ("jr", "sr", "ii", "iii", "iv")]
            out.append("%s %d pts" % (n[-1], b[0]["pts"]))
    return ", ".join(out)


def noms_canoniques():
    try:
        with open("photos/joueurs.json", encoding="utf-8") as f:
            noms = {cle(n): n for n in json.load(f)["joueurs"]}
    except Exception:
        noms = {}
    alias = identites.alias()
    noms = {k: alias.get(identites.cle(n), n) for k, n in noms.items()}
    noms.update({cle(n): n for n in FRANCAIS})  # les sources écrivent les noms sans accents
    return noms


def ecrire(nomf, obj, compact=False):
    os.makedirs(DOSSIER, exist_ok=True)
    with open(os.path.join(DOSSIER, nomf), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, **({"separators": (",", ":")} if compact else {"indent": 1}))


def main():
    cle_bdl = os.environ.get("BALLDONTLIE_KEY")
    if not cle_bdl:
        sys.exit("secret BALLDONTLIE_KEY absent : rien n'est écrit")
    bruts = [g for g in lire_balldontlie(cle_bdl) if not g.get("postseason")]
    conference = {nom(t["full_name"]): t["conference"] for g in bruts for t in (g["home_team"], g["visitor_team"])}
    conference = {e: c for e, c in conference.items() if c in ("East", "West")}
    matchs = [match(g) for g in bruts]
    matchs = [x for x in matchs if x["ext"] in conference and x["dom"] in conference]
    if len(conference) != 30 or len(matchs) < 1200:
        sys.exit("saison incomplète (%d équipes, %d matchs) : rien n'est écrit" % (len(conference), len(matchs)))
    cup = marquer_finale_cup(matchs)
    par_cle = {"%s|%s" % (x["date"], x["dom"]): x for x in matchs}
    canon, feuilles, ecartes = noms_canoniques(), {}, set()

    def ajouter(x, eq, source, lien):
        ref.appliquer(eq)  # une personne = un seul nom, quelle que soit la source
        k = "%s|%s" % (x["date"], x["dom"])
        # la feuille n'est gardée que si les points des joueurs redonnent le score
        if not eq or any(e["total"]["pts"] != (x["sDom"] if e["equipe"] == x["dom"] else x["sExt"]) for e in eq):
            ecartes.add(k)
            return
        feuilles[k] = {"date": x["date"], "ext": x["ext"], "dom": x["dom"], "sExt": x["sExt"], "sDom": x["sDom"],
                       "prolongation": x["prolongation"], "note": x["note"], "equipes": eq, "quarts": x.get("quarts", {}),
                       "lien": lien, "source": source}
        x["feuille"], x["top"] = True, top(eq)

    try:
        with open(os.path.join(sys.argv[1], "balldontlie", "stats.json"), encoding="utf-8") as fh:
            rattrapage = json.load(fh)["lignes"]
    except OSError:
        rattrapage = []
    ref = identites.Referentiel()
    for l in rattrapage:
        j = " ".join(x for x in (l["player"].get("first_name"), l["player"].get("last_name")) if x)
        ref.ajouter(canon.get(cle(j), j), nom(l["team"]["full_name"]))
    par_match = {}
    for l in rattrapage:
        par_match.setdefault(l["game"]["id"], []).append(l)
    for g in bruts:
        x = par_cle.get("%s|%s" % (str(g["date"])[:10], nom(g["home_team"]["full_name"])))
        if x and x["sExt"] is not None and g["id"] in par_match:
            ajouter(x, equipes_rattrapage(par_match[g["id"]], [x["ext"], x["dom"]], canon), BDL, "https://www.balldontlie.io/")
    for f in glob.glob(os.path.join(sys.argv[1], "collecte", "api-nba", "*.json")):
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        jour = dt.datetime.fromisoformat(d["match"]["date"]["start"].replace("Z", "+00:00")).astimezone(ET).date().isoformat()
        x = par_cle.get("%s|%s" % (jour, nom(d["match"]["teams"]["home"]["name"])))
        # la feuille API-NBA passe devant celle du rattrapage : elle indique les titulaires
        if x and x["sExt"] is not None:
            ajouter(x, equipes_feuille(d["joueurs"], [x["ext"], x["dom"]], canon), APINBA, "https://www.api-sports.io/sports/nba")
    # matchs terminés sans feuille API-NBA : celle déjà reprise de BALLDONTLIE, sinon demande à la source
    try:
        with open(os.path.join(DOSSIER, "feuilles.json"), encoding="utf-8") as fh:
            anciennes = json.load(fh)["matchs"]
    except Exception:
        anciennes = {}
    manquants = {}
    for g in bruts:
        k = "%s|%s" % (str(g["date"])[:10], nom(g["home_team"]["full_name"]))
        x = par_cle.get(k)
        if not x or x["sExt"] is None or k in feuilles or x["date"] < DEPUIS:
            continue
        a = anciennes.get(k)
        if a and a.get("source") == BDL and (a["sExt"], a["sDom"]) == (x["sExt"], x["sDom"]):
            ajouter(x, a["equipes"], BDL, a["lien"])
        else:
            manquants[g["id"]] = x
    par_match = {}
    for l in lire_stats(cle_bdl, list(manquants)):
        par_match.setdefault(l["game"]["id"], []).append(l)
    for i, lignes in par_match.items():
        for l in lignes:
            j = " ".join(x for x in (l["player"].get("first_name"), l["player"].get("last_name")) if x)
            ref.ajouter(canon.get(cle(j), j), nom(l["team"]["full_name"]))
        x = manquants[i]
        ajouter(x, equipes_rattrapage(lignes, [x["ext"], x["dom"]], canon), BDL, "https://www.balldontlie.io/")
    ecartes -= set(feuilles)
    for n, equipe, candidats in sorted(ref.inconnus):
        print("BILAN nom non rattaché : %s (%s, %d candidats)" % (n, equipe, candidats))
    for k in sorted(ecartes):
        print("BILAN feuille écartée", k)
    jours = {}
    for x in sorted(matchs, key=lambda x: (x["date"], x["dateParis"], x["heure"])):
        jours.setdefault(x["date"], []).append(x)
    maintenant = dt.datetime.now(PARIS).strftime("%Y-%m-%dT%H:%M")
    # à la bascule, rien de l'ancienne source ne doit rester, même si les leaders ne sont pas encore calculables
    for f in ("moyennes.json", "leaders.json", "feuilles-recentes.json"):
        chemin = os.path.join(DOSSIER, f)
        try:
            with open(chemin, encoding="utf-8") as fh:
                ancien = "Basketball-Reference" in fh.read()
        except OSError:
            continue
        if ancien:
            os.remove(chemin)
    ecrire("calendrier.json", {"maj": maintenant, "source": BDL,
                               "note": "Heures de début en heure de Paris. Diffuseurs en France : voir le programme du site.",
                               "jours": jours})
    finis_k = [("%s|%s" % (x["date"], x["dom"]), x["date"]) for x in matchs if x["sExt"] is not None]
    # « depuis » : seulement s'il manque les feuilles d'avant le début de la collecte quotidienne
    partiel = sum(1 for k, d in finis_k if d < DEPUIS and k not in feuilles) > 10
    sources = " et ".join(sorted({f["source"] for f in feuilles.values()}, reverse=True)) or APINBA
    ecrire("feuilles.json", dict({"maj": maintenant, "source": sources, "matchs": feuilles},
                                 **({"depuis": DEPUIS} if partiel else {})), compact=True)
    c = classement(matchs, conference)
    dernier = max(x["date"] for x in matchs if x["sExt"] is not None)
    ecrire("classement.json", dict(c, maj=dernier, source=BDL))
    finis = sum(1 for x in matchs if x["sExt"] is not None)
    print("BILAN matchs %d ; terminés %d ; finale de Cup repérée %s ; avec quarts %d" % (
        len(matchs), finis, cup, sum(1 for x in matchs if x.get("quarts"))))
    print("BILAN feuilles %d sur %d matchs terminés ; partiel %s ; sources %s" % (len(feuilles), finis, partiel, sources))
    print("BILAN joueurs %d, dont nom reconnu %d" % (
        len({j["joueur"] for f in feuilles.values() for e in f["equipes"] for j in e["joueurs"]}),
        len({j["joueur"] for f in feuilles.values() for e in f["equipes"] for j in e["joueurs"] if canon.get(cle(j["joueur"])) == j["joueur"]})))


if __name__ == "__main__":
    main()
