#!/usr/bin/env python3
"""Sonde temporaire : les adresses YouTube des sites officiels désignent-elles bien les chaînes retenues ? Lecture seule."""
import json
import re
import videos as V

L = {
 "Cleveland Cavaliers": ("Cavs", "UCOdS-I1sYkKWhtTjMUWP_TA"),
 "Golden State Warriors": ("warriors", "UCeYc_OjHs3QNxIjti2whKzg"),
 "New Orleans Pelicans": ("channel/UCHvG7tf62PwI04ZRfoptRSw", "UCHvG7tf62PwI04ZRfoptRSw"),
 "Philadelphia 76ers": ("user/philadelphia76ers", "UC5qJUyng_ezl0TVjVJFqtfQ"),
 "Oklahoma City Thunder": ("channel/UCpXdQhy6kb5CTD8hKlmOL3w", "UCpXdQhy6kb5CTD8hKlmOL3w"),
 "Utah Jazz": ("channel/UCv9iSdeI9IzWfV8yTDsMYWA", "UCv9iSdeI9IzWfV8yTDsMYWA"),
 "Minnesota Timberwolves": ("timberwolves", "UCXWDN5NKVFgnPt25CMh98Cg"),
 "Denver Nuggets": ("DenverNuggets", "UCl8hzdP5wVlhuzNG3WCJa1w"),
 "Orlando Magic": ("NBAOrlandoMagic", "UCxHFH-yfbhUrsWY4prPx3oQ"),
 "San Antonio Spurs": ("channel/UCEZHE-0CoHqeL1LGFa2EmQw", "UCEZHE-0CoHqeL1LGFa2EmQw"),
 "Toronto Raptors": ("user/torontoraptors", "UCYBFE432C2AmNRDGEXE4uVg"),
 "Boston Celtics": ("celtics", "UCMfT9dr6xC_RIWoA9hI0meQ"),
 "Los Angeles Lakers": ("channel/UC8CSt-oVqy8pUAoKSApTxQw", "UC8CSt-oVqy8pUAoKSApTxQw"),
 "Dallas Mavericks": ("dallasmavericks", ""),
 "Detroit Pistons": ("user/DetPistonsOfficial", ""),
 "Houston Rockets": ("channel/UCVD7l69MVGFq_wzQvbk9HbQ", "UCVD7l69MVGFq_wzQvbk9HbQ"),
 "Miami HEAT": ("miamiheat", "UC8bZbiKoPNRi3taABIaFeBw"),
 "Sacramento Kings": ("channel/UCSgFigczGdNMilV1K23JgUQ", "UCSgFigczGdNMilV1K23JgUQ"),
}
for nom, (chemin, attendu) in L.items():
    p = V.get("https://www.youtube.com/" + chemin, essais=2) or ""
    m = re.search(r'<link rel="canonical" href="https://www\.youtube\.com/channel/([\w-]{24})"', p)
    cid = m.group(1) if m else ""
    t = re.search(r'<meta property="og:title" content="([^"]*)"', p)
    ok = bool(cid) and (cid == attendu or not attendu)
    badge = False; texte = ""
    d = re.search(r"ytInitialData = (\{.*?\});</script>", p, re.S)
    if d:
        try:
            h = json.loads(d.group(1))["header"]["pageHeaderRenderer"]["content"]["pageHeaderViewModel"]["title"]["dynamicTextViewModel"]["text"]
            texte = h.get("content", "")
            badge = "CHECK_CIRCLE_FILLED" in json.dumps(h)
        except Exception as e:
            texte = "ERREUR " + type(e).__name__
    print(f"RES {nom} | ok={ok} id={cid} entete={texte!r} badge={badge}")
