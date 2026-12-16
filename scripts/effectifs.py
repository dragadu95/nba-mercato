#!/usr/bin/env python3
"""Équipe actuelle de chaque joueur, lue dans la feuille de son dernier match (source : Basketball-Reference).
Écrit stats/effectifs.json : {"maj", "joueurs": {nom: {"equipe", "date", "matchs"}}}. Rien n'est deviné : un joueur
sans feuille de match n'y figure pas (le site garde alors son repli habituel)."""
import json,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
F=json.load(open(R/"stats"/"feuilles.json",encoding="utf-8"))
J={}
for m in sorted(F["matchs"].values(),key=lambda m:m.get("date","")):
    for e in m.get("equipes",[]):
        for j in e.get("joueurs",[]):
            mp=str(j.get("mp") or "")
            if ":" not in mp:continue
            n=j["joueur"];c=J.setdefault(n,{"equipe":e["equipe"],"date":m["date"],"matchs":0})
            c["equipe"]=e["equipe"];c["date"]=m["date"];c["matchs"]+=1
out={"maj":F.get("maj"),"joueurs":J}
(R/"stats"/"effectifs.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
print("effectifs.json :",len(J),"joueurs")
