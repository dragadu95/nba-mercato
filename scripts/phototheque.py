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
DATA = "data.json"
MAX_PAR_PASSAGE = 120
RECHERCHE_OK_JOURS = 30      # on revérifie une photo trouvée au bout de 30 jours
RECHERCHE_VIDE_JOURS = 7     # on recherche à nouveau un joueur sans photo au bout de 7 jours
EXCLUS = re.compile(r"logo|signature|autograph|card|carte|jersey|maillot|cartoon|caricature|drawing|dessin|mural|statue|wax|poster|affiche|screenshot|capture|white house|president|parade|ceremon|interview|press conference|conférence|wheelchair|paralymp|\bCES\b|award|gala|wedding|mariage|family|famille|school|lycée|high school|celebrat|visit|meets|with fans|selfie", re.I)
PLUSIEURS = re.compile(r"\b(and|et|und|y|with|avec|mit|&)\b|,.+,", re.I)


def simple(t):
    return "".join(c for c in unicodedata.normalize("NFD", t or "") if unicodedata.category(c) != "Mn").lower()
SPORT = re.compile(r"basket|nba|game|match|playoff|cup|spurs|lakers|celtics|warriors|knicks|vs\.?|against|court|dunk|layup|shoot|draft|summer league|olymp|fiba|eurobasket|world cup|équipe de france|france", re.I)


def licence_ok(nom):
    n = (nom or "").strip()
    if not n or re.search(r"\bNC\b|\bND\b|non-?commercial|no ?deriv", n, re.I):
        return False
    return bool(re.match(r"^(CC0|CC-?0|Public domain|PD\b|PDM|CC BY(-SA)?( \d(\.\d)?)?\b)", n, re.I))


def texte(v):
    v = re.sub(r"<[^>]+>", " ", v or "")
    return re.sub(r"\s+", " ", html.unescape(v)).strip()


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
                return {}
            time.sleep(3)


def chercher(joueur):
    res = appel({
        "action": "query", "generator": "search", "gsrnamespace": "6",
        "gsrsearch": f'"{joueur}" filetype:bitmap', "gsrlimit": "25",
        "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime", "iiurlwidth": "1280",
    })
    pages = (res.get("query") or {}).get("pages") or []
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
        if not licence_ok(lic) or not auteur:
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
    return meilleurs[0][1] if meilleurs else None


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
                return {}
            time.sleep(3)


def portrait(joueur):
    """Photo principale (P18) de la fiche Wikidata du joueur, si sa licence Commons est libre."""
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
    for _, _, qid, cl in candidats[:1]:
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
        if not licence_ok(lic) or not auteur or ii.get("mime") not in ("image/jpeg", "image/png"):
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
    faits = 0
    for j in liste:
        f = fiches.get(j) or {}
        jours = (aujourd - dt.date.fromisoformat(f.get("verifie", "2000-01-01"))).days
        action_a_faire = not f or jours >= (RECHERCHE_VIDE_JOURS if f.get("aucune") else RECHERCHE_OK_JOURS)
        portrait_a_faire = "portrait" not in f or (f.get("portrait") is None and (jours >= RECHERCHE_VIDE_JOURS or f.get("pv") != 3)) or (f.get("portrait") and f["portrait"].get("v") != 2) or action_a_faire
        if not action_a_faire and not portrait_a_faire:
            continue
        if faits >= MAX_PAR_PASSAGE:
            break
        faits += 1
        if action_a_faire:
            photo = chercher(j)
            nf = dict(photo, verifie=aujourd.isoformat()) if photo else {"aucune": True, "verifie": aujourd.isoformat()}
        else:
            photo = None if f.get("aucune") else f
            nf = dict(f)
        pt = portrait(j)
        nf["portrait"] = pt
        nf["pv"] = 3
        fiches[j] = nf
        print(("OK  " if not nf.get("aucune") else "--  ") + ("PORTRAIT  " if pt else "sans portrait  ") + j + ("  " + pt["licence"] + "  " + pt["titre"] if pt else ""))
        time.sleep(1)
    base = {
        "maj": aujourd.isoformat(),
        "source": "Wikimedia Commons (photos d'action) et photo principale des fiches Wikidata (portraits), licences CC0, domaine public, CC BY et CC BY-SA uniquement",
        "joueurs": dict(sorted(fiches.items())),
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(base, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ok = sum(1 for v in fiches.values() if not v.get("aucune"))
    po = sum(1 for v in fiches.values() if v.get("portrait"))
    print(f"{faits} joueurs traités, {ok} photos d'action et {po} portraits sur {len(fiches)} joueurs")


if __name__ == "__main__":
    main()
