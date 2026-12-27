#!/usr/bin/env python3
"""Met de côté les articles douteux avant qu'ils soient montrés : écrit quarantaine.json (identifiant → règle).

Programme sans IA : il compare data.json au calendrier officiel des stats. Il n'affiche jamais une statistique,
seulement des identifiants d'article et le nom de la règle. Aucune donnée n'est modifiée ni supprimée :
corriger l'article suffit à le faire réapparaître au passage suivant."""
import datetime as dt, json, pathlib, re, sys
from zoneinfo import ZoneInfo

R = pathlib.Path(__file__).resolve().parent.parent
# score final de match : deux nombres d'au moins 80 (un bilan « 24-7 » ou une série ne sont pas concernés)
SCORE = re.compile(r"\b(8\d|9\d|1\d\d)\s?(?:[-–]|à)\s?(8\d|9\d|1\d\d)\b")
PARTIEL = re.compile(r"(menai|mené|mi-temps|quart|pause|avance)[^.]{0,30}$", re.I)


def juge(a, jours, demain):
    d = str(a.get("date") or "")
    if not (a.get("titre") and re.match(r"\d{4}-\d\d-\d\d", d)):
        return "titre ou date manquant"
    if d[:10] > demain:
        return "date dans le futur"
    if not re.match(r"https?://", str(a.get("url") or "")):
        return "aucun lien vers la source"
    eq = a.get("equipes") or []
    if "matchs" not in (a.get("categories") or []) or len(eq) != 2:
        return None
    jour = dt.date.fromisoformat(d[:10])
    paire = [(dt.date.fromisoformat(d0), {m.get("sExt"), m.get("sDom")}) for d0, l in jours.items() for m in l
             if {m.get("ext"), m.get("dom")} == set(eq) and m.get("sExt") is not None and d0 <= d[:10]]
    if not any((jour - j0).days <= 3 for j0, _ in paire):
        return None          # pas de match récent entre ces deux équipes : rien à comparer
    finals = [f for _, f in paire]   # un score d'une rencontre précédente reste légitime
    for champ in ("titre", "resume"):
        t = str(a.get(champ) or "")
        for s in SCORE.finditer(t):
            if not PARTIEL.search(t[:s.start()]) and {int(s[1]), int(s[2])} not in finals:
                return "score différent du score officiel"
    return None


def main():
    A = json.loads((R / "data.json").read_text(encoding="utf-8"))["articles"]
    try:
        jours = json.loads((R / "stats/calendrier.json").read_text(encoding="utf-8"))["jours"]
    except Exception:
        jours = {}   # calendrier illisible : les contrôles de score attendent, les autres s'appliquent
    demain = (dt.datetime.now(ZoneInfo("Europe/Paris")).date() + dt.timedelta(days=1)).isoformat()
    Q = {a["id"]: r for a in A if a.get("id") and (r := juge(a, jours, demain))}
    try:                 # feuilles illisibles : ce contrôle attend, les autres s'appliquent
        sys.path.insert(0, str(R / "scripts"))
        import chiffres          # ici : son absence ne doit pas désactiver les autres contrôles
        F = json.loads((R / "stats/feuilles.json").read_text(encoding="utf-8"))["matchs"]
        B = chiffres.feuilles_par_match(F)
        for a in A:
            if a.get("id") and a["id"] not in Q and chiffres.points_faux(a, B, F):
                Q[a["id"]] = "points d'un joueur différents de la feuille de match"
    except Exception as e:
        print(f"ALERTE quarantaine : chiffres des joueurs non contrôlés ({type(e).__name__})")
    try:                 # records, séries et moyennes : seule une contradiction majeure du texte principal écarte
        import verif_articles
        V = verif_articles.tout(A, F, jours)
        for i, L in V.items():
            x = next((x for x in L if x["majeur"]), None)
            if x and i not in Q:
                Q[i] = f"{x['type']} contredit(e) par la source : écrit {x['lu']}, source {x['source']}"
    except Exception as e:
        print(f"ALERTE quarantaine : records et séries non contrôlés ({type(e).__name__})")
    # garde-fou : une règle qui écarterait une grande partie du site est suspecte, on alerte sans rien cacher
    if len(Q) > max(5, len(A) // 5):
        print(f"ALERTE quarantaine : {len(Q)} articles sur {len(A)}, rien n'est écarté, à vérifier")
        sys.exit(1)
    try:                 # attributions du Radar non justifiées : l'article reste, l'insider n'est pas affiché
        import attribution
        AT = attribution.douteuses(A)
    except Exception as e:
        AT = {}
        print(f"ALERTE quarantaine : attributions non contrôlées ({type(e).__name__})")
    (R / "quarantaine.json").write_text(json.dumps({"articles": Q, "attributions": AT}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"quarantaine : {len(Q)} article(s), {len(AT)} article(s) avec une attribution masquée")
    for i, r in AT.items():
        print(" - attribution", i, ":", r)
    for i, r in Q.items():
        print(" -", i, ":", r)


if __name__ == "__main__":
    main()
