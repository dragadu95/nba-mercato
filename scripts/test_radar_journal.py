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

H = fusionner(J, [a], jour="2026-12-05")
assert H[0]["historique"] == [{"le": "2026-12-05", "degre": "pourrait"}], "ancien degré perdu"
a["rumeur"].update(resume="Phrase propre.", date_fait="2026-11-30")
E = fusionner(H, [a], {"attributions": {"a1": {"I": "incertaine"}}})[0]
assert E["resume"] == "Phrase propre." and E["date_fait"] == "2026-11-30" and E["insider"] == "" and E["attribution"] == "incertaine"
R = fusionner([E], [a], {"articles": {"a1": "motif"}}, jour="2026-12-06")
assert R == [{"id": "a1#0", "article": "a1", "date": "2026-12-01", "dossier": "", "retire": "2026-12-06"}], "quarantaine republiée"
assert fusionner(R, [], {"articles": {"a1": "motif"}}) == R
assert fusionner(R, [a])[0]["degre"] == "intéressé", "article corrigé : il revient"
print("Journal des rumeurs : vérifié")
