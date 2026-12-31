#!/usr/bin/env python3
"""Tests hors ligne de scripts/podcasts.py : aucune requête, aucun fichier du dépôt modifié."""
import datetime as dt
import os
import pathlib
import sys
import tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import podcasts as P  # noqa: E402
import videos as V  # noqa: E402

NOMS = V.catalogue_joueurs()
F = P.familles(NOMS)
S = P.SOURCES[0]
M = dt.datetime(2026, 12, 31, 18, tzinfo=dt.timezone.utc)


def x(i, titre, desc="", jour="2026-12-30", sec=900, **k):
    return dict({"wrapperType": "podcastEpisode", "trackId": i, "trackName": titre, "description": desc, "releaseDate": jour + "T10:00:00Z", "trackTimeMillis": sec * 1000, "collectionId": S["apple"]}, **k)


def e(titre, desc="", **k):
    return P.episode(x(1, titre, desc, **k), S, NOMS, F)


# sujet, homonyme, mot courant, mention
r = e("Les Pistons doivent-ils foncer sur Siakam ?")[0]
assert r["joueurs"] == ["Pascal Siakam"] and r["equipes"] == ["Detroit Pistons"] and r["themes"] == ["mercato", "debat"], r
r = e("Après Davis, qui sera le prochain trade ?", "Anthony Davis aux Warriors, on fait le point.")[0]
assert r["joueurs"] == ["Anthony Davis"] and r["genre"] == "mercato", r
assert e("Origines de Stars d'avant : Dwight Howard !", "La NBA des années 2000.")[0]["joueurs"] == [], "Dwight Howard pris pour un joueur actuel"
r = e("RUDY GOBERT, L’ENTRETIEN : SA DÉFENSE SUR JOKIC")[0]
assert r["joueurs"] == ["Rudy Gobert"] and r["second"] == ["Nikola Jokić"] and r["genre"] == "interview", r
assert e("Origines de Stars d'avant : Monta Ellis !", "La NBA des années 2010.")[0]["joueurs"] == []
r = e("Hoop Culture : Kobe Bryant, LeBron James, Angel Reese...", "La NBA et la culture.")[0]
assert r is None or r["joueurs"] == [], r
r = e("NBA CUP : QUELS ENSEIGNEMENTS (CELTICS, WEMBANYAMA, TATUM...)")[0]
assert r["joueurs"] == [] and "Victor Wembanyama" in r["second"], r
assert e("PHILADELPHIA 76ERS : FAUT-IL TRADER EMBIID ? First Day Show 270")[0]["joueurs"] == ["Joel Embiid"]
r = e("E617 - L'HEBDO NBA Semaine 7 : Wembanyama, Rockets très forts et les Celtics")[0]
assert r["joueurs"] == [] and r["equipes"] == [] and "Victor Wembanyama" in r["second"] and "Houston Rockets" in r["equipes2"], r
r = e("Après Davis, on respire", "Anthony Davis. Un trade, puis un autre trade ?")[0]
assert r["genre"] == "analyse" and r["themes2"] == ["mercato"], r
r = e("CQFR : Stephen Curry signe un retour de légende ! Un trade se prépare")[0]
assert r["genre"] == "debrief" and "mercato" in r["themes"], r
assert e("Boston est-elle la meilleure équipe de NBA ?")[0]["equipes"] == ["Boston Celtics"]
assert e("Trade : Davis, et maintenant ?")[0]["joueurs"] == [], "homonyme deviné sans preuve"
assert e("NBA : un Noël tout en Green et White")[0]["joueurs"] == [], "mot courant pris pour un joueur"
r = e("Trade deadline : le grand point", "Le marché NBA bouge. " + "x " * 200 + "Stephen Curry est cité une fois.")[0]
assert r["joueurs"] == [] and "Stephen Curry" not in r["second"] and "Stephen Curry" in r["mentions"], r
r = e("Wembanyama, Gobert, Doncic, Jokic : le débat NBA")[0]
assert r["joueurs"] == [] and len(r["second"]) == 4, "une liste de noms n'est pas un sujet"
# hors NBA, incomplet
for t in ("L’ASVEL s’enfonce dans la crise, comment en sortir ? EuroLeague Extra #4", "T.J. Warren quitte le Paris Basketball, nos explications !"):
    assert e(t)[0] is None, t
assert e("NBA : bande-annonce", sec=30)[0] is None and e("NBA", collectionId=5)[0] is None
assert e("CQFR : les Knicks battent les Nets")[0]["resultat"] is True
# publicité et liens ignorés dans la description
assert e("Débat NBA du jour ?", "Le débat. Hébergé par Acast. Lakers partout.")[0]["equipes2"] == []
# doublons, ancienneté, contenu intemporel
L = [P.episode(x(i, t, jour=j), S, NOMS, F)[0] for i, t, j in ((1, "Wembanyama peut-il être MVP ? - EP 12", "2026-12-30"), (2, "Wembanyama peut-il être MVP ? #13", "2026-12-29"),
                                                              (3, "Les Lakers sont-ils favoris ?", "2026-10-01"), (4, "L'histoire des Lakers", "2026-06-01"), (5, "Les Lakers demain", "2027-02-01"))]
assert [q["id"] for q in P.garder(L, M)] == ["1", "4"], P.garder(L, M)
# panne d'une source : ses épisodes restent, les autres avancent ; tout en panne : le catalogue précédent reste ; épisode retiré : il disparaît
ici = os.getcwd()
with tempfile.TemporaryDirectory() as d:
    pathlib.Path(d, "daily").mkdir()
    pathlib.Path(d, "daily/joueurs.json").write_text(pathlib.Path("daily/joueurs.json").read_text(encoding="utf-8"), encoding="utf-8")
    os.chdir(d)
    try:
        def rep(u, ids=(1, 2)):
            s = next(s for s in P.SOURCES if f"id={s['apple']}&" in u)
            return {"results": [{"wrapperType": "track", "collectionId": s["apple"], "artworkUrl160": "https://x/" + s["cle"]}] + [dict(x(s["apple"] * 10 + i, f"NBA : sujet numéro {'un' if i == 1 else 'deux'} des Knicks"), collectionId=s["apple"]) for i in ids]}
        n = len(P.SOURCES)
        assert len(P.main(appel=rep, maintenant=M)) == 2 * n
        assert len(P.main(appel=lambda u: None if str(P.SOURCES[0]["apple"]) in u else rep(u, (1,)), maintenant=M)) == 2 + (n - 1), "panne ou retrait mal géré"
        etat = V.lire_json("podcasts/indicateurs.json", {})
        assert etat["sources"][P.SOURCES[0]["cle"]]["etat"] == "indisponible"
        avant = pathlib.Path("podcasts/catalogue.json").read_text(encoding="utf-8")
        P.main(appel=lambda u: None, maintenant=M)
        assert pathlib.Path("podcasts/catalogue.json").read_text(encoding="utf-8") == avant
        assert "description" not in avant and "audio" not in avant.lower(), "le catalogue ne garde ni description ni adresse audio"
    finally:
        os.chdir(ici)
print("podcasts : ok")
