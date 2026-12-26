#!/usr/bin/env python3
"""Rattrapage ponctuel : toutes les statistiques match par match de la saison, chez BALLDONTLIE
(essai ou abonnement ALL-STAR / GOAT). Écrit balldontlie/stats.json dans le dossier courant
(branche « donnees »). Usage ponctuel : la suite est assurée par collecte_feuilles.py."""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

lignes, curseur = [], None
for page in range(400):
    p = {"seasons[]": 2026, "per_page": 100}
    if curseur:
        p["cursor"] = curseur
    req = urllib.request.Request("https://api.balldontlie.io/v1/stats?" + urllib.parse.urlencode(p),
                                 headers={"Authorization": os.environ["BALLDONTLIE_KEY"], "User-Agent": "PickAndScroll/1.0"})
    for essai in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                d = json.load(r)
            break
        except Exception as e:
            code = getattr(e, "code", "")
            print("RATTRAPAGE échec", type(e).__name__, code, "page", page, flush=True)
            if code in (401, 403) or essai == 3:
                sys.exit("RATTRAPAGE arrêté : accès refusé ou service indisponible, rien n'est écrit")
            time.sleep(65)
    if page == 0:
        x = d["data"][0]
        print("RATTRAPAGE champs", sorted(x), "joueur", sorted(x["player"]), "match", sorted(x["game"]), flush=True)
    for x in d["data"]:
        j = x.pop("player")
        x["player"] = {k: j.get(k) for k in ("id", "first_name", "last_name", "position")}
        x["team"] = {"full_name": x["team"]["full_name"]}
        g = x["game"]
        x["game"] = {k: g.get(k) for k in ("id", "date", "postseason", "status")}
        lignes.append(x)
    curseur = (d.get("meta") or {}).get("next_cursor")
    if not curseur:
        break
    time.sleep(12.5)
else:
    sys.exit("RATTRAPAGE liste incomplète, rien n'est écrit")
os.makedirs("balldontlie", exist_ok=True)
with open("balldontlie/stats.json", "w", encoding="utf-8") as f:
    json.dump({"source": "BALLDONTLIE", "lignes": lignes}, f, ensure_ascii=False, separators=(",", ":"))
print("RATTRAPAGE lignes", len(lignes), "matchs", len({l["game"]["id"] for l in lignes}),
      "du", min(l["game"]["date"] for l in lignes)[:10], "au", max(l["game"]["date"] for l in lignes)[:10])
