#!/usr/bin/env python3
"""Tests de l'attribution des rumeurs : python3 -I scripts/test_attribution.py"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import attribution as AT


def art(titre, quoi, insider, equipes, resume="", contexte="", **plus):
    return {"id": "a", "titre": titre, "resume": resume, "joueurs": ["Anthony Davis"], "fiche": {"quoi": quoi, "contexte": contexte},
            "rumeur": {"insider": insider, "equipes": equipes, "joueurs": ["Anthony Davis"], **plus}}


BOS = ["Washington Wizards", "Boston Celtics"]
KING = "Jay King, qui suit les Celtics pour The Athletic, ne s'attend pas à voir Anthony Davis à Boston."
RAPPEL = "Chris Mannix (Sports Illustrated) avait évoqué des appels au sujet de Davis."
CAS = [
    ("cas signalé : Jay King crédité à Chris Mannix", art("Davis à Boston ? Jay King n'y croit pas", KING, "Chris Mannix", BOS, RAPPEL), True),
    ("même article, bien attribué", art("Davis à Boston ? Jay King n'y croit pas", KING, "Jay King", BOS, RAPPEL), False),
    ("insider absent du texte", art("Davis cité", "Davis pourrait bouger, note Hoops Rumors.", "Luke Adams", BOS), True),
    ("titre sur un autre, mais la phrase de la piste nomme l'insider", art("Charania doute", "Golden State y croirait, rapporte Jake Fischer (The Stein Line). Shams Charania (ESPN) doute.", "Jake Fischer", ["Washington Wizards", "Golden State Warriors"]), False),
    ("résumé propre qui nomme l'insider", art("Jay King parle", KING, "Chris Mannix", BOS, resume="x") | {"rumeur": {"insider": "Chris Mannix", "equipes": BOS, "resume": "Selon Chris Mannix, Boston a appelé."}, "fiche": {"quoi": KING, "contexte": RAPPEL}}, False),
    ("attribution annoncée incertaine", art("t", KING, "", BOS, attribution="incertaine"), True),
]
ECHECS = [nom for nom, a, attendu in CAS if bool(AT.douteuses([a])) != attendu]
for e in ECHECS:
    print("ÉCHEC", e)
print(f"Attribution : {len(CAS) - len(ECHECS)} cas réussis sur {len(CAS)}")
sys.exit(1 if ECHECS else 0)
