#!/usr/bin/env python3
"""Règles utilisées à la publication pour les alertes et My Catch Up : nuit prête, titres sans résultat."""
import datetime as dt, sys, pathlib
from zoneinfo import ZoneInfo
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from publier import etat_nuit, titres_surs

ok = 0
def verifie(c, quoi):
    global ok
    if not c:
        sys.exit("ÉCHEC : " + quoi)
    ok += 1

m = dt.datetime(2027, 1, 2, 8, 0, tzinfo=ZoneInfo("Europe/Paris"))
fini, vide = {"ext": "A", "dom": "B", "sExt": 101, "sDom": 99}, {"ext": "C", "dom": "D"}
jours = {"2027-01-01": [fini, {**vide, "note": "reporté"}]}
e = etat_nuit(jours, "2027-01-02", m)
verifie(e == {"d": "2027-01-01", "total": 1, "resultats": 1, "edition": True, "prete": True}, "match reporté non attendu : %s" % e)
verifie(not etat_nuit(jours, "2027-01-01", m)["prete"], "rédaction du matin pas encore passée")
verifie(not etat_nuit({"2027-01-01": [fini, vide]}, "2027-01-02", m)["prete"], "un résultat manque")
verifie(etat_nuit({}, "2027-01-02", m)["total"] == 0, "soir sans match")
surs = ["Anthony Davis : un intérêt rapporté du Magic", "Ja Morant absent deux semaines"]
dangereux = ["Boston l'emporte à Miami", "Les Lakers battus, James blessé", "112-104 : Curry touché", "Le Magic s'incline et perd Banchero", "Record pour Wembanyama avant sa blessure"]
r = titres_surs(surs + dangereux)
verifie(r == [True] * len(surs) + [False] * len(dangereux), "titres : %s" % r)
print("test_publier :", ok, "vérifications ok")
