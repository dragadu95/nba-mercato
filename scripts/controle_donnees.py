#!/usr/bin/env python3
"""Contrôle automatique des données. Code de sortie 1 si une erreur est trouvée.
Erreurs : incohérence de score, match passé sans score, score dans le futur, doublon, calendrier trop ancien, article daté du futur ou équipe inconnue.
Avertissements : lien source générique (ancien), vidéos en erreur, interet.json en retard."""
import json,re,sys,datetime as dt
from zoneinfo import ZoneInfo
L=lambda f:json.load(open(f,encoding="utf-8"))
now=dt.datetime.now(ZoneInfo("Europe/Paris"));today=now.date()
E=[];W=[]
C=L("stats/calendrier.json");F=L("stats/feuilles.json")["matchs"];D=L("data.json")
J=C["jours"];allm=[(d,m) for d,l in J.items() for m in l]
for d,m in allm:
    dp=dt.date.fromisoformat(m["dateParis"])
    if dp<=today-dt.timedelta(days=2) and m.get("sExt") is None:E.append(f"match passé sans score : {d} {m['ext']} @ {m['dom']}")
    if dp>today+dt.timedelta(days=1) and m.get("sExt") is not None:E.append(f"score dans le futur : {d} {m['ext']} @ {m['dom']}")
if len({(m["dateParis"],m["ext"],m["dom"]) for _,m in allm})!=len(allm):E.append("doublon dans le calendrier")
for k,f in F.items():
    c=[x for x in J.get(f["date"],[]) if x["ext"]==f["ext"] and x["dom"]==f["dom"]]
    if not c:E.append(f"feuille absente du calendrier : {k}");continue
    if (c[0].get("sExt"),c[0].get("sDom"))!=(f.get("sExt"),f.get("sDom")):E.append(f"score différent calendrier/feuille : {k}")
age=(now.replace(tzinfo=None)-dt.datetime.fromisoformat(C["maj"])).total_seconds()/3600
if age>36:E.append(f"calendrier trop ancien : {age:.0f} h")
teams={m["ext"] for _,m in allm}|{m["dom"] for _,m in allm}
A=D["articles"];ids=[a["id"] for a in A]
if len(set(ids))!=len(ids):E.append("identifiants d'article en double")
GEN=re.compile(r"/category/|/page/\d|live-updates|buzz-latest|/tag/")
for a in A:
    d=(a.get("date") or "")[:10]
    if d and d>today.isoformat():E.append(f"article daté du futur : {a['id']}")
    for t in a.get("equipes",[]):
        if t not in teams:E.append(f"équipe inconnue : {a['id']} {t}")
    if GEN.search(a.get("url") or ""):
        (E if d>="2026-12-17" else W).append(f"lien source générique : {a['id']}")
try:
    V=L("videos/recentes.json")
    if V.get("erreurs"):W.append(f"vidéos : {V['erreurs']} erreur(s) de flux")
except Exception as e:W.append(f"vidéos illisibles : {e}")
try:
    I=L("stats/interet.json");last=max(d for d,l in J.items() if any(m.get("sExt") is not None for m in l))
    if last not in I.get("nuits",{}):W.append(f"interet.json sans la nuit du {last}")
except Exception as e:W.append(f"interet.json illisible : {e}")
for w in W:print("AVERTISSEMENT",w)
for e in E:print("ERREUR",e)
print(f"{len(E)} erreur(s), {len(W)} avertissement(s)");sys.exit(1 if E else 0)
