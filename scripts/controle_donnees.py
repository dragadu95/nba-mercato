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
# --- Radar : identifiant de dossier stable (une histoire = un dossier, jamais deux) ---
LVR={"pourrait":1,"intéressé":2,"attendu":3,"officiel":4}
DS={}
for a in sorted(A,key=lambda a:(a.get("date") or "",a["id"])):
    r=a.get("rumeur")
    for x in ([] if not r else (r if isinstance(r,list) else [r])):
        k=x.get("dossier")
        if not k or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*",k):E.append(f"rumeur sans identifiant de dossier valide : {a['id']} ({k!r})");continue
        if x.get("degre") not in LVR:E.append(f"degré de rumeur inconnu : {a['id']} ({x.get('degre')!r})")
        if not x.get("type"):(E if str(a.get("date",""))>="2026-12-25" else W).append(f"rumeur sans type de mouvement : {a['id']} {k}")
        elif x["type"] not in ("transfert","prolongation","signature","agent_libre","rachat","interet","sanction"):E.append(f"type de mouvement inconnu : {a['id']} ({x['type']!r})")
        if x.get("date_fait") and not (re.fullmatch(r"\d{4}-\d\d-\d\d",str(x["date_fait"])) and str(x["date_fait"])<=str(a.get("date",""))[:10]):E.append(f"date du fait invalide ou postérieure à l'article : {a['id']} {k}")
        if x.get("statut") not in (None,"active","ancienne","abandonnee","contredite"):E.append(f"statut de rumeur inconnu : {a['id']} {k}")
        if not x.get("insider") or not x.get("media"):E.append(f"rumeur sans insider ou média : {a['id']} {k}")
        if not x.get("joueurs"):W.append(f"rumeur sans joueur (équipe seule) : {a['id']} {k}")
        for t in x.get("equipes",[]):
            if t not in teams:E.append(f"rumeur : équipe inconnue : {a['id']} {t}")
        DS.setdefault(k,[]).append((a["id"],(a.get("date") or "")[:10],x))
for k,L2 in DS.items():
    pj=[set(x["joueurs"]) for _,_,x in L2]
    if len(L2)>1 and all(pj) and not set.intersection(*pj) and all(not (pj[i]&pj[i+1]) for i in range(len(pj)-1)):
        E.append(f"dossier réutilisé pour des joueurs différents : {k}")
    dg=[LVR.get(x["degre"],0) for _,_,x in L2]
    if 4 in dg and dg[-1]<4 and dg.index(4)<len(dg)-1:W.append(f"rumeur redescendue après « officiel » : {k}")
    # une baisse de degré doit venir d'un élément nouveau qui refroidit la piste : on la signale pour relecture
    der={}
    for i,d,x in sorted(L2,key=lambda t:t[1]):
        cle=(tuple(sorted(x.get("joueurs") or [])),tuple(sorted(x.get("equipes") or [])));n=LVR.get(x["degre"],0)
        if cle[0] and n<der.get(cle,0) and (dt.date.today()-dt.date.fromisoformat(d)).days<=3:W.append(f"degré de rumeur en baisse, à vérifier sur la source : {i} {k}")
        der[cle]=n
Q={}
for k,L2 in DS.items():
    for _,_,x in L2:Q.setdefault((tuple(sorted(x["joueurs"])),tuple(sorted(x["equipes"]))),set()).add(k)
for key,ks in Q.items():
    if len(ks)>1:E.append(f"même histoire sous deux dossiers : {sorted(ks)} ({', '.join(key[0])})")
# --- Chiffres des comptes rendus : points / rebonds / passes d'un joueur cités dans l'article = feuille de match (calcul local, aucun appel externe) ---
import unicodedata
nr=lambda t:re.sub(r"[^a-z ]","",unicodedata.normalize("NFD",t).encode("ascii","ignore").decode().lower().replace("jr.","").replace("iii","")).strip()
GB={}
for f in F.values():
    for e in f["equipes"]:
        for j in e["joueurs"]:GB.setdefault((frozenset((f["ext"],f["dom"])),f["date"]),{})[nr(j["joueur"])]=j
KEYS={"points":"pts","rebonds":"trb","passes":"ast","interceptions":"stl","contres":"blk"}
SKIP=re.compile(r"(à 3 points|sur \d|moyenne|tourne|quart|mi-temps|saison|carrière|série|avance|retard|dernier|précédent|record|en \d+ (min|match))",re.I)
nverif=0
for a in A:
    d=(a.get("date") or "")[:10];eq=a.get("equipes") or []
    if d<(today-dt.timedelta(days=4)).isoformat() or len(eq)!=2:continue
    box=None
    for k in (0,-1,-2):
        box=GB.get((frozenset(eq),(dt.date.fromisoformat(d)+dt.timedelta(days=k)).isoformat()))
        if box:break
    if not box:continue
    fi=a.get("fiche") or {}
    txt="\n".join([a.get("titre",""),a.get("resume","")]+[fi.get(k,"") for k in ("quoi","contexte","analyse") if isinstance(fi.get(k),str)]+[c for c in (fi.get("chiffres") or []) if isinstance(c,str)])
    for m in re.finditer(r"([A-ZÉ][\w'’\.\-]+(?: [A-ZÉ][\w'’\.\-]+)*)(?:,| avec| à| a| :| \()? ?(\d{1,2}) (points|rebonds|passes|interceptions|contres)",txt):
        ctx=txt[max(0,m.start()-30):m.end()+25]
        if SKIP.search(ctx) or re.search(r"\d",m.group(1)):continue
        nm=nr(m.group(1));cand=box.get(nm)
        if cand is None and nm:
            cs=[j for n,j in box.items() if n.endswith(nm.split()[-1])];cand=cs[0] if len(cs)==1 else None
        k=KEYS[m.group(3)]
        if cand is None or cand.get(k) is None:continue
        nverif+=1
        if cand[k]!=int(m.group(2)):W.append(f"chiffre différent de la feuille : {a['id']} « {m.group(0)} » (feuille : {cand['joueur']} {cand[k]})")
try:
    V=L("videos/recentes.json")
    if V.get("erreurs"):W.append(f"vidéos : {V['erreurs']} erreur(s) de flux")
except Exception as e:W.append(f"vidéos illisibles : {e}")
try:
    AR=L("videos/archive.json")["videos"]
    if not AR:W.append("archive vidéos vide")
except Exception as e:W.append(f"archive vidéos illisible : {e}")
try:
    EF=L("stats/effectifs.json")["joueurs"]
    if len(EF)<300:E.append(f"effectifs.json incomplet : {len(EF)} joueurs")
except Exception as e:W.append(f"effectifs.json illisible : {e}")
try:
    I=L("stats/interet.json");last=max(d for d,l in J.items() if any(m.get("sExt") is not None for m in l))
    if last not in I.get("nuits",{}):W.append(f"interet.json sans la nuit du {last}")
except Exception as e:W.append(f"interet.json illisible : {e}")
# --- Source unique : moyennes et leaders doivent redonner exactement le calcul fait sur les feuilles ---
try:
    sys.path.insert(0,"scripts");import agregats as AG
    Ju,eq=AG.cumuls(AG.reguliers(F,J));maj=max(f["date"] for f in F.values())
    M=L("stats/moyennes.json");LD=L("stats/leaders.json")
    if M["maj"]!=maj or LD["maj"]!=maj:E.append(f"moyennes/leaders pas à la date des feuilles ({maj}) : {M['maj']} / {LD['maj']}")
    if M["joueurs"]!=AG.moyennes(Ju,maj)["joueurs"]:E.append("moyennes.json différent des feuilles de match")
    for c in LD["cats"]:
        k={x[0]:x[4] for x in AG.CATS}[c["id"]]
        for t in c["top"]:
            m=Ju.get(AG.cle_nom(t["joueur"]))
            if not m or t["val"]!=AG.moyenne(m[k],m["g"]):E.append(f"leaders différent de la fiche : {t['joueur']} {c['id']} {t['val']}")
    for d,n in AG.soirees(J,F,now).items():
        if n["statut"]!="confirmee":W.append(f"soirée {n['statut']} : {d} ({', '.join(n['manque'])})")
except Exception as e:E.append(f"contrôle des moyennes impossible : {e}")
print("chiffres contrôlés :",nverif)
for w in W:print("AVERTISSEMENT",w)
for e in E:print("ERREUR",e)
print(f"{len(E)} erreur(s), {len(W)} avertissement(s)");sys.exit(1 if E else 0)
