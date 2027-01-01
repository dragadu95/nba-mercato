"""Règles de NBA Pulse, sur des matchs fabriqués."""
from pulse import calculer

E = []


def vu(c, m):
    if not c:
        E.append(m)


def saison(joueurs, n=20, score=lambda i: (110, 100)):
    """joueurs : nom -> fonction(i) -> (points, minutes) ou None s'il ne joue pas."""
    M = {}
    for i in range(n):
        d = "2026-11-%02d" % (i + 1)
        L = []
        for nom, f in joueurs.items():
            v = f(i)
            L.append({"joueur": nom, "absent": "Did Not Play"} if v is None else
                     {"joueur": nom, "pts": v[0], "trb": 4, "ast": 3, "stl": 0, "blk": 0, "fga": 10, "fta": 2, "mp": "%d:00" % v[1]})
        a, b = score(i)
        M[d] = {"date": d, "ext": "A", "dom": "B", "sExt": a, "sDom": b,
                "equipes": [{"equipe": "A", "joueurs": L}, {"equipe": "B", "joueurs": []}]}
    return M


def types(r, nom):
    return {s["type"] for s in r["joueurs"] if s["joueur"] == nom}


r = calculer(saison({
    "Hausse": lambda i: (22 if i >= 15 else 12, 30),
    "Baisse": lambda i: (9 if i >= 15 else 20, 30),
    "UnSoir": lambda i: (45 if i == 19 else 12, 30),
    "Retour": lambda i: None if 10 <= i < 17 else (25 if i >= 17 else 10, 30),
    "Stable": lambda i: (14 + i % 3, 30),
    "Revele": lambda i: (18, 30) if i >= 15 else (4, 12),
    "Absent": lambda i: None if i >= 17 else (30 if i >= 12 else 10, 30),
}))
vu("progression" in types(r, "Hausse"), "hausse nette non détectée")
vu("baisse" in types(r, "Baisse"), "baisse nette non détectée")
vu(types(r, "UnSoir") == {"inhabituel"}, "un seul gros match : %r" % types(r, "UnSoir"))
vu(not types(r, "Retour"), "retour de blessure pris pour une tendance : %r" % types(r, "Retour"))
vu(not types(r, "Stable"), "variation ordinaire signalée : %r" % types(r, "Stable"))
vu("revelation" in types(r, "Revele") and "role" in types(r, "Revele"), "révélation : %r" % types(r, "Revele"))
vu(not types(r, "Absent"), "joueur absent des derniers matchs signalé")
s = [x for x in r["joueurs"] if x["joueur"] == "Hausse" and x["type"] == "progression"][0]
vu(s["chiffres"][0] == ["Points", 22.0, 12.0, 12.0] and s["recent"]["n"] == 5 and s["saison"] == 15, "chiffres justificatifs faux : %r" % s)
vu(not calculer(saison({"Neuf": lambda i: (30 if i >= 4 else 5, 30)}, n=9))["joueurs"], "petit échantillon accepté")
vu(not calculer(saison({}, n=14))["equipes"], "équipe : moins de 15 matchs acceptés")
r = calculer(saison({}, n=25, score=lambda i: (125, 100) if i >= 15 else (100, 105)))
T = {(s["equipe"], s["type"]) for s in r["equipes"]}
vu(("A", "forme") in T and ("B", "difficulte") in T and ("A", "attaque_hausse") in T, "équipes : %r" % T)
J = calculer(saison({"Jeune": lambda i: (22 if i >= 15 else 12, 30)}), [{"nom": "Jeune", "naissance": "2006-01-01"}])["joueurs"]
vu(J and all(s["jeune"] for s in J), "jeune joueur non repéré")

print("NBA Pulse : " + ("%d échec(s)\n  - %s" % (len(E), "\n  - ".join(E)) if E else "règles vérifiées"))
raise SystemExit(1 if E else 0)
