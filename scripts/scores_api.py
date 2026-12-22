#!/usr/bin/env python3
"""Scores et feuilles de match de la nuit par API-NBA (API-Sports), offre gratuite.

Programme SANS IA, exécuté par GitHub Actions juste après scripts/stats.py.
Il complète stats/calendrier.json et stats/feuilles.json pour les matchs terminés des
deux dernières soirées que Basketball-Reference n'a pas encore publiés (scores, score par
quart-temps, box score). Rien n'est appelé si tout est déjà à jour.
Offre gratuite : 100 requêtes par jour et 10 par minute ; ce programme en fait au plus
une vingtaine par passage, avec 7 secondes entre deux appels.
La clé est lue dans le secret GitHub API_SPORTS_KEY ; sans clé, API-NBA n'est pas appelée.
Dernier secours, sans clé : le relais des scores en direct du site (relais/worker.js, source BALLDONTLIE),
qui ne donne que les scores finaux de la veille et du jour (ni quarts-temps ni feuille de match).
"""
import datetime as dt
import json
import os
import sys
import time
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

API = "https://v2.nba.api-sports.io"
SOURCE = "API-NBA (API-Sports)"
ET = ZoneInfo("America/New_York")
DOSSIER = "stats"
PAUSE = 7.0
MAX_APPELS = 25
NOMS = {"Los Angeles Clippers": "LA Clippers", "LA Lakers": "Los Angeles Lakers"}
RELAIS = "https://nba-mercato-direct.dragadu95.workers.dev/"
_dernier = [0.0]
_appels = [0]


def appel(chemin, **params):
    if _appels[0] >= MAX_APPELS:
        return []
    attente = PAUSE - (time.time() - _dernier[0])
    if attente > 0:
        time.sleep(attente)
    url = API + chemin + ("?" + urllib.parse.urlencode(params) if params else "")
    req = urllib.request.Request(url, headers={"x-apisports-key": os.environ["API_SPORTS_KEY"]})
    _appels[0] += 1
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            data = json.load(r)
    except Exception as e:
        print("échec", chemin, params, e, file=sys.stderr)
        data = {}
    _dernier[0] = time.time()
    err = data.get("errors")
    if err:
        print("erreur API", chemin, params, err, file=sys.stderr)
    return data.get("response") or []


def num(v):
    try:
        return int(str(v).strip())
    except Exception:
        return None


def nom(t):
    t = (t or "").strip()
    return NOMS.get(t, t)


def charger(nomf, defaut):
    try:
        return json.load(open(os.path.join(DOSSIER, nomf), encoding="utf-8"))
    except Exception:
        return defaut


def ecrire(nomf, obj):
    json.dump(obj, open(os.path.join(DOSSIER, nomf), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def jour_et(g):
    try:
        d = dt.datetime.fromisoformat(g["date"]["start"].replace("Z", "+00:00"))
        return d.astimezone(ET).date().isoformat()
    except Exception:
        return ""


def termine(g):
    st = g.get("status") or {}
    return st.get("short") == 3 or str(st.get("long", "")).lower() == "finished"


def minutes(v):
    v = str(v or "").strip()
    if not v or v in ("0", "0:00", "00:00", "-"):
        return ""
    return v if ":" in v else v + ":00"


def box(game_id, equipes):
    """Box score d'un match : [{code, equipe, joueurs, total}] ou None."""
    lignes = appel("/players/statistics", game=game_id)
    if not lignes:
        return None
    par = {e: [] for e in equipes}
    for l in lignes:
        eq = nom((l.get("team") or {}).get("name"))
        if eq not in par:
            continue
        p = l.get("player") or {}
        j = " ".join(x for x in (p.get("firstname"), p.get("lastname")) if x).strip()
        if not j:
            continue
        mp = minutes(l.get("min"))
        if not mp:
            par[eq].append({"joueur": j, "titulaire": False, "absent": "Did Not Play", "_pos": None})
            continue
        par[eq].append({"joueur": j, "titulaire": False, "_pos": l.get("pos"),
                        "mp": mp, "pts": num(l.get("points")), "trb": num(l.get("totReb")), "ast": num(l.get("assists")),
                        "stl": num(l.get("steals")), "blk": num(l.get("blocks")), "tov": num(l.get("turnovers")),
                        "pf": num(l.get("pFouls")), "fg": num(l.get("fgm")), "fga": num(l.get("fga")),
                        "fg3": num(l.get("tpm")), "fg3a": num(l.get("tpa")), "ft": num(l.get("ftm")), "fta": num(l.get("fta")),
                        "plus_minus": str(l.get("plusMinus") or "").strip()})
    res = []
    for eq, js in par.items():
        joue = [x for x in js if "absent" not in x]
        if len(joue) < 5:
            return None
        # titulaires : les 5 joueurs avec un poste renseigné, sinon les 5 premiers de la liste (ordre de la feuille)
        avec_poste = [x for x in joue if x["_pos"]]
        for x in (avec_poste if len(avec_poste) == 5 else joue[:5]):
            x["titulaire"] = True
        js.sort(key=lambda x: (not x["titulaire"], "absent" in x))
        for x in js:
            x.pop("_pos", None)
        total = {k: sum((x.get(k) or 0) for x in joue) for k in ("pts", "trb", "ast", "stl", "blk", "tov", "fg", "fga", "fg3", "fg3a", "ft", "fta")}
        res.append({"code": "", "equipe": eq, "joueurs": js, "total": total})
    return res


def lire_relais():
    try:
        req = urllib.request.Request(RELAIS, headers={"User-Agent": "PickAndScroll-stats/1.0", "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r).get("matchs") or []
    except Exception as e:
        print("échec relais", e, file=sys.stderr)
        return []


def completer_relais(restants, matchs):
    """Ajoute les scores finaux du relais aux matchs qui n'en ont pas ; renvoie le nombre ajouté."""
    finis = {(g.get("date"), nom(g.get("ext")), nom(g.get("dom"))): g for g in matchs if g.get("fini") is True}
    ajoutes = 0
    for d, x in restants:
        g = finis.get((d, x["ext"], x["dom"]))
        if not g:
            continue
        pe, ph = num(g.get("sExt")), num(g.get("sDom"))
        if not pe or not ph or pe == ph:  # un match NBA terminé n'est ni à 0 ni à égalité
            continue
        x["sExt"], x["sDom"], x["sourceScore"] = pe, ph, "BALLDONTLIE"
        periode = num(g.get("periode")) or 4
        if periode > 4:
            x["prolongation"] = "OT" if periode == 5 else f"{periode - 4}OT"
        ajoutes += 1
    return ajoutes


def main():
    cle_api, cle_bdl = os.environ.get("API_SPORTS_KEY"), os.environ.get("BALLDONTLIE_KEY")
    cal = charger("calendrier.json", None)
    if not cal or not isinstance(cal.get("jours"), dict):
        print("calendrier absent : rien à faire")
        return
    feu = charger("feuilles.json", {"matchs": {}})
    deja = feu.setdefault("matchs", {})
    auj = dt.datetime.now(ET).date()
    dates = [(auj - dt.timedelta(days=k)).isoformat() for k in (2, 1, 0)]
    manque = {}
    for d in dates:
        for x in cal["jours"].get(d, []):
            cle = f'{d}|{x["dom"]}'
            sans_score = x.get("sExt") is None or x.get("sDom") is None
            sans_feuille = cle not in deja or not (deja[cle].get("quarts") or {}).get("equipes")
            if sans_score or sans_feuille:
                manque.setdefault(d, []).append(x)
    if not manque:
        print("Tout est à jour : aucun appel")
        return
    # les matchs du soir américain commencent souvent après minuit UTC : on lit le jour et le lendemain (UTC)
    jeux = {}
    for d in (sorted(manque) if cle_api else []):
        for jd in (d, (dt.date.fromisoformat(d) + dt.timedelta(days=1)).isoformat()):
            if jd in jeux:
                continue
            jeux[jd] = appel("/games", date=jd)
    vus = {}
    for liste in jeux.values():
        for g in liste:
            if (g.get("league") or "standard") != "standard":
                continue
            d = jour_et(g)
            t = g.get("teams") or {}
            ext, dom = nom((t.get("visitors") or {}).get("name")), nom((t.get("home") or {}).get("name"))
            vus[(d, ext, dom)] = g
    faits_s = faits_f = 0
    for d, L in manque.items():
        for x in L:
            g = vus.get((d, x["ext"], x["dom"]))
            if not g or not termine(g):
                continue
            sc = g.get("scores") or {}
            v, h = sc.get("visitors") or {}, sc.get("home") or {}
            pe, ph = num(v.get("points")), num(h.get("points"))
            if pe is None or ph is None:
                continue
            if x.get("sExt") is None or x.get("sDom") is None:
                x["sExt"], x["sDom"] = pe, ph
                x["sourceScore"] = SOURCE
                faits_s += 1
            cle = f'{d}|{x["dom"]}'
            if cle in deja and (deja[cle].get("quarts") or {}).get("equipes"):
                continue
            lv, lh = [num(a) for a in (v.get("linescore") or [])], [num(a) for a in (h.get("linescore") or [])]
            quarts = {}
            if len(lv) == len(lh) >= 4 and None not in lv + lh:
                per = ["Q1", "Q2", "Q3", "Q4"] + ["Prol." if i == 0 else f"Prol. {i + 1}" for i in range(len(lv) - 4)]
                quarts = {"periodes": per, "equipes": {x["ext"]: lv, x["dom"]: lh}}
            if cle in deja:
                if quarts:
                    deja[cle]["quarts"] = quarts
                    faits_f += 1
                continue
            eq = box(g.get("id"), [x["ext"], x["dom"]])
            if not eq:
                continue
            nb_per = len(lv)
            deja[cle] = {"date": d, "ext": x["ext"], "dom": x["dom"], "sExt": pe, "sDom": ph,
                         "prolongation": ("" if nb_per <= 4 else "OT" if nb_per == 5 else f"{nb_per - 4}OT"),
                         "note": x.get("note", ""), "equipes": eq, "quarts": quarts,
                         "lien": "https://www.api-sports.io/sports/nba", "source": SOURCE}
            x["feuille"] = True
            meilleurs = []
            for e in eq:
                b = sorted((j for j in e["joueurs"] if j.get("pts") is not None), key=lambda j: -j["pts"])
                if b:
                    meilleurs.append(f'{b[0]["joueur"].split()[-1]} {b[0]["pts"]} pts')
            x["top"] = ", ".join(meilleurs)
            faits_s += 1
            faits_f += 1
    # secours pour les scores et les quarts-temps : BALLDONTLIE (offre gratuite, 5 requêtes par minute, une seule ici)
    restants = [(d, x) for d, L in manque.items() for x in L if x.get("sExt") is None or x.get("sDom") is None]
    if restants and cle_bdl:
        q = urllib.parse.urlencode([("dates[]", d) for d in sorted({d for d, _ in restants})] + [("per_page", "100")])
        try:
            req = urllib.request.Request("https://api.balldontlie.io/v1/games?" + q, headers={"Authorization": cle_bdl})
            with urllib.request.urlopen(req, timeout=40) as r:
                bdl = json.load(r).get("data") or []
        except Exception as e:
            print("échec BALLDONTLIE", e, file=sys.stderr)
            bdl = []
        for d, x in restants:
            g = next((g for g in bdl if str(g.get("date", ""))[:10] == d and nom((g.get("visitor_team") or {}).get("full_name")) == x["ext"]
                      and nom((g.get("home_team") or {}).get("full_name")) == x["dom"]), None)
            if not g or str(g.get("status", "")).lower() != "final":
                continue
            pe, ph = num(g.get("visitor_team_score")), num(g.get("home_team_score"))
            if pe is None or ph is None:
                continue
            x["sExt"], x["sDom"], x["sourceScore"] = pe, ph, "BALLDONTLIE"
            faits_s += 1
            per = [k for k in ("q1", "q2", "q3", "q4", "ot1", "ot2", "ot3") if g.get("home_" + k) is not None and g.get("visitor_" + k) is not None]
            if len(per) >= 4:
                x["quarts"] = {"periodes": [p.upper() if p[0] == "q" else ("Prol." if p == "ot1" else "Prol. " + p[2]) for p in per],
                               "equipes": {x["ext"]: [num(g["visitor_" + p]) for p in per], x["dom"]: [num(g["home_" + p]) for p in per]}}
    # dernier secours, sans clé : le relais des scores en direct du site
    restants = [(d, x) for d, L in manque.items() for x in L if x.get("sExt") is None or x.get("sDom") is None]
    if restants:
        n = completer_relais(restants, lire_relais())
        print(f"Relais du direct : {n} scores ajoutés sur {len(restants)} manquants")
        faits_s += n
    if faits_s:
        ecrire("calendrier.json", cal)
    if faits_f:
        with open(os.path.join(DOSSIER, "feuilles.json"), "w", encoding="utf-8") as fh:
            json.dump(feu, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"API-NBA : {_appels[0]} appels, {faits_s} scores et {faits_f} feuilles ajoutés")


if __name__ == "__main__":
    main()
