#!/usr/bin/env python3
"""Recoupements des données chiffrées : feuilles de match, calendrier, classement, moyennes, noms cités.
Calcul local, sans appel externe. Code de sortie 1 à la première incohérence.
Une valeur manquante est signalée : elle ne doit jamais être comptée comme un zéro."""
import collections, json, re, sys, unicodedata, pathlib
R_ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R_ / "scripts"))
import agregats as AG
L_ = lambda f: json.loads((R_ / f).read_text(encoding="utf-8"))
F = L_("stats/feuilles.json")["matchs"]; C = L_("stats/calendrier.json")["jours"]
M = L_("stats/moyennes.json"); CL = L_("stats/classement.json"); FR = L_("stats/feuilles-recentes.json")["matchs"]
pb = collections.defaultdict(list)
for k,f in F.items():
    for E in f['equipes']:
        sc=f['sExt'] if E['equipe']==f['ext'] else f['sDom']
        P=[j for j in E['joueurs']]
        s=sum(j.get('pts') or 0 for j in P)
        if s!=sc: pb['somme des points ≠ score'].append((k,E['equipe'],s,sc))
        noms=[j['joueur'] for j in P]
        if len(set(noms))!=len(noms): pb['joueur en double dans une feuille'].append((k,E['equipe']))
        for j in P:
            joue=j.get('mp') and str(j['mp']) not in('0','0:00')
            if joue:
                for c in('pts','trb','ast','fg','fga','fg3','fg3a','ft','fta','stl','blk','tov'):
                    if j.get(c) is None: pb['valeur manquante '+c].append((k,j['joueur']))
                if None not in [j.get(c) for c in ('pts','fg','fg3','ft')] and j['pts']!=2*j['fg']+j['fg3']+j['ft']: pb['points ≠ détail des tirs'].append((k,j['joueur'],j['pts'],j['fg'],j['fg3'],j['ft']))
                if (j.get('fg') or 0)>(j.get('fga') or 0) or (j.get('ft') or 0)>(j.get('fta') or 0): pb['réussis > tentés'].append((k,j['joueur']))
    jour=[m for m in C.get(f['date'],[]) if m['dom']==f['dom']]
    if not jour: pb['feuille sans match au calendrier'].append(k)
    elif (jour[0]['sExt'],jour[0]['sDom'])!=(f['sExt'],f['sDom']): pb['score feuille ≠ calendrier'].append(k)
fin=[(d,m) for d,l in C.items() for m in l if m.get('sExt') is not None]
cles={(f['date'],f['dom']) for f in F.values()}
pb['match terminé sans feuille']=[(d,m['ext'],m['dom']) for d,m in fin if (d,m['dom']) not in cles]
# feuilles récentes = sous-ensemble identique
for k,f in FR.items():
    if F.get(k)!=f: pb['feuilles-recentes ≠ feuilles'].append(k)
# classement
teams={m['ext'] for _,m in fin}|{m['dom'] for _,m in fin}
for r in CL['est']+CL['ouest']:
    if r['equipe'] not in teams: pb['équipe inconnue au classement'].append(r['equipe'])
for conf in ('est','ouest'):
    p=[r['v']/(r['v']+r['d']) for r in CL[conf]]
    if p!=sorted(p,reverse=True): pb['classement non trié '+conf].append(p)
    if len(CL[conf])!=15: pb['conférence incomplète'].append(conf)
# moyennes recalculées depuis les feuilles
R=AG.reguliers(F,C);R=list(R.values()) if isinstance(R,dict) else list(R)
acc=collections.defaultdict(lambda:collections.Counter())
for f in R:
    for E in f['equipes']:
        for j in E['joueurs']:
            if not j.get('mp') or str(j['mp']) in('0','0:00'): continue
            c=acc[AG.cle_nom(j['joueur'])];c['g']+=1
            for x in('pts','trb','ast'):c[x]+=j.get(x) or 0
for k,v in M['joueurs'].items():
    a=acc.get(k)
    if not a: pb['moyenne sans match'].append(k);continue
    if a['g']!=v['g']: pb['nombre de matchs ≠'].append((k,a['g'],v['g']))
    for x in('pts','trb','ast'):
        if x in v['v'] and v['v'][x] is not None and abs(a[x]/a['g']-v['v'][x])>0.051: pb['moyenne '+x+' ≠'].append((k,round(a[x]/a['g'],2),v['v'][x]))
# noms cités par les articles : chacun doit correspondre à un joueur connu (feuilles, catalogue ou photothèque)
def cle(t): return re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower())
connus = {cle(j["joueur"]) for f in F.values() for e in f["equipes"] for j in e["joueurs"]}
connus |= {cle(j["nom"]) for j in L_("daily/joueurs.json")["joueurs"]} | {cle(x) for x in L_("photos/joueurs.json")["joueurs"]}
inconnus = sorted({j for a in L_("data.json")["articles"] for j in a.get("joueurs", []) if cle(j) not in connus})
for k, v in pb.items():
    if v:
        print(f"ERREUR {k} : {len(v)} cas, par exemple {v[:3]}")
if inconnus:
    print(f"AVERTISSEMENT joueurs cités sans correspondance : {inconnus[:10]}")
n = sum(1 for v in pb.values() if v)
print(f"Intégrité : {len(F)} feuilles, {len(M['joueurs'])} moyennes recalculées, {n} incohérence(s)")
sys.exit(1 if n else 0)
