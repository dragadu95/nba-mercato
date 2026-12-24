#!/usr/bin/env python3
"""Les seules anomalies qui bloquent la publication : un fichier illisible ou des articles inutilisables.
Tout le reste (retards, écarts de chiffres) est signalé par controle_donnees.py sans geler le site."""
import json, pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent
E = []
def lire(p):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        E.append(f"fichier illisible : {p.relative_to(R)} ({type(e).__name__})")
for motif in ("data.json", "data-accueil.json", "stats/*.json", "videos/*.json", "photos/*.json", "audio/*.json"):
    for p in R.glob(motif):
        if p.name not in ("data.json", ):
            lire(p)
D = lire(R / "data.json")
if D is not None:
    A = D.get("articles") if isinstance(D, dict) else None
    if not A:
        E.append("data.json : aucun article")
    else:
        if any(not (isinstance(a, dict) and a.get("id") and a.get("titre") and a.get("date")) for a in A):
            E.append("data.json : article sans identifiant, titre ou date")
        elif len({a["id"] for a in A}) != len(A):
            E.append("data.json : identifiants d'article en double")
C = lire(R / "stats/calendrier.json")
if C is not None and not C.get("jours"):
    E.append("calendrier vide")
for e in E:
    print("BLOQUANT", e)
print("contrôle bloquant : ok" if not E else f"contrôle bloquant : {len(E)} anomalie(s)")
sys.exit(1 if E else 0)
