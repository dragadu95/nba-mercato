#!/usr/bin/env python3
"""Une personne = un seul nom : règles de rattachement et contrôle des données publiées."""
import json
import sys

import identites

ko = 0
R = identites.Referentiel()
for n, e in [("Airious Bailey", "Utah"), ("Dillon Mitchell", "Boston"), ("Hansen Yang", "Portland"), ("Ronald Holland II", "Detroit"),
             ("Jalen Williams", "OKC"), ("Jaylin Williams", "OKC"), ("Alexandre Sarr", "Washington"), ("Donovan Mitchell", "Cleveland"), ("Tristan da Silva", "Orlando")]:
    R.ajouter(n, e)
cas = [("A. Bailey", "Utah", "Airious Bailey"), ("D. Mitchell", "Boston", "Dillon Mitchell"), ("D. Mitchell", "Cleveland", "Donovan Mitchell"),
       ("Y. Hansen", "Portland", "Hansen Yang"), ("Ron II Holland", "Detroit", "Ronald Holland II"), ("Alex Sarr", "Washington", "Alexandre Sarr"),
       ("Tristan Silva da", "Orlando", "Tristan da Silva"),
       ("J. Williams", "OKC", "J. Williams"),        # deux candidats : on ne devine pas
       ("A. Bailey", "Boston", "A. Bailey")]         # autre équipe : on ne devine pas
for n, e, attendu in cas:
    if R.resoudre(n, e) != attendu:
        ko += 1
        print("ÉCHEC", n, e, R.resoudre(n, e))
# données publiées : un même joueur n'existe pas sous deux écritures dans les effectifs
al, vus = identites.alias(), {}
with open(identites.RACINE + "/stats/effectifs.json", encoding="utf-8") as f:
    for n in json.load(f)["joueurs"]:
        k = identites.cle(al.get(identites.cle(n), n))
        if k in vus:
            ko += 1
            print("DOUBLON", vus[k], "/", n)
        vus[k] = n
print(f"Identités : {ko} échec(s), {len(cas)} cas et {len(vus)} joueurs contrôlés")
sys.exit(1 if ko else 0)
