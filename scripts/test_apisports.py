#!/usr/bin/env python3
"""Essai ponctuel : que donne l'offre gratuite d'API-NBA pour la saison en cours ?
N'écrit aucun fichier et n'affiche ni la clé ni le compte (journal public)."""
import datetime as dt, json, os, time, urllib.parse, urllib.request

CLE = os.environ.get("API_SPORTS_KEY", "")


def appel(chemin, **p):
    time.sleep(7)
    url = "https://v2.nba.api-sports.io" + chemin + ("?" + urllib.parse.urlencode(p) if p else "")
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"x-apisports-key": CLE}), timeout=40) as r:
            d = json.load(r)
    except Exception as e:
        print(chemin, p, "échec", type(e).__name__, getattr(e, "code", ""))
        return []
    rep = d.get("response") or []
    if chemin != "/status":
        print(chemin, p, "->", len(rep), "résultats ; erreurs :", d.get("errors") or "aucune")
    return rep


if not CLE:
    raise SystemExit("secret API_SPORTS_KEY absent")
s = appel("/status")
if isinstance(s, dict):
    print("offre :", (s.get("subscription") or {}).get("plan"), "; appels du jour :", s.get("requests"))
for vieux in ("2026-12-23", "2026-11-01"):
    g = appel("/games", date=vieux)
    g = [x for x in g if x.get("league") == "standard"]
    if g:
        appel("/players/statistics", game=g[0]["id"])
finis = []
hier = dt.datetime.now(dt.timezone.utc).date()
for j in (1, 0):
    g = appel("/games", date=str(hier - dt.timedelta(days=j)))
    finis += [x for x in g if (x.get("status") or {}).get("long") == "Finished" and x.get("league") == "standard"]
appel("/games", league="standard", season=2026)
appel("/standings", league="standard", season=2026)
print("matchs NBA terminés trouvés :", len(finis))
if finis:
    lignes = appel("/players/statistics", game=finis[0]["id"])
    if lignes:
        print("saison du match :", finis[0].get("season"))
        print("champs remplis :", sorted(k for k, v in lignes[0].items() if v not in (None, "")))
