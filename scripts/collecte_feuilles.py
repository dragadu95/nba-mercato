#!/usr/bin/env python3
"""Met de côté les feuilles de match NBA d'API-NBA (API-Sports), offre gratuite.

L'offre gratuite ne remonte qu'à la veille : on enregistre chaque jour les matchs terminés,
un fichier par match dans collecte/api-nba/, sur la branche « donnees » (le workflow lance ce
programme depuis cette branche). Le site ne la publie pas et rien ne les affiche pour l'instant.
Au plus 30 appels par passage (quota : 100 par jour, 10 par minute)."""
import datetime as dt
import json
import os
import sys
import time
import urllib.parse
import urllib.request

API = "https://v2.nba.api-sports.io"
DOSSIER = "collecte/api-nba"
MAX_APPELS = 30
_appels = 0


def appel(chemin, **params):
    """Liste des résultats, ou None si l'appel a échoué (on réessaiera au passage suivant)."""
    global _appels
    if _appels >= MAX_APPELS:
        return None
    if _appels:
        time.sleep(7)
    _appels += 1
    url = API + chemin + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"x-apisports-key": os.environ["API_SPORTS_KEY"]})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            data = json.load(r)
    except Exception as e:
        print("échec", chemin, params, type(e).__name__, getattr(e, "code", ""), file=sys.stderr)
        return None
    if data.get("errors"):
        print("erreur API", chemin, params, data["errors"], file=sys.stderr)
        return None
    return data.get("response") or []


def complete(fichier):
    """Les points des joueurs redonnent-ils le score ? Sinon la feuille est redemandée."""
    try:
        with open(fichier, encoding="utf-8") as f:
            d = json.load(f)
        for cote in ("home", "visitors"):
            eq = d["match"]["teams"][cote]["id"]
            pts = sum(int(l.get("points") or 0) for l in d["joueurs"] if (l.get("team") or {}).get("id") == eq)
            if pts != int(d["match"]["scores"][cote]["points"]):
                return False
        return True
    except Exception:
        return False


def main():
    if not os.environ.get("API_SPORTS_KEY"):
        sys.exit("secret API_SPORTS_KEY absent")
    os.makedirs(DOSSIER, exist_ok=True)
    aujourdhui = dt.datetime.now(dt.timezone.utc).date()
    nouveaux = deja = echecs = 0
    for recul in (1, 0):
        jour = str(aujourdhui - dt.timedelta(days=recul))
        matchs = appel("/games", date=jour)
        if matchs is None:
            echecs += 1
            continue
        for m in matchs:
            if m.get("league") != "standard" or (m.get("status") or {}).get("long") != "Finished":
                continue
            fichier = os.path.join(DOSSIER, "%d.json" % int(m["id"]))
            if os.path.exists(fichier) and complete(fichier):
                deja += 1
                continue
            lignes = appel("/players/statistics", game=m["id"])
            if not lignes:  # feuille pas encore disponible
                echecs += 1
                continue
            with open(fichier, "w", encoding="utf-8") as f:
                json.dump({"source": "API-NBA (API-Sports)", "match": m, "joueurs": lignes},
                          f, ensure_ascii=False, separators=(",", ":"))
            nouveaux += 1
    print("feuilles ajoutées : %d ; déjà là : %d ; à reprendre : %d ; appels : %d" % (nouveaux, deja, echecs, _appels))
    if echecs and not nouveaux and not deja:
        sys.exit(1)


if __name__ == "__main__":
    main()
