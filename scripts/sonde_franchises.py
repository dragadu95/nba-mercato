#!/usr/bin/env python3
"""Sonde temporaire : les chaînes YouTube des franchises. Lecture seule, rien n'est enregistré."""
import json, os, re, urllib.parse, urllib.request, datetime as dt
import videos as V

HANDLES = {"Atlanta Hawks": "hawks", "Boston Celtics": "celtics", "Brooklyn Nets": "brooklynnets", "Charlotte Hornets": "hornets",
           "Chicago Bulls": "chicagobulls", "Cleveland Cavaliers": "cavs", "Dallas Mavericks": "dallasmavs", "Denver Nuggets": "nuggets",
           "Detroit Pistons": "detroitpistons", "Golden State Warriors": "warriors", "Houston Rockets": "houstonrockets", "Indiana Pacers": "pacers",
           "LA Clippers": "laclippers", "Los Angeles Lakers": "lakers", "Memphis Grizzlies": "memgrizz", "Miami Heat": "miamiheat",
           "Milwaukee Bucks": "bucks", "Minnesota Timberwolves": "timberwolves", "New Orleans Pelicans": "pelicansnba", "New York Knicks": "nyknicks",
           "Oklahoma City Thunder": "okcthunder", "Orlando Magic": "orlandomagic", "Philadelphia 76ers": "sixers", "Phoenix Suns": "suns",
           "Portland Trail Blazers": "trailblazers", "Sacramento Kings": "sacramentokings", "San Antonio Spurs": "spurs",
           "Toronto Raptors": "raptors", "Utah Jazz": "utahjazz", "Washington Wizards": "washingtonwizards"}
CLE = os.environ["YOUTUBE_API_KEY"].strip()


def api(chemin, **p):
    req = urllib.request.Request(f"https://www.googleapis.com/youtube/v3/{chemin}?" + urllib.parse.urlencode(p), headers={"X-goog-api-key": CLE})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


ALTS = {"Atlanta Hawks": ["atlantahawks", "ATLHawks"], "Dallas Mavericks": ["mavs", "dallasmavericks"], "Denver Nuggets": ["denvernuggets", "Nuggets"],
        "Detroit Pistons": ["pistons", "DetroitPistonsNBA"], "Houston Rockets": ["rockets", "HoustonRocketsNBA"], "Memphis Grizzlies": ["memphisgrizzlies", "grizzlies", "MemGrizz"],
        "New Orleans Pelicans": ["pelicans", "neworleanspelicans", "PelicansNBA"], "Toronto Raptors": ["torontoraptors", "TorontoRaptorsOfficial"],
        "Sacramento Kings": ["kings", "SacramentoKingsNBA"]}

wd = 'SELECT ?tLabel ?c WHERE { ?t wdt:P118 wd:Q155223; wdt:P2397 ?c. SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }'
W = {}
try:
    req = urllib.request.Request("https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": wd, "format": "json"}), headers={"User-Agent": "pickandscroll-sonde/1.0"})
    for b in json.load(urllib.request.urlopen(req, timeout=60))["results"]["bindings"]:
        W.setdefault(b["tLabel"]["value"], []).append(b["c"]["value"])
except Exception as e:  # noqa: BLE001
    print("ECHEC wikidata", e)
for equipe, hs in ALTS.items():
    for h in hs:
        try:
            it = api("channels", part="snippet,statistics", forHandle="@" + h).get("items") or []
            if it: print(f"ALT {equipe} @{h} {it[0]['id']} {it[0]['snippet']['title']!r} abonnés={it[0]['statistics'].get('subscriberCount')}")
        except Exception as e:  # noqa: BLE001
            print("ECHEC alt", h, e)
for equipe in HANDLES:
    for cid in W.get(equipe, []):
        try:
            it = api("channels", part="snippet,statistics", id=cid).get("items") or []
            if it: print(f"WD {equipe} {cid} {it[0]['snippet']['title']!r} abonnés={it[0]['statistics'].get('subscriberCount')}")
        except Exception as e:  # noqa: BLE001
            print("ECHEC wd", cid, e)
raise SystemExit
noms = V.catalogue_joueurs()
for equipe, h in HANDLES.items():
    try:
        it = api("channels", part="snippet,statistics", forHandle="@" + h).get("items") or []
        if not it:
            print(f"ECHEC {equipe} @{h} : handle inconnu"); continue
        cid, titre, abonnes = it[0]["id"], it[0]["snippet"]["title"], int(it[0]["statistics"].get("subscriberCount", 0))
        page = V.get("https://www.youtube.com/@" + h, essais=1) or ""
        badge = "BADGE_STYLE_TYPE_VERIFIED" in page or '"tooltip":"Verified"' in page or '"tooltip":"Validé"' in page
        L, err = V.flux({"nom": titre, "id": cid}, dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=10))
        if L is None:
            print(f"ECHEC {equipe} @{h} {cid} {titre!r} : {err}"); continue
        R = api("videos", part="status,contentDetails", id=",".join(v["youtubeId"] for v in L)).get("items", []) if L else []
        ok, motifs = {}, {}
        for x in R:
            st, cd = x.get("status", {}), x.get("contentDetails", {})
            z, s = cd.get("regionRestriction", {}), V.duree(cd.get("duration"))
            m = ("privée" if st.get("privacyStatus") != "public" else "non intégrable" if not st.get("embeddable") else "enfants" if st.get("madeForKids")
                 else "bloquée FR" if "FR" in z.get("blocked", []) or "allowed" in z and "FR" not in z["allowed"] else "trop courte" if s < 45 else "trop longue" if s > 3600 else "")
            if m: motifs[m] = motifs.get(m, 0) + 1
            else: ok[x["id"]] = s
        avec_j = avec_c = 0; exemples = []
        for v in L:
            if v["youtubeId"] not in ok: continue
            j, c = V.joueurs_de(v["titre"], noms), V.classer(dict(v, chaine="NBA"), noms)
            avec_j += bool(j); avec_c += bool(j and c)
            if j and len(exemples) < 3: exemples.append(f"{v['youtubeId']} {ok[v['youtubeId']]}s {v['titre'][:70]!r}")
        ages = [v["publie"][:10] for v in L]
        print(f"OK {equipe} @{h} {cid} {titre!r} abonnés={abonnes} badge={badge} flux={len(L)} depuis={min(ages) if ages else '-'} lisibles={len(ok)} joueur={avec_j} joueur+catégorie={avec_c} refus={motifs}")
        for e in exemples: print("    ex", e)
    except Exception as e:  # noqa: BLE001
        print(f"ECHEC {equipe} @{h} : {type(e).__name__} {e}")
