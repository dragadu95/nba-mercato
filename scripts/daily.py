#!/usr/bin/env python3
"""Daily Pick : construit daily/joueurs.json à partir des effectifs de Wikipedia (CC BY-SA) et de Wikidata (CC0).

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


LAB = 'SERVICE wikibase:label { bd:serviceParam wikibase:language "%s". }'


WP = "https://en.wikipedia.org/w/api.php"
POSTE_WP = {"PG": "Meneur", "SG": "Arrière", "SF": "Ailier", "PF": "Ailier fort", "C": "Pivot", "G": "Arrière", "F": "Ailier"}


def wp(params):
    url = WP + "?" + urllib.parse.urlencode(dict(params, format="json", formatversion="2"))
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for essai in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            if essai == 3:
                raise
            print("nouvel essai :", e, file=sys.stderr)
            time.sleep(5 * (essai + 1))


def joueurs_du_modele(texte):
    """Les lignes « joueur » d'un modèle d'effectif Wikipedia : tout modèle portant first= et last=."""
    texte = re.sub(r"<!--.*?-->|<ref[^>]*?/>|<ref.*?</ref>", "", texte, flags=re.S)
    out = []
    for bloc in re.findall(r"\{\{\s*[^{}|]*player[^{}|]*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}", texte, re.I):
        champs = dict((k.strip().lower(), v.strip()) for k, v in re.findall(r"\|\s*(\w+)\s*=\s*((?:\[\[[^\]]*\]\]|\{\{[^{}]*\}\}|[^|])*)", "|" + bloc))
        if champs.get("first") and champs.get("last"):
            out.append(champs)
    return out


def ligne_effectif(c, equipe):
    nom = f"{c['first']} {c['last']}".strip()
    titre = c.get("link") or (f"{nom} ({c['dab']})" if c.get("dab") else nom)
    f = {"nom": nom, "titre": titre, "equipe": equipe}
    num = c.get("num") or c.get("number") or ""
    if num.isdigit():
        f["numero"] = num
    postes = [POSTE_WP[x] for x in re.split(r"[/\-, ]+", (c.get("pos") or "").upper()) if x in POSTE_WP]
    if postes:
        f["postes"] = list(dict.fromkeys(postes))
    try:
        cm = round((int(c["ft"]) * 12 + float(c.get("in") or 0)) * 2.54)
        if 160 <= cm <= 240:
            f["taille_cm"] = cm
    except (KeyError, ValueError):
        pass
    try:
        kg = round(float(c["lbs"]) * 0.4536)
        if 60 <= kg <= 180:
            f["poids_kg"] = kg
    except (KeyError, ValueError):
        pass
    if m := re.search(r"(\d{4})\D+(\d{1,2})\D+(\d{1,2})", c.get("dob", "")):
        f["naissance"] = f"{int(m[1]):04d}-{int(m[2]):02d}-{int(m[3]):02d}"
    return f


def effectif():
    """Effectifs actuels : les 30 modèles « roster » de Wikipedia (CC BY-SA), puis l'identifiant Wikidata de chacun."""
    lignes, vides = [], []
    for equipe in TEAMS:
        page = "Los Angeles Clippers" if equipe == "LA Clippers" else equipe
        r = wp({"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "redirects": "1",
                "titles": f"Template:{page} roster"})
        try:
            texte = r["query"]["pages"][0]["revisions"][0]["slots"]["main"]["content"]
        except (KeyError, IndexError):
            texte = ""
        L = [ligne_effectif(c, equipe) for c in joueurs_du_modele(texte)]
        if len(L) < 10:
            vides.append(equipe)
            print(f"effectif illisible pour {equipe} ({len(L)} lignes). Début du modèle :\n{texte[:1500]}", file=sys.stderr)
        lignes.extend(L)
        time.sleep(1)
    if len(vides) > 2:
        sys.exit(f"effectifs illisibles : {vides}. L'ancien fichier est conservé.")
    ids = {}
    for i in range(0, len(lignes), 50):
        lot = [x["titre"] for x in lignes[i:i + 50]]
        q = wp({"action": "query", "prop": "pageprops", "redirects": "1", "titles": "|".join(lot)})["query"]
        suite = {x["from"]: x["to"] for x in q.get("normalized", [])}
        redir = {x["from"]: x["to"] for x in q.get("redirects", [])}
        props = {x["title"]: x.get("pageprops", {}) for x in q.get("pages", [])}
        for t in lot:
            pp = props.get(redir.get(suite.get(t, t), suite.get(t, t)), {})
            if pp.get("wikibase_item") and "disambiguation" not in pp:
                ids[t] = pp["wikibase_item"]
        time.sleep(1)
    print(f"lignes d'effectif : {len(lignes)}, avec fiche Wikidata : {sum(x['titre'] in ids for x in lignes)}")
    return [dict(x, id=ids[x["titre"]]) for x in lignes if x["titre"] in ids]


def details(ids):
    v = "VALUES ?p { %s }" % " ".join("wd:" + i for i in ids)
    base = sparql("""SELECT ?p ?paysLabel ?taille ?poids ?posteLabel WHERE { %s
      OPTIONAL { ?p wdt:P1532 ?sp } OPTIONAL { ?p wdt:P27 ?nat } BIND(COALESCE(?sp, ?nat) AS ?pays)
      OPTIONAL { ?p p:P2048/psn:P2048/wikibase:quantityAmount ?taille }
      OPTIONAL { ?p p:P2067/psn:P2067/wikibase:quantityAmount ?poids }
      OPTIONAL { ?p wdt:P413 ?poste . ?poste rdfs:label ?posteLabel FILTER(LANG(?posteLabel)="en") }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". ?pays rdfs:label ?paysLabel. } }""" % v)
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
        f = {k: v for k, v in x.items() if k != "titre"}
        f["numero"] = int(f["numero"]) if f.get("numero") else None
        fiches[f["id"]] = f
    x_wp = {x["id"]: x.get("postes") for x in lignes}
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
        if p and not x_wp.get(f["id"]) and p not in f.setdefault("postes", []):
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
        if not f.get("postes") or not f.get("naissance"):  # fiche trop pauvre : écartée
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


def cle_nom(n):
    """Nom comparable d'une source à l'autre : sans accents, ponctuation ni suffixe (Jr., III…)."""
    return simple(re.sub(r"\b(jr|sr|ii|iii|iv|v)\b\.?", "", n or "", flags=re.I))


def balldontlie(cle):
    """Liste des joueurs de BALLDONTLIE (offre gratuite, 5 requêtes par minute, clé du projet)."""
    out, curseur = [], None
    for _ in range(100):
        q = {"per_page": 100, **({"cursor": curseur} if curseur else {})}
        req = urllib.request.Request("https://api.balldontlie.io/v1/players?" + urllib.parse.urlencode(q),
                                     headers={"Authorization": cle, "User-Agent": UA})
        for essai in range(4):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    j = json.load(r)
                break
            except Exception as e:
                if essai == 3:
                    raise
                print("BALLDONTLIE, nouvel essai :", e, file=sys.stderr)
                time.sleep(65)
        out.extend(j.get("data") or [])
        curseur = (j.get("meta") or {}).get("next_cursor")
        if not curseur:
            return out
        time.sleep(13)
    raise RuntimeError("liste BALLDONTLIE incomplète")


def croiser(joueurs, liste):
    """Marque « confirme » quand les deux sources placent le joueur dans la même équipe. Rien n'est corrigé ni retiré."""
    autres = {}
    for x in liste:
        t = (x.get("team") or {}).get("full_name")
        autres.setdefault(cle_nom(f"{x.get('first_name')} {x.get('last_name')}"), set()).add("LA Clippers" if t == "Los Angeles Clippers" else t)
    bilan = {"confirmés": 0, "équipe différente": [], "absents": []}
    for f in joueurs:
        equipes = autres.get(cle_nom(f["nom"]))
        if not equipes:
            bilan["absents"].append(f["nom"])
        elif f["equipe"] in equipes:
            f["confirme"] = True
            bilan["confirmés"] += 1
        else:
            bilan["équipe différente"].append(f"{f['nom']} : {f['equipe']} / {', '.join(sorted(str(e) for e in equipes))}")
    return bilan


def main():
    selection = json.loads(SEL.read_text(encoding="utf-8"))
    lignes = effectif()
    ids = sorted({x["id"] for x in lignes})
    tout = [[], [], [], []]
    for i in range(0, len(ids), LOT):
        for acc, part in zip(tout, details(ids[i:i + LOT])):
            acc.extend(part)
        time.sleep(2)
    aujourdhui = dt.date.today()
    joueurs, absents = assemble(lignes, *tout, selection, aujourdhui)
    croisement = "croisement BALLDONTLIE non fait (pas de clé)"
    cle = os.environ.get("BALLDONTLIE_KEY")
    if cle:
        try:  # la seconde source est un contrôle : sa panne n'empêche pas la mise à jour
            b = croiser(joueurs, balldontlie(cle))
            croisement = (f"confirmés par BALLDONTLIE : {b['confirmés']} ; équipe différente : {len(b['équipe différente'])} "
                          f"{b['équipe différente'][:40]} ; absents : {len(b['absents'])} {b['absents'][:40]}")
        except Exception as e:
            croisement = f"croisement BALLDONTLIE en échec : {e}"
    cats = {}
    for f in joueurs:
        for c in f["categories"]:
            cats[c] = cats.get(c, 0) + 1
    remplis = {k: sum(1 for f in joueurs if f.get(k)) for k in ("pays", "taille_cm", "poids_kg", "numero", "draft", "parcours", "palmares")}
    resume = [f"fiches retenues : {len(joueurs)}", f"catégories : {cats}", f"champs remplis : {remplis}",
              f"choix éditoriaux introuvables : {absents}", croisement]
    print("\n".join(resume))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as h:
            h.write("\n\n".join(resume) + "\n")
    if not MINI <= len(joueurs) <= MAXI:
        sys.exit(f"résultat douteux ({len(joueurs)} fiches) : l'ancien fichier est conservé")
    OUT.parent.mkdir(exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps({"maj": aujourdhui.isoformat(), "source": "Wikipedia (CC BY-SA 4.0) et Wikidata (CC0)", "joueurs": joueurs},
                              ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(OUT)


if __name__ == "__main__":
    main()
