#!/usr/bin/env python3
"""Photothèque NBA Mercato.

Construit photos/joueurs.json : pour chaque joueur cité sur le site (articles et leaders de data.json),
une photo de Wikimedia Commons sous licence libre (CC0, domaine public, CC BY, CC BY-SA), avec l'auteur,
la licence et le lien de la page d'origine, lus dans les métadonnées officielles de Commons.
Aucune licence n'est devinée : sans auteur ou sans licence autorisée, pas de photo.
Tourne dans GitHub Actions (.github/workflows/phototheque.yml).
"""
import datetime as dt
import os
import unicodedata
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request

API = "https://commons.wikimedia.org/w/api.php"
UA = "NBA-Mercato-phototheque/1.0 (https://github.com/dragadu95/nba-mercato; site non commercial)"
OUT = "photos/joueurs.json"
SPARQL = "https://query.wikidata.org/sparql"
NBA = "Q155223"
CHAMPS_PHOTO = ("joueur", "url", "lien", "auteur", "licence", "licenceUrl", "date", "titre", "alt", "credit", "source")
AUTRES_MAX = 8            # photos d'action supplémentaires par joueur (en plus de la principale)
AUTRES_V = 3              # version du format « autres » (relance la recherche des fiches plus anciennes)
DATA = "data.json"
MAX_PAR_PASSAGE = 220
RECHERCHE_OK_JOURS = 30      # on revérifie une photo trouvée au bout de 30 jours
RECHERCHE_VIDE_JOURS = 7     # on recherche à nouveau un joueur sans photo au bout de 7 jours
EXCLUS = re.compile(r"logo|signature|autograph|card|carte|jersey|maillot|cartoon|caricature|drawing|dessin|mural|statue|wax|poster|affiche|screenshot|capture|white house|president|parade|ceremon|interview|press conference|conférence|wheelchair|paralymp|\bCES\b|award|gala|wedding|mariage|family|famille|school|lycée|high school|celebrat|visit|meets|with fans|selfie", re.I)
# MINEURS (charte §2 et §4) : jamais de photo d'un joueur prise avant ses 18 ans.
JEUNESSE = re.compile(r"(?<![A-Za-z])AAU(?![A-Za-z])|\d+(st|nd|rd|th)[ _]grade|high[ _]school|middle[ _]school", re.I)
INTERDITS = {  # liste fermée (relecture juridique du 12 décembre 2026)
    "File:7th grade Darryn peterson AAU game.jpg",
    "File:7th grade Darryn peterson AAU game full body.jpg",
    "File:AJ Dybantsa 2024.jpg",
    "File:Franz Wagner (basketball).jpg",
    "File:Jalen Green.jpg",
}
# AUTEURS REFUSÉS (décision de l'éditeur, 17 décembre 2026) : auteur inconnu (charte §2 : auteur vérifié exigé)
# et fichiers TigerNet (demande de suppression signalée sur Commons, précaution).
AUTEUR_REFUSE = re.compile(r"unknown|inconnu|anonymous|anonyme|tiger[ _]?net", re.I)
MOIS = {m: i for i, m in enumerate("january february march april may june july august september october november december".split(), 1)}
PLUSIEURS = re.compile(r"\b(and|et|und|y|with|avec|mit|&)\b|,.+,", re.I)


def simple(t):
    return "".join(c for c in unicodedata.normalize("NFD", t or "") if unicodedata.category(c) != "Mn").lower()
SPORT = re.compile(r"basket|nba|game|match|playoff|cup|spurs|lakers|celtics|warriors|knicks|vs\.?|against|court|dunk|layup|shoot|draft|summer league|olymp|fiba|eurobasket|world cup|équipe de france|france", re.I)


def licence_ok(nom):
    n = (nom or "").strip()
    if not n or re.search(r"\bNC\b|\bND\b|non-?commercial|no ?deriv", n, re.I):
        return False
    return bool(re.match(r"^(CC0|CC-?0|Public domain|PD\b|PDM|CC BY(-SA)?( \d(\.\d)?)?\b)", n, re.I))


def auteur_ok(auteur, titre=""):
    return not AUTEUR_REFUSE.search(auteur or "") and not re.search(r"tiger[ _]?net", titre or "", re.I)


def retirer_auteurs(fiches, equipes):
    """Retire des fiches et des salles les photos déjà enregistrées dont l'auteur est refusé."""
    ok = lambda x: auteur_ok(x.get("auteur"), x.get("titre"))
    retirees = 0
    for j, f in fiches.items():
        pt = f.get("portrait")
        if pt and not ok(pt):
            f["portrait"] = None
            retirees += 1
        if f.get("aucune"):
            continue
        toutes = [{k: v for k, v in f.items() if k in CHAMPS_PHOTO}] + (f.get("autres") or [])
        gardees = [x for x in toutes if ok(x)]
        if len(gardees) == len(toutes):
            continue
        retirees += len(toutes) - len(gardees)
        reste = {k: v for k, v in f.items() if k not in CHAMPS_PHOTO and k != "autres"}
        if gardees:
            reste.update(gardees[0], joueur=j, autres=gardees[1:])
        else:
            reste["aucune"] = True
        fiches[j] = reste
    for nom in [n for n, x in equipes.items() if not ok(x)]:
        del equipes[nom]
        retirees += 1
    return retirees


def texte(v):
    v = re.sub(r"<[^>]+>", " ", v or "")
    return re.sub(r"\s+", " ", html.unescape(v)).strip()


ECHECS = [0]  # requêtes restées sans réponse : on ne conclut jamais « aucune photo » sur une panne


def appel(params):
    params = dict(params, format="json", formatversion="2")
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for essai in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception as e:  # réseau : on réessaie
            if essai == 2:
                print("échec", url, e, file=sys.stderr)
                ECHECS[0] += 1
                return {}
            time.sleep(3)


def chercher(joueur):
    # deux recherches fusionnées : les plus pertinentes, puis les fichiers ajoutés le plus récemment
    # (les photos actuelles d'un joueur sont souvent noyées parmi les anciennes dans le classement par pertinence)
    pages, vus = [], set()
    for tri in ("relevance", "create_timestamp_desc"):
        try:
            res = appel({
                "action": "query", "generator": "search", "gsrnamespace": "6", "gsrsort": tri,
                "gsrsearch": f'"{joueur}" filetype:bitmap', "gsrlimit": "25",
                "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime", "iiurlwidth": "1280",
            })
        except Exception as e:  # la recherche récente est un plus : ne jamais bloquer la photothèque
            print(f"  recherche {tri} ignorée pour {joueur} : {e}", file=sys.stderr)
            continue
        for p in (res.get("query") or {}).get("pages") or []:
            if p.get("title") not in vus:
                vus.add(p.get("title"));pages.append(p)
    meilleurs = []
    for p in pages:
        titre = p.get("title", "")
        ii = (p.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "")
        auteur = texte((meta.get("Artist") or {}).get("value", ""))
        desc = texte((meta.get("ImageDescription") or {}).get("value", ""))
        cats = texte((meta.get("Categories") or {}).get("value", ""))
        date = texte((meta.get("DateTimeOriginal") or {}).get("value", ""))
        larg, haut = ii.get("width", 0), ii.get("height", 0)
        if ii.get("mime") not in ("image/jpeg", "image/png"):
            continue
        if not licence_ok(lic) or not auteur or not auteur_ok(auteur, titre):
            continue
        if EXCLUS.search(titre) or EXCLUS.search(desc[:200]):
            continue
        # le nom de famille doit être dans le TITRE du fichier, le prénom dans le titre ou la description
        prenom = joueur.split()[0]
        nom_sans_suffixe = [w for w in joueur.split() if w.rstrip(".").lower() not in ("jr", "sr", "ii", "iii", "iv")][-1]
        if simple(nom_sans_suffixe) not in simple(titre):
            continue
        if simple(prenom) not in simple(titre + " " + desc):
            continue
        # pas de photo de groupe : un seul nom de personne dans le titre
        if PLUSIEURS.search(re.sub(r"\(.*?\)", "", titre.replace("File:", ""))):
            continue
        if not SPORT.search(titre + " " + desc + " " + cats):
            continue
        if min(larg, haut) < 600:
            continue
        annee = int(m.group(0)) if (m := re.search(r"(19|20)\d{2}", date)) else 0
        if annee and annee < 2018:
            continue
        # plusieurs joueurs sur la photo ? on préfère celles où il est seul dans le titre
        autres = len(re.findall(r"\b(and|et|vs\.?|&)\b", titre, re.I))
        score = annee * 10 - autres * 15 + (5 if larg >= haut else 0) + min(larg, 4000) / 1000
        meilleurs.append((score, {
            "joueur": joueur,
            "url": ii.get("thumburl") or ii.get("url"),
            "lien": ii.get("descriptionurl") or ("https://commons.wikimedia.org/wiki/" + urllib.parse.quote(titre.replace(" ", "_"))),
            "auteur": auteur[:120],
            "licence": lic,
            "licenceUrl": texte((meta.get("LicenseUrl") or {}).get("value", "")),
            "date": date[:10],
            "titre": titre,
            "alt": f"{joueur} en match",
            "credit": f"Photo : {auteur[:80]}, {lic}, via Wikimedia Commons",
            "source": "Wikimedia Commons",
        }))
    meilleurs.sort(key=lambda x: -x[0])
    return [m[1] for m in meilleurs]


WIKIDATA = "https://www.wikidata.org/w/api.php"
BASKET = {"Q3665646", "Q5137571"}  # joueur de basket-ball, entraîneur de basket-ball


def appel_wd(params):
    params = dict(params, format="json")
    url = WIKIDATA + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for essai in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception as e:
            if essai == 2:
                print("échec", url, e, file=sys.stderr)
                ECHECS[0] += 1
                return {}
            time.sleep(3)


def fiche_wd(joueur):
    """(identifiant, déclarations) de la fiche Wikidata du joueur, ou None s'il n'y en a pas de sûre."""
    res = appel_wd({"action": "wbsearchentities", "search": joueur, "language": "en", "type": "item", "limit": "7"})
    ids = [x["id"] for x in res.get("search", [])]
    if not ids:
        return None
    ent = appel_wd({"action": "wbgetentities", "ids": "|".join(ids), "props": "claims|descriptions|labels", "languages": "en|fr"}).get("entities", {})
    ids_val = lambda cl, prop: {c.get("mainsnak", {}).get("datavalue", {}).get("value", {}).get("id") for c in cl.get(prop, []) if isinstance(c.get("mainsnak", {}).get("datavalue", {}).get("value"), dict)}
    candidats = []
    for rang, qid in enumerate(ids):  # dans l'ordre de pertinence
        e = ent.get(qid) or {}
        cl = e.get("claims", {})
        metiers, sports, ligues = ids_val(cl, "P106"), ids_val(cl, "P641"), ids_val(cl, "P118")
        desc = " ".join(d.get("value", "") for d in (e.get("descriptions") or {}).values())
        if not (metiers & BASKET or "Q5372" in sports or re.search(r"basket", desc, re.I)):
            continue
        if re.search(r"wheelchair|fauteuil|women|féminin|female|footballer|american football", desc, re.I):
            continue
        nba = "Q155223" in ligues or bool(re.search(r"\bNBA\b", desc))
        candidats.append((0 if nba else 1, rang, qid, cl))
    # il faut un joueur ou entraîneur rattaché à la NBA (ligue P118 ou description)
    nba = [c for c in sorted(candidats) if c[0] == 0]
    # priorité à la fiche rattachée à la NBA ; sinon, un seul joueur de basket possible (pas d'homonyme)
    candidats = nba if nba else (candidats if len(candidats) == 1 else [])
    return (candidats[0][2], candidats[0][3]) if candidats else None


def portrait(joueur):
    """Photo principale (P18) de la fiche Wikidata du joueur, si sa licence Commons est libre."""
    trouve = fiche_wd(joueur)
    if not trouve:
        return None
    for qid, cl in [trouve]:
        p18 = [c.get("mainsnak", {}).get("datavalue", {}).get("value") for c in cl.get("P18", [])]
        p18 = [f for f in p18 if isinstance(f, str)]
        if not p18:
            return None
        fichier = "File:" + p18[0]
        r = appel({"action": "query", "titles": fichier, "prop": "imageinfo", "iiprop": "url|extmetadata|mime", "iiurlwidth": "480"})
        pages = (r.get("query") or {}).get("pages") or []
        if not pages:
            return None
        ii = (pages[0].get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "")
        auteur = texte((meta.get("Artist") or {}).get("value", ""))
        if not licence_ok(lic) or not auteur or not auteur_ok(auteur, fichier) or ii.get("mime") not in ("image/jpeg", "image/png"):
            return None
        return {
            "url": ii.get("thumburl") or ii.get("url"),
            "lien": ii.get("descriptionurl") or ("https://commons.wikimedia.org/wiki/" + urllib.parse.quote(fichier.replace(" ", "_"))),
            "auteur": auteur[:120],
            "licence": lic,
            "licenceUrl": texte((meta.get("LicenseUrl") or {}).get("value", "")),
            "titre": fichier,
            "wikidata": qid,
            "v": 2,
            "alt": f"Portrait de {joueur}",
            "credit": f"Photo : {auteur[:80]}, {lic}, via Wikimedia Commons",
            "source": "Wikimedia Commons (photo principale de la fiche Wikidata)",
        }
    return None


def date_naissance(cl):
    for c in cl.get("P569", []):
        v = c.get("mainsnak", {}).get("datavalue", {}).get("value") or {}
        m = re.match(r"\+(\d{4})-(\d\d)-(\d\d)", v.get("time", ""))
        if m:
            a, mo, j = map(int, m.groups())
            if v.get("precision", 0) < 11:  # jour inconnu : on suppose la naissance la plus tardive
                return dt.date(a, 12, 31)
            return dt.date(a, mo, j)
    return None


def date_prise(titre, date):
    """Date de prise de vue la plus prudente d'après Commons et le nom du fichier, ou None."""
    t = (date or "").lower()
    d = None
    try:
        if m := re.search(r"((?:19|20)\d\d)-(\d\d)-(\d\d)", t):
            d = dt.date(int(m[1]), int(m[2]), int(m[3]))
        elif m := re.search(r"(\d{1,2})/(\d{1,2})/((?:19|20)\d\d)", t):
            d = dt.date(int(m[3]), int(m[1]), int(m[2]))
        elif m := re.search(r"(\d{1,2}) (%s) ((?:19|20)\d\d)" % "|".join(MOIS), t):
            d = dt.date(int(m[3]), MOIS[m[2]], int(m[1]))
        elif m := re.search(r"(?<!\d)((?:19|20)\d\d)(?!\d)", t):
            d = dt.date(int(m[1]), 1, 1)
    except ValueError:
        d = None
    annees = [int(x) for x in re.findall(r"(?<!\d)((?:19|20)\d\d)(?!\d)", titre or "")]
    if m := re.search(r"(?<!\d)(20\d\d)[01]\d[0-3]\d(?!\d)", titre or ""):
        annees.append(int(m[1]))
    if annees and (d is None or min(annees) < d.year):
        d = dt.date(min(annees), 1, 1)
    return d


def photo_permise(titre, date, naissance):
    if not titre or titre.replace("_", " ") in INTERDITS or JEUNESSE.search(titre):
        return False
    if naissance is None:  # âge invérifiable : pas de photo
        return False
    majorite = dt.date(naissance.year + 18, naissance.month, min(naissance.day, 28))
    prise = date_prise(titre, date)
    if prise is None:  # sans date : seulement si le joueur était majeur avant 2018
        return majorite < dt.date(2018, 1, 1)
    return prise >= majorite


def naissances(fiches):
    """Date de naissance (P569) de chaque joueur ayant une photo, gardée dans la fiche (« ne ») : elle ne change pas.
    Un joueur dont la date n'a pas pu être lue est absent du résultat : ses photos déjà validées restent en place."""
    qids, res = {}, {}
    for j, f in fiches.items():
        pt = f.get("portrait") or {}
        if f.get("ne"):
            res[j] = dt.date.fromisoformat(f["ne"])
        elif pt.get("wikidata"):
            qids[j] = pt["wikidata"]
        elif not f.get("aucune"):
            avant = ECHECS[0]
            trouve = fiche_wd(j)
            d = date_naissance(trouve[1]) if trouve else None
            if d or ECHECS[0] == avant:
                res[j] = d
            time.sleep(0.5)
    ids = sorted(set(qids.values()))
    entites = {}
    for i in range(0, len(ids), 50):
        r = appel_wd({"action": "wbgetentities", "ids": "|".join(ids[i:i + 50]), "props": "claims"})
        if not r.get("entities"):
            raise RuntimeError("Wikidata indisponible : âges invérifiables, rien n'est écrit")
        entites.update(r["entities"])
    for j, q in qids.items():
        res[j] = date_naissance((entites.get(q) or {}).get("claims", {}))
    for j, d in res.items():
        if d:
            fiches[j]["ne"] = d.isoformat()
    return res


def dates_commons(titres):
    """Date de prise de vue complète, relue sur Commons, pour chaque fichier."""
    titres, res = sorted(titres), {}
    for i in range(0, len(titres), 50):
        r = appel({"action": "query", "titles": "|".join(titres[i:i + 50]), "prop": "imageinfo", "iiprop": "extmetadata"})
        q = r.get("query") or {}
        if not q.get("pages"):
            raise RuntimeError("Commons indisponible : dates invérifiables, rien n'est écrit")
        origine = {n["to"]: n["from"] for n in q.get("normalized") or []}
        for p in q["pages"]:
            meta = ((p.get("imageinfo") or [{}])[0].get("extmetadata")) or {}
            res[origine.get(p["title"], p["title"])] = texte((meta.get("DateTimeOriginal") or {}).get("value", ""))
    return res


def retirer_mineurs(fiches, nes, dates):
    """Retire de toutes les fiches les photos prises avant 18 ans (ou dont l'âge est invérifiable)."""
    retirees = 0
    for j, f in fiches.items():
        if j not in nes:  # âge non relu à cause d'une panne : rien n'est retiré (les nouvelles photos sont écartées dans main)
            continue
        def ok(x):
            t = x.get("titre", "")
            return photo_permise(t, dates.get(t) or x.get("date"), nes.get(j))
        pt = f.get("portrait")
        if pt and not ok(pt):
            f["portrait"] = None
            retirees += 1
        if f.get("aucune"):
            continue
        toutes = [{k: v for k, v in f.items() if k in CHAMPS_PHOTO}] + (f.get("autres") or [])
        gardees = [x for x in toutes if ok(x)]
        if len(gardees) == len(toutes):
            continue
        retirees += len(toutes) - len(gardees)
        reste = {k: v for k, v in f.items() if k not in CHAMPS_PHOTO and k != "autres"}
        if gardees:
            reste.update(gardees[0], joueur=j, autres=gardees[1:])
        else:
            reste["aucune"] = True
        fiches[j] = reste
    return retirees


def sparql(requete):
    url = SPARQL + "?" + urllib.parse.urlencode({"query": requete, "format": "json"})
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/sparql-results+json"})
    for essai in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return (json.load(r).get("results") or {}).get("bindings") or []
        except Exception as e:
            if essai == 2:
                print("échec SPARQL", e, file=sys.stderr)
                return []
            time.sleep(5)


def effectifs():
    """Joueurs des 30 effectifs selon Wikidata : appartenance (P54) à une équipe de la NBA, commencée depuis 2021, sans date de fin."""
    lignes = sparql(f"""
SELECT DISTINCT ?nom WHERE {{
  ?equipe wdt:P118 wd:{NBA} ; wdt:P31/wdt:P279* wd:Q13393265 .
  ?joueur p:P54 ?st . ?st ps:P54 ?equipe ; pq:P580 ?debut .
  FILTER NOT EXISTS {{ ?st pq:P582 ?fin }}
  FILTER(YEAR(?debut) >= 2021)
  ?joueur wdt:P106 wd:Q3665646 .
  FILTER NOT EXISTS {{ ?joueur wdt:P570 ?mort }}
  ?joueur rdfs:label ?nom . FILTER(LANG(?nom) = "en")
}} LIMIT 900""")
    noms = [l["nom"]["value"].strip() for l in lignes if l.get("nom")]
    return [n for n in noms if len(n.split()) >= 2 and not re.search(r"[()]", n)]


NOMS_EQUIPES = {"Los Angeles Clippers": "LA Clippers"}
# salles quittées que Wikidata garde encore sans date de fin (les Clippers jouent à l'Intuit Dome depuis 2024)
SALLES_QUITTEES = {("LA Clippers", "Crypto.com Arena")}


def salles(base):
    """Photo libre de la salle de chaque équipe : image principale (P18) de la salle (P115) sur Wikidata, licence lue sur Commons."""
    aujourd = dt.date.today()
    if base.get("maj") and (aujourd - dt.date.fromisoformat(base["maj"])).days < RECHERCHE_OK_JOURS and base.get("equipes") and base.get("v") == 3:
        return base
    lignes = sparql(f"""
SELECT ?equipeNom ?salleNom ?image ?debut WHERE {{
  ?equipe wdt:P118 wd:{NBA} ; wdt:P31/wdt:P279* wd:Q13393265 ; p:P115 ?st .
  ?st ps:P115 ?salle . FILTER NOT EXISTS {{ ?st pq:P582 ?fin }}
  OPTIONAL {{ ?st pq:P580 ?debut }}
  ?salle wdt:P18 ?image .
  ?equipe rdfs:label ?equipeNom . FILTER(LANG(?equipeNom) = "en")
  ?salle rdfs:label ?salleNom . FILTER(LANG(?salleNom) = "en")
}}""")
    if not lignes:  # Wikidata indisponible : on garde l'existant et on réessaiera au prochain passage
        return base
    equipes = dict(base.get("equipes") or {})
    # une équipe peut avoir plusieurs salles sans date de fin sur Wikidata : on garde la plus récemment ouverte
    garde = {}
    for l in lignes:
        nom = NOMS_EQUIPES.get(l["equipeNom"]["value"], l["equipeNom"]["value"])
        debut = (l.get("debut") or {}).get("value", "")
        if nom not in garde or debut > (garde[nom].get("debut") or {}).get("value", ""):
            garde[nom] = l
    for l in garde.values():
        nom = l["equipeNom"]["value"]
        nom = NOMS_EQUIPES.get(nom, nom)
        fichier = "File:" + urllib.parse.unquote(l["image"]["value"].rsplit("/", 1)[-1]).replace("_", " ")
        r = appel({"action": "query", "titles": fichier, "prop": "imageinfo", "iiprop": "url|extmetadata|mime", "iiurlwidth": "1280"})
        pages = (r.get("query") or {}).get("pages") or []
        ii = ((pages[0].get("imageinfo") if pages else None) or [{}])[0]
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "")
        auteur = texte((meta.get("Artist") or {}).get("value", ""))
        if not licence_ok(lic) or not auteur or not auteur_ok(auteur, fichier) or ii.get("mime") not in ("image/jpeg", "image/png"):
            continue
        salle = l["salleNom"]["value"]
        if (nom, salle) in SALLES_QUITTEES:
            equipes.pop(nom, None)
            continue
        equipes[nom] = {
            "salle": salle,
            "url": ii.get("thumburl") or ii.get("url"),
            "lien": ii.get("descriptionurl") or ("https://commons.wikimedia.org/wiki/" + urllib.parse.quote(fichier.replace(" ", "_"))),
            "auteur": auteur[:120], "licence": lic,
            "licenceUrl": texte((meta.get("LicenseUrl") or {}).get("value", "")),
            "titre": fichier, "alt": f"{salle}, salle des {nom}",
            "credit": f"Photo : {auteur[:80]}, {lic}, via Wikimedia Commons",
            "source": "Wikimedia Commons (image principale de la fiche Wikidata de la salle)",
        }
        print("SALLE", nom, "·", salle, "·", lic)
        time.sleep(1)
    return {"maj": aujourd.isoformat(), "v": 3, "source": "Wikimedia Commons, licences CC0, domaine public, CC BY et CC BY-SA uniquement", "equipes": dict(sorted(equipes.items()))}


def main():
    aujourd = dt.date.today()
    try:
        data = json.load(open(DATA, encoding="utf-8"))
    except Exception as e:
        print("data.json illisible", e)
        return
    joueurs = []
    for a in data.get("articles", []):
        for j in a.get("joueurs") or []:
            if isinstance(j, str) and len(j.split()) >= 2:
                joueurs.append(j.strip())
    for c in (data.get("leaders") or {}).get("cats", []):
        for p in c.get("top", []):
            if p.get("joueur"):
                joueurs.append(p["joueur"].strip())
    try:
        joueurs += effectifs()  # après les joueurs cités : ceux-ci passent en premier
    except Exception as e:
        print("effectifs indisponibles", e, file=sys.stderr)
    vus, liste = set(), []
    for j in joueurs:  # garde l'ordre (les plus récents d'abord)
        if j not in vus:
            vus.add(j)
            liste.append(j)
    try:
        base = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        base = {"joueurs": {}}
    fiches = base.get("joueurs", {})
    anciennes = dict(fiches)
    faits = 0
    for j in liste:
        f = fiches.get(j) or {}
        jours = (aujourd - dt.date.fromisoformat(f.get("verifie", "2000-01-01"))).days
        action_a_faire = not f or jours >= (RECHERCHE_VIDE_JOURS if f.get("aucune") else RECHERCHE_OK_JOURS) or (not f.get("aucune") and f.get("av") != AUTRES_V)
        portrait_a_faire = "portrait" not in f or (f.get("portrait") is None and (jours >= RECHERCHE_VIDE_JOURS or f.get("pv") != 3)) or (f.get("portrait") and f["portrait"].get("v") != 2) or action_a_faire
        if not action_a_faire and not portrait_a_faire:
            continue
        if faits >= MAX_PAR_PASSAGE:
            break
        faits += 1
        echecs_avant = ECHECS[0]
        if action_a_faire:
            photos = chercher(j)
            photo = photos[0] if photos else None
            if not photo and f.get("url"):  # recherche vide ou en échec : on garde les photos déjà vérifiées
                photo = f
                nf = dict(f, verifie=aujourd.isoformat(), av=AUTRES_V)
            else:
                nf = dict(photo, verifie=aujourd.isoformat()) if photo else {"aucune": True, "verifie": aujourd.isoformat()}
            if photos:
                nf["autres"] = [{k: v for k, v in x.items() if k != "joueur"} for x in photos[1:1 + AUTRES_MAX]]
                nf["av"] = AUTRES_V
        else:
            photo = None if f.get("aucune") else f
            nf = dict(f)
        pt = portrait(j)
        if not pt and ECHECS[0] > echecs_avant:
            pt = f.get("portrait")  # panne : on garde le portrait déjà vérifié
        if nf.get("aucune") and ECHECS[0] > echecs_avant:
            nf["verifie"] = "2000-01-01"  # à rechercher de nouveau au prochain passage
        if f.get("ne"):
            nf["ne"] = f["ne"]
        nf["portrait"] = pt
        nf["pv"] = 3
        fiches[j] = nf
        print(("OK  " if not nf.get("aucune") else "--  ") + ("PORTRAIT  " if pt else "sans portrait  ") + j + ("  " + pt["licence"] + "  " + pt["titre"] if pt else ""))
        time.sleep(1)
    nouveaux = {j for j, f in fiches.items() if f.get("url") and f.get("url") != (anciennes.get(j) or {}).get("url")}
    titres = set()
    for f in fiches.values():
        for x in [f, f.get("portrait") or {}] + (f.get("autres") or []):
            if x.get("titre"):
                titres.add(x["titre"])
    nes = naissances(fiches)
    for j in nouveaux - set(nes):  # âge invérifiable pour une photo jamais validée : on revient à la fiche précédente
        fiches[j] = anciennes.get(j) or {"aucune": True, "verifie": "2000-01-01", "portrait": None, "pv": 3}
    n = retirer_mineurs(fiches, nes, dates_commons(titres))
    print(n, "photos retirées (moins de 18 ans ou âge invérifiable)")
    sb = base.get("salles") or {}
    try:
        sb = salles(sb)  # dans le même fichier : la page et la publication n'ont rien d'autre à charger
        print(len(sb.get("equipes") or {}), "salles avec photo libre")
    except Exception as e:
        print("salles indisponibles", e, file=sys.stderr)
    print(retirer_auteurs(fiches, sb.get("equipes") or {}), "photos retirées (auteur refusé)")
    base = {
        "maj": aujourd.isoformat(),
        "source": "Wikimedia Commons (photos d'action) et photo principale des fiches Wikidata (portraits), licences CC0, domaine public, CC BY et CC BY-SA uniquement",
        "joueurs": dict(sorted(fiches.items())),
        "salles": sb,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(base, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ok = sum(1 for v in fiches.values() if not v.get("aucune"))
    po = sum(1 for v in fiches.values() if v.get("portrait"))
    print(f"{faits} joueurs traités, {ok} photos d'action et {po} portraits sur {len(fiches)} joueurs")


if __name__ == "__main__":
    main()
