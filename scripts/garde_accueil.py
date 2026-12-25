#!/usr/bin/env python3
"""Garde-fou : index.html doit garder ses styles et son structure d'accueil."""
import sys,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
page=R.joinpath("index.html").read_text(encoding="utf-8")
# la page et tous ses fichiers de style et de code
s=page+"".join(p.read_text(encoding="utf-8") for d in ("css","js") for p in sorted(R.joinpath(d).glob("*."+d)))
manque=[]
if s.lower().count("<!doctype")!=1:manque.append("un seul <!doctype> attendu")
for k in [".hsr-row svg{",".rr2-rad{","#nrow .game.cl","function dedoublonner","function renderGames","const RELAIS=","polices/manrope.woff","function revoir","id=\"rvRow\""]:
    if k not in s:manque.append("manque : "+k)
if "googleapis.com" in s or "gstatic.com" in s:manque.append("Google Fonts réapparu (polices hébergées)")
if manque:
    print("GARDE ACCUEIL : index.html abîmé\n- "+"\n- ".join(manque));sys.exit(1)
print("garde accueil : ok")
