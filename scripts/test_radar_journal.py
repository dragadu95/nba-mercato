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

# plusieurs destinations dans un article : changer leur ordre ne crée ni ne remplace aucun événement
un = {"dossier": "x-utah", "degre": "pourrait", "joueurs": ["X"], "equipes": ["Utah Jazz"], "insider": "I", "media": "M"}
deux = {"dossier": "x-miami", "degre": "attendu", "joueurs": ["X"], "equipes": ["Miami Heat"], "insider": "I", "media": "M"}
b = {"id": "b1", "date": "2026-12-02", "url": "https://example.org/b", "rumeur": [un, deux]}
K = fusionner([], [b], jour="2026-12-02")
assert fusionner(K, [dict(b, rumeur=[deux, un])], jour="2026-12-09") == K, "l'ordre change le journal"
# une destination retirée de l'article n'est plus montrée ; une nouvelle ne reprend pas son numéro
L = fusionner(K, [dict(b, rumeur=[deux])], jour="2026-12-09")
assert [bool(e.get("retire")) for e in L] == [True, False], "correction non appliquée"
trois = dict(un, dossier="x-boston", equipes=["Boston Celtics"])
M = fusionner(L, [dict(b, rumeur=[trois, deux])], jour="2026-12-10")
assert {e["id"] for e in M} == {"b1#0", "b1#1", "b1#2"}, M
# nom de joueur corrigé dans le même dossier : même événement
N = fusionner(K, [dict(b, rumeur=[dict(un, joueurs=["Y"]), deux])])
assert len(N) == 2 and not any(e.get("retire") for e in N)
# attribution corrigée après la purge de l'article
P = fusionner(K, [], {"attributions": {"b1": {"I": "contredite"}}})
assert all(e["insider"] == "" and e["attribution"] == "incertaine" for e in P)
print("Journal des rumeurs : vérifié")
