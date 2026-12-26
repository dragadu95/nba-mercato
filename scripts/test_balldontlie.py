#!/usr/bin/env python3
"""Essai ponctuel : la clé BALLDONTLIE est-elle là, et les scores de la saison sont-ils gratuits ?
N'écrit rien et n'affiche pas la clé."""
import json, os, time, urllib.parse, urllib.request

CLE = os.environ.get("BALLDONTLIE_KEY", "")
if not CLE:
    raise SystemExit("BDL: secret absent ou vide")


def appel(**p):
    url = "https://api.balldontlie.io/v1/games?" + urllib.parse.urlencode(p)
    with urllib.request.urlopen(urllib.request.Request(url, headers={"Authorization": CLE, "User-Agent": "pickandscroll-essai"}), timeout=40) as r:
        return json.load(r)


finis, total, curseur = 0, 0, None
try:
    for page in range(20):
        p = {"seasons[]": 2026, "per_page": 100}
        if curseur:
            p["cursor"] = curseur
        d = appel(**p)
        total += len(d["data"])
        finis += sum(1 for g in d["data"] if g.get("status") == "Final")
        curseur = (d.get("meta") or {}).get("next_cursor")
        if page == 0 and d["data"]:
            print("BDL: premier match", min(g["date"][:10] for g in d["data"]))
        if not curseur:
            break
        time.sleep(13)
    print("BDL: saison 2026 :", total, "matchs, dont", finis, "terminés ; liste complète :", not curseur)
except Exception as e:
    print("BDL: échec", type(e).__name__, getattr(e, "code", ""))
