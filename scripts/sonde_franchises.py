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
    h = p.find('"pageHeaderViewModel"')
    badge = [s for s in ("CHECK_CIRCLE_FILLED", "BADGE_STYLE_TYPE_VERIFIED", "AUDIO_BADGE") if h >= 0 and s in p[h:h + 4000]]
    print(f"RES {nom} /{chemin} -> {m.group(1) if m else None} ok={bool(m) and m.group(1) == attendu} badge={badge} ailleurs={[s for s in ('CHECK_CIRCLE_FILLED','BADGE_STYLE_TYPE_VERIFIED') if s in p]} taille={len(p)}")
