#!/usr/bin/env python3
"""Morning Ready : état de chaque nuit NBA (programme sans IA, aucune requête externe).

La date d'une nuit est la date américaine du calendrier ; les coups d'envoi sont en heure de Paris.
Mêmes règles que js/donnees-stats.js (un test commun les compare) :
 - résultat confirmé : score de la source principale, ou score de secours recoupé par une feuille complète, sans contradiction ;
 - prête : tous les résultats attendus sont confirmés ; une feuille ou une vidéo absente ne bloque pas, mais est comptée ;
 - en cours : un match sans score dont la fin attendue (coup d'envoi + 3 h 30) n'est pas passée ;
 - actualisation : résultat manquant, provisoire ou contradictoire depuis moins de 6 h après la fin attendue ;
 - retardée : au-delà de 6 h, ou calendrier non mis à jour depuis plus de 30 h ;
 - sans match : aucune rencontre maintenue ce soir-là.
Usage : python3 scripts/matin.py  (écrit l'état de la nuit sur la sortie, et dans GITHUB_OUTPUT)."""
import datetime as dt
import json
import os
import re
from collections import Counter
from zoneinfo import ZoneInfo

PARIS = ZoneInfo("Europe/Paris")
DUREE, RETARD, PERIME = dt.timedelta(hours=3, minutes=30), dt.timedelta(hours=6), dt.timedelta(hours=30)
ECARTE = re.compile(r"postpon|ppd|report|cancel|annul", re.I)
ANNULE = re.compile(r"cancel|annul", re.I)


def debut(x):
    """Coup d'envoi (heure de Paris), ou None si l'heure manque."""
    try:
        t = dt.datetime.fromisoformat(x["dateParis"] + "T" + x["heure"].replace("h", ":").rjust(5, "0"))
        return t.replace(tzinfo=PARIS)
    except (KeyError, ValueError):
        return None


def fin_attendue(d, x):
    t = debut(x)
    if t:
        return t + DUREE
    j = dt.date.fromisoformat(d) + dt.timedelta(days=1)
    return dt.datetime.combine(j, dt.time(8), PARIS)


def score(x):
    return x.get("sExt") is not None and x.get("sDom") is not None


def complete(f, x):
    """Feuille dont les points des joueurs redonnent le score du calendrier."""
    if not f or len(f.get("equipes", [])) != 2 or (f.get("sExt"), f.get("sDom")) != (x.get("sExt"), x.get("sDom")):
        return False
    s = {f["dom"]: f.get("sDom"), f["ext"]: f.get("sExt")}
    return all(sum(j.get("pts") or 0 for j in e["joueurs"]) == s.get(e["equipe"]) for e in f["equipes"])


def a_video(d, x, videos):
    """Même règle que recapOf (js/a-revoir.js)."""
    for v in videos:
        t = v.get("titre") or ""
        if v.get("match"):
            if v["match"] == f"{d}|{x['dom']}":
                return True
            continue
        if not re.search(r"(résumé|\s@\s|\bvs\b)", t, re.I) or re.search(r"replay\s*-\s*nba extra", t, re.I):
            continue
        try:
            ecart = (dt.date.fromisoformat(str(v.get("publie", ""))[:10]) - dt.date.fromisoformat(d)).days
        except ValueError:
            continue
        e = v.get("equipes") or []
        a, b = x["ext"] in e, x["dom"] in e
        if 0 <= ecart <= 2 and a and b:
            return True
    return False


def couverture(d, L, feuilles, videos=(), interet=None, editorial=None):
    """Ce que l'on sait des matchs de la nuit d, sans notion d'heure."""
    actifs = [x for x in L if score(x) or not ECARTE.search(x.get("note") or "")]
    ecartes = [x for x in L if x not in actifs]
    conflits, provisoires, complets = [], [], []
    redac = {(m.get("ext"), m.get("dom")): m for m in (editorial or {}).get("matchs", [])
             if (editorial or {}).get("date") == d}
    for x in actifs:
        if not score(x):
            continue
        f, r = feuilles.get(f'{d}|{x["dom"]}'), redac.get((x["ext"], x["dom"]))
        contredit = bool(f) and (f.get("sExt"), f.get("sDom")) != (x["sExt"], x["sDom"])
        if r and r.get("sExt") not in (None, "") and r.get("sDom") not in (None, ""):
            contredit |= (str(r["sExt"]), str(r["sDom"])) != (str(x["sExt"]), str(x["sDom"]))
        ok = complete(f, x)
        if ok:
            complets.append(x["dom"])
        if contredit:
            conflits.append(x["dom"])
        elif x.get("sourceScore") and not ok:
            provisoires.append(x["dom"])
    avec = [x for x in actifs if score(x)]
    reco = {(m.get("ext"), m.get("dom"), m.get("sExt"), m.get("sDom")) for m in (interet or {}).get(d, [])}
    return {"programmes": len(L), "matchs": len(actifs), "scores": len(avec),
            "annules": sum(1 for x in ecartes if ANNULE.search(x.get("note") or "")),
            "reportes": sum(1 for x in ecartes if not ANNULE.search(x.get("note") or "")),
            "confirmes": len(avec) - len(provisoires) - len(conflits), "provisoires": provisoires,
            "conflits": conflits, "complets": complets,
            "recommandations": sum(1 for x in avec if (x["ext"], x["dom"], x["sExt"], x["sDom"]) in reco),
            "videos": sum(1 for x in actifs if a_video(d, x, videos)),
            "doublons": [f"{e} @ {h}" for (e, h), n in Counter((x["ext"], x["dom"]) for x in L).items() if n > 1]}


def etat(d, L, c, maintenant, maj=None):
    """État métier de la nuit d à l'instant donné ; maj = dernière mise à jour du calendrier."""
    if maj and maintenant - maj > PERIME:
        return "retard"
    actifs = [x for x in L if score(x) or not ECARTE.search(x.get("note") or "")]
    if not actifs:
        return "sans"
    manquants = [x for x in actifs if not score(x)]
    if any(fin_attendue(d, x) > maintenant for x in manquants):
        return "encours"
    douteux = manquants + [x for x in actifs if x["dom"] in c["provisoires"] + c["conflits"]]
    if douteux:
        return "retard" if any(maintenant - fin_attendue(d, x) > RETARD for x in douteux) else "actu"
    return "prete"


def cible(jours, maintenant):
    """La nuit dont on parle : la dernière commencée, sinon celle d'hier (date américaine = veille à Paris)."""
    hier = (maintenant.astimezone(PARIS).date() - dt.timedelta(days=1)).isoformat()
    commencees = [d for d, L in jours.items() if any((t := debut(x)) and t <= maintenant for x in L)]
    return max(hier, max(commencees, default=hier))


def lire(racine, p):
    try:
        with open(os.path.join(racine, p), encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def nuit(d, jours, racine, maintenant):
    videos = lire(racine, "videos/archive.json").get("videos", []) + lire(racine, "videos/recentes.json").get("videos", [])
    cal = lire(racine, "stats/calendrier.json")
    try:
        maj = dt.datetime.fromisoformat(cal["maj"]).replace(tzinfo=PARIS)
    except (KeyError, ValueError):
        maj = None
    L = jours.get(d, [])
    c = couverture(d, L, lire(racine, "stats/feuilles.json").get("matchs", {}), videos,
                   lire(racine, "stats/interet.json").get("nuits", {}), lire(racine, "data.json").get("scores"))
    return dict(c, date=d, etat=etat(d, L, c, maintenant, maj))


def main():
    racine = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    maintenant = dt.datetime.now(PARIS)
    jours = lire(racine, "stats/calendrier.json").get("jours", {})
    n = nuit(cible(jours, maintenant), jours, racine, maintenant) if jours else {"etat": "retard", "date": ""}
    print(json.dumps(n, ensure_ascii=False))
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.write(f'etat={n["etat"]}\ndate={n["date"]}\n')


if __name__ == "__main__":
    main()
