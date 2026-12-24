#!/usr/bin/env python3
"""Construit data-accueil.json : data.json sans le texte des articles (chargé ensuite par la page)."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
d = json.loads((R / "data.json").read_text(encoding="utf-8"))
for a in d.get("articles", []):
    if not isinstance(a, dict):
        continue
    f, p = a.get("fiche"), a.get("papier")
    fd, pd = f if isinstance(f, dict) else {}, p if isinstance(p, dict) else {}
    morceaux = [a.get("resume")] + [fd.get(k) for k in ("quoi", "contexte", "analyse", "suite")] + [pd.get("chapo")]
    morceaux += [s.get("texte") for s in pd.get("sections") or [] if isinstance(s, dict)]
    a["_m"] = len(" ".join(str(x) for x in morceaux if x).split())
    if isinstance(f, dict):
        a["fiche"] = {}
    if isinstance(p, dict):
        a["papier"] = {"encadre": p["encadre"]} if "encadre" in p else {}
        if isinstance(p.get("sources"), list):
            a["papier"]["sources"] = [{}] * len(p["sources"])  # l'accueil n'affiche que leur nombre
d["leger"] = 1
(R / "data-accueil.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("data-accueil.json :", len(d.get("articles", [])), "articles")
