#!/usr/bin/env python3
"""Stats NBA Mercato : calendrier, feuilles de match, classement et leaders.

Programme SANS IA, exécuté par GitHub Actions (.github/workflows/stats.yml).
Source : Basketball-Reference (Sports Reference). Conditions respectées :
 - très peu de requêtes (une vingtaine par passage au plus), 4 secondes entre deux pages,
   chemins autorisés par robots.txt, robot identifié ;
 - données factuelles affichées telles quelles sur le site, avec la mention de la source ;
 - aucune IA ne lit ces pages (les conditions de Sports Reference l'interdisent) : les agents
   du site utilisent seulement les fichiers produits ici.
Fichiers produits dans stats/ : calendrier.json, feuilles.json, classement.json, leaders.json.
"""
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.request
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup, Comment

BASE = "https://www.basketball-reference.com"
SAISON = 2027  # saison 2026-27
UA = "NBA-Mercato-stats/1.0 (+https://github.com/dragadu95/nba-mercato ; site non commercial ; quelques pages par jour)"
SOURCE = "Basketball-Reference (Sports Reference)"
ET, PARIS = ZoneInfo("America/New_York"), ZoneInfo("Europe/Paris")
DOSSIER = "stats"
PAUSE = 4.0
MAX_FEUILLES = 30  # au plus 30 pages par passage (4 s entre chaque) : la saison se complète en un ou deux jours

NOMS = {"Los Angeles Clippers": "LA Clippers"}
CODES = {"ATL": "Atlanta Hawks", "BOS": "Boston Celtics", "BRK": "Brooklyn Nets", "CHO": "Charlotte Hornets", "CHI": "Chicago Bulls",
         "CLE": "Cleveland Cavaliers", "DAL": "Dallas Mavericks", "DEN": "Denver Nuggets", "DET": "Detroit Pistons",
         "GSW": "Golden State Warriors", "HOU": "Houston Rockets", "IND": "Indiana Pacers", "LAC": "LA Clippers",
         "LAL": "Los Angeles Lakers", "MEM": "Memphis Grizzlies", "MIA": "Miami Heat", "MIL": "Milwaukee Bucks",
         "MIN": "Minnesota Timberwolves", "NOP": "New Orleans Pelicans", "NYK": "New York Knicks", "OKC": "Oklahoma City Thunder",
         "ORL": "Orlando Magic", "PHI": "Philadelphia 76ers", "PHO": "Phoenix Suns", "POR": "Portland Trail Blazers",
         "SAC": "Sacramento Kings", "SAS": "San Antonio Spurs", "TOR": "Toronto Raptors", "UTA": "Utah Jazz", "WAS": "Washington Wizards"}
MOIS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]
_dernier = [0.0]


def page(chemin):
    attente = PAUSE - (time.time() - _dernier[0])
    if attente > 0:
        time.sleep(attente)
    req = urllib.request.Request(BASE + chemin, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            html = r.read().decode("utf-8", "replace")
    except Exception as e:
        print("échec", chemin, e, file=sys.stderr)
        html = ""
    _dernier[0] = time.time()
    if not html:
        return None
    soup = BeautifulSoup(html, "html.parser")
    # certaines tables sont livrées en commentaire HTML : on les réinjecte
    for c in soup.find_all(string=lambda t: isinstance(t, Comment)):
        if "<table" in c:
            c.replace_with(BeautifulSoup(c, "html.parser"))
    return soup


def nom(t):
    t = re.sub(r"\s*\(\d+\)\s*$", "", (t or "").replace("*", "").strip())
    return NOMS.get(t, t)


def cell(tr, stat):
    c = tr.find(["td", "th"], attrs={"data-stat": stat})
    return c.get_text(" ", strip=True) if c else ""


def num(v):
    try:
        return int(v)
    except Exception:
        try:
            return float(v)
        except Exception:
            return None


def heure_paris(jour_us, h):
    m = re.match(r"(\d{1,2}):(\d{2})\s*([ap])", (h or "").lower())
    if not m:
        return "", ""
    hh = int(m.group(1)) % 12 + (12 if m.group(3) == "p" else 0)
    d = dt.datetime.combine(jour_us, dt.time(hh, int(m.group(2))), ET).astimezone(PARIS)
    return d.strftime("%Hh%M"), d.date().isoformat()


def charger(nomf, defaut):
    try:
        return json.load(open(os.path.join(DOSSIER, nomf), encoding="utf-8"))
    except Exception:
        return defaut


def ecrire(nomf, obj, compact=False):
    os.makedirs(DOSSIER, exist_ok=True)
    with open(os.path.join(DOSSIER, nomf), "w", encoding="utf-8") as fh:
        if compact:
            json.dump(obj, fh, ensure_ascii=False, separators=(",", ":"))
        else:
            json.dump(obj, fh, ensure_ascii=False, indent=1)


# ---------- calendrier ----------
def calendrier(aujourdhui_et, ancien):
    """Toute la saison, d'octobre à avril : les mois déjà lus sont repris du fichier précédent,
    les jours de moins3 à plus7 sont relus à chaque passage, les mois à venir une fois par semaine."""
    debut = dt.date(SAISON - 1, 10, 1)
    plus7 = aujourdhui_et + dt.timedelta(days=7)
    moins3 = aujourdhui_et - dt.timedelta(days=3)
    a_lire = {moins3.replace(day=1), aujourdhui_et.replace(day=1), plus7.replace(day=1)}
    fin = dt.date(SAISON, 4, 30)  # fin de la saison régulière (avril)
    m = debut
    while m <= fin:
        mois_deja = any(d[:7] == m.isoformat()[:7] for d in ancien)
        # mois jamais lus, et une relecture par semaine (le lundi) des mois à venir, pour suivre les changements d'horaire
        if not mois_deja or (m > aujourdhui_et and aujourdhui_et.weekday() == 0 and dt.datetime.now(ET).hour < 8):
            a_lire.add(m)
        m = (m.replace(day=28) + dt.timedelta(days=4)).replace(day=1)
    matchs, relus = [], set()
    for m in sorted(a_lire):
        soup = page(f"/leagues/NBA_{SAISON}_games-{MOIS[m.month - 1]}.html")
        table = soup and soup.find("table", id="schedule")
        if not table:
            print("calendrier introuvable pour", m, file=sys.stderr)
            continue
        relus.add(m.isoformat()[:7])
        for tr in table.select("tbody tr"):
            if "thead" in (tr.get("class") or []):
                continue
            th = tr.find("th", attrs={"data-stat": "date_game"})
            csk = (th.get("csk") if th else "") or ""
            try:
                jour = dt.date(int(csk[:4]), int(csk[4:6]), int(csk[6:8]))
            except Exception:
                continue
            box = tr.find("td", attrs={"data-stat": "box_score_text"})
            lien = box.find("a")["href"] if box and box.find("a") else ""
            hp, dp = heure_paris(jour, cell(tr, "game_start_time"))
            remarque = cell(tr, "game_remarks")
            matchs.append({
                "date": jour.isoformat(), "heureET": cell(tr, "game_start_time"), "heure": hp, "dateParis": dp,
                "ext": nom(cell(tr, "visitor_team_name")), "dom": nom(cell(tr, "home_team_name")),
                "sExt": num(cell(tr, "visitor_pts")), "sDom": num(cell(tr, "home_pts")),
                "prolongation": cell(tr, "overtimes"), "note": remarque, "box": lien,
            })
    jours = {}
    for x in sorted(matchs, key=lambda x: (x["date"], x["dateParis"], x["heure"])):
        jours.setdefault(x["date"], []).append(x)
    # les jours des mois non relus à ce passage restent ceux du fichier précédent
    for d, L in ancien.items():
        if d[:7] not in relus and d not in jours:
            jours[d] = L
    return dict(sorted(jours.items()))


def top(eq):
    """Meilleur marqueur de chaque équipe : « Tatum 27 pts, Cunningham 25 pts »."""
    out = []
    for e in eq:
        b = sorted((j for j in e["joueurs"] if j.get("pts") is not None), key=lambda j: -j["pts"])
        if b:
            n = [w for w in b[0]["joueur"].split() if not re.match(r"^(jr|sr|ii|iii|iv)\.?$", w, re.I)]
            out.append(f'{n[-1] if n else b[0]["joueur"]} {b[0]["pts"]} pts')
    return ", ".join(out)


# ---------- feuilles de match ----------
def feuille(lien):
    soup = page(lien)
    if not soup:
        return None
    eq = []
    for t in soup.find_all("table", id=re.compile(r"^box-[A-Z]{3}-game-basic$")):
        code = t["id"].split("-")[1]
        equipe = CODES.get(code, code)
        joueurs, titu = [], True
        for tr in t.select("tbody tr"):
            if "thead" in (tr.get("class") or []):
                titu = False
                continue
            j = cell(tr, "player")
            if not j or j == "Reserves":
                titu = False
                continue
            raison = cell(tr, "reason")
            ligne = {"joueur": j, "titulaire": titu}
            if raison:
                ligne["absent"] = raison
            else:
                for k in ("mp", "pts", "trb", "ast", "stl", "blk", "tov", "pf", "fg", "fga", "fg3", "fg3a", "ft", "fta", "plus_minus"):
                    v = cell(tr, k)
                    ligne[k] = v if k in ("mp", "plus_minus") else num(v)
            joueurs.append(ligne)
        tot = t.select_one("tfoot tr")
        total = {k: num(cell(tot, k)) for k in ("pts", "trb", "ast", "stl", "blk", "tov", "fg", "fga", "fg3", "fg3a", "ft", "fta")} if tot else {}
        eq.append({"code": code, "equipe": equipe, "joueurs": joueurs, "total": total})
    return (eq, quarts(soup)) if len(eq) == 2 else None


def quarts(soup):
    """Score par quart-temps (tableau line_score) : {"periodes": ["Q1", ...], "equipes": {nom: [points, ...]}}, ou {} si illisible."""
    t = soup.find("table", id="line_score")
    if not t:
        return {}
    periodes, equipes = [], {}
    for tr in t.select("tbody tr"):
        tete = tr.find("th")
        code = (tete.get_text(" ", strip=True) if tete else "").upper()
        if code not in CODES:
            continue
        cellules = [c for c in tr.find_all("td") if c.get("data-stat") not in ("T", "team", None)]
        valeurs = [num(c.get_text(strip=True)) for c in cellules]
        if not valeurs or any(v is None for v in valeurs):
            return {}
        if not periodes:
            for c in cellules:
                d = c.get("data-stat", "")
                periodes.append("Q" + d if d.isdigit() else ("Prol." if d == "1OT" else "Prol. " + d[:-2] if d.endswith("OT") else d))
        if len(valeurs) != len(periodes):
            return {}
        equipes[CODES[code]] = valeurs
    return {"periodes": periodes, "equipes": equipes} if len(equipes) == 2 and len(periodes) >= 4 else {}


# ---------- classement ----------
def classement():
    soup = page(f"/leagues/NBA_{SAISON}_standings.html")
    if not soup:
        return None
    res = {}
    for cle, tid in (("est", "confs_standings_E"), ("ouest", "confs_standings_W")):
        t = soup.find("table", id=tid)
        if not t:
            return None
        lignes = []
        for tr in t.select("tbody tr"):
            n = nom(cell(tr, "team_name"))
            v, d = num(cell(tr, "wins")), num(cell(tr, "losses"))
            if n and v is not None and d is not None:
                lignes.append({"equipe": n, "v": v, "d": d})
        res[cle] = lignes
    return res if len(res.get("est", [])) == 15 and len(res.get("ouest", [])) == 15 else None


# ---------- leaders ----------
CATS = [
    ("pts", "Points", "Points par match", "pts/m", "pts_per_g"),
    ("reb", "Rebonds", "Rebonds par match", "reb/m", "trb_per_g"),
    ("pd", "Passes", "Passes décisives par match", "pd/m", "ast_per_g"),
    ("ct", "Contres", "Contres par match", "ct/m", "blk_per_g"),
    ("int", "Interceptions", "Interceptions par match", "int/m", "stl_per_g"),
    ("3pts", "3 pts", "Tirs à 3 points réussis par match", "3pts/m", "fg3_per_g"),
]
FRANCAIS = {"Victor Wembanyama", "Zaccharie Risacher", "Alexandre Sarr", "Bilal Coulibaly", "Joan Beringer", "Maxime Raynaud",
            "Noah Penda", "Rudy Gobert", "Nolan Traoré", "Tidjane Salaün", "Guerschon Yabusele", "Moussa Diabaté",
            "Ousmane Dieng", "Mouhamed Gueye", "Pacôme Dadiet", "Yanic Konan Niederhäuser", "Noa Essengue", "Nicolas Batum"}


def leaders():
    soup = page(f"/leagues/NBA_{SAISON}_leaders.html")
    if not soup:
        return None
    cats = []
    for cid, n, lib, u, sid in CATS:
        bloc = soup.find(id=f"leaders_{sid}")
        if not bloc:
            print("leaders introuvables :", sid, file=sys.stderr)
            continue
        top = []
        lignes = [w.parent for w in bloc.select("span.who")] or bloc.find_all("tr")
        for tr in lignes:
            a = tr.find("a", href=re.compile(r"/players/"))
            val = tr.find(class_="value")
            if not a or not val:
                continue
            txt = tr.get_text(" ", strip=True)
            code = ""
            ta = tr.find("a", href=re.compile(r"/teams/")) or tr.find(class_="desc")
            if ta:
                code = ta.get_text(strip=True)
            else:
                m = re.search(r"\b([A-Z]{3})\b", txt.replace(a.get_text(strip=True), ""))
                code = m.group(1) if m else ""
            v = num(val.get_text(strip=True))
            if v is None:
                continue
            j = a.get_text(strip=True)
            ligne = {"joueur": j, "code": code, "equipe": CODES.get(code, code), "val": v}
            if j in FRANCAIS:
                ligne["fr"] = True
            top.append(ligne)
            if len(top) == 5:
                break
        if len(top) == 5:
            cats.append({"id": cid, "nom": n, "libelle": lib, "unite": u, "top": top})
        else:
            print("leaders illisibles :", sid, len(top), re.sub(r"\s+", " ", str(bloc))[:1200], file=sys.stderr)
    return cats if len(cats) == 6 else None


def main():
    maintenant = dt.datetime.now(ET)
    # la « journée NBA » bascule à 6 h du matin heure de l'Est
    aujourdhui_et = (maintenant - dt.timedelta(hours=6)).date()
    ancien = charger("calendrier.json", {}).get("jours", {})
    jours = calendrier(aujourdhui_et, ancien)
    # garde les scores déjà complétés par API-NBA (scripts/scores_api.py) tant que la source ne les a pas
    for d, L in jours.items():
        for x in L:
            if x["sExt"] is None or x["sDom"] is None:
                a = next((y for y in ancien.get(d, []) if y.get("dom") == x["dom"] and y.get("ext") == x["ext"]), None)
                if a and a.get("sExt") is not None and a.get("sDom") is not None:
                    x["sExt"], x["sDom"], x["sourceScore"] = a["sExt"], a["sDom"], a.get("sourceScore", "")
                    x["prolongation"] = x["prolongation"] or a.get("prolongation", "")
                    if a.get("quarts"):
                        x["quarts"] = a["quarts"]
    # feuilles de match de toute la saison (gardées), lues petit à petit
    f = charger("feuilles.json", {"matchs": {}})
    deja = f.get("matchs", {})
    faits = 0
    derniere_soiree = None
    recent = (aujourdhui_et - dt.timedelta(days=4)).isoformat()
    # ordre : matchs jamais lus les plus récents d'abord, puis quarts-temps manquants des 4 derniers jours
    a_lire = []
    for d in sorted(jours):
        for x in jours[d]:
            if x["sExt"] is None or x["sDom"] is None:
                continue
            derniere_soiree = max(derniere_soiree or d, d)
            if not x["box"]:
                continue
            cle = f'{d}|{x["dom"]}'
            if cle in deja and ("quarts" in deja[cle] or d < recent):
                continue
            a_lire.append((cle not in deja, d, x, cle))
    a_lire.sort(key=lambda t: (t[0], t[1]), reverse=True)
    for _, d, x, cle in a_lire:
        if faits >= MAX_FEUILLES:
            break
        res = feuille(x["box"])
        faits += 1
        if res:
            eq, qt = res
            deja[cle] = {"date": d, "ext": x["ext"], "dom": x["dom"], "sExt": x["sExt"], "sDom": x["sDom"],
                         "prolongation": x["prolongation"], "note": x["note"], "equipes": eq, "quarts": qt,
                         "lien": BASE + x["box"]}
            print("feuille OK", cle)
        else:
            print("feuille illisible", cle, file=sys.stderr)
    debut = dt.date(SAISON - 1, 10, 1).isoformat()
    deja = {k: v for k, v in deja.items() if v.get("date", "") >= debut}
    # repères pour la page : feuille disponible et meilleurs marqueurs, sur chaque match du calendrier
    for d, L in jours.items():
        for x in L:
            fe = deja.get(f'{d}|{x["dom"]}')
            x["feuille"] = bool(fe)
            if fe:
                x["top"] = top(fe["equipes"])
    if jours:
        ecrire("calendrier.json", {"maj": maintenant.astimezone(PARIS).strftime("%Y-%m-%dT%H:%M"), "source": SOURCE,
                                   "note": "Heures de début en heure de Paris. Diffuseurs en France : voir le programme du site.",
                                   "jours": jours})
    ecrire("feuilles.json", {"maj": maintenant.astimezone(PARIS).strftime("%Y-%m-%dT%H:%M"), "source": SOURCE, "matchs": deja},
           compact=True)
    print(f"calendrier : {sum(len(v) for v in jours.values())} matchs sur {len(jours)} jours ; {faits} feuilles lues ; {len(deja)} feuilles en tout")
    # classement et leaders (après la dernière soirée terminée)
    c = classement()
    if c:
        ecrire("classement.json", dict(c, maj=derniere_soiree or aujourdhui_et.isoformat(), source=SOURCE))
        print("classement OK")
    l = leaders()
    if l:
        ecrire("leaders.json", {"maj": derniere_soiree or aujourdhui_et.isoformat(), "source": SOURCE, "note": "moyenne par match", "cats": l})
        print("leaders OK")


if __name__ == "__main__":
    main()
