#!/usr/bin/env python3
"""NBA On Air : catalogue des épisodes de podcasts francophones, pour la rubrique À revoir.

Source : l'API de recherche iTunes d'Apple (publique, documentée, sans clé, environ 20 appels par minute ; ici un appel par podcast).
Elle donne des informations sur les épisodes, jamais l'audio. Rien n'est téléchargé, découpé ni réhébergé : l'écoute passe par
le lecteur officiel Apple Podcasts, chargé seulement quand le lecteur du site le demande. La description des producteurs sert à
reconnaître les sujets et n'est ni enregistrée ni affichée. Aucun appel à une IA.

Usage : python3 scripts/podcasts.py [--diagnostic]"""
import datetime as dt
import json
import os
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import videos  # noqa: E402  mêmes équipes, mêmes noms de joueurs que NBA Showtime

SORTIE = pathlib.Path("podcasts/catalogue.json")
ETAT = pathlib.Path("podcasts/indicateurs.json")
UA = "PickAndScroll/1.0 (+https://pickandscroll.fr)"
# liste fermée : chaque podcast a été ouvert dans le lecteur officiel le 31 décembre 2026
SOURCES = [
    {"cle": "nba-extra", "nom": "NBA Extra", "producteur": "beIN SPORTS France", "apple": 1682061684, "spotify": "3L2lbqktfbHmUPBIM61lsG"},
    {"cle": "basketsession", "nom": "CQFR · BasketSession", "producteur": "BasketSession", "apple": 1574177142},
    {"cle": "first-team", "nom": "First Team", "producteur": "First Team", "apple": 1686408209},
    {"cle": "basket-lab", "nom": "Le Basket Lab", "producteur": "Guillaume, Le Basket Lab", "apple": 1589618446},
    {"cle": "step-back", "nom": "Step Back", "producteur": "L'Équipe", "apple": 1361695935},
]
# essayés et écartés : leur lecteur officiel ne se charge pas (31 décembre 2026)
ECARTES = [{"nom": "Le Basket Lab - Extraits", "apple": 1707698980}, {"nom": "HYPE x Basket USA", "apple": 1490396382}]

JOURS, MAX_LONGS, DUREES = 45, 60, {"histoire": 400, "interview": 240, "scouting": 120}
HORS = re.compile(r"\blnb\b|basket français|équipes? de france|euro ?leagu?e|eurocup|betclic|\bpro b\b|\basvel\b|paris basket|\bmonaco\b|\bbarça\b|partizan|fenerbah|\bwnba\b|ligue f[ée]minine|\bbleues?\b|eurobasket|coupe du monde|foot(?:ball)?\b|ligue 1|\bnfl\b|\bnhl\b|\bmlb\b|rugby|cyclisme|formule 1|\bf1\b|tennis|\bufc\b|\bmma\b", re.I)
NBA = re.compile(r"\bnba\b|\bdraft\b|play-?offs?|all[- ]star|trade|free agen|\bmvp\b|conférence (?:est|ouest)|christmas", re.I)
# mots courants qui sont aussi des noms de famille : jamais admis seuls dans un titre
COURANTS = set("green white brown young black smart hart love rose day knight king kings holiday battle best block bridge bridges champion cook gray gay grant gordon hall harper hill house hunter jordan jones johnson james lee martin mitchell moore murray nance paul payton porter powell price reed reid robinson ross sharp smith strong thomas thompson turner vincent walker wallace ware warren washington watson west williams wilson wood wright miller moody banks carter clark claxton cole collins davis evans allen adams anderson bryant garland george duren dunn curry quinn suggs sims wells wolf ball bane bey bol buzz dick dort eason exum fears fox gill green horton huff konan long mann monk nix okoro ryan shannon traore white".split())
# villes employées pour l'équipe dans les titres français
VILLES = {"atlanta": "Atlanta Hawks", "boston": "Boston Celtics", "brooklyn": "Brooklyn Nets", "charlotte": "Charlotte Hornets", "chicago": "Chicago Bulls", "cleveland": "Cleveland Cavaliers",
          "dallas": "Dallas Mavericks", "denver": "Denver Nuggets", "detroit": "Detroit Pistons", "golden state": "Golden State Warriors", "dubs": "Golden State Warriors", "houston": "Houston Rockets",
          "indiana": "Indiana Pacers", "memphis": "Memphis Grizzlies", "miami": "Miami Heat", "milwaukee": "Milwaukee Bucks", "minnesota": "Minnesota Timberwolves", "new york": "New York Knicks",
          "okc": "Oklahoma City Thunder", "oklahoma": "Oklahoma City Thunder", "orlando": "Orlando Magic", "philadelphie": "Philadelphia 76ers", "philly": "Philadelphia 76ers", "phoenix": "Phoenix Suns",
          "portland": "Portland Trail Blazers", "sacramento": "Sacramento Kings", "san antonio": "San Antonio Spurs", "toronto": "Toronto Raptors", "utah": "Utah Jazz"}
# prénoms de légendes : « Dwight Howard » n'est pas Jett Howard
LEGENDES = set("dwight derrick john marc pau dirk tony tim michael magic larry shaquille allen kobe scottie dennis karl charles patrick david kemba khris roy jason paul carmelo tracy vince chris isiah".split())
LIAISONS = {"Les", "Le", "La", "Et", "Pour", "Trade", "Avec", "Sans", "Chez", "Quand", "Pourquoi", "Comment", "Que", "Qui"}
# le format de l'émission d'abord : un CQFR reste un débrief du jour, même s'il parle d'un transfert ou d'une légende
FORMAT = re.compile(r"cqfr|libre antenne|\bhebdo\b|\bgame \d|preview|avant[- ]match|debrief|débrief|\brécap\b|\brecap\b(?! draft)|\bnews de\b", re.I)
GENRES = [("histoire", r"\bhistoire\b|origines? de|parmi les légendes|souvenir|rétro|il y a \d+ ans|hoop culture|hors[- ]s[ée]rie|double team|\bdynastie"),
          ("interview", r"interview|l.entretien|se confie|rencontre avec"),
          ("scouting", r"\bdraft\b|prospect|scouting|\brookies?\b|pépite|\bespoirs?\b|\bprofil\b|sophomore"),
          ("mercato", r"\btrades?\b|\btrad(?:é|er)\b|échang|transfert|mercato|free agen|deadline|\bsigne à\b|prolong|rachat|buyout|rumeur|débarque|sur le départ|\bfoncer sur\b"),
          ("debat", r"\?|\bdébat|faut-il|doit-il|doivent|peuvent|qui sera|\btop \d|\bmeilleur|surcoté|sous-coté|\bclasse\b|classement|power ranking|tier list|mvp"),
          ("analyse", r"")]
# un tour d'horizon de la semaine effleure dix sujets : aucun n'en est le sujet principal
TOUR = re.compile(r"\bhebdo\b|libre antenne", re.I)
RESULTAT = re.compile(r"\b(bat|battent|battu|gagne|gagnent|s'impose|remporte|victoires?|défaites?|perd|perdent|écrase|assomme|terrasse|corrige|domine|qualifi|élimin|sacre|champion|série de|invaincu|chute|frappe|renvers|remontada|comeback|succès|revers|humili|claque|\d{2,3}[- ]\d{2,3}|\d+ points|triple[- ]double|record)\w*", re.I)
PUB = re.compile(r"(Learn more about your ad choices|Hébergé par|Hosted (?:on|by)|Visitez|Pour nous soutenir|Retrouvez[- ]nous|Suivez[- ]nous|Nos réseaux|Abonnez).*", re.I | re.S)


def lire(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        except (urllib.error.URLError, ValueError, TimeoutError) as e:
            print(f"  essai {i + 1} : {type(e).__name__} {getattr(e, 'code', '')}", file=sys.stderr)
            time.sleep(5 * (i + 1))
    return None


def familles(noms):
    F = {}
    for k, n in noms.items():
        F.setdefault(" ".join(k.split()[1:]), set()).add(n)
    return F


def equipes(t):
    p = videos.plat(t)
    return list(dict.fromkeys(videos.equipes(t) + [n for v, n in VILLES.items() if f" {v} " in p]))


def nommes(titre, noms, F, complet, prenoms):
    t = videos.plat(titre)
    L = [n for k, n in noms.items() if k in t]
    L += [noms[f" {c} "] for a, c in videos.VARIANTES.items() if f" {a} " in t and f" {c} " in noms]
    L += [n for s, n in videos.SURNOMS.items() if f" {s} " in t and n in noms.values()]
    poses = {k for n in L for k in videos.plat(n).split()}
    for f, C in F.items():
        if not f or f" {f} " not in t or set(f.split()) <= poses:
            continue
        m = re.search(r"(?:([^\W\d_][\w’'-]*)\s+)?(?<![\w’'-])" + r"[\s-]+".join(re.escape(x) for x in f.split()) + r"(?![\w’'-])", videos.unicodedata.normalize("NFD", titre).encode("ascii", "ignore").decode(), re.I)
        if not m or not m.group(0).split()[-1][0].isupper():  # un nom propre porte une majuscule
            continue
        sur = C & complet
        if len(sur) == 1:
            L += sur
        elif len(C) == 1 and len(f) > 3 and f not in COURANTS:
            avant, nu = (m.group(1) or "").lower(), m.group(1) or ""
            if titre != titre.upper() and not (len(nu) > 2 and nu.isupper()) and nu[:1].isupper() and nu not in LIAISONS and avant not in prenoms:
                continue  # « Monta Ellis », « Angel Reese » : une autre personne du même nom
            if avant in LEGENDES or avant in prenoms and avant != videos.plat(next(iter(C))).split()[0]:
                continue  # un autre prénom : c'est quelqu'un d'autre
            L += C
    return list(dict.fromkeys(L))


def joueurs(titre, desc, noms, F):
    """(sujets, secondaires, mentions). Sujet = nommé dans le titre. Un nom de famille seul n'est admis que s'il porte une majuscule et
    qu'un seul joueur le porte ; un homonyme ou un mot courant doit être confirmé par le nom complet dans la description."""
    d = videos.plat(desc)
    complet = {n for k, n in noms.items() if k in d} | {noms[f" {c} "] for a, c in videos.VARIANTES.items() if f" {a} " in d and f" {c} " in noms}
    prenoms = {k.split()[0] for k in noms}
    L = nommes(titre, noms, F, complet, prenoms)
    invite = re.match(r"(?:interview\s*[-:|]\s*)?([^,:|]{4,40}?)\s*[,:|]\s*(?:l.entretien|interview)|interview\s*[-:|]\s*([^:|,]{4,40})", titre, re.I)
    ecartes = []
    liste = re.sub(r"\([^)]*,[^)]*\)", " ", titre)  # « (Celtics, Wembanyama, Tatum...) » : une énumération, pas des sujets
    if re.search(r"hoop culture", titre, re.I) and titre.count(",") >= 2:
        liste = ""
    if liste != titre:
        qui = nommes(liste, noms, F, complet, prenoms)
        ecartes, L = [n for n in L if n not in qui], qui
    if invite:  # dans un entretien, le sujet est l'invité ; ceux dont il parle sont secondaires
        qui = nommes(next(g for g in invite.groups() if g), noms, F, complet, prenoms)
        ecartes, L = ecartes + [n for n in L if n not in qui], qui
    debut = videos.plat(desc[:320])
    autres = sorted((n for n in complet if n not in L and n not in ecartes), key=lambda n: (d.find(videos.plat(n)) % 10**6, n))  # dans l'ordre où l'épisode les cite
    second = ecartes + [n for n in autres if videos.plat(re.sub(r"\b(Jr\.?|Sr\.?|II|III|IV)$", "", n)) in debut or d.count(videos.plat(n)) > 1]
    if len(L) > 3:  # une liste de noms n'est pas un épisode consacré à chacun
        second, L = L + second, []
    return L, second[:6], [n for n in autres if n not in second][:10]


def genre(titre):
    """(genre, thèmes) d'après le titre seul : la description parle souvent d'autre chose. Le genre fixe la durée de validité, les thèmes servent aux filtres."""
    themes = [g for g, motif in GENRES[:-1] if re.search(motif, titre, re.I)]
    if FORMAT.search(titre):
        return "debrief", themes
    return (themes[0] if themes else "analyse"), themes


def episode(x, s, noms, F):
    """Un épisode NBA daté et complet, ou (None, motif)."""
    titre = re.sub(r"\s+", " ", str(x.get("trackName") or "")).strip()
    desc = PUB.sub("", re.sub(r"<[^>]+>", " ", str(x.get("description") or "")))
    date, sec = str(x.get("releaseDate") or ""), int((x.get("trackTimeMillis") or 0) / 1000)
    if not titre or not re.match(r"\d{4}-\d\d-\d\dT", date) or not x.get("trackId"):
        return None, "incomplet"
    if sec < 60:
        return None, "durée inconnue ou bande-annonce"
    if str(x.get("collectionId")) != str(s["apple"]):
        return None, "autre podcast"
    E, (L, second, mention) = equipes(titre), joueurs(titre, desc, noms, F)
    if HORS.search(titre) and not E:
        return None, "hors NBA"
    if not (E or L or NBA.search(titre) or (equipes(desc) or second or NBA.search(desc)) and not re.search(r"hoop culture|faq|quiz", titre, re.I)):
        return None, "aucun sujet NBA reconnu"
    if TOUR.search(titre):
        second, L, E2, E = (L + second)[:6], [], E, []
    else:
        E2 = []
    ed = E2 + [q for q in equipes(desc[:320]) if q not in E + E2]
    g, themes = genre(titre)
    e = {"id": str(x["trackId"]), "p": s["cle"], "titre": titre, "publie": date, "duree": sec, "genre": g, "themes": themes,
         "joueurs": L, "second": second, "equipes": E if len(E) <= 3 else [], "equipes2": (ed if len(E) <= 3 else E)[:4]}
    # thèmes complémentaires : lus dans la présentation, seulement s'ils y reviennent au moins deux fois ; ils n'en font pas le genre
    plus = [k for k, motif in GENRES[:-1] if k not in themes and k not in ("debat", "histoire") and len(re.findall(motif, desc[:900], re.I)) >= 2]
    if plus:
        e["themes2"] = plus
    if mention:
        e["mentions"] = mention
    if g == "debrief" or RESULTAT.search(titre):
        e["resultat"] = True
    if x.get("contentAdvisoryRating") == "Explicit":
        e["explicite"] = True
    return e, ""


def cle(e):
    t = re.sub(r"\b(ep|e|épisode|#)\s*\d+\b|#\d+", " ", e["titre"], flags=re.I)
    return e["p"] + videos.plat(t)


def garder(L, maintenant):
    """45 jours d'actualité ; histoire et scouting plus longtemps, en nombre limité. Un même épisode publié deux fois ne reste qu'une fois."""
    age = lambda e: (maintenant - dt.datetime.fromisoformat(e["publie"].replace("Z", "+00:00"))).days  # noqa: E731
    vus, out, longs = set(), [], 0
    for e in sorted(L, key=lambda e: e["publie"], reverse=True):
        a, k = age(e), cle(e)
        if k in vus or a < 0:
            continue
        if a > JOURS:
            if a > DUREES.get(e["genre"], 0) or longs >= MAX_LONGS or not (e["joueurs"] or e["equipes"] or e["genre"] == "histoire"):
                continue
            longs += 1
        vus.add(k)
        out.append(e)
    return out


def main(diagnostic=False, appel=lire, maintenant=None):
    maintenant = maintenant or dt.datetime.now(dt.timezone.utc)
    ancien = videos.lire_json(str(SORTIE), {})
    noms = videos.catalogue_joueurs()
    F, tous, etats, refus = familles(noms), [], {}, {}
    images = {s["cle"]: s.get("image", "") for s in ancien.get("podcasts", [])}
    for i, s in enumerate(SOURCES):
        if i and appel is lire:
            time.sleep(4)
        rep = appel(f"https://itunes.apple.com/lookup?id={s['apple']}&country=FR&media=podcast&entity=podcastEpisode&limit=200")
        res = [x for x in (rep or {}).get("results", []) if isinstance(x, dict)]
        eps = [x for x in res if x.get("wrapperType") == "podcastEpisode" or x.get("kind") == "podcast-episode"]
        if not eps:  # panne d'un podcast : ses épisodes connus restent, les autres continuent
            reste = [e for e in ancien.get("episodes", []) if e["p"] == s["cle"]]
            tous += reste
            avant = (videos.lire_json(str(ETAT), {}).get("sources") or {}).get(s["cle"], {})
            etats[s["cle"]] = {"etat": "indisponible", "gardes": len(reste), "depuis": avant.get("depuis") or maintenant.isoformat(timespec="minutes"), "dernier": avant.get("dernier", "")}
            print(f"{s['nom']} : aucune réponse exploitable, {len(reste)} épisodes conservés")
            continue
        tete = next((x for x in res if x not in eps), eps[0])
        images[s["cle"]] = re.sub(r"/\d+x\d+(bb)?\.", "/200x200bb.", tete.get("artworkUrl600") or tete.get("artworkUrl160") or tete.get("artworkUrl100") or "") or images.get(s["cle"], "")
        L = []
        for x in eps:
            e, motif = episode(x, s, noms, F)
            if e:
                L.append(e)
            else:
                refus[motif] = refus.get(motif, 0) + 1
            if diagnostic:
                print(f"  {str(x.get('releaseDate'))[:10]} {('OK ' + e['genre']) if e else 'NON ' + motif} | {x.get('trackName')} | {e and (e['joueurs'], e['second'], e['equipes'])}")
        tous += L
        etats[s["cle"]] = {"etat": "ok", "lus": len(eps), "nba": len(L), "dernier": max((x.get("releaseDate") or "" for x in eps), default="")}
        print(f"{s['nom']} : {len(eps)} épisodes lus, {len(L)} NBA, dernier le {etats[s['cle']]['dernier'][:10]}")
    E = garder(tous, maintenant)
    print(f"gardés : {len(E)} ; refus : {refus}")
    if diagnostic:
        return E
    if not E:
        print("catalogue vide : le précédent reste en place", file=sys.stderr)
        return E
    pod = [{k: s[k] for k in ("cle", "nom", "producteur", "apple", "spotify") if k in s} | {"image": images.get(s["cle"], "")} for s in SOURCES]
    maj = maintenant.isoformat(timespec="minutes")
    neuf = {"podcasts": pod, "episodes": E}
    SORTIE.parent.mkdir(exist_ok=True)
    if any(neuf[k] != ancien.get(k) for k in neuf) or maintenant - dt.datetime.fromisoformat(ancien.get("maj", "2026-01-01T00:00+00:00")) > dt.timedelta(hours=20):
        ecrire(SORTIE, {"maj": maj, "source": "API de recherche iTunes (Apple)", **neuf})
        ecrire(ETAT, {"maj": maj, "sources": etats, "refus": refus, "episodes": len(E),
                      "joueurs": len({j for e in E for j in e["joueurs"]}), "equipes": len({q for e in E for q in e["equipes"]})})
    return E


def ecrire(p, o):
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(p)


if __name__ == "__main__":
    main("--diagnostic" in sys.argv)
