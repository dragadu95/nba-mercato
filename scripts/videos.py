#!/usr/bin/env python3
"""Vidéos de Pick & Scroll : résumés de matchs des chaînes YouTube officielles, sans IA.

Liste FERMÉE de chaînes (CHAINES) : nom exact et identifiant UC… vérifiés à la main. Le catalogue vient des flux RSS
publics de ces chaînes, jamais d'une recherche. L'API YouTube Data v3 ne sert qu'à contrôler chaque vidéo déjà trouvée
(chaîne, publique, intégrable, lisible en France, durée) : elle n'apporte ni titre ni classement.
- diffuseurs français historiques : oEmbed obligatoire, API en plus quand la clé YOUTUBE_API_KEY existe ;
- chaînes ajoutées le 30 décembre 2026 (« api ») : oEmbed ET API obligatoires, et la vidéo doit être le résumé d'un match
  précis du calendrier. Sans clé, elles ne sont pas lues. Au moindre doute, la vidéo est exclue.
Écrit videos/recentes.json (diffuseurs français, pour le rédacteur) et videos/archive.json (affiché par le site, 8 jours).
Tourne dans GitHub Actions (.github/workflows/videos.yml). « --diagnostic » montre les choix sans rien écrire.
"""
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

OUT = "videos/recentes.json"
ARCHIVE = "videos/archive.json"  # vidéos gardées 8 jours : My Catch Up remonte jusqu'à une semaine
CALENDRIER = "stats/calendrier.json"
JOURS_ARCHIVE = 8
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


def trier(candidates, anciennes, jours, cle="", oembed=None, api=None, maintenant=None):
    """Le cœur : ce qui est affichable, et pourquoi le reste ne l'est pas. Aucune vidéo n'entre sans contrôle réussi."""
    oembed, now = oembed or lisible, maintenant or dt.datetime.now(dt.timezone.utc)
    limite, refus = (now - dt.timedelta(days=JOURS_ARCHIVE)).strftime("%Y-%m-%d"), []
    P = {v["youtubeId"]: dict(v) for v in anciennes if isinstance(v, dict) and v.get("youtubeId")}
    for v in candidates:
        garde = {k: P.get(v["youtubeId"], {})[k] for k in ("lecture", "verifie", "duree", "controle", "match") if k in P.get(v["youtubeId"], {})}
        P[v["youtubeId"]] = {**{k: v[k] for k in ("youtubeId", "titre", "chaine", "publie", "equipes")}, **garde}
    L = []
    for v in P.values():
        c = PAR_NOM.get(v.get("chaine"))
        if not c or (v.get("publie") or "")[:10] < limite:
            continue
        m = match_de(v, jours)
        if m:
            v["match"] = m
        elif jours:
            v.pop("match", None)
        if c.get("api") and not v.get("match"):
            refus.append((v, "pas le résumé d'un match identifié"))
            continue
        L.append(v)
    R, out = controle_api(L, cle, api), []
    for v in L:
        strict, a = PAR_NOM[v["chaine"]].get("api"), R.get(v["youtubeId"])
        if a and not a[0]:
            refus.append((v, a[2]))
            continue
        if v.get("lecture") is not True or heures(v.get("controle"), now) >= RECONTROLE_H:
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
    for v, motif in refus:
        print(f"  exclue [{v['chaine']}] {v['titre'][:90]!r} : {motif}")
    if diagnostic:
        print("\nDIAGNOSTIC, rien n'est écrit. Résumés reconnus :")
        for v in videos + nouvelles:
            m = match_de(v, jours)
            if m:
                print(f"  {m} <- [{v['chaine']}] {v['titre'][:90]!r} · oEmbed {lisible(v)}")
    par = {n: sum(v["chaine"] == n for v in garde) for n in PAR_NOM}
    print(f"clé API : {'oui' if cle else 'non'} ; lues : {lues} ; en attente de la clé : {attente} ; erreurs : {erreurs}")
    print(f"archive : {len(garde)} vidéos {par}, dont {sum('match' in v for v in garde)} résumés de match")
    if diagnostic:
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
