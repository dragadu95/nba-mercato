#!/usr/bin/env python3
"""Introduction de la fiche Wikipédia en français (CC BY-SA 4.0) des joueurs de Découvrir.
Usage : python3 portraits_wiki.py <daily/joueurs.json> <sortie.json>"""
import json, sys, time, urllib.parse, urllib.request

def lire(base, p):
    req = urllib.request.Request(base + "?" + urllib.parse.urlencode({**p, "format": "json"}),
                                 headers={"User-Agent": "PickAndScroll/1.0 (https://pickandscroll.fr)"})
    for essai in range(5):
        time.sleep(1)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            print("WIKI échec", type(e).__name__, getattr(e, "code", ""), flush=True)
            time.sleep(20 * (essai + 1))
    sys.exit("WIKI service indisponible")

ids = [p["id"] for p in json.load(open(sys.argv[1], encoding="utf-8"))["joueurs"]]
titres = {}
for i in range(0, len(ids), 50):
    d = lire("https://www.wikidata.org/w/api.php", {"action": "wbgetentities", "ids": "|".join(ids[i:i + 50]), "props": "sitelinks", "sitefilter": "frwiki"})
    for q, e in d.get("entities", {}).items():
        t = (e.get("sitelinks") or {}).get("frwiki", {}).get("title")
        if t:
            titres[t] = q
out, L = {}, list(titres)
for i in range(0, len(L), 20):
    d = lire("https://fr.wikipedia.org/w/api.php", {"action": "query", "prop": "extracts", "exintro": 1, "explaintext": 1, "exlimit": 20, "titles": "|".join(L[i:i + 20])})
    for pg in d["query"]["pages"].values():
        t, x = pg.get("title"), (pg.get("extract") or "").strip()
        if t in titres and x:
            out[titres[t]] = {"titre": t, "texte": x[:1500]}
json.dump({"source": "Wikipédia en français, CC BY-SA 4.0", "joueurs": out}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("WIKI portraits", len(out), "sur", len(ids))
