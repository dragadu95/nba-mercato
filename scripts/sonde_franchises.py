#!/usr/bin/env python3
"""Sonde temporaire : les adresses YouTube des sites officiels désignent-elles bien les chaînes retenues ? Lecture seule."""
import re
import videos as V

L = {"Knicks": ("user/nyknicks", "UC0hb8f0OXHEzDrJDUq-YVVw"), "Suns": ("c/suns", "UCLxlWVVHz2a8SdCfxzVXzQw"),
     "Bucks": ("bucks", "UCRZDEVva3Z8h_Q0VetTgDUA"), "Hawks": ("atlhawks", "UCpfcwELvR1wtcRJ0UxNXHYw"),
     "Blazers": ("user/portlandtrailblazers", "UCXk66yyzXo7-2M1BMqLhltQ")}
for nom, (chemin, attendu) in L.items():
    p = V.get("https://www.youtube.com/" + chemin, essais=2) or ""
    m = re.search(r'<link rel="canonical" href="https://www\.youtube\.com/channel/([\w-]{24})"', p)
    print(f"RES {nom} ok={bool(m) and m.group(1) == attendu}")
    for x in list(re.finditer("CHECK_CIRCLE_FILLED|BADGE_STYLE_TYPE_VERIFIED", p))[:4]:
        print("RES   ctx", nom, p[max(0, x.start() - 300):x.start() + 40].replace("\n", " "))
