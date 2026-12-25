#!/usr/bin/env python3
"""Note d'intérêt « À revoir ce matin » : calculée à partir des feuilles de match, sans dévoiler le gagnant.
Tant qu'une feuille manque (le matin), la note vient du seul score final du calendrier."""
import json,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
F=json.load(open(R/"stats"/"feuilles.json",encoding="utf-8"))["matchs"]
NUITS=10
def note(m):
    """Un profil honnête, sans dévoiler le gagnant : très serré, offensif, à sens unique, etc."""
    a,b=m["sExt"],m["sDom"]
    if a is None or b is None:return None
    q=(m.get("quarts") or {}).get("equipes",{});s=0;tags=[];maxdef=0;ch=0;nom=""
    marge=abs(a-b);tot=a+b
    if m.get("prolongation"):s+=3;tags.append(["Prolongation","h"])
    if marge<=3:s+=3;tags.append(["Très serré","h"])
    elif marge<=6:s+=2;tags.append(["Serré","h"])
    elif marge<=10:s+=1
    elif marge>=25:s-=3;tags.append(["À sens unique","c"])
    elif marge>=18:s-=2;tags.append(["À sens unique","c"])
    if m["ext"] in q and m["dom"] in q:
        e,d=q[m["ext"]],q[m["dom"]];ce=cd=0;lead=[];gagne_ext=a>b
        for x,y in zip(e,d):
            ce+=x;cd+=y;lead.append((ce>cd)-(ce<cd))
            maxdef=max(maxdef,(cd-ce) if gagne_ext else (ce-cd))
        ch=sum(1 for i in range(1,len(lead)) if lead[i] and lead[i-1] and lead[i]!=lead[i-1])
        if maxdef>=12:s+=2;tags.append(["Grosse remontée","h"])
        elif maxdef>=8:s+=1;tags.append(["Remontée","h"])
        if ch>=2:s+=1
    if tot>=240:s+=1;tags.append(["Offensif","h"])
    elif tot<=205:tags.append(["Défensif","n"])
    best=0;td=False
    for t in m.get("equipes",[]):
        for j in t.get("joueurs",[]):
            p=j.get("pts") or 0
            if p>best:best=p;nom=j.get("joueur","")
            if p>=10 and (j.get("trb") or 0)>=10 and (j.get("ast") or 0)>=10:td=True
    if best>=40:s+=2;tags.append(["Grosse perf","h"])
    elif best>=35:s+=1
    if td:s+=2;tags.append(["Grosse perf","h"])
    vu=set();tags=[t for t in tags if not(t[0] in vu or vu.add(t[0]))]
    if not tags:tags.append(["Neutre","n"])
    # trois niveaux honnêtes ; un match très déséquilibré ne dépasse jamais « Correct »
    # étalonnage sur la saison : 5 flammes ≈ 7 % des matchs, 4 ≈ 17 %, 3 ≈ 27 %, 2 ≈ 28 %, 1 ≈ 21 %
    niv=5 if s>=6 else 4 if s>=4 else 3 if s>=2 else 2 if s>=0 else 1
    if marge<=3 or m.get("prolongation"):niv=max(niv,3)
    if marge>=25:niv=1
    elif marge>=18:niv=min(niv,2)
    def poids(t):
        n=t[0]
        for i,k in enumerate(("Prolongation","Très serré","Remontée","Grosse perf","Serré","Offensif","Défensif","À sens unique","Neutre")):
            if k in n:return i
        return 9
    tags.sort(key=poids)
    ot=bool(m.get("prolongation"));off=tot>=240;dfn=tot<=205
    if ot and maxdef>=12:acc="Prolongation et grosse remontée : à voir en entier"
    elif ot:acc="Prolongation : ça a tenu jusqu'au bout"
    elif maxdef>=12:acc="Grosse remontée : ça vaut le détour"
    elif td and marge<=6:acc="Final accroché et une grosse performance"
    elif best>=40 and marge<=6:acc="Une grosse performance dans un match accroché"
    elif best>=40 and marge<18:acc="Une grosse performance individuelle à voir"
    elif maxdef>=8 and marge<18:acc="Le match a bien basculé en cours de route"
    elif marge<=3 and ch>=2:acc="Le match a basculé plusieurs fois, final serré"
    elif marge<=3:acc="Final serré, suspense jusqu'au bout"
    elif marge<=6 and off:acc="Du jeu et un match accroché"
    elif off and marge<18:acc="Du spectacle : beaucoup de points des deux côtés"
    elif marge>=25:acc="Plié très tôt : regarde plutôt les temps forts"
    elif marge>=18:acc="Match à sens unique, sans suspense"
    elif dfn:acc="Bataille défensive, peu de points"
    elif marge<=6:acc="Un match accroché"
    elif marge>=10:acc="Victoire nette, peu de suspense"
    else:acc="Match sans relief particulier"
    if acc in ("Match sans relief particulier","Victoire nette, peu de suspense"):niv=min(niv,2)
    return {"accroche":acc,"k":m["date"]+"|"+m["dom"],"ext":m["ext"],"dom":m["dom"],"sExt":a,"sDom":b,"note":s,"niveau":niv,"tags":tags[:2]}
def note_provisoire(m):
    """Sans quarts-temps ni joueurs : l'accroche ne dit rien du déroulé du match."""
    x=note(dict(m,equipes=[]))
    if not x or (m.get("quarts") or {}).get("equipes"):return x
    marge=abs(m["sExt"]-m["sDom"]);tot=m["sExt"]+m["sDom"]
    if m.get("prolongation"):acc="Décidé en prolongation"
    elif marge<=3:acc="Score final très serré"
    elif marge<=6:acc="Score final serré"
    elif marge>=18:acc="Large écart au score final"
    elif tot>=240:acc="Beaucoup de points des deux côtés"
    elif tot<=205:acc="Peu de points au score final"
    else:acc="Écart net au score final" if marge>=10 else "Match sans relief particulier au score"
    return dict(x,accroche=acc,final=True)
CAL=json.load(open(R/"stats"/"calendrier.json",encoding="utf-8"))["jours"]
def joue(m):return m.get("sExt") is not None and m.get("sDom") is not None
# une feuille qui contredit le score du calendrier (résultat corrigé) n'est pas utilisée
SC={(d,x["dom"]):(x.get("sExt"),x.get("sDom")) for d,L in CAL.items() for x in L if joue(x)}
F={k:m for k,m in F.items() if SC.get((m.get("date"),m.get("dom")),(m.get("sExt"),m.get("sDom")))==(m.get("sExt"),m.get("sDom"))}
dates=sorted({m["date"] for m in F.values() if m.get("date")}|{d for d,L in CAL.items() if any(joue(x) for x in L)})[-NUITS:]
out={"nuits":{}}
for d in dates:
    L=[x for x in (note(m) for m in F.values() if m.get("date")==d) if x]
    faits={x["k"] for x in L}
    L+=[x for x in (note_provisoire(dict(m,date=d)) for m in CAL.get(d,[]) if joue(m) and d+"|"+m["dom"] not in faits) if x]
    L.sort(key=lambda x:-x["note"]);out["nuits"][d]=L
(R/"stats"/"interet.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
print("interet.json :",{d:len(v) for d,v in out["nuits"].items()})
