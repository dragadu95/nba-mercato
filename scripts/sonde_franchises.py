#!/usr/bin/env python3
"""Sonde temporaire : les adresses YouTube des sites officiels désignent-elles bien les chaînes retenues ? Lecture seule."""
import re
import videos as V

L = {"Pacers": ("c/Pacers", "UCUQDCnAwU-35cOo8WCzg6zA"), "Wizards": ("c/WashingtonWizards", "UChvzoBPvORuNGtHTMzjUsIQ"),
     "Grizzlies": ("memphisgrizzlies", "UCCK5EpWKYrAmILfaZThCV-Q"), "Clippers": ("laclippers", "UCoK6pw3iIVF9WAWnQd3hj-g"),
     "Nets": ("channel/UCTenKHt0h3VjdMvRWP6Lbvw", "UCTenKHt0h3VjdMvRWP6Lbvw"),
     "Hornets": ("channel/UCPhFI5lIFnSggz7HgY9UuuQ", "UCPhFI5lIFnSggz7HgY9UuuQ"), "Bulls": ("chicagobulls", "UCvZi1jVVZ2yq0k5kkjzmuGw")}
for nom, (chemin, attendu) in L.items():
    p = V.get("https://www.youtube.com/" + chemin, essais=2) or ""
    m = re.search(r'<link rel="canonical" href="https://www\.youtube\.com/channel/([\w-]{24})"', p)
    print(f"RES {nom} ok={bool(m) and m.group(1) == attendu}")
    for x in list(re.finditer("CHECK_CIRCLE_FILLED|BADGE_STYLE_TYPE_VERIFIED", p))[:4]:
        print("RES   ctx", nom, p[max(0, x.start() - 300):x.start() + 40].replace("\n", " "))
