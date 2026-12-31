#!/usr/bin/env python3
"""Sonde temporaire : les adresses YouTube des sites officiels désignent-elles bien les chaînes retenues ? Lecture seule."""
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
    hits = list(re.finditer("CHECK_CIRCLE_FILLED", p))
    entete = [x for x in hits if re.search(r'"startIndex":%d\b' % len(nom), p[max(0, x.start() - 300):x.start() + 100])]
    proche = [x for x in hits if cid and cid in p[max(0, x.start() - 600):x.start() + 600]]
    print(f"RES {nom} | ok={ok} id={cid} titre={t.group(1) if t else None!r} hits={len(hits)} entete={len(entete)} proche={len(proche)}")
    if not entete:
        for x in hits[:4]:
            print("RES   ctx", nom, p[max(0, x.start() - 300):x.start() + 40].replace("\n", " "))
