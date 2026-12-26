#!/usr/bin/env python3
"""Daily Pick : construit daily/joueurs.json à partir de Wikidata (données structurées CC0) seulement.

Aucune statistique, aucune lecture de stats/. Les photos ne sont pas copiées ici : la page reprend celles
de la photothèque, déjà vérifiées (licence, auteur, âge). En cas d'échec ou de résultat douteux, le fichier
précédent reste en place. Tourne dans GitHub Actions (.github/workflows/daily.yml)."""
import datetime as dt
import json
import os
import pathlib
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
OUT = R / "daily" / "joueurs.json"
SEL = R / "daily" / "selection.json"
SPARQL = "https://query.wikidata.org/sparql"
UA = "PickAndScroll-DailyPick/1.0 (https://github.com/dragadu95/nba-mercato; site non commercial)"
MINI, MAXI = 250, 900          # en dehors, le résultat est jugé douteux
LOT = 80

TEAMS = ["Atlanta Hawks", "Boston Celtics", "Brooklyn Nets", "Charlotte Hornets", "Chicago Bulls", "Cleveland Cavaliers",
         "Dallas Mavericks", "Denver Nuggets", "Detroit Pistons", "Golden State Warriors", "Houston Rockets",
         "Indiana Pacers", "LA Clippers", "Los Angeles Lakers", "Memphis Grizzlies", "Miami Heat", "Milwaukee Bucks",
         "Minnesota Timberwolves", "New Orleans Pelicans", "New York Knicks", "Oklahoma City Thunder", "Orlando Magic",
         "Philadelphia 76ers", "Phoenix Suns", "Portland Trail Blazers", "Sacramento Kings", "San Antonio Spurs",
         "Toronto Raptors", "Utah Jazz", "Washington Wizards"]
POSTES = {"point guard": "Meneur", "shooting guard": "Arrière", "small forward": "Ailier", "power forward": "Ailier fort",
          "center": "Pivot", "guard": "Arrière", "forward": "Ailier", "swingman": "Arrière-ailier",
          "combo guard": "Meneur-arrière", "stretch four": "Ailier fort"}
# Récompenses retenues : motif sur le libellé anglais de Wikidata -> libellé français
PRIX = [
    (r"slam dunk contest", "Concours de dunks NBA"),
    (r"three-point (contest|shootout)", "Concours de tirs à 3 points NBA"),
    (r"defensive player of the year", "Défenseur de l'année NBA"),
    (r"all-defensive", "NBA All-Defensive Team"),
    (r"all-rookie", "NBA All-Rookie Team"),
    (r"all-nba", "All-NBA Team"),
    (r"nba all-star game most valuable", "MVP du All-Star Game"),
    (r"finals most valuable", "MVP des finales NBA"),
    (r"nba most valuable player", "MVP de la saison NBA"),
    (r"rookie of the year", "Rookie de l'année NBA"),
    (r"most improved player", "Joueur ayant le plus progressé (NBA)"),
    (r"sixth man", "Meilleur sixième homme NBA"),
    (r"nba cup most valuable", "MVP de la NBA Cup"),
    (r"nba all-star", "NBA All-Star"),
]
AUTRE_SPORT = re.compile(r"wnba|g league|d-league|college|ncaa|high school|fiba|euroleague", re.I)


def simple(t):
    t = "".join(c for c in unicodedata.normalize("NFD", t or "") if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z]", "", t.lower())


def sparql(q):
    req = urllib.request.Request(SPARQL + "?" + urllib.parse.urlencode({"query": q, "format": "json"}),
                                 headers={"User-Agent": UA, "Accept": "application/sparql-results+json"})
    for essai in range(4):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return [{k: v["value"] for k, v in x.items()} for x in json.load(r)["results"]["bindings"]]
        except Exception as e:  # on réessaie ; au dernier échec, tout s'arrête et l'ancien fichier reste
            if essai == 3:
                raise
            print("nouvel essai :", e, file=sys.stderr)
            time.sleep(10 * (essai + 1))


def qid(u):
    return u.rsplit("/", 1)[-1]


def an(v):
    m = re.match(r"(\d{4})", v or "")
    return int(m[1]) if m else None


def jour(v):
    return (v or "")[:10]


def equipe_nba(nom):
    n = "LA Clippers" if nom == "Los Angeles Clippers" else nom
    return n if n in TEAMS else None


LAB = 'SERVICE wikibase:label { bd:serviceParam wikibase:language "%s". }'


def effectif():
    """Joueurs ayant, sur Wikidata, un passage en cours (sans date de fin) dans une franchise NBA."""
    return sparql("""SELECT ?p ?pLabel ?equipeLabel ?de ?num ?n WHERE {
      ?equipe wdt:P118 wd:Q155223 .
      ?p p:P54 ?s . ?s ps:P54 ?equipe .
      ?p wdt:P106 wd:Q3665646 ; wdt:P569 ?n .
      FILTER NOT EXISTS { ?s pq:P582 ?fin }  FILTER NOT EXISTS { ?p wdt:P570 ?mort }
      FILTER(?n > "1984-01-01T00:00:00Z"^^xsd:dateTime)
      OPTIONAL { ?s pq:P580 ?de }  OPTIONAL { ?s pq:P1618 ?num }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". ?p rdfs:label ?pLabel. ?equipe rdfs:label ?equipeLabel. }
    }""")


def details(ids):
    v = "VALUES ?p { %s }" % " ".join("wd:" + i for i in ids)
    base = sparql("""SELECT ?p ?paysLabel ?taille ?poids ?posteLabel WHERE { %s
      OPTIONAL { ?p wdt:P1532 ?sp } OPTIONAL { ?p wdt:P27 ?nat } BIND(COALESCE(?sp, ?nat) AS ?pays)
      OPTIONAL { ?p p:P2048/psn:P2048/wikibase:quantityAmount ?taille }
      OPTIONAL { ?p p:P2067/psn:P2067/wikibase:quantityAmount ?poids }
      OPTIONAL { ?p wdt:P413 ?poste }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". ?pays rdfs:label ?paysLabel. }
      OPTIONAL { ?poste rdfs:label ?posteLabel FILTER(LANG(?posteLabel)="en") } }""" % v)
    clubs = sparql("""SELECT ?p ?clubLabel ?de ?a WHERE { %s ?p p:P54 ?s . ?s ps:P54 ?club .
      OPTIONAL { ?s pq:P580 ?de } OPTIONAL { ?s pq:P582 ?a } %s }""" % (v, LAB % "en"))
    prix = sparql("""SELECT ?p ?prixLabel ?q WHERE { %s ?p p:P166 ?s . ?s ps:P166 ?prix .
      OPTIONAL { ?s pq:P585 ?q } %s }""" % (v, LAB % "en"))
    draft = sparql("""SELECT ?p ?parLabel ?q ?rang WHERE { %s ?p p:P647 ?s . ?s ps:P647 ?par .
      OPTIONAL { ?s pq:P585 ?q } OPTIONAL { ?s pq:P1836 ?rang } %s }""" % (v, LAB % "en"))
    return base, clubs, prix, draft


def assemble(lignes, base, clubs, prix, draft, selection, aujourdhui):
    fiches = {}
    for x in lignes:
        e, i = equipe_nba(x.get("equipeLabel")), qid(x["p"])
        nom = x.get("pLabel", "")
        if not e or re.fullmatch(r"Q\d+", nom):
            continue
        de = jour(x.get("de"))
        f = fiches.get(i)
        if f is None or de > f["_de"]:  # plusieurs passages ouverts : le plus récent
            num = x.get("num")
            fiches[i] = {"id": i, "nom": nom, "naissance": jour(x["n"]), "equipe": e, "_de": de,
                         "numero": int(num) if num and num.isdigit() else None}
    for x in base:
        f = fiches.get(qid(x["p"]))
        if not f:
            continue
        if x.get("paysLabel") and not re.fullmatch(r"Q\d+", x["paysLabel"]):
            f.setdefault("pays", x["paysLabel"])
        for cle, dst, bas, haut, mul in (("taille", "taille_cm", 160, 240, 100), ("poids", "poids_kg", 60, 180, 1)):
            try:
                v = round(float(x[cle]) * mul)
            except (KeyError, ValueError):
                continue
            if bas <= v <= haut:
                f.setdefault(dst, v)
        p = POSTES.get((x.get("posteLabel") or "").lower())
        if p and p not in f.setdefault("postes", []):
            f["postes"].append(p)
    for x in clubs:
        f = fiches.get(qid(x["p"]))
        nom = x.get("clubLabel", "")
        if not f or re.search(r"national|équipe de|olympic", nom, re.I) or re.fullmatch(r"Q\d+", nom):
            continue
        ligne = {"club": nom, "de": an(x.get("de")), "a": an(x.get("a"))}
        if ligne not in f.setdefault("parcours", []):
            f["parcours"].append(ligne)
    for x in prix:
        f = fiches.get(qid(x["p"]))
        nom = x.get("prixLabel", "")
        if not f or AUTRE_SPORT.search(nom):
            continue
        for motif, fr in PRIX:
            if re.search(motif, nom, re.I):
                ligne = {"titre": fr, "annee": an(x.get("q"))}
                if ligne not in f.setdefault("palmares", []):
                    f["palmares"].append(ligne)
                break
    for x in draft:
        f = fiches.get(qid(x["p"]))
        if f and x.get("q"):
            d = {"annee": an(x["q"]), "rang": int(float(x["rang"])) if x.get("rang") else None,
                 "equipe": x.get("parLabel")}
            if "draft" not in f or d["rang"]:
                f["draft"] = d
    choisis = {c: {simple(n) for n in L} for c, L in selection.items() if not c.startswith("_")}
    vus = set()
    out = []
    for f in sorted(fiches.values(), key=lambda f: f["nom"]):
        f.pop("_de")
        if not f.get("postes"):  # fiche trop pauvre : écartée
            continue
        n = dt.date.fromisoformat(f["naissance"])
        age = aujourdhui.year - n.year - ((aujourdhui.month, aujourdhui.day) < (n.month, n.day))
        if not 18 <= age <= 45:
            continue
        f.get("parcours", []).sort(key=lambda c: (c["de"] or 9999, c["a"] or 9999))
        f.get("palmares", []).sort(key=lambda p: (p["titre"], p["annee"] or 0))
        titres = {p["titre"] for p in f.get("palmares", [])}
        cats = {}
        if age <= 22:
            cats["espoir"] = "age"
        if "Concours de dunks NBA" in titres:
            cats["dunker"] = "palmares"
        if "Concours de tirs à 3 points NBA" in titres:
            cats["shooter"] = "palmares"
        if titres & {"Défenseur de l'année NBA", "NBA All-Defensive Team"}:
            cats["defenseur"] = "palmares"
        for c, noms in choisis.items():
            if simple(f["nom"]) in noms:
                cats.setdefault(c, "choix")
                vus.add((c, simple(f["nom"])))
        f["categories"] = cats
        out.append(f)
    absents = sorted(f"{c} : {n}" for c, L in selection.items() if not c.startswith("_") for n in L if (c, simple(n)) not in vus)
    return out, absents


def main():
    selection = json.loads(SEL.read_text(encoding="utf-8"))
    lignes = effectif()
    ids = sorted({qid(x["p"]) for x in lignes if equipe_nba(x.get("equipeLabel"))})
    print("joueurs trouvés sur Wikidata :", len(ids))
    tout = [[], [], [], []]
    for i in range(0, len(ids), LOT):
        for acc, part in zip(tout, details(ids[i:i + LOT])):
            acc.extend(part)
        time.sleep(2)
    aujourdhui = dt.date.today()
    joueurs, absents = assemble(lignes, *tout, selection, aujourdhui)
    cats = {}
    for f in joueurs:
        for c in f["categories"]:
            cats[c] = cats.get(c, 0) + 1
    remplis = {k: sum(1 for f in joueurs if f.get(k)) for k in ("pays", "taille_cm", "poids_kg", "numero", "draft", "parcours", "palmares")}
    resume = [f"fiches retenues : {len(joueurs)}", f"catégories : {cats}", f"champs remplis : {remplis}",
              f"choix éditoriaux introuvables : {absents}"]
    print("\n".join(resume))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as h:
            h.write("\n\n".join(resume) + "\n")
    if not MINI <= len(joueurs) <= MAXI:
        sys.exit(f"résultat douteux ({len(joueurs)} fiches) : l'ancien fichier est conservé")
    OUT.parent.mkdir(exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps({"maj": aujourdhui.isoformat(), "source": "Wikidata (CC0)", "joueurs": joueurs},
                              ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(OUT)


if __name__ == "__main__":
    main()
