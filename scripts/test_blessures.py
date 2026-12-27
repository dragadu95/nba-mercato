#!/usr/bin/env python3
"""Indisponibilités : statuts, dates de retour jamais inventées, historique."""
import datetime as dt
import sys

import blessures as b

E = {1: "Boston Celtics"}
L = lambda s, r=None: [{"player": {"first_name": "Jean", "last_name": "Test", "team_id": 1}, "status": s, "return_date": r, "description": "texte source"}]
j = dt.datetime(2026, 12, 27, 12)
a = b.construire(L("Day-To-Day"), E, {}, j)
c = b.construire(L("Out", "Jan 17"), E, a, j + dt.timedelta(days=2))
d = b.construire([], E, c, j + dt.timedelta(days=3))
x = c["joueurs"]["Jean Test"]
cas = [a["joueurs"]["Jean Test"]["etat"] == "incertain", a["joueurs"]["Jean Test"]["retour"] == "",
       x["etat"] == "absent", x["retour"] == "2027-01-17", len(x["historique"]) == 2,
       "description" not in x and "texte source" not in str(c),
       b.retour("sometime", j.date()) == "", b.retour("Feb 30", j.date()) == "",
       d["joueurs"] == {} and d["sortis"]["Jean Test"]["sorti"] == "2026-12-30",
       b.construire(L("Out", "Jan 17"), E, c, j + dt.timedelta(days=4))["joueurs"]["Jean Test"]["historique"] == x["historique"],
       b.construire(L("Available"), E, {}, j)["joueurs"] == {},
       b.retour("2027-01-07", j.date()) == "2027-01-07", b.retour("2027-07-01", j.date()) == "", b.retour("2027-02-30", j.date()) == ""]
ko = [i for i, ok in enumerate(cas) if not ok]
print(f"Blessures : {len(cas) - len(ko)} cas réussis sur {len(cas)}", ko or "")
sys.exit(1 if ko else 0)
