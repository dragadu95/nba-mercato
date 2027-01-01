#!/usr/bin/env python3
"""Journal des rumeurs : les faits de chaque rumeur (qui, quand, vers où, degré, source), conservés après la purge des articles.

Programme SANS IA. Aucun texte d'article n'est recopié (seule la phrase « resume » propre à la rumeur). Relançable
sans doublon. Un changement de degré est gardé dans « historique » ; un article mis en quarantaine devient un retrait
explicite (« retire »), sans aucun de ses contenus, et revient s'il est corrigé.
Usage : python3 scripts/radar_journal.py [data.json] [radar-journal.json] [quarantaine.json]
"""
import datetime as dt
import json
import sys

DEGRES = ("pourrait", "intéressé", "attendu", "officiel")


def entrees(articles, douteuses=None):
    for a in articles:
        r = a.get("rumeur")
        for i, x in enumerate([r] if isinstance(r, dict) else r or []):
            if not isinstance(x, dict) or x.get("degre") not in DEGRES:
                continue
            e = {"id": f"{a.get('id')}#{i}", "article": a.get("id"), "date": str(a.get("date") or "")[:10],
                 "horodatage": str(a.get("ajouteLe") or "")[:16], "dossier": x.get("dossier") or "",
                 "joueurs": x.get("joueurs") or [], "equipes": x.get("equipes") or [], "degre": x["degre"],
                 "type": x.get("type") or "", "statut": x.get("statut") or "", "insider": x.get("insider") or "",
                 "media": x.get("media") or a.get("source") or "", "url": a.get("url") or ""}
            for champ in ("date_fait", "resume"):
                if x.get(champ):
                    e[champ] = str(x[champ])
            # attribution annoncée incertaine : le nom n'est pas conservé
            if x.get("attribution") == "incertaine" or (x.get("insider") or "") in (douteuses or {}).get(a.get("id"), {}):
                e["insider"], e["attribution"] = "", "incertaine"
            yield e


def _cle(e):
    return (e.get("dossier"), tuple(sorted(e.get("joueurs") or [])), tuple(sorted(e.get("equipes") or [])))


def _commun(a, b):
    return len(set(a.get("joueurs") or []) & set(b.get("joueurs") or [])) + len(set(a.get("equipes") or []) & set(b.get("equipes") or []))


def apparier(anciennes, nouvelles):
    """Rattache chaque rumeur d'un article à sa ligne du journal par son contenu, pas par sa place dans l'article :
    même dossier, joueurs et équipes ; sinon même dossier ; sinon mêmes joueurs et équipes (dossier corrigé)."""
    paires, libres = {}, list(anciennes)
    for regle in (lambda a, n: _cle(a) == _cle(n),
                  lambda a, n: a.get("dossier") == n["dossier"] and _commun(a, n),
                  lambda a, n: a.get("dossier") == n["dossier"],
                  lambda a, n: _cle(a)[1:] == _cle(n)[1:]):
        for k, n in enumerate(nouvelles):
            if k in paires:
                continue
            trouve = [a for a in libres if regle(a, n)]
            if trouve:
                paires[k] = max(trouve, key=lambda a: (_commun(a, n), a["id"] == n["id"]))
                libres.remove(paires[k])
    return paires, libres


def fusionner(journal, articles, quarantaine=None, jour=None):
    """Ajoute ou corrige ; ne supprime jamais une ligne (un retrait est écrit)."""
    J = {e["id"]: e for e in journal}
    q = quarantaine or {}
    ecartes, douteuses = q.get("articles") or {}, q.get("attributions") or {}
    jour = jour or dt.date.today().isoformat()
    retrait = lambda e: {"id": e["id"], "article": e["article"], "date": e["date"], "dossier": e.get("dossier", ""), "retire": jour}
    for a in articles:
        art, nouvelles = a.get("id"), list(entrees([a], douteuses))
        paires, restes = apparier([e for e in J.values() if e.get("article") == art], nouvelles)
        for k, e in enumerate(nouvelles):
            avant = paires.get(k)
            if avant:
                e["id"] = avant["id"]
                if not avant.get("retire"):
                    h = list(avant.get("historique") or [])
                    if avant.get("degre") != e["degre"]:
                        h.append({"le": jour, "degre": avant.get("degre")})
                    if h:
                        e["historique"] = h
            else:  # rumeur nouvelle : un numéro jamais utilisé dans cet article
                n = 0
                while f"{art}#{n}" in J:
                    n += 1
                e["id"] = f"{art}#{n}"
            J[e["id"]] = e
        # une rumeur retirée d'un article encore en ligne est une correction : sa ligne ne doit plus être montrée
        for e in restes:
            if not e.get("retire"):
                J[e["id"]] = retrait(e)
    # articles déjà purgés : un retrait ou une attribution corrigée s'applique aussi à leurs lignes
    for i, e in list(J.items()):
        if e.get("retire"):
            continue
        if e.get("article") in ecartes:
            J[i] = retrait(e)
        elif e.get("insider") and e["insider"] in douteuses.get(e.get("article"), {}):
            J[i] = dict(e, insider="", attribution="incertaine")
    return sorted(J.values(), key=lambda e: (e["date"], e["id"]))


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else "data.json"
    cible = sys.argv[2] if len(sys.argv) > 2 else "radar-journal.json"
    with open(source, encoding="utf-8") as f:
        articles = json.load(f).get("articles", [])
    try:
        with open(cible, encoding="utf-8") as f:
            ancien = json.load(f)["rumeurs"]
    except FileNotFoundError:
        ancien = []
    try:
        with open(sys.argv[3] if len(sys.argv) > 3 else "quarantaine.json", encoding="utf-8") as f:
            q = json.load(f)
    except (OSError, ValueError):
        q = {}
    neuf = fusionner(ancien, articles, q)
    if neuf == ancien:
        print("Journal à jour")
        return
    with open(cible, "w", encoding="utf-8") as f:
        f.write(json.dumps({"rumeurs": neuf}, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Journal : {len(neuf)} rumeurs ({len(neuf) - len(ancien)} nouvelles)")


if __name__ == "__main__":
    main()
