#!/usr/bin/env python3
"""Récap audio de la nuit, AVEC les résultats : écrit audio/recap.txt (lu par la voix, noms à l'américaine),
audio/recap_ecrit.txt et audio/recap.json. Tout vient des feuilles de match (scores, meilleur marqueur, prolongation) : rien n'est inventé."""
import json, pathlib, sys, datetime as dt, zoneinfo

R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from prononciation import prononcer

F = json.load(open(R / "stats" / "feuilles.json", encoding="utf-8"))["matchs"]
now = dt.datetime.now(zoneinfo.ZoneInfo("Europe/Paris"))
dates = sorted({m["date"] for m in F.values()})
nuit = dates[-1]
G = sorted((m for m in F.values() if m["date"] == nuit and m.get("sExt") is not None and m.get("sDom") is not None), key=lambda m: -abs(m["sExt"] - m["sDom"]) * -1)
SURN = {"Portland Trail Blazers": "Blazers", "Philadelphia 76ers": "Sixers"}
nom = lambda t: SURN.get(t, t.split()[-1])
SING = {"Heat", "Magic", "Thunder", "Jazz"}  # noms d'équipe au singulier : « le Heat », « le Jazz »
def gn(t):
    n = nom(t)
    return (f"Le {n}" if n in SING else f"Les {n}"), (f"le {n}" if n in SING else f"les {n}"), n in SING
mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
jours = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
d0 = dt.date.fromisoformat(nuit)
txt = [f"Les résultats de la nuit. Les matchs du {jours[d0.weekday()]} {d0.day} {mois[d0.month - 1]}."]
OUV = ["", "Ensuite, ", "Autre résultat : ", "Plus tard dans la nuit, ", "Et pour finir, "]
for i, m in enumerate(G):
    w, l = (m["ext"], m["dom"]) if m["sExt"] > m["sDom"] else (m["dom"], m["ext"])
    sw, sl = max(m["sExt"], m["sDom"]), min(m["sExt"], m["sDom"])
    top = None
    for e in m["equipes"]:
        for j in e["joueurs"]:
            p = j.get("pts") or 0
            if top is None or p > top[0]:
                top = (p, j["joueur"], j.get("trb") or 0, j.get("ast") or 0)
    (W, _, ws), (_, Lc, _) = gn(w), gn(l)
    o = "" if i == 0 else (OUV[-1] if i == len(G) - 1 and len(G) > 2 else OUV[1 + (i - 1) % 3])
    Wt = (o + (W[0].lower() + W[1:] if o and not o.endswith(": ") else W[0].lower() + W[1:] if o else W)) if o else W
    s = f"{Wt} {'bat' if ws else 'battent'} {Lc}, {sw} à {sl}"
    if m.get("prolongation"):
        s += ", après prolongation"
    s += "."
    if top and top[0] >= 25:
        s += f" {top[1]} a été le grand artisan de la soirée avec {top[0]} points." if top[0] >= 35 else f" {top[1]} termine avec {top[0]} points."
        if sum(1 for x in (top[0], top[2], top[3]) if x >= 10) == 3:
            s += f" Un triple double : {top[2]} rebonds et {top[3]} passes."
    txt.append(s)
txt.append("C'est tout pour cette nuit. Les détails sont sur NBA Mercato. À demain.")
ecrit = "\n\n".join(txt)
out = R / "audio"
out.mkdir(exist_ok=True)
(out / "recap_ecrit.txt").write_text(ecrit + "\n", encoding="utf-8")
(out / "recap.txt").write_text(prononcer(ecrit) + "\n", encoding="utf-8")
(out / "recap.json").write_text(json.dumps({"date": now.date().isoformat(), "nuit": nuit, "matchs": len(G), "mots": len(ecrit.split())}, ensure_ascii=False), encoding="utf-8")
print(f"recap.txt : {len(G)} matchs, {len(ecrit.split())} mots")
