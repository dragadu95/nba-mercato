#!/usr/bin/env python3
"""Vidéos NBA Mercato (proposition P3, validée par l'éditeur le 7 décembre 2026).

Lit les flux RSS publics et officiels de YouTube des deux chaînes autorisées par la charte
(« Prime Video Sport France » et « NBA Extra - beIN SPORTS France ») et écrit videos/recentes.json :
les vidéos publiées ces 10 derniers jours, avec l'identifiant, le titre, la chaîne (nom lu dans le flux)
et la date de publication. Aucune IA, aucun identifiant deviné : tout vient du flux de la chaîne.
Le rédacteur y choisit les résumés des matchs de la veille ; le juriste garde son contrôle oEmbed.
Tourne dans GitHub Actions (.github/workflows/videos.yml).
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
ARCHIVE = "videos/archive.json"  # vidéos gardées 4 jours : le site n'affiche que les 3 derniers jours de matchs
JOURS_ARCHIVE = 4
UA = "Mozilla/5.0 (compatible; NBA-Mercato-videos/1.0; +https://github.com/dragadu95/nba-mercato)"
JOURS = 10
# Chaque chaîne : nom exact attendu, et comment retrouver son identifiant (UC…) :
# une page de la chaîne, ou une vidéo dont la chaîne a déjà été vérifiée (oEmbed -> page de la chaîne).
CHAINES = [
    {"nom": "Prime Video Sport France", "video": "y_KCvIepzvw"},
    {"nom": "NBA Extra - beIN SPORTS France", "page": "https://www.youtube.com/@nbaextra-beinsports"},
]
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


def id_chaine(c, connu):
    if connu.get(c["nom"]):
        return connu[c["nom"]]
    page = c.get("page")
    if not page and c.get("video"):
        o = get("https://www.youtube.com/oembed?format=json&url=" +
                urllib.parse.quote("https://www.youtube.com/watch?v=" + c["video"], safe=""))
        if not o:
            return None
        o = json.loads(o)
        if o.get("author_name") != c["nom"]:
            print(f"  chaîne inattendue pour {c['video']} : {o.get('author_name')!r}", file=sys.stderr)
            return None
        page = o.get("author_url")
        m = re.search(r"/channel/(UC[\w-]{22})", page or "")
        if m:
            return m.group(1)
    h = get(page) if page else None
    if not h:
        return None
    for motif in (r'<link rel="canonical" href="https://www\.youtube\.com/channel/(UC[\w-]{22})"',
                  r'feeds/videos\.xml\?channel_id=(UC[\w-]{22})', r'"externalId":"(UC[\w-]{22})"',
                  r'"channelId":"(UC[\w-]{22})"'):
        m = re.search(motif, h)
        if m:
            return m.group(1)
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


def verifier_api(videos, cle):
    """Contrôle complet (facultatif) par l'API YouTube Data, gratuite dans son quota : intégration autorisée,
    lecture permise en France, durée réelle. Sans clé YOUTUBE_API_KEY, rien n'est deviné : on garde l'oEmbed."""
    if not cle:
        return 0
    ids, fait = list(videos), 0
    for i in range(0, len(ids), 50):
        lot = ids[i:i + 50]
        rep = get("https://www.googleapis.com/youtube/v3/videos?part=status,contentDetails&id=" + ",".join(lot)
                  + "&key=" + urllib.parse.quote(cle), essais=1)
        if not rep:
            continue
        trouvees = {x["id"]: x for x in json.loads(rep).get("items", [])}
        for vid in lot:
            v, x = videos[vid], trouvees.get(vid)
            v["verifie"] = "api"
            if x is None:  # supprimée ou privée
                v["lecture"] = False
                continue
            details = x.get("contentDetails", {})
            zone = details.get("regionRestriction", {})
            en_france = "FR" not in zone.get("blocked", []) and ("allowed" not in zone or "FR" in zone["allowed"])
            v["lecture"] = bool(x.get("status", {}).get("embeddable")) and en_france
            m = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", details.get("duration", ""))
            if m:
                h, mn, sec = (int(g or 0) for g in m.groups())
                v["duree"] = h * 3600 + mn * 60 + sec
            fait += 1
    return fait


def archiver(videos, controle=lisible):
    """Garde les vidéos des 4 derniers jours (le site montre les 3 derniers jours de matchs)."""
    try:
        anc = json.load(open(ARCHIVE, encoding="utf-8")).get("videos", [])
    except Exception:  # noqa: BLE001
        anc = []
    par_id = {v["youtubeId"]: v for v in anc if isinstance(v, dict) and v.get("youtubeId")}
    for v in videos:
        e = par_id.get(v["youtubeId"], {})
        par_id[v["youtubeId"]] = {**{k: v[k] for k in ("youtubeId", "titre", "chaine", "publie", "equipes")}, **{k: e[k] for k in ("lecture", "verifie", "duree") if k in e}}
    for v in par_id.values():  # une vidéo jamais contrôlée, ou en attente de réponse, est contrôlée maintenant
        if v.get("lecture") is None and (v.get("publie") or "")[:10] >= (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=JOURS_ARCHIVE)).strftime("%Y-%m-%d"):
            r = controle(v)
            if r is not None:
                v["lecture"] = r
    print("contrôle API :", verifier_api(par_id, os.environ.get("YOUTUBE_API_KEY", "")), "vidéos")
    limite = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=JOURS_ARCHIVE)).strftime("%Y-%m-%d")
    L = sorted((v for v in par_id.values() if (v.get("publie") or "")[:10] >= limite), key=lambda v: v["publie"], reverse=True)
    with open(ARCHIVE, "w", encoding="utf-8") as f:
        json.dump({"maj": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "videos": L}, f, ensure_ascii=False, separators=(",", ":"))
    return len(L)


def main():
    ancien = {}
    if os.path.exists(OUT):
        try:
            ancien = json.load(open(OUT, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            ancien = {}
    connu = ancien.get("chaines", {})
    limite = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=JOURS)
    videos, chaines, erreurs = [], {}, []
    for c in CHAINES:
        cid = id_chaine(c, connu)
        if not cid:
            erreurs.append(f"identifiant introuvable pour {c['nom']}")
            continue
        flux = get(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}")
        if not flux:
            erreurs.append(f"flux illisible pour {c['nom']}")
            continue
        racine = ET.fromstring(flux)
        auteur = (racine.findtext("a:author/a:name", default="", namespaces=NS) or "").strip()
        if auteur != c["nom"]:
            erreurs.append(f"nom de chaîne inattendu : {auteur!r} au lieu de {c['nom']!r}")
            continue
        chaines[c["nom"]] = cid
        for e in racine.findall("a:entry", NS):
            vid = e.findtext("yt:videoId", default="", namespaces=NS)
            titre = (e.findtext("a:title", default="", namespaces=NS) or "").strip()
            pub = e.findtext("a:published", default="", namespaces=NS)
            try:
                quand = dt.datetime.fromisoformat(pub.replace("Z", "+00:00"))
            except ValueError:
                continue
            if not re.fullmatch(r"[\w-]{11}", vid or "") or quand < limite:
                continue
            videos.append({"youtubeId": vid, "titre": titre, "chaine": auteur, "publie": pub,
                           "equipes": equipes(titre), "url": f"https://www.youtube.com/watch?v={vid}"})
    for nom, cid in connu.items():
        chaines.setdefault(nom, cid)
    # flux en panne : on garde les dernières vidéos valides de cette chaîne au lieu de les faire disparaître
    lues = {v["chaine"] for v in videos}
    for v in ancien.get("videos", []):
        if v.get("chaine") not in lues and any(v.get("chaine", "") in e for e in erreurs):
            videos.append(v)
    if not videos and not chaines:
        print("Aucune chaîne lisible : fichier inchangé.", file=sys.stderr)
        print("\n".join(erreurs), file=sys.stderr)
        return 1
    videos.sort(key=lambda v: v["publie"], reverse=True)
    sortie = {
        "maj": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "source": "Flux RSS officiels YouTube des chaînes Prime Video Sport France et NBA Extra - beIN SPORTS France",
        "chaines": chaines,
        "erreurs": erreurs,
        "videos": videos,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(sortie, f, ensure_ascii=False, indent=1)
        f.write("\n")
    if videos:
        print("archive :", archiver(videos), "vidéos")
    print(f"{len(videos)} vidéos, chaînes : {chaines}, erreurs : {erreurs}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
