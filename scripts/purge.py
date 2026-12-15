#!/usr/bin/env python3
"""Supprime de data.json les articles de plus de 12 jours (règle de l'éditeur, 15 décembre 2026).

Programme SANS IA. L'âge se compte sur le champ « date » de l'article, à l'heure de Paris.
Un article sans date lisible est conservé.
"""
import datetime as dt
import json
from zoneinfo import ZoneInfo

JOURS = 12
FICHIER = "data.json"


def main():
    with open(FICHIER, encoding="utf-8") as f:
        brut = f.read()
    data = json.loads(brut)
    limite = (dt.datetime.now(ZoneInfo("Europe/Paris")).date() - dt.timedelta(days=JOURS)).isoformat()
    avant = data.get("articles", [])
    apres = [a for a in avant if not a.get("date") or str(a["date"])[:10] >= limite]
    if len(apres) == len(avant):
        print("Rien à supprimer")
        return
    data["articles"] = apres
    with open(FICHIER, "w", encoding="utf-8") as f:
        f.write(json.dumps(data, ensure_ascii=False, indent=1) + ("\n" if brut.endswith("\n") else ""))
    print(f"{len(avant) - len(apres)} articles supprimés (datés d'avant le {limite}), {len(apres)} restants")


if __name__ == "__main__":
    main()
