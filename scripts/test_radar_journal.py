"""Journal des rumeurs : sans doublon, sans perte après purge, corrections prises en compte."""
from radar_journal import fusionner

a = {"id": "a1", "date": "2026-12-01", "source": "Média", "url": "https://example.org/a",
     "rumeur": {"degre": "pourrait", "joueurs": ["X"], "equipes": ["Utah Jazz"], "insider": "I"}}
J = fusionner([], [a])
assert len(J) == 1 and fusionner(J, [a]) == J, "doublon"
assert fusionner(J, []) == J, "la purge efface l'historique"
a["rumeur"]["degre"] = "intéressé"
assert [e["degre"] for e in fusionner(J, [a])] == ["intéressé"], "correction ignorée"
assert "resume" not in J[0] and "titre" not in J[0]
print("Journal des rumeurs : vérifié")
