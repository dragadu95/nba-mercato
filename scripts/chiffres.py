#!/usr/bin/env python3
"""Chiffres des joueurs cités dans un compte rendu (points, rebonds, passes, interceptions, contres)
comparés à la feuille de match. Programme sans IA, sans appel externe. Prudent : au moindre doute sur
le joueur ou sur la période visée (moyenne, quart-temps, autre match…), le chiffre n'est pas jugé."""
import datetime as dt, re, unicodedata

CLES = {"point": "pts", "rebond": "trb", "passe": "ast", "interception": "stl", "contre": "blk"}
STAT = r"(?<![\d,.\-–+])\d{1,2} (?:points|rebonds|passes(?: décisives)?|interceptions|contres)(?![\wÀ-ÿ])"
LISTE = rf"{STAT}(?:(?:,| et) {STAT})*"
MOT = r"[A-ZÀ-Þ][\wÀ-ÿ'’.\-]*"
NOM = rf"{MOT}(?: {MOT}){{0,3}}"
# « 9 points et 13 passes pour Daniss Jenkins », « les 28 points d'Isaiah Joe »
APRES = re.compile(rf"(?P<liste>{LISTE})(?: (?:pour|de|signés par) | d['’])(?P<nom>{NOM})")
# « Norman Powell a inscrit 21 points », « Nic Claxton : 18 points »
AVANT = re.compile(rf"(?P<nom>{NOM})(?:,| :| \(| avec| (?:a |avait )?(?:inscrit|marqué|ajouté|compilé|signé|terminé avec|fini avec|réussi|apporté|posé)|) (?P<liste>{LISTE})")
# phrases qui parlent d'autre chose que du total du match : on ne juge pas
FLOU = re.compile(r"moyenne|par match|tourne|quart|mi-temps|période|prolongation|saison|carrière|série|record|précédent|dernier|"
                  r"veille|avant-veille|contre [A-ZÀ-Þ]|face à|chacun|à eux|cumul|combiné|d['’]avance|de retard|de suite|"
                  r"consécuti|avait|il y a|depuis|lors |objectif|palier|au moins|plus de|moins de|environ|presque|"
                  r"lundi|mardi|mercredi|jeudi|vendredi|samedi dernier", re.I)
# « à 3 points », « un 3 points de X » : un tir, pas un total
SUITE_LIBRE = re.compile(r"à 3 points|à trois points|\b(?:[Uu]n|[Ll]e|[Ss]on|[Cc]e) 3 points\b")


# au-delà, le nombre est un total d'équipe dans la même phrase (« 36 passes décisives et 20 rebonds pour Gobert »)
PLAFOND = {"ast": 25, "trb": 32}


def nom_cle(t):
    t = unicodedata.normalize("NFD", str(t)).encode("ascii", "ignore").decode().lower()
    return " ".join(w for w in re.sub(r"[^a-z ]", " ", t.replace("'", "").replace(".", "")).split()
                    if w not in ("jr", "sr", "ii", "iii", "iv"))


def joueur(box, nom):
    n = nom_cle(nom)
    if not n:
        return None
    if n in box:
        return box[n]
    mots = n.split()
    if len(mots) == 1:                       # nom de famille seul : seulement s'il est unique sur la feuille
        c = [j for k, j in box.items() if k.split()[-1] == mots[0]]
        return c[0] if len(c) == 1 else None
    c = [j for k, j in box.items() if k.split()[-1] == mots[-1] and len(mots[0]) >= 3 and k.startswith(mots[0])]
    if len(c) == 1:                          # « Nic Claxton » pour « Nicolas Claxton »
        return c[0]
    for i in range(1, len(mots) - 1):        # « Jeudi Isaiah Joe » : mots de début de phrase en trop
        if " ".join(mots[i:]) in box:
            return box[" ".join(mots[i:])]
    return None


def releve(texte, box):
    """Liste de (phrase citée, nom sur la feuille, clé, valeur écrite, valeur de la feuille)."""
    R = []
    for phrase in re.split(r"(?<=[.!?…;])\s+(?=[A-ZÀ-Þ0-9«])|\n+", texte or ""):
        p = SUITE_LIBRE.sub("à longue distance", phrase.replace("\u202f", " ").replace("\xa0", " "))
        if FLOU.search(p):
            continue
        pris = []
        for motif in (APRES, AVANT):
            for m in motif.finditer(p):
                d, f = m.span("liste")
                if any(d < b and a < f for a, b in pris):
                    continue
                j = joueur(box, m["nom"])
                if motif is APRES:              # « N points pour X » désigne X, même s'il est introuvable
                    pris.append((d, f))
                if j is None:
                    continue
                pris.append((d, f))
                for s in re.finditer(r"(\d{1,2}) (point|rebond|passe|interception|contre)", m["liste"]):
                    k = CLES[s[2]]
                    if j.get(k) is not None and not (int(s[1]) > PLAFOND.get(k, 999) and int(s[1]) != j[k]):
                        R.append((m[0], j["joueur"], k, int(s[1]), j[k]))
    return R


def feuilles_par_match(feuilles):
    B = {}
    for f in feuilles.values():
        box = B.setdefault((frozenset((f["ext"], f["dom"])), f["date"]), {})
        for e in f["equipes"]:
            for j in e["joueurs"]:
                box[nom_cle(j["joueur"])] = j
    return B


def box_article(a, B):
    eq, d = a.get("equipes") or [], str(a.get("date") or "")[:10]
    if "matchs" not in (a.get("categories") or []) or len(eq) != 2 or not re.match(r"\d{4}-\d\d-\d\d$", d):
        return None
    for k in (0, 1, 2):                      # date de l'article (Paris) : le soir même ou la veille aux États-Unis
        box = B.get((frozenset(eq), (dt.date.fromisoformat(d) - dt.timedelta(days=k)).isoformat()))
        if box:
            return box
    return None


def textes(a):
    """(texte principal, qui bloque ; texte de contexte, simplement signalé)"""
    fi = a.get("fiche") or {}
    ch = [c for c in (fi.get("chiffres") or []) if isinstance(c, str)]
    s = lambda k: fi.get(k) if isinstance(fi.get(k), str) else ""
    return ("\n".join([str(a.get("titre") or ""), str(a.get("resume") or ""), s("quoi")] + ch),
            "\n".join([s("contexte"), s("analyse")]))


def ecarts(a, B):
    """(chiffres contrôlés, écarts du texte principal, écarts du contexte)"""
    box = box_article(a, B)
    if not box:
        return 0, [], []
    n, out = 0, []
    for t in textes(a):
        r = releve(t, box)
        n += len(r)
        out.append([x for x in r if x[3] != x[4]])
    return n, out[0], out[1]


def feuille_complete(a, F):
    """Vrai si, pour le match de l'article, les points des joueurs font bien le score final."""
    eq, d = set(a.get("equipes") or []), str(a.get("date") or "")[:10]
    for k in (0, 1, 2):
        j = (dt.date.fromisoformat(d) - dt.timedelta(days=k)).isoformat()
        for f in F.values():
            if {f["ext"], f["dom"]} == eq and f["date"] == j:
                return sorted(sum(x.get("pts") or 0 for x in e["joueurs"]) for e in f["equipes"]) == sorted([f.get("sExt"), f.get("sDom")])
    return False


def points_faux(a, B, F):
    """Seul cas qui écarte un article : un total de points du texte principal contredit une feuille complète.
    Les rebonds, passes, interceptions et contres varient d'une source officielle à l'autre : signalés seulement."""
    n, principaux, _ = ecarts(a, B)
    return any(x[2] == "pts" for x in principaux) and feuille_complete(a, F)
