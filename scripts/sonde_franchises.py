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


from collections import Counter
SLUGS = {"LA Clippers": "clippers", "Portland Trail Blazers": "blazers", "Philadelphia 76ers": "sixers"}
IDS = {"Atlanta Hawks": "@ATLHawks", "Denver Nuggets": "UCl8hzdP5wVlhuzNG3WCJa1w", "Memphis Grizzlies": "UCCK5EpWKYrAmILfaZThCV-Q",
       "New Orleans Pelicans": "UCHvG7tf62PwI04ZRfoptRSw", "Toronto Raptors": "@torontoraptors"}
noms = V.catalogue_joueurs()
tous, avec_cat = Counter(), Counter()
total = Counter()
for equipe, h in HANDLES.items():
    slug = SLUGS.get(equipe, equipe.split()[-1].lower())
    site = V.get("https://www.nba.com/" + slug, essais=1) or ""
    liens = sorted(set(re.findall(r'youtube\.com/((?:@|channel/|user/|c/)?[A-Za-z0-9_\-]+)', site)) - {"watch", "embed", "vi"})[:5]
    ref = IDS.get(equipe, "@" + h)
    try:
        q = {"forHandle": ref} if ref.startswith("@") else {"id": ref}
        it = api("channels", part="snippet,statistics", **q).get("items") or []
        if not it or int(it[0]["statistics"].get("subscriberCount", 0)) < 20000:
            print(f"ABSENTE {equipe} site={len(site)} liens={liens}"); continue
        cid = it[0]["id"]
        L, err = V.flux({"nom": equipe, "id": cid}, dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=10))
        R = api("videos", part="status,contentDetails", id=",".join(v["youtubeId"] for v in L)).get("items", []) if L else []
        ok = set()
        for x in R:
            st, cd = x.get("status", {}), x.get("contentDetails", {})
            z = cd.get("regionRestriction", {})
            if (st.get("privacyStatus") == "public" and st.get("embeddable") and not st.get("madeForKids") and "FR" not in z.get("blocked", [])
                    and ("allowed" not in z or "FR" in z["allowed"]) and 45 <= V.duree(cd.get("duration")) <= 3600):
                ok.add(x["id"])
        n = 0; premier = ""
        for v in L or []:
            if v["youtubeId"] not in ok: continue
            j = V.joueurs_de(v["titre"], noms)
            if not j: continue
            n += 1; premier = premier or v["youtubeId"]
            c = V.classer(dict(v, chaine="NBA"), noms)
            for nom in j:
                tous[str(nom)] += 1
                if c: avec_cat[str(nom)] += 1
            total["cat" if c else "sans"] += 1
        print(f"CH {equipe} {cid} {it[0]['snippet']['title']!r} flux={len(L or [])} lisibles={len(ok)} joueur={n} test={premier} liens={liens}")
    except Exception as e:  # noqa: BLE001
        print(f"ECHEC {equipe} : {type(e).__name__} {e}")
print("TOTAL", dict(total), "joueurs", len(tous), "avec catégorie", len(avec_cat))
print("TOP", tous.most_common(15))
try:
    A = json.load(open("data/videos/archive.json"))
except Exception:  # noqa: BLE001
    A = None
raise SystemExit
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
