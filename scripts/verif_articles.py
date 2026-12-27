#!/usr/bin/env python3
"""Affirmations chiffrées des articles confrontées à nos feuilles de match et à notre calendrier.

Trois états : « vérifié » (la source confirme), « contradictoire » (la source dit autre chose),
« non vérifiable » (aucune source fiable chez nous, ou phrase ambiguë : joueur ou période incertains).
Seule une contradiction MAJEURE du texte principal écarte un article (voir quarantaine.py).
Programme sans IA, sans appel externe. Au moindre doute, on ne juge pas.

Usage : python3 scripts/verif_articles.py [--detail]
"""
import datetime as dt
import json
import pathlib
import re
import sys

import chiffres
import identites

R = pathlib.Path(__file__).resolve().parent.parent
STATS = {"point": "pts", "rebond": "trb", "passe": "ast", "interception": "stl", "contre": "blk"}
MOYENNE = re.compile(r"\bde moyenne|\ben moyenne|\bpar match|\btourne à|\bmoyenne de\b", re.I)
VALEUR = re.compile(r"(?<![\d,])(\d{1,2}(?:,\d)?) (point|rebond|passe|interception|contre)s?\b")
# périodes que nos feuilles ne permettent pas de reconstituer sans ambiguïté
AUTRE_PERIODE = re.compile(r"carrière|derniers?|dernières?|sur ses|sur les|depuis|saison (?:dernière|passée|précédente)|20\d\d|"
                           r"play-?offs?|pré-?saison|summer|université|ncaa|euroleague|g league|en octobre|en novembre|en décembre|"
                           r"mois|quart|mi-temps|à domicile|à l['’]extérieur|face à|contre (?:les|le|la) |titulaire|remplaçant|sorti du banc|"
                           r"avec |sans |lorsqu|quand |période|durant|pendant|plus de|moins de|environ|près de|presque|ce soir|avant la pause|déjà", re.I)
# une série annoncée mais pas encore acquise, ou un bilan « x victoires pour y défaites »
PAS_ACQUISE = re.compile(r"en quête|vise|viser|cherche|croy|tenter|pourrait|espère|pour \w+ (?:défaites|victoires)", re.I)
MOTS_NB = {m: i for i, m in enumerate("deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize".split(), 2)}
ORDINAUX = {m: i for i, m in enumerate("deuxième troisième quatrième cinquième sixième septième huitième neuvième dixième "
                                       "onzième douzième treizième quatorzième quinzième seizième".split(), 2)}
NB = r"(\d{1,2}(?:e|ème)?|" + "|".join(list(MOTS_NB) + list(ORDINAUX)) + r")"
SERIE = re.compile(rf"(?:{NB} (victoire|défaite|succès|revers)s?(?: de suite| d['’]affilée| consécuti\w+)"
                   rf"|série de {NB} (victoire|défaite|succès|revers))", re.I)
# le total doit être collé au mot « record » : « 31 points, record de la saison », « record de la saison avec 31 points »
_SAISON = r"(?:record (?:de la|sur la) saison|record personnel (?:de la|cette) saison)"
_CARRIERE = r"(?:record (?:en|de sa) carrière|record personnel(?! (?:de la|cette) saison))"
_AVANT = r"(?<![\d,])(\d{1,2}) points(?:, |, son | \(| : son | est son | )"
RECORD_SAISON = re.compile(rf"{_AVANT}{_SAISON}|{_SAISON} (?:avec|à|de) (\d{{1,2}}) points", re.I)
RECORD_CARRIERE = re.compile(rf"{_AVANT}{_CARRIERE}|{_CARRIERE} (?:avec|à|de) (\d{{1,2}}) points", re.I)
RECORD = re.compile(r"record (?:de la saison|sur la saison|en carrière|de sa carrière|personnel)", re.I)
FINANCE = re.compile(r"\d+(?:,\d+)? ?(?:millions?|M\$|milliards?)", re.I)
HISTOIRE = re.compile(r"de l['’]histoire|premier joueur|jamais (?:vu|réalisé)|record de (?:la franchise|l['’]histoire|la ligue)|en carrière", re.I)
POURCENT = re.compile(r"\d+(?:,\d+)? ?%")


def nombre(t):
    t = t.lower()
    return MOTS_NB.get(t) or ORDINAUX.get(t) or int(re.match(r"\d+", t)[0])


def phrases(a):
    """(texte principal ?, phrase) pour le titre, le résumé, les chiffres clés, le récit et l'analyse."""
    f = a.get("fiche") or {}
    blocs = [(True, a.get("titre")), (True, a.get("resume")), (True, f.get("quoi"))]
    blocs += [(True, c) for c in f.get("chiffres") or []]
    blocs += [(False, f.get("contexte")), (False, f.get("analyse"))]
    p = a.get("papier") or {}
    for s in (p.get("sections") or p.get("parties") or []) if isinstance(p, dict) else []:
        if isinstance(s, dict):
            blocs += [(False, s.get("texte"))]
    for principal, t in blocs:
        if isinstance(t, str):
            for ph in re.split(r"(?<=[.!?…;])\s+(?=[A-ZÀ-Þ0-9«])|\n+", t):
                yield principal, ph.replace("\u202f", " ").replace("\xa0", " ")


class Saison:
    def __init__(self, feuilles, jours):
        self.alias = identites.alias()
        self.joueurs, self.equipes = {}, {}
        for f in sorted(feuilles.values(), key=lambda m: m["date"]):
            for e in f["equipes"]:
                for j in e["joueurs"]:
                    if ":" in str(j.get("mp") or ""):
                        self.joueurs.setdefault(chiffres.nom_cle(j["joueur"]), []).append((f["date"], j))
        for d in sorted(jours):
            for m in jours[d]:
                if m.get("sExt") is None or m.get("note") == "NBA Cup" and sum(x.get("note") == "NBA Cup" for x in jours[d]) == 1:
                    continue
                for t, g in ((m["ext"], m["sExt"] > m["sDom"]), (m["dom"], m["sDom"] > m["sExt"])):
                    L = self.equipes.setdefault(t, [])
                    L.append((d, g, L[-1][2] + 1 if L and L[-1][1] == g else 1))

    def equipes_citees(self, phrase):
        for fr, en in (("Philadelphie", "Philadelphia"), ("La Nouvelle-Orléans", "New Orleans")):
            phrase = phrase.replace(fr, en)
        return [t for t in self.equipes if t in phrase or re.search(rf"\b{re.escape(t.split()[-1])}\b", phrase)
                or t.rsplit(" ", 1)[0] in phrase]

    def cite(self, phrase, noms_article):
        """Le seul joueur dont parle la phrase, ou None (aucun, ou plusieurs)."""
        p = " " + chiffres.nom_cle(phrase) + " "
        trouves = set()
        for n in noms_article:
            k = chiffres.nom_cle(self.alias.get(identites.cle(n), n))
            variantes = {k, chiffres.nom_cle(n), k.split()[-1] if k else ""}
            if k and any(v and f" {v} " in p for v in variantes):
                trouves.add(k)
        for k in self.joueurs:
            if f" {k} " in p:
                trouves.add(k)
        return next(iter(trouves)) if len(trouves) == 1 else None


def coupures(date, avant=3):
    d = dt.date.fromisoformat(date[:10])
    return [(d - dt.timedelta(days=i)).isoformat() for i in range(avant + 1)]


def affirmations(a, S):
    """Liste de dict(type, statut, majeur, principal, phrase, lu, source)."""
    R, date, noms = [], str(a.get("date") or ""), a.get("joueurs") or []
    if not re.match(r"\d{4}-\d\d-\d\d", date):
        return R

    def noter(type_, statut, principal, phrase, lu=None, source=None, majeur=False):
        R.append(dict(type=type_, statut=statut, principal=principal, phrase=phrase.strip()[:220], lu=lu,
                      source=source, majeur=majeur and principal and statut == "contradictoire"))

    for principal, ph in phrases(a):
        k = S.cite(ph, noms)
        jeux = S.joueurs.get(k, []) if k else []
        # moyennes de la saison en cours
        if MOYENNE.search(ph):
            for v, stat in VALEUR.findall(ph):
                lu = float(v.replace(",", "."))
                if AUTRE_PERIODE.search(ph) or not jeux:
                    noter("moyenne", "non vérifiable", principal, ph, lu)
                    continue
                vals = []
                for c in coupures(date):
                    L = [j.get(STATS[stat]) for d, j in jeux if d <= c and j.get(STATS[stat]) is not None]
                    if len(L) >= 5:
                        vals.append(sum(L) / len(L))
                if not vals:
                    noter("moyenne", "non vérifiable", principal, ph, lu)
                    continue
                pres = min(vals, key=lambda x: abs(x - lu))
                e = abs(pres - lu)
                noter("moyenne", "vérifié" if e <= .15 else "contradictoire", principal, ph, lu, round(pres, 1),
                      majeur=e > 2 and e > .15 * max(pres, 1))
        # séries de victoires ou de défaites
        for m in SERIE.finditer(ph):
            n = nombre(m[1] or m[3])
            gagne = (m[2] or m[4]).lower() in ("victoire", "succès")
            # l'équipe nommée dans la phrase ; à défaut, la seule de l'article
            eq = S.equipes_citees(ph) or [t for t in a.get("equipes") or [] if t in S.equipes]
            if len(eq) != 1 or n < 2 or AUTRE_PERIODE.search(ph) or PAS_ACQUISE.search(ph):
                noter("série", "non vérifiable", principal, ph, n)
                continue
            fen = coupures(date, 8)
            vals = [s for d, g, s in S.equipes[eq[0]] if g == gagne and fen[-1] <= d <= fen[0]] or [0]
            pres = min(vals, key=lambda x: abs(x - n))
            noter("série", "vérifié" if pres == n else "contradictoire", principal, ph, n, pres, majeur=abs(pres - n) >= 2)
        # records de la saison et en carrière (points)
        rs, rc = RECORD_SAISON.search(ph), RECORD_CARRIERE.search(ph)
        if rs or rc or RECORD.search(ph):
            m = rs or rc
            avant = [j.get("pts") or 0 for d, j in jeux if d <= date[:10]]
            if not m or not avant:
                noter("record", "non vérifiable", principal, ph)
            else:
                lu, maxi = int(m[1] or m[2]), max(avant)
                if rs:
                    noter("record", "vérifié" if lu == maxi else "contradictoire", principal, ph, lu, maxi, majeur=lu != maxi)
                else:  # la carrière entière n'est pas chez nous : on ne peut que démentir
                    noter("record", "contradictoire" if lu < maxi else "non vérifiable", principal, ph, lu, maxi, majeur=lu < maxi)
        elif HISTOIRE.search(ph):
            noter("historique", "non vérifiable", principal, ph)
        if FINANCE.search(ph):
            noter("financier", "non vérifiable", principal, ph)
        if POURCENT.search(ph):
            noter("statistique avancée", "non vérifiable", principal, ph)
    return R


def tout(articles, feuilles, jours):
    S = Saison(feuilles, jours)
    return {a["id"]: affirmations(a, S) for a in articles if a.get("id")}


def charger():
    lire = lambda f: json.loads((R / f).read_text(encoding="utf-8"))
    return tout(lire("data.json")["articles"], lire("stats/feuilles.json")["matchs"], lire("stats/calendrier.json")["jours"])


if __name__ == "__main__":
    V = charger()
    bilan = {}
    for L in V.values():
        for x in L:
            b = bilan.setdefault(x["type"], {"vérifié": 0, "contradictoire": 0, "non vérifiable": 0})
            b[x["statut"]] += 1
    for t, b in sorted(bilan.items()):
        print(f"{t} : {b['vérifié']} vérifiés, {b['contradictoire']} contradictoires, {b['non vérifiable']} non vérifiables")
    for i, L in V.items():
        for x in L:
            if x["statut"] == "contradictoire" or "--detail" in sys.argv and x["statut"] == "vérifié":
                print(("MAJEUR " if x["majeur"] else "") + f"{x['statut']} [{x['type']}] {i} : lu {x['lu']}, source {x['source']} | {x['phrase']}")
