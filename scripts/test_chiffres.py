#!/usr/bin/env python3
"""Cas du contrôle des points : ce qui doit écarter un article, et ce qui ne doit pas."""
import pathlib,sys; sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent)); import chiffres as C
KO=0
F={"m":{"date":"2026-12-26","ext":"A","dom":"B","sExt":46,"sDom":10,"equipes":[{"joueurs":[{"joueur":"Norman Powell","pts":21,"trb":1},{"joueur":"Nicolas Claxton","pts":18,"trb":15},{"joueur":"Jalen Williams","pts":7}]},{"joueurs":[{"joueur":"Isaiah Joe","pts":10,"trb":2}]}]}}
B=C.feuilles_par_match(F)
def a(t): return {"equipes":["A","B"],"date":"2026-12-27","categories":["matchs"],"resume":t}
for t,att in [("21 points pour Norman Powell, 18 points et 15 rebonds pour Nic Claxton.",False),("Norman Powell a inscrit 18 points.",True),("Les 28 points d'Isaiah Joe.",True),("Isaiah Joe tourne à 28 points de moyenne.",False),("Isaiah Joe avait marqué 28 points contre Miami.",False),("Isaiah Joe : 10 points.",False),("Isaiah Joe a signé 10 points à 3 points près.",False),("Norman Powell a inscrit 21 points, Isaiah Joe 12 points.",True),("Zed Inconnu : 30 points.",False),("Isaiah Joe compte 8 points d'avance.",False),("Sans un 3 points de Norman Powell, la fin se tendait.",False)]:
    r=C.points_faux(a(t),B,F); KO+=r!=att; print("ok " if r==att else "ÉCHEC",r,t)
# total d'équipe et statistique individuelle dans la même phrase : le total n'est pas attribué au joueur
for t,att in [("36 passes décisives et 15 rebonds pour Nicolas Claxton.",[]),("12 passes pour Nicolas Claxton, 16 rebonds pour Norman Powell.",[("trb",16)])]:
    e=[(x[2],x[3]) for x in C.ecarts(a(t),B)[1]]; KO+=e!=att; print("ok " if e==att else "ÉCHEC",e,t)
sys.exit(1 if KO else 0)
