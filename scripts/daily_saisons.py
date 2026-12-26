#!/usr/bin/env python3
"""Moyennes par saison des joueurs de Découvrir (BALLDONTLIE) → daily/saisons.json.
Usage : python3 scripts/daily_saisons.py <dossier de la branche donnees>"""
import glob, json, re, sys, unicodedata
from pathlib import Path

R = Path(__file__).resolve().parent.parent
CHAMPS = ["gp", "min", "pts", "reb", "ast", "blk", "stl", "tov", "fg_pct", "fg3_pct", "ft_pct", "fg3a"]
AVANCE = ["ts_pct", "usg_pct"]
RANGS = ["pts", "reb", "ast", "blk", "stl"]

def cle(n):
    n = unicodedata.normalize("NFD", n).encode("ascii", "ignore").decode().lower()
    n = re.sub(r"[^a-z ]", "", n.replace("-", " "))
    k = "".join(w for w in n.split() if w not in ("jr", "sr", "ii", "iii", "iv"))
    return ALIAS.get(k, k)

ALIAS = {"alexandresarr": "alexsarr", "nicolasclaxton": "nicclaxton", "carltoncarrington": "bubcarrington", "ronaldholland": "ronholland",
         "nahshonhyland": "boneshyland", "sviatoslavmykhailiuk": "svimykhailiuk", "davidjones": "davidjonesgarcia"}

def main():
    S = {}
    for f in glob.glob(f"{sys.argv[1]}/balldontlie/saisons/*.json"):
        an, genre = Path(f).stem.split("-")
        for l in json.loads(Path(f).read_text(encoding="utf-8"))["lignes"]:
            j = l["joueur"]
            x = S.setdefault(j["id"], {"nom": f"{j['first_name']} {j['last_name']}", "an": {}})
            x["an"].setdefault(int(an), {})[genre] = l["stats"]
    noms = {}
    for i, x in S.items():
        noms.setdefault(cle(x["nom"]), []).append(i)

    out, sans = {}, []
    for p in json.loads((R / "daily/joueurs.json").read_text(encoding="utf-8"))["joueurs"]:
        ids = [i for i in noms.get(cle(p["nom"]), []) if {2025, 2026} & set(S[i]["an"])]
        if len(ids) != 1:  # inconnu ou homonymes : pas de chiffres plutôt que ceux d'un autre
            sans.append(p["nom"])
            continue
        lignes = []
        for an, g in sorted(S[ids[0]]["an"].items()):
            b, a = g.get("base"), g.get("advanced") or {}
            if not b:
                continue
            lignes.append([an] + [b.get(c) for c in CHAMPS] + [a.get(c) for c in AVANCE] + [b.get(c + "_rank") for c in RANGS])
        out[p["id"]] = lignes
    (R / "daily/saisons.json").write_text(json.dumps({"source": "BALLDONTLIE", "champs": ["an"] + CHAMPS + AVANCE + ["r_" + c for c in RANGS], "joueurs": out},
                                                   ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("avec stats", len(out), "sans", len(sans), sans[:40])

if __name__ == "__main__":
    main()
