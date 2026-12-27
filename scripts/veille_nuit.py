#!/usr/bin/env python3
"""Pendant la nuit NBA : dès qu'un match se termine sans que sa feuille soit en ligne, relance « Stats ».

Interroge BALLDONTLIE toutes les 5 minutes, compare avec stats/calendrier.json de la branche main et ne lance
le workflow que s'il y a du nouveau. N'écrit rien lui-même. S'arrête à 8 h UTC (9 h à Paris en hiver).
"""
import datetime as dt
import json
import os
import subprocess
import time

from saison import ET, appel_bdl, nom

PAUSE, ENTRE_DEUX, DUREE_MAX = 300, 600, 5 * 3600 + 30 * 60


def en_ligne():
    """Matchs dont la feuille est déjà publiée."""
    subprocess.run(["git", "fetch", "-q", "--depth=1", "origin", "main"], check=True)
    d = json.loads(subprocess.run(["git", "show", "FETCH_HEAD:stats/calendrier.json"], check=True,
                                  capture_output=True).stdout)
    return {"%s|%s" % (x["date"], x["dom"]) for jour in d["jours"].values() for x in jour if x.get("feuille")}


def a_reprendre(matchs, publies):
    """Matchs terminés à la source dont la feuille manque sur le site."""
    return sorted(k for k, g in (("%s|%s" % (str(g["date"])[:10], nom(g["home_team"]["full_name"])), g) for g in matchs)
                  if str(g.get("status", "")).lower() == "final" and not g.get("postseason") and k not in publies)


def main():
    cle = os.environ["BALLDONTLIE_KEY"]
    debut, dernier = time.time(), 0
    while time.time() - debut < DUREE_MAX:
        maintenant = dt.datetime.now(dt.timezone.utc)
        jour = maintenant.astimezone(ET).date()
        try:
            matchs = appel_bdl(cle, "games", {"dates[]": [str(jour - dt.timedelta(days=1)), str(jour)], "per_page": 100})["data"]
            manquants = a_reprendre(matchs, en_ligne())
            if manquants and time.time() - dernier >= ENTRE_DEUX:
                print(maintenant.strftime("%H:%M"), "feuilles à reprendre :", ", ".join(manquants), flush=True)
                subprocess.run(["gh", "workflow", "run", "stats.yml", "--ref", "main"], check=True)
                dernier = time.time()
        except Exception as e:  # une panne passagère ne doit pas arrêter la veille
            print(maintenant.strftime("%H:%M"), "à reprendre au prochain tour :", type(e).__name__, flush=True)
        if 8 <= maintenant.hour < 18:
            break
        time.sleep(PAUSE)


if __name__ == "__main__":
    main()
