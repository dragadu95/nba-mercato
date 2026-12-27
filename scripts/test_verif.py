#!/usr/bin/env python3
"""Contrôle des affirmations chiffrées : cas vrais, faux et ambigus sur une saison inventée."""
import sys

import verif_articles as v

J = "Test Joueur"
def feuille(d, pts, gagne):
    return {"date": d, "ext": "Miami Heat", "dom": "Boston Celtics", "equipes": [
        {"equipe": "Boston Celtics", "joueurs": [{"joueur": J, "mp": "30:00", "pts": pts, "trb": 5, "ast": 3, "stl": 1, "blk": 0}]}]}
F = {str(i): feuille(f"2026-12-{10 + i}", p, True) for i, p in enumerate([10, 12, 14, 16, 30, 18])}
C = {f"2026-12-{10 + i}": [{"ext": "Miami Heat", "dom": "Boston Celtics", "sExt": 90, "sDom": 100, "note": ""}] for i in range(6)}
def juge(t, champ="resume"):
    a = {"id": "x", "date": "2026-12-16", "joueurs": [J], "equipes": ["Boston Celtics"], champ: t}
    return [(x["statut"], x["majeur"]) for x in v.tout([a], F, C)["x"]]
OK, KO, NV = "vérifié", "contradictoire", "non vérifiable"
cas = [("Test Joueur tourne à 16,7 points de moyenne.", [(OK, False)]),
       ("Test Joueur tourne à 24 points de moyenne.", [(KO, True)]),
       ("Test Joueur tourne à 17,4 points de moyenne.", [(KO, False)]),       # écart mineur : signalé, pas écarté
       ("Test Joueur tourne à 24 points de moyenne sur ses cinq derniers matchs.", [(NV, False)]),
       ("Les Celtics signent une sixième victoire de suite.", [(OK, False)]),
       ("Les Celtics signent une dixième victoire de suite.", [(KO, True)]),
       ("Les Celtics sont en quête d'une septième victoire de suite.", [(NV, False)]),
       ("Test Joueur : 30 points, record de la saison.", [(OK, False)]),
       ("Test Joueur : 22 points, record de la saison.", [(KO, True)]),
       ("Test Joueur : 45 points, son record en carrière.", [(NV, False)]),
       ("Test Joueur : 12 points et 13 passes, son record en carrière.", [(NV, False)]),
       ("Son contrat : 125 millions de dollars.", [(NV, False)])]
ko = 0
for t, attendu in cas:
    r = juge(t)
    if r != attendu:
        ko += 1
        print("ÉCHEC", t, r)
r = juge({"analyse": "Test Joueur tourne à 24 points de moyenne."}, "fiche")
if r != [(KO, False)]:  # hors texte principal : jamais écarté
    ko += 1
    print("ÉCHEC analyse", r)
print(f"Vérification des articles : {len(cas) + 1 - ko} cas réussis sur {len(cas) + 1}")
sys.exit(1 if ko else 0)
