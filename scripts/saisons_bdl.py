#!/usr/bin/env python3
"""Récupération ponctuelle des moyennes par saison chez BALLDONTLIE (essai GOAT), pour Découvrir.
Écrit balldontlie/saisons/<saison>-<type>.json dans le dossier courant (branche « donnees »).
Relancé, il ne redemande que ce qui manque."""
import json, os, sys, time, urllib.parse, urllib.request

def lire(chemin, p):
    req = urllib.request.Request("https://api.balldontlie.io" + chemin + "?" + urllib.parse.urlencode(p),
                                 headers={"Authorization": os.environ["BALLDONTLIE_KEY"], "User-Agent": "PickAndScroll/1.0"})
    for essai in range(4):
        time.sleep(12.5)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            code = getattr(e, "code", "")
            print("SAISONS échec", type(e).__name__, code, p.get("season"), p.get("type"), flush=True)
            if code in (400, 401, 403, 404) or essai == 3:
                sys.exit("SAISONS arrêt : accès refusé ou demande rejetée")
            time.sleep(60)

os.makedirs("balldontlie/saisons", exist_ok=True)
for saison in range(2026, 2002, -1):
    for genre in ("base", "advanced"):
        f = f"balldontlie/saisons/{saison}-{genre}.json"
        if os.path.exists(f):
            continue
        lignes, curseur = [], None
        for page in range(20):
            p = {"season": saison, "season_type": "regular", "type": genre, "per_page": 100}
            if curseur:
                p["cursor"] = curseur
            d = lire("/nba/v1/season_averages/general", p)
            for x in d["data"]:
                j = x["player"]
                lignes.append({"joueur": {k: j.get(k) for k in ("id", "first_name", "last_name", "position")}, "stats": x["stats"]})
            curseur = (d.get("meta") or {}).get("next_cursor")
            if not curseur:
                break
        else:
            sys.exit("SAISONS liste incomplète")
        if not lignes:
            sys.exit(f"SAISONS vide pour {saison} {genre}")
        if not os.listdir("balldontlie/saisons"):
            print("SAISONS champs", sorted(lignes[0]["stats"]), flush=True)
        with open(f, "w", encoding="utf-8") as out:
            json.dump({"source": "BALLDONTLIE", "saison": saison, "lignes": lignes}, out, ensure_ascii=False, separators=(",", ":"))
        print("SAISONS", saison, genre, len(lignes), flush=True)
