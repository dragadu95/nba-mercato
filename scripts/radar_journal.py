#!/usr/bin/env python3
"""Journal des rumeurs : les faits de chaque rumeur (qui, quand, vers où, degré, source), conservés après la purge des articles.

Programme SANS IA. Aucun texte d'article n'est recopié. Relançable sans doublon.
Usage : python3 scripts/radar_journal.py [data.json] [radar-journal.json]
"""
import json
import sys

DEGRES = ("pourrait", "intéressé", "attendu", "officiel")


def entrees(articles):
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
            yield e


def fusionner(journal, articles):
    """Ajoute ou corrige ; ne retire jamais."""
    J = {e["id"]: e for e in journal}
    for e in entrees(articles):
        J[e["id"]] = e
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
    neuf = fusionner(ancien, articles)
    if neuf == ancien:
        print("Journal à jour")
        return
    with open(cible, "w", encoding="utf-8") as f:
        f.write(json.dumps({"rumeurs": neuf}, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Journal : {len(neuf)} rumeurs ({len(neuf) - len(ancien)} nouvelles)")


if __name__ == "__main__":
    main()
