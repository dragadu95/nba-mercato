#!/usr/bin/env python3
"""Contrats de données, avant publication. Deux niveaux :

- BLOQUANT : un fichier illisible ou un essentiel inutilisable ; la version en ligne reste en place ;
- AVERTISSEMENT : un contenu secondaire incomplet ou incohérent ; le site est publié, l'écart est signalé.

Une liste vide peut être normale (soir sans match, personne d'absent) ; une clé absente ou d'un autre type ne l'est pas.
Les messages ne citent que des noms de fichiers, des clés et des identifiants d'article, jamais une statistique.
Usage : python3 scripts/controle_bloquant.py [dossier]"""
import json, os, pathlib, re, sys

R = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent
E, W, LUS = [], [], {}


def lire(chemin):
    if chemin not in LUS:
        p = R / chemin
        try:
            LUS[chemin] = json.loads(p.read_text(encoding="utf-8"))
        except FileNotFoundError:
            LUS[chemin] = None
        except Exception as e:
            E.append(f"fichier illisible : {chemin} ({type(e).__name__})")
            LUS[chemin] = None
    return LUS[chemin]


def attendu(niveau, chemin, cle, genre):
    """La clé « cle » de ce fichier, si elle a le bon type ; sinon une anomalie du niveau donné."""
    d = lire(chemin)
    if d is None:
        if not (R / chemin).exists():
            niveau.append(f"fichier absent : {chemin}")
        return genre()
    v = d.get(cle) if isinstance(d, dict) else None
    if not isinstance(v, genre):
        niveau.append(f"{chemin} : « {cle} » absent ou d'un autre type")
        return genre()
    return v


def uniques(niveau, quoi, valeurs):
    if len(set(valeurs)) != len(valeurs):
        niveau.append(f"{quoi} : identifiants en double")


# toute donnée publiée doit au moins se lire
for motif in ("stats/*.json", "videos/*.json", "photos/*.json", "podcasts/*.json", "daily/*.json", "audio/*.json"):
    for p in sorted(R.glob(motif)):
        lire(p.relative_to(R).as_posix())

# ---- essentiels ----
A = attendu(E, "data.json", "articles", list)
if not A:
    E.append("data.json : aucun article")
elif any(not (isinstance(a, dict) and a.get("id") and a.get("titre") and re.match(r"\d{4}-\d\d-\d\d", str(a.get("date") or ""))) for a in A):
    E.append("data.json : article sans identifiant, titre ou date")
else:
    uniques(E, "data.json", [a["id"] for a in A])
    for a in A:
        if any(not isinstance(a.get(c) or [], list) for c in ("equipes", "categories")):
            E.append(f"data.json : équipes ou rubriques d'un autre type ({a['id']})")
L = attendu(E, "data-accueil.json", "articles", list)
if A and {a.get("id") for a in A if isinstance(a, dict)} != {a.get("id") for a in L if isinstance(a, dict)}:
    W.append("data.json et data-accueil.json ne listent pas les mêmes articles")
# une quarantaine illisible laisserait réapparaître les articles douteux
attendu(E, "quarantaine.json", "articles", dict)
J = attendu(E, "radar-journal.json", "rumeurs", list)
if any(not (isinstance(x, dict) and x.get("id") and x.get("date")) for x in J):  # « article » vide : échange saisi à part
    E.append("radar-journal.json : ligne sans identifiant ou date")
else:
    uniques(E, "radar-journal.json", [x["id"] for x in J])
C = attendu(E, "stats/calendrier.json", "jours", dict)
if not C:
    E.append("calendrier vide")
elif any(not (isinstance(l, list) and all(isinstance(m, dict) and m.get("ext") and m.get("dom") and m.get("dateParis") for m in l)) for l in C.values()):
    E.append("stats/calendrier.json : match sans équipes ou sans date")

# ---- secondaires ----
for conf in ("est", "ouest"):
    if len(attendu(W, "stats/classement.json", conf, list)) != 15:
        W.append(f"stats/classement.json : conférence « {conf} » incomplète")
F = attendu(W, "stats/feuilles.json", "matchs", dict)
affiches = {(d, m.get("dom")) for d, l in C.items() if isinstance(l, list) for m in l if isinstance(m, dict)}
orphelines = sum(1 for f in F.values() if (f.get("date"), f.get("dom")) not in affiches)
if orphelines:
    W.append(f"stats/feuilles.json : {orphelines} feuille(s) sans match au calendrier")
attendu(W, "stats/blessures.json", "joueurs", dict)  # vide : personne d'absent
V = attendu(W, "videos/recentes.json", "videos", list)
uniques(W, "videos/recentes.json", [v.get("youtubeId") for v in V])
if (lire("videos/recentes.json") or {}).get("erreurs"):
    W.append("videos/recentes.json : la collecte a signalé des erreurs (liste peut-être incomplète)")
if not attendu(W, "podcasts/catalogue.json", "episodes", list):
    W.append("podcasts/catalogue.json : aucun épisode")
attendu(W, "photos/joueurs.json", "joueurs", dict)

for w in W:
    print(f"AVERTISSEMENT {w}")
    if os.environ.get("GITHUB_ACTIONS"):
        print(f"::warning title=Données::{w}")
for e in E:
    print("BLOQUANT", e)
print(f"contrôle bloquant : ok ({len(W)} avertissement(s))" if not E else f"contrôle bloquant : {len(E)} anomalie(s)")
sys.exit(1 if E else 0)
