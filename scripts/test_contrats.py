#!/usr/bin/env python3
"""Contrats de données : ce qui doit bloquer la publication, ce qui doit seulement avertir. Données fictives."""
import json, pathlib, subprocess, sys, tempfile

S = pathlib.Path(__file__).resolve().parent / "controle_bloquant.py"
art = {"id": "a1", "titre": "T", "date": "2027-01-01", "equipes": [], "categories": []}
SAIN = {"data.json": {"articles": [art]}, "data-accueil.json": {"articles": [art]}, "quarantaine.json": {"articles": {}},
        "radar-journal.json": {"rumeurs": [{"id": "a1#0", "article": "a1", "date": "2027-01-01"}]},
        "stats/calendrier.json": {"jours": {"2027-01-01": [{"ext": "A", "dom": "B", "dateParis": "2027-01-02"}]}},
        "stats/classement.json": {"est": [{}] * 15, "ouest": [{}] * 15}, "stats/feuilles.json": {"matchs": {}},
        "stats/blessures.json": {"joueurs": {}}, "videos/recentes.json": {"videos": []},
        "podcasts/catalogue.json": {"episodes": [{}]}, "photos/joueurs.json": {"joueurs": {}}}
n = 0


def passage(**changes):
    with tempfile.TemporaryDirectory() as d:
        for chemin, contenu in SAIN.items():
            contenu = changes.get(chemin.replace("/", "__").replace("-", "_").replace(".json", ""), contenu)
            if contenu is None:
                continue
            p = pathlib.Path(d, chemin)
            p.parent.mkdir(exist_ok=True)
            p.write_text(contenu if isinstance(contenu, str) else json.dumps(contenu), encoding="utf-8")
        r = subprocess.run([sys.executable, "-I", str(S), d], capture_output=True, text=True)
        return r.returncode, r.stdout


def verifie(c, quoi):
    global n
    if not c:
        sys.exit("ÉCHEC : " + quoi)
    n += 1


code, txt = passage()
verifie(code == 0 and "0 avertissement" in txt, "données saines : " + txt)
for quoi, ch in (("JSON coupé", {"data": "{"}), ("aucun article", {"data": {"articles": []}}),
                 ("identifiants en double", {"data": {"articles": [art, art]}}), ("quarantaine absente", {"quarantaine": None}),
                 ("quarantaine d'un autre type", {"quarantaine": {"articles": []}}), ("journal sans identifiant", {"radar_journal": {"rumeurs": [{}]}}),
                 ("calendrier vide", {"stats__calendrier": {"jours": {}}}), ("fichier secondaire illisible", {"videos__recentes": "{"})):
    verifie(passage(**ch)[0] == 1, quoi + " : doit bloquer")
for quoi, ch in (("classement incomplet", {"stats__classement": {"est": [], "ouest": [{}] * 15}}), ("podcasts absents", {"podcasts__catalogue": None}),
                 ("feuille orpheline", {"stats__feuilles": {"matchs": {"x": {"date": "2026-01-01", "dom": "Z"}}}}),
                 ("accueil d'une autre génération", {"data_accueil": {"articles": []}})):
    code, txt = passage(**ch)
    verifie(code == 0 and "AVERTISSEMENT" in txt, quoi + " : doit avertir sans bloquer : " + txt)
code, txt = passage(videos__recentes={"videos": []}, stats__blessures={"joueurs": {}})
verifie(code == 0 and "0 avertissement" in txt, "listes vides : situation normale")
print(f"test_contrats : {n} vérifications ok")
