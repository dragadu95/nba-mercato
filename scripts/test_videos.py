#!/usr/bin/env python3
"""Contrôle des vidéos, sans réseau : titres, rattachement au match, droits, France, durée, pannes."""
import datetime as dt
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import videos as V  # noqa: E402

NOW = dt.datetime(2026, 12, 30, 12, tzinfo=dt.timezone.utc)
JOURS = {"2026-12-29": [{"ext": "Los Angeles Lakers", "dom": "Phoenix Suns"}, {"ext": "LA Clippers", "dom": "Indiana Pacers"}],
         "2026-12-28": [{"ext": "Miami Heat", "dom": "Boston Celtics"}], "2026-12-27": [{"ext": "Boston Celtics", "dom": "Miami Heat"}]}
echecs = []


def vu(nom, a, b):
    if a != b:
        echecs.append(f"{nom} : {a!r} au lieu de {b!r}")


def v(titre, chaine="NBA", i="AAAAAAAAAAA", pub="2026-12-30T06:00:00+00:00", **k):
    return dict({"youtubeId": i, "titre": titre, "chaine": chaine, "publie": pub, "equipes": V.equipes(titre)}, **k)


BON = "LAKERS at SUNS | FULL GAME HIGHLIGHTS | December 29, 2026"
for t, m in ((BON, "2026-12-29|Phoenix Suns"), ("Résumé : LAKERS @ SUNS, quel final !", "2026-12-29|Phoenix Suns"),
             ("LA CLIPPERS at INDIANA PACERS | FULL GAME HIGHLIGHTS", "2026-12-29|Indiana Pacers"),
             ("LAKERS at SUNS | FULL GAME HIGHLIGHTS | December 25, 2026", None), ("LAKERS at SUNS | FULL GAME HIGHLIGHTS | 2019", None),
             ("HEAT at CELTICS | FULL GAME HIGHLIGHTS | December 28, 2026", "2026-12-28|Boston Celtics"),
             ("Final 5:17 INSANE ENDING Clippers at Pacers | December 29, 2026", None), ("SGA with 40 PTS vs Bucks | Full Highlights", None),
             ("Luka Leads Lakers Past Suns | Full Highlights", None), ("THROWBACK: Lakers at Suns | Full Game Highlights", None),
             ("Résumé : FENERBAHCE - PANATHINAIKOS", None), ("Résumé : KNICKS @ BULLS", None)):
    vu(t, V.match_de(v(t), JOURS), m)


# deux matchs possibles entre les mêmes équipes : on ne choisit pas
vu("deux matchs possibles", V.match_de(v("HEAT at CELTICS | FULL GAME HIGHLIGHTS", pub="2026-12-29T06:00:00+00:00"), JOURS), None)


def x(**k):
    d = {"id": "AAAAAAAAAAA", "snippet": {"channelId": V.PAR_NOM["NBA"]["id"]}, "status": {"privacyStatus": "public", "embeddable": True, "madeForKids": False},
         "contentDetails": {"duration": "PT9M41S"}}
    for c, y in k.items():
        d[c] = {**d[c], **y}
    return d


vu("durée", V.juger(x(), "NBA"), (True, 581, ""))
for nom, rep in (("privée", x(status={"privacyStatus": "unlisted"})), ("non intégrable", x(status={"embeddable": False})), ("enfants", x(status={"madeForKids": True})),
                 ("autre chaîne", x(snippet={"channelId": "UCxxxxxxxxxxxxxxxxxxxxxx"})), ("bloquée FR", x(contentDetails={"regionRestriction": {"blocked": ["DE", "FR"]}})),
                 ("FR absente", x(contentDetails={"regionRestriction": {"allowed": ["US"]}})), ("aucun pays", x(contentDetails={"regionRestriction": {"allowed": []}})),
                 ("trop courte", x(contentDetails={"duration": "PT20S"})), ("direct sans fin", x(contentDetails={"duration": "P0D"})), ("supprimée", None)):
    vu(nom, V.juger(rep, "NBA")[0], False)
vu("autorisée en France", V.juger(x(contentDetails={"regionRestriction": {"allowed": ["FR"]}}), "NBA")[0], True)

OUI, NON, MUET = lambda _: True, lambda _: False, lambda _: None
API = lambda *R: (lambda ids: {"items": list(R)})
PANNE = lambda ids: None


def ids(cand, anc=(), cle="k", o=OUI, a=PANNE):
    L, _ = V.trier(cand, list(anc), JOURS, cle, o, a, NOW)
    return [y["youtubeId"] for y in L]


PV = lambda **k: v("Résumé : LAKERS @ SUNS", "Prime Video Sport France", "PPPPPPPPPPP", **k)
vu("nouvelle chaîne, tout bon", ids([v(BON)], a=API(x())), ["AAAAAAAAAAA"])
vu("nouvelle chaîne sans clé", ids([v(BON)], cle=""), [])
vu("nouvelle chaîne, API muette", ids([v(BON)]), [])
vu("nouvelle chaîne, oEmbed refusé", ids([v(BON)], o=NON, a=API(x())), [])
vu("nouvelle chaîne, oEmbed muet", ids([v(BON)], o=MUET, a=API(x())), [])
vu("NBA : le Top 10 est admis", ids([v("NBA's Top 10 Plays of the Night | December 29, 2026")], a=API(x())), ["AAAAAAAAAAA"])
vu("NBA : titre non reconnu", ids([v("Arena tour in Paris")], a=API(x())), [])
vu("NBA : hors sujet", ids([v("Top 10 WNBA Plays")], a=API(x())), [])
vu("NBA Europe : match seulement", ids([v("TOP 10 PLAYS", "NBA Europe")], a=API(x(snippet={"channelId": V.PAR_NOM["NBA Europe"]["id"]}))), [])
NOMS = {" anthony edwards ": "Anthony Edwards", " victor wembanyama ": "Victor Wembanyama"}
K = lambda t: [y["youtubeId"] for y in V.trier([v(t, "New York Knicks")], [], JOURS, "k", OUI, API(x(snippet={"channelId": V.PAR_NOM["New York Knicks"]["id"]})), NOW, NOMS)[0]]
vu("franchise : joueur et type reconnus", K("Anthony Edwards Highlights"), ["AAAAAAAAAAA"])
vu("franchise : point presse", K("Media Availability: Anthony Edwards"), ["AAAAAAAAAAA"])
vu("franchise : sans joueur", K("Best plays of the week"), [])
vu("franchise : hommage", K("Anthony Edwards Tribute Video Highlights"), [])
vu("franchise : anniversaire", K("Happy Birthday Anthony Edwards Highlights"), [])
L, _ = V.trier([v(v(BON)["titre"] + " Anthony Edwards", "New York Knicks")], [], JOURS, "k", OUI, API(x(snippet={"channelId": V.PAR_NOM["New York Knicks"]["id"]})), NOW, NOMS)
vu("franchise : jamais un résumé de match", [y.get("match") for y in L if y.get("match")], [])
C = lambda t, c="NBA": V.classer(v(t, c), NOMS)
vu("catégorie et joueur", (C("Anthony Edwards' Best Dunks").get("cat"), C("Anthony Edwards' Best Dunks").get("joueurs")), ("dunks", ["Anthony Edwards"]))
vu("surnom", C("Wemby postgame interview").get("joueurs"), ["Victor Wembanyama"])
vu("nom de famille seul ambigu : rien", C("Edwards highlights").get("joueurs"), [])
vu("Prime hors basket", C("Le débat : PSG - OM", "Prime Video Sport France"), {})
vu("archive signalée", C("Classic dunks of 1996").get("ancien"), True)
vu("date de l'événement", C("Top 10 Plays | December 28, 2026").get("evenement"), "2026-12-28")
vu("chaîne hors liste", ids([v(BON, "House of Highlights")], a=API(x())), [])
vu("diffuseur sans clé", ids([PV()], cle=""), ["PPPPPPPPPPP"])
vu("diffuseur, oEmbed muet", ids([PV()], cle="", o=MUET), [])
vu("diffuseur bloqué en France", ids([PV()], a=API({**x(snippet={"channelId": V.CHAINES[0]["id"]}, contentDetails={"regionRestriction": {"blocked": ["FR"]}}), "id": "PPPPPPPPPPP"})), [])
connue = PV(lecture=True, controle="2026-12-30T05:00Z")
vu("connue, YouTube muet", ids([], [connue], cle="", o=MUET), ["PPPPPPPPPPP"])
vu("connue, devenue indisponible", ids([], [connue], cle="", o=NON), [])
vu("connue, muette depuis 2 jours", ids([], [dict(connue, controle="2026-12-28T05:00Z")], cle="", o=MUET), [])
vu("au-delà de 8 jours", ids([PV(pub="2026-12-21T06:00:00+00:00")], cle=""), [])
vu("7 jours", ids([PV(pub="2026-12-23T06:00:00+00:00")], cle=""), ["PPPPPPPPPPP"])
L, _ = V.trier([v(BON), v(BON)], [], JOURS, "k", OUI, API(x()), NOW)
vu("sans doublon, durée réelle", [(y["youtubeId"], y["duree"], y["match"]) for y in L], [("AAAAAAAAAAA", 581, "2026-12-29|Phoenix Suns")])
# NBA Showtime : les sept joueurs suivis, à partir de titres tels que les chaînes les écrivent
P7 = ["Damian Lillard", "Stephen Curry", "Seth Curry", "Nikola Jokić", "Devin Booker", "Anthony Edwards", "Victor Wembanyama", "Alexandre Sarr", "Mikal Bridges", "Miles Bridges"]
N7 = {V.plat(n): n for n in P7}
for t, attendu in (("Damian Lillard Highlights (24 PTS, 3 AST) | Trail Blazers 132, Brooklyn Nets 118", ["Damian Lillard"]),
                   ("MONSIEUR LILLARD EN MODE PATRON 🏀", ["Damian Lillard"]), ("COUNT ’EM! Every Steph Curry 4-Point Play", ["Stephen Curry"]),
                   ("S. Curry drops 40", []), ("A. Edwards drops 40", ["Anthony Edwards"]), ("Curry drops 40", []), ("Nikola Jokic 32 Points", ["Nikola Jokić"]), ("JOKIC en mode record", ["Nikola Jokić"]),
                   ("Devin Booker DROPS 32 PTS", ["Devin Booker"]), ("Ant Edwards poster dunk", ["Anthony Edwards"]), ("Wemby égale un record", ["Victor Wembanyama"]),
                   ("🔥 Alex Sarr s’est régalé face aux Blazers !", ["Alexandre Sarr"]), ("Bridges Highlights", []),
                   ("“Wemby is unreal” | Devin Booker Postgame Media", ["Devin Booker"])):
    vu("joueurs : " + t, V.joueurs_de(t, N7), attendu)
C7 = lambda t, c="NBA": V.classer(v(t, c), N7)
for t, cat in (("Victor Wembanyama Best Blocks of the Night", "defense"), ("Jokic Best Assists vs. Suns", "passes"), ("Devin Booker Crossover", "dribbles"),
               ("Curry buzzer beater", "tirs"), ("Damian Lillard Postgame Interview", "interview"), ("Christian Sarr Speaks on Big Performance", "interview"),
               ("Jayson Tatum STEAL THE SHOW", "perf")):
    vu("catégorie : " + t, C7(t).get("cat"), cat)
vu("Prime : performance en français", C7("🔥 Alex Sarr s’est régalé face aux Blazers !", "Prime Video Sport France").get("cat"), "perf")
vu("Prime : compilation de dunks", (C7("REVIVEZ LES 5 DES PLUS GROS DUNKS DE 2026 SUR PRIME VIDEO !", "Prime Video Sport France").get("cat"),
                                    C7("REVIVEZ LES 5 DES PLUS GROS DUNKS DE 2026", "Prime Video Sport France").get("compil")), ("dunks", True))
vu("compilation annuelle : pas un événement de la nuit", (C("TOP 10 HANDLES OF 2026").get("compil"), C("TOP 10 HANDLES OF 2026").get("evenement")), (True, None))
for t, d in (("Highlights | 12.29.26", "2026-12-29"), ("Postgame | 12/29/2026", "2026-12-29"), ("Interview | Dec. 29, 2026", "2026-12-29"), ("13/45/26", None), ("Lakers 132-118", None)):
    vu("date : " + t, str(V.date_anglaise(t)) if V.date_anglaise(t) else None, d)
F = {"Devin Booker": (7, "Phoenix Suns"), "Alexandre Sarr": (8, "Washington Wizards")}
x1 = v("Devin Booker DROPS 32 PTS | Player Highlights vs Golden State Warriors", "Phoenix Suns", joueurs=["Devin Booker"], cat="perf")
V.associer(x1, F)
vu("franchise, joueur, adversaire", (x1.get("franchise"), x1.get("equipe"), x1.get("adversaire"), x1.get("ids")), ("Phoenix Suns", "Phoenix Suns", "Golden State Warriors", [7]))
x2 = v("Devin Booker Highlights", "Washington Wizards", joueurs=["Devin Booker"], cat="actions")
V.associer(x2, F)
vu("équipe non établie : rien", x2.get("equipe"), None)
JR = {"2026-12-29": [{"ext": "Phoenix Suns", "dom": "Golden State Warriors"}]}
vu("extrait rattaché à son match", V.rencontre_de(x1, JR), "2026-12-29|Golden State Warriors")
vu("date qui ne correspond pas", V.rencontre_de(dict(x1, evenement="2026-12-25"), JR), None)
vu("une seule équipe : aucun match", V.rencontre_de(v("Devin Booker Highlights", "NBA", cat="actions"), JR), None)
court = v("Zion Williamson Highlights vs. Brooklyn Nets", i="c", joueurs=["Zion"], cat="actions", duree=142)
autre = v("Zion shows out vs. Brooklyn Nets", i="d", joueurs=["Zion"], cat="actions", duree=142)
long_ = v("TOP 10 HANDLES OF 2026 🔥", i="e", duree=178)
bref = v("TOP 10 HANDLES OF 2026 🍿", i="f", duree=82)
g, r = V.sans_doublons([court, autre, bref, long_])
vu("doublons : la version longue reste", ("e" in [y["youtubeId"] for y in g], "f" in [y["youtubeId"] for y in g], len(g), len(r)), (True, False, 2, 2))
vu("Top 10 de deux soirs : pas un doublon", len(V.sans_doublons([v("Top 10 Plays | December 29, 2026", i="g"), v("Top 10 Plays | December 30, 2026", i="h")])[0]), 2)
I = V.indicateurs(3, g, r, [])
vu("indicateurs", (I["collectees"], I["retenues"], I["doublons"], I["motifs"]), (3, 2, 2, {"doublon": 2}))
if echecs:
    print("\n".join(echecs))
    sys.exit(1)
print("vidéos : ok")
