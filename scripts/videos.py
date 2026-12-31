#!/usr/bin/env python3
"""Vidéos de Pick & Scroll : résumés de matchs des chaînes YouTube officielles, sans IA.

Liste FERMÉE de chaînes (CHAINES) : nom exact et identifiant UC… vérifiés à la main. Le catalogue vient des flux RSS
publics de ces chaînes, jamais d'une recherche. L'API YouTube Data v3 ne sert qu'à contrôler chaque vidéo déjà trouvée
(chaîne, publique, intégrable, lisible en France, durée) : elle n'apporte ni titre ni classement.
- diffuseurs français historiques : oEmbed obligatoire, API en plus quand la clé YOUTUBE_API_KEY existe ;
- chaînes ajoutées le 30 décembre 2026 (« api ») : oEmbed ET API obligatoires, et la vidéo doit être le résumé d'un match
  précis du calendrier ; les chaînes de franchise (« equipe ») n'apportent que des vidéos nommant un joueur. Sans clé, elles ne sont pas lues. Au moindre doute, la vidéo est exclue.
Écrit videos/recentes.json (diffuseurs français, pour le rédacteur) et videos/archive.json (affiché par le site, 8 jours).
Tourne dans GitHub Actions (.github/workflows/videos.yml). « --diagnostic » montre les choix sans rien écrire.
"""
import datetime as dt
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

OUT = "videos/recentes.json"
ARCHIVE = "videos/archive.json"  # vidéos gardées 8 jours : My Catch Up remonte jusqu'à une semaine
CALENDRIER = "stats/calendrier.json"
JOURS_ARCHIVE = 8
JOURS_SHOWTIME = 30  # NBA Showtime : les vidéos qui ne sont pas un résumé de match restent disponibles plus longtemps
CATALOGUE_JOUEURS = "daily/joueurs.json"
RECONTROLE_H = 5   # l'oEmbed d'une vidéo est refait au plus tôt après ce délai
PERIME_H = 48      # sans confirmation depuis ce délai (YouTube muet), la vidéo est retirée
UA = "Mozilla/5.0 (compatible; NBA-Mercato-videos/1.0; +https://github.com/dragadu95/nba-mercato)"
JOURS = 10
# Liste fermée, par ordre de priorité. « api » : contrôle complet par l'API obligatoire.
CHAINES = [
    {"nom": "Prime Video Sport France", "id": "UCAbK-X3uoh2v9ytK4K0J3_Q"},
    {"nom": "NBA Extra - beIN SPORTS France", "id": "UCcMGbm0EYWh1SZZ8MsM75tw"},
    {"nom": "beIN SPORTS France", "id": "UCfj4kQ6_mYO5r4hzX5KloVw", "api": True},
    {"nom": "NBA Europe", "id": "UCbOixsLe8WLQXiIHTUTMAeQ", "api": True},
    {"nom": "NBA", "id": "UCWJ2lWNubArHWmf3FIHbfcQ", "api": True},
    # franchises : lien YouTube du site officiel de l'équipe et badge vérifié, constatés le 30 décembre 2026
    {"nom": "New York Knicks", "id": "UC0hb8f0OXHEzDrJDUq-YVVw", "api": True, "equipe": True},
    {"nom": "Phoenix Suns", "id": "UCLxlWVVHz2a8SdCfxzVXzQw", "api": True, "equipe": True},
    {"nom": "Milwaukee Bucks", "id": "UCRZDEVva3Z8h_Q0VetTgDUA", "api": True, "equipe": True},
    {"nom": "Atlanta Hawks", "id": "UCpfcwELvR1wtcRJ0UxNXHYw", "api": True, "equipe": True},
    {"nom": "Portland Trail Blazers", "id": "UCXk66yyzXo7-2M1BMqLhltQ", "api": True, "equipe": True},
    {"nom": "Indiana Pacers", "id": "UCUQDCnAwU-35cOo8WCzg6zA", "api": True, "equipe": True},
    {"nom": "Washington Wizards", "id": "UChvzoBPvORuNGtHTMzjUsIQ", "api": True, "equipe": True},
    {"nom": "Memphis Grizzlies", "id": "UCCK5EpWKYrAmILfaZThCV-Q", "api": True, "equipe": True},
    {"nom": "LA Clippers", "id": "UCoK6pw3iIVF9WAWnQd3hj-g", "api": True, "equipe": True},
    {"nom": "Brooklyn Nets", "id": "UCTenKHt0h3VjdMvRWP6Lbvw", "api": True, "equipe": True},
    {"nom": "Charlotte Hornets", "id": "UCPhFI5lIFnSggz7HgY9UuuQ", "api": True, "equipe": True},
    {"nom": "Chicago Bulls", "id": "UCvZi1jVVZ2yq0k5kkjzmuGw", "api": True, "equipe": True},
    {"nom": "Cleveland Cavaliers", "id": "UCOdS-I1sYkKWhtTjMUWP_TA", "api": True, "equipe": True},
    {"nom": "Golden State Warriors", "id": "UCeYc_OjHs3QNxIjti2whKzg", "api": True, "equipe": True},
    {"nom": "New Orleans Pelicans", "id": "UCHvG7tf62PwI04ZRfoptRSw", "api": True, "equipe": True},
    {"nom": "Philadelphia 76ers", "id": "UC5qJUyng_ezl0TVjVJFqtfQ", "api": True, "equipe": True},
    {"nom": "Oklahoma City Thunder", "id": "UCpXdQhy6kb5CTD8hKlmOL3w", "api": True, "equipe": True},
    {"nom": "Utah Jazz", "id": "UCv9iSdeI9IzWfV8yTDsMYWA", "api": True, "equipe": True},
    {"nom": "Minnesota Timberwolves", "id": "UCXWDN5NKVFgnPt25CMh98Cg", "api": True, "equipe": True},
    {"nom": "Denver Nuggets", "id": "UCl8hzdP5wVlhuzNG3WCJa1w", "api": True, "equipe": True},
    {"nom": "Orlando Magic", "id": "UCxHFH-yfbhUrsWY4prPx3oQ", "api": True, "equipe": True},
    {"nom": "San Antonio Spurs", "id": "UCEZHE-0CoHqeL1LGFa2EmQw", "api": True, "equipe": True},
    {"nom": "Toronto Raptors", "id": "UCYBFE432C2AmNRDGEXE4uVg", "api": True, "equipe": True},
    {"nom": "Boston Celtics", "id": "UCMfT9dr6xC_RIWoA9hI0meQ", "api": True, "equipe": True},
    {"nom": "Los Angeles Lakers", "id": "UC8CSt-oVqy8pUAoKSApTxQw", "api": True, "equipe": True},
    {"nom": "Dallas Mavericks", "id": "UCZywaCS_y9YOSSAC9z3dIeg", "api": True, "equipe": True},
    {"nom": "Houston Rockets", "id": "UCVD7l69MVGFq_wzQvbk9HbQ", "api": True, "equipe": True},
    {"nom": "Miami HEAT", "id": "UC8bZbiKoPNRi3taABIaFeBw", "api": True, "equipe": True},
    {"nom": "Sacramento Kings", "id": "UCSgFigczGdNMilV1K23JgUQ", "api": True, "equipe": True},
]
PAR_NOM = {c["nom"]: c for c in CHAINES}
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015",
      "media": "http://search.yahoo.com/mrss/"}
EQUIPES = {
    "Atlanta Hawks": "hawks", "Boston Celtics": "celtics", "Brooklyn Nets": "nets", "Charlotte Hornets": "hornets",
    "Chicago Bulls": "bulls", "Cleveland Cavaliers": "cavaliers|cavs", "Dallas Mavericks": "mavericks|mavs",
    "Denver Nuggets": "nuggets", "Detroit Pistons": "pistons", "Golden State Warriors": "warriors",
    "Houston Rockets": "rockets", "Indiana Pacers": "pacers", "LA Clippers": "clippers", "Los Angeles Lakers": "lakers",
    "Memphis Grizzlies": "grizzlies", "Miami Heat": "heat", "Milwaukee Bucks": "bucks",
    "Minnesota Timberwolves": "timberwolves|wolves", "New Orleans Pelicans": "pelicans", "New York Knicks": "knicks",
    "Oklahoma City Thunder": "thunder", "Orlando Magic": "magic", "Philadelphia 76ers": "76ers|sixers",
    "Phoenix Suns": "suns", "Portland Trail Blazers": "blazers|trail blazers", "Sacramento Kings": "kings",
    "San Antonio Spurs": "spurs", "Toronto Raptors": "raptors", "Utah Jazz": "jazz", "Washington Wizards": "wizards",
}


def get(url, essais=3):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "fr-FR,fr;q=0.9",
                                               "Cookie": "CONSENT=YES+1; SOCS=CAI"})
    for i in range(essais):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:  # noqa: BLE001
            print(f"  essai {i + 1} : {url} -> {e}", file=sys.stderr)
            time.sleep(3 * (i + 1))
    return None


def equipes(titre):
    t = titre.lower()
    return [n for n, mots in EQUIPES.items() if re.search(r"\b(" + mots + r")\b", t)]


def lisible(v):
    """Contrôle oEmbed : la vidéo existe, vient bien de la chaîne attendue et accepte la lecture dans une page.
    True / False ; None si YouTube ne répond pas (on réessaiera au passage suivant, rien n'est deviné)."""
    url = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote("https://www.youtube.com/watch?v=" + v["youtubeId"], safe="")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            o = json.loads(r.read().decode("utf-8", "replace"))
        return o.get("author_name") == v.get("chaine")
    except urllib.error.HTTPError as e:
        return False if e.code in (401, 403, 404) else None
    except Exception:  # noqa: BLE001
        return None


MOIS_EN = {m: i for i, m in enumerate(("january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"), 1)}
ALIAS = "|".join(sorted((a for m in EQUIPES.values() for a in m.split("|")), key=len, reverse=True))
# deux équipes face à face, avec au plus trois mots de ville entre elles : « LAKERS at SUNS », « Résumé : HAWKS @ SPURS »
AFFICHE = re.compile(r"\b(" + ALIAS + r")\b\s*(?:at|vs\.?|v|@|contre|[-–])\s*(?:[\w.'’]+\s+){0,3}?(" + ALIAS + r")\b", re.I)
RESUME = re.compile(r"\brésumé\b|full[- ]game (?:highlights|recap)|\bgame (?:highlights|recap)\b", re.I)
AUTRE = re.compile(r"throwback|archive|classic|anniversary|flashback|rétro|\btop \d|\bfinal \d|\blast \d|ending|preview|avant-match|trailer|press conference|interview|replay|mini[- ]movie|summer league|g league|wnba|2k", re.I)


def equipe(alias):
    return next((n for n, m in EQUIPES.items() if alias.lower() in m.split("|")), None)


def resume_de_match(titre):
    """Les deux équipes si le titre est bien celui du résumé d'UN match ; sinon None (exploit d'un joueur, archive, top 10…)."""
    if not RESUME.search(titre) or AUTRE.search(titre):
        return None
    m = AFFICHE.search(titre)
    if not m or len(equipes(titre)) != 2:
        return None
    e = {equipe(m.group(1)), equipe(m.group(2))}
    return e if len(e) == 2 and e == set(equipes(titre)) else None


def date_anglaise(titre):
    m = re.search(r"\b(" + "|".join(MOIS_EN) + r")\s+(\d{1,2}),?\s+(\d{4})\b", titre, re.I)
    try:
        return dt.date(int(m.group(3)), MOIS_EN[m.group(1).lower()], int(m.group(2))) if m else None
    except ValueError:
        return None


def match_de(v, jours):
    """Clé « date|domicile » du match du calendrier : mêmes équipes, joué le jour de la publication ou les deux jours d'avant.
    Une autre année dans le titre, une date qui ne correspond pas ou deux matchs possibles : aucun match."""
    e = resume_de_match(v.get("titre") or "")
    if not e:
        return None
    pub = dt.date.fromisoformat(v["publie"][:10])
    if any(int(a) not in (pub.year, pub.year - 1) for a in re.findall(r"\b((?:19|20)\d\d)\b", v["titre"])):
        return None
    dit, C = date_anglaise(v["titre"]), []
    for k in range(3):
        d = pub - dt.timedelta(days=k)
        C += [(d, x) for x in jours.get(d.isoformat(), []) if {x.get("ext"), x.get("dom")} == e]
    if dit:
        C = [c for c in C if c[0] == dit]
    return f"{C[0][0].isoformat()}|{C[0][1]['dom']}" if len(C) == 1 else None


# ---- NBA Showtime : de quoi parle la vidéo, d'après son titre seul. Au moindre doute, rien n'est associé. ----
HORS_SUJET = re.compile(r"\bwnba\b|g[- ]league|summer league|\b2k\d*\b|fantasy|\bbet(s|ting)?\b|\bodds\b|parlay|\bparis sportifs\b|for kids|arrest|police|lawsuit|\bcharged\b|tribunal|justice|trailer|preview|avant[- ]match", re.I)
HOMMAGE = re.compile(r"tribute|hommage|birthday|anniversa", re.I)  # franchises : ni hommage ni anniversaire
ANCIEN = re.compile(r"classic|throwback|on this day|all[- ]time|\bcareer (?:best|highlights|plays)|\bbest of (?:his )?career|anniversary|flashback|rétro|\barchives?\b|en carrière", re.I)
CATEGORIES = [("top10", r"\btop[ -]?\d+\b"), ("dunks", r"\bdunks?\b"),
              ("interview", r"interview|media availability|postgame (?:media|sound)|practice (?:media|sound)|post[- ]?game|press conference|presser|mic'?d up|walk[- ]?off|conférence de presse|\bentretien\b"),
              ("docu", r"documentary|documentaire|mini[- ]movie|all[- ]access|untold|\bstory of\b|behind the scenes|coulisses"),
              ("debat", r"débat|\bdebate\b|analy[sz]|décryptage|breakdown|podcast|clutch hour|\btactique"),
              ("emission", r"prime time[- ]?out|frenchies night|\bémission\b|\bshow\b"),
              ("perf", r"\b\d+[ -]?(?:pts?|points?|reb(?:ounds?)?|ast|assists?|threes|blocks?|steals?)\b|triple[- ]double|career[- ]high|full highlights|\bdrops\b|\berupts\b|performance"),
              ("actions", r"highlights|best plays|plays of|meilleures? actions?|\bbest\b|\bassists?\b|\bblocks?\b|\bdimes\b|crossover|handles")]
PROFILS = {"dunker": r"\bdunks?\b|poster", "shooter": r"3[- ]?point|\bthrees?\b|from deep|3pt|à trois points|buzzer[- ]beaters?",
           "passeur": r"\bassists?\b|\bdimes?\b|passes? décisives?", "defenseur": r"\bblocks?\b|\bsteals?\b|defen[sc]|\bcontres\b|interceptions?",
           "dribbleur": r"handles|crossover|ankle|dribble", "rookie": r"rookie", "explosion": r"career[- ]high|record en carrière"}
SURNOMS = {"wemby": "Victor Wembanyama", "wembanyama": "Victor Wembanyama", "giannis": "Giannis Antetokounmpo", "lebron": "LeBron James", "sga": "Shai Gilgeous-Alexander"}


def plat(t):
    t = unicodedata.normalize("NFD", str(t or "")).encode("ascii", "ignore").decode().lower()
    return " " + " ".join(re.findall(r"[a-z0-9]+", re.sub(r"['.’]", "", t))) + " "


def catalogue_joueurs():
    """{nom sans accents ni suffixe: nom affiché}. Un nom porté par deux joueurs est écarté."""
    N, doubles = {}, set()
    for j in lire_json(CATALOGUE_JOUEURS, {}).get("joueurs", []):
        k = re.sub(r" (jr|sr|ii|iii|iv) $", " ", plat(j.get("nom")))
        if len(k.split()) < 2:
            continue
        if k in N and N[k] != j["nom"]:
            doubles.add(k)
        N[k] = j["nom"]
    return {k: v for k, v in N.items() if k not in doubles}


def joueurs_de(titre, noms):
    """Joueurs nommés en toutes lettres (ou par un surnom sans ambiguïté). Au-delà de trois, c'est une compilation."""
    t = plat(titre)
    L = [n for k, n in noms.items() if k in t]
    L += [n for s, n in SURNOMS.items() if f" {s} " in t and n in noms.values()]
    L = list(dict.fromkeys(L))
    return L if len(L) <= 3 else []


def classer(v, noms):
    """Champs NBA Showtime d'une vidéo, ou {} si le titre ne dit pas clairement que c'est un contenu NBA d'un type connu."""
    titre, chaine = v.get("titre") or "", v.get("chaine") or ""
    j = joueurs_de(titre, noms)
    basket = chaine.startswith("NBA") or "🏀" in titre or re.search(r"\bNBA\b", titre, re.I) or equipes(titre) or j
    if not basket or HORS_SUJET.search(titre):
        return {}
    cat = next((c for c, motif in CATEGORIES if re.search(motif, titre, re.I)), None)
    if not cat:
        return {}
    out = {"cat": cat, "joueurs": j, "langue": "fr" if chaine == "Prime Video Sport France" else "en",
           "profils": [p for p, motif in PROFILS.items() if re.search(motif, titre, re.I)]}
    d = date_anglaise(titre) or date_francaise(titre)
    if d:
        out["evenement"] = d.isoformat()
    if ANCIEN.search(titre) or re.search(r"\b(19|20[01])\d\b|\b202[0-5]\b", titre):
        out["ancien"] = True
    return out


MOIS_FR = ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre")


def date_francaise(titre):
    m = re.search(r"\b(\d{1,2})(?:er)?\s+(" + "|".join(MOIS_FR) + r")\s+(\d{4})\b", titre, re.I)
    try:
        return dt.date(int(m.group(3)), MOIS_FR.index(m.group(2).lower()) + 1, int(m.group(1))) if m else None
    except ValueError:
        return None


def duree(iso):
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    j, h, mn, sec = (int(g or 0) for g in m.groups()) if m else (0, 0, 0, 0)
    return j * 86400 + h * 3600 + mn * 60 + sec


def juger(x, nom):
    """Réponse de l'API pour une vidéo -> (acceptée, durée, motif de refus). x vaut None si la vidéo est privée ou supprimée."""
    if x is None:
        return False, 0, "privée ou supprimée"
    st, cd = x.get("status", {}), x.get("contentDetails", {})
    zone, sec = cd.get("regionRestriction", {}), duree(cd.get("duration"))
    for refus, motif in ((x.get("snippet", {}).get("channelId") != PAR_NOM[nom]["id"], "autre chaîne"),
                         (st.get("privacyStatus") != "public", "non publique"),
                         (not st.get("embeddable"), "intégration refusée"),
                         (st.get("madeForKids"), "conçue pour les enfants"),
                         ("FR" in zone.get("blocked", []) or "allowed" in zone and "FR" not in zone["allowed"], "bloquée en France"),
                         (not 45 <= sec <= 3600, "durée inattendue")):
        if refus:
            return False, sec, motif
    return True, sec, ""


def controle_api(videos, cle, lire=None):
    """{id: (acceptée, durée, motif)} ; un identifiant absent = l'API n'a pas répondu. 1 unité de quota par lot de 50."""
    if not cle:
        return {}
    def appel(ids):
        req = urllib.request.Request("https://www.googleapis.com/youtube/v3/videos?part=snippet,status,contentDetails&fields="
                                     "items(id,snippet/channelId,status,contentDetails(duration,regionRestriction))&id=" + ",".join(ids),
                                     headers={"User-Agent": UA, "X-goog-api-key": cle})  # la clé n'apparaît dans aucune adresse
        try:
            with urllib.request.urlopen(req, timeout=30) as rep:
                return json.loads(rep.read().decode("utf-8", "replace"))
        except urllib.error.HTTPError as e:
            print(f"  API YouTube : erreur {e.code}", file=sys.stderr)
        except Exception as e:  # noqa: BLE001
            print(f"  API YouTube : {type(e).__name__}", file=sys.stderr)
        return None
    ids, out = [v["youtubeId"] for v in videos], {}
    noms = {v["youtubeId"]: v["chaine"] for v in videos}
    for i in range(0, len(ids), 50):
        rep = (lire or appel)(ids[i:i + 50])
        if not isinstance(rep, dict) or "items" not in rep:
            continue
        T = {x["id"]: x for x in rep["items"]}
        out.update({vid: juger(T.get(vid), noms[vid]) for vid in ids[i:i + 50]})
    return out


def heures(iso, maintenant):
    try:
        return (maintenant - dt.datetime.fromisoformat(iso.replace("Z", "+00:00"))).total_seconds() / 3600
    except (AttributeError, ValueError):
        return 1e9


def trier(candidates, anciennes, jours, cle="", oembed=None, api=None, maintenant=None, noms=None):
    """Le cœur : ce qui est affichable, et pourquoi le reste ne l'est pas. Aucune vidéo n'entre sans contrôle réussi."""
    oembed, now = oembed or lisible, maintenant or dt.datetime.now(dt.timezone.utc)
    limite, refus = (now - dt.timedelta(days=JOURS_ARCHIVE)).strftime("%Y-%m-%d"), []
    longue, noms = (now - dt.timedelta(days=JOURS_SHOWTIME)).strftime("%Y-%m-%d"), catalogue_joueurs() if noms is None else noms
    P = {v["youtubeId"]: dict(v) for v in anciennes if isinstance(v, dict) and v.get("youtubeId")}
    for v in candidates:
        garde = {k: P.get(v["youtubeId"], {})[k] for k in ("lecture", "verifie", "duree", "controle", "match") if k in P.get(v["youtubeId"], {})}
        P[v["youtubeId"]] = {**{k: v[k] for k in ("youtubeId", "titre", "chaine", "publie", "equipes")}, **garde}
    L = []
    for v in P.values():
        c = PAR_NOM.get(v.get("chaine"))
        if not c or (v.get("publie") or "")[:10] < longue:
            continue
        m = None if c.get("equipe") else match_de(v, jours)  # une franchise ne sert jamais de résumé de match
        if m:
            v["match"] = m
        elif jours:
            v.pop("match", None)
        for k in ("cat", "joueurs", "langue", "profils", "evenement", "ancien"):
            v.pop(k, None)
        if not v.get("match"):
            v.update(classer(v, noms))
        if c.get("equipe") and not (v.get("cat") and v.get("joueurs") and not HOMMAGE.search(v["titre"])):
            refus.append((v, "franchise : aucun joueur nommé, type non reconnu ou hommage"))
            continue
        if c.get("api") and not c.get("equipe") and not v.get("match") and not (c["nom"] == "NBA" and v.get("cat")):
            refus.append((v, "ni résumé d'un match identifié, ni contenu NBA Showtime reconnu"))
            continue
        if (v.get("publie") or "")[:10] < limite and not v.get("cat"):
            continue
        L.append(v)
    R, out = controle_api(L, cle, api), []
    for v in L:
        strict, a = PAR_NOM[v["chaine"]].get("api"), R.get(v["youtubeId"])
        if a and not a[0]:
            refus.append((v, a[2]))
            continue
        ancienne = (v.get("publie") or "")[:10] < limite
        if v.get("lecture") is not True or heures(v.get("controle"), now) >= (24 if ancienne else RECONTROLE_H):
            o = oembed(v)
        else:
            o = True
        if o is False:
            refus.append((v, "oEmbed : intégration refusée ou autre chaîne"))
            continue
        if a:
            v["duree"], v["verifie"] = a[1], "api"
        connue = v.get("lecture") is True and heures(v.get("controle"), now) < PERIME_H
        if o and (a or not strict):
            v["lecture"], v["controle"] = True, now.strftime("%Y-%m-%dT%H:%MZ")
        elif not connue:  # rien n'est supposé : elle sera recontrôlée au passage suivant
            refus.append((v, "contrôle sans réponse"))
            continue
        out.append(v)
    out.sort(key=lambda v: v["publie"], reverse=True)
    return out, refus


def lire_json(p, defaut):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except Exception:  # noqa: BLE001
        return defaut


def flux(c, limite):
    """Vidéos récentes d'une chaîne, ou (None, erreur). Le nom ET l'identifiant du flux doivent être ceux de la liste."""
    x = get(f"https://www.youtube.com/feeds/videos.xml?channel_id={c['id']}")
    if not x:
        return None, f"flux illisible pour {c['nom']}"
    try:
        racine = ET.fromstring(x)
    except ET.ParseError:
        return None, f"flux illisible pour {c['nom']}"
    auteur = (racine.findtext("a:author/a:name", default="", namespaces=NS) or "").strip()
    page = racine.findtext("a:author/a:uri", default="", namespaces=NS) or ""
    if auteur != c["nom"] or not page.endswith("/channel/" + c["id"]):
        return None, f"chaîne inattendue : {auteur!r} au lieu de {c['nom']!r}"
    L = []
    for e in racine.findall("a:entry", NS):
        vid = e.findtext("yt:videoId", default="", namespaces=NS)
        titre = (e.findtext("a:title", default="", namespaces=NS) or "").strip()
        pub = e.findtext("a:published", default="", namespaces=NS)
        try:
            quand = dt.datetime.fromisoformat(pub.replace("Z", "+00:00"))
        except ValueError:
            continue
        if re.fullmatch(r"[\w-]{11}", vid or "") and quand >= limite:
            L.append({"youtubeId": vid, "titre": titre, "chaine": auteur, "publie": pub,
                      "equipes": equipes(titre), "url": f"https://www.youtube.com/watch?v={vid}"})
    return L, ""


def main(diagnostic=False):
    ancien, now = lire_json(OUT, {}), dt.datetime.now(dt.timezone.utc)
    cle, limite = os.environ.get("YOUTUBE_API_KEY", "").strip(), now - dt.timedelta(days=JOURS)
    videos, nouvelles, lues, erreurs = [], [], [], []
    for c in CHAINES:
        if c.get("api") and not cle and not diagnostic:
            continue
        L, err = flux(c, limite)
        if L is None:
            erreurs.append(err)
            continue
        lues.append(c["nom"])
        (nouvelles if c.get("api") else videos).extend(L)
    # flux en panne : on garde les dernières vidéos connues de cette chaîne au lieu de les faire disparaître
    videos += [v for v in ancien.get("videos", []) if v.get("chaine") not in lues and v.get("chaine") in PAR_NOM and not PAR_NOM[v["chaine"]].get("api")]
    if not lues:
        print("Aucune chaîne lisible : fichiers inchangés.", *erreurs, sep="\n", file=sys.stderr)
        return 1
    videos.sort(key=lambda v: v["publie"], reverse=True)
    jours = lire_json(CALENDRIER, {}).get("jours", {})
    garde, refus = trier(videos + nouvelles, lire_json(ARCHIVE, {}).get("videos", []), jours, cle)
    maj, attente = now.strftime("%Y-%m-%dT%H:%MZ"), [c["nom"] for c in CHAINES if c.get("api") and not cle]
    for v, motif in refus[:80]:
        print(f"  exclue [{v['chaine']}] {v['titre'][:90]!r} : {motif}")
    if diagnostic:
        print("\nDIAGNOSTIC, rien n'est écrit. Résumés reconnus :")
        for v in videos + nouvelles:
            m = None if PAR_NOM[v["chaine"]].get("equipe") else match_de(v, jours)
            if m:
                print(f"  {m} <- [{v['chaine']}] {v['titre'][:90]!r} · oEmbed {lisible(v)}")
    par = {n: sum(v["chaine"] == n for v in garde) for n in PAR_NOM}
    print(f"clé API : {'oui' if cle else 'non'} ; lues : {lues} ; en attente de la clé : {attente} ; erreurs : {erreurs}")
    print(f"archive : {len(garde)} vidéos {par}, dont {sum('match' in v for v in garde)} résumés de match")
    if diagnostic:
        print("\nNBA Showtime :")
        for v in garde:
            if v.get("cat"):
                print(f"  {v['cat']:9} {v.get('duree', 0):>4}s {v.get('joueurs')} {v.get('profils')} [{v['chaine'][:5]}] {v['titre'][:80]!r}")
        return 0
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"maj": maj, "source": "Flux RSS officiels YouTube des chaînes Prime Video Sport France et NBA Extra - beIN SPORTS France",
                   "chaines": {c["nom"]: c["id"] for c in CHAINES if not c.get("api")}, "erreurs": erreurs, "attente": attente, "videos": videos}, f, ensure_ascii=False, indent=1)
        f.write("\n")
    with open(ARCHIVE, "w", encoding="utf-8") as f:
        json.dump({"maj": maj, "videos": garde}, f, ensure_ascii=False, separators=(",", ":"))
    return 0


if __name__ == "__main__":
    sys.exit(main("--diagnostic" in sys.argv[1:]))
