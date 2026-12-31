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

JOURS, JOURS_LONGS, MAX_LONGS = 45, 400, 60
HORS = re.compile(r"euro ?leagu?e|eurocup|betclic|\bpro b\b|\basvel\b|paris basket|\bmonaco\b|\bbarça\b|partizan|fenerbah|\bwnba\b|ligue f[ée]minine|\bbleues?\b|eurobasket|coupe du monde|foot(?:ball)?\b|ligue 1|\bnfl\b|\bnhl\b|\bmlb\b|rugby|cyclisme|formule 1|\bf1\b|tennis|\bufc\b|\bmma\b", re.I)
NBA = re.compile(r"\bnba\b|\bdraft\b|play-?offs?|all[- ]star|trade|free agen|\bmvp\b|conférence (?:est|ouest)|christmas", re.I)
# mots courants qui sont aussi des noms de famille : jamais admis seuls dans un titre
COURANTS = set("green white brown young black smart hart love rose day knight king kings holiday battle best block bridge bridges champion cook gray gay grant gordon hall harper hill house hunter jordan jones johnson james lee martin mitchell moore murray nance paul payton porter powell price reed reid robinson ross sharp smith strong thomas thompson turner vincent walker wallace ware warren washington watson west williams wilson wood wright miller moody banks carter clark claxton cole collins davis evans allen adams anderson bryant garland george duren dunn curry quinn suggs sims wells wolf ball bane bey bol buzz dick dort eason exum fears fox gill green horton huff konan long mann monk nix okoro ryan shannon traore white".split())
# premier motif reconnu dans le titre ; la description ne sert qu'à défaut de titre parlant
GENRES = [("histoire", r"histoire|légende|origines? de|souvenir|rétro|il y a \d+ ans|hoop culture|anecdote|hors[- ]s[ée]rie|all[- ]time|de l'histoire|dynastie"),
          ("scouting", r"\bdraft\b|prospect|scouting|\brookies?\b|pépite|espoirs?|\bprofil\b|sophomore|progression"),
          ("interview", r"interview|entretien|\binvité|se confie|raconte|rencontre avec|\bavec .{3,30} \(.*coach|en tête[- ]à[- ]tête"),
          ("mercato", r"\btrades?\b|échang|transfert|mercato|free agen|deadline|\bsign(?:e|é|ature)\b|prolong|rachat|buyout|\bviré|coupé par|rumeur|\bpiste|débarque|\bforcer? son départ|\brecru"),
          ("debrief", r"\bcqfr\b|debrief|débrief|\brécap|\bnuit\b|preview|avant[- ]match|\bgame \d|\bla semaine\b|\bhebdo\b|\blive\b|\bnews\b"),
          ("debat", r"\?|\bdébat|faut-il|doit-il|doivent|peuvent|qui est|qui sera|\btop \d|meilleur|surcoté|sous-coté|classement|power ranking|\bvs\.?\b"),
          ("analyse", r"analys|décrypt|bilan|tactique|pourquoi|comment|défense|attaque|stat")]
RESULTAT = re.compile(r"\b(bat|battent|battu|gagne|gagnent|s'impose|remporte|victoires?|défaites?|perd|perdent|écrase|assomme|corrige|domine|qualifi|élimin|sacre|champion|série de|invaincu|chute|frappe|renvers|remontada|comeback|succès|revers|humili|claque|\d{2,3}[- ]\d{2,3}|\d+ points|triple[- ]double|record)\w*", re.I)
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


def joueurs(titre, desc, noms, F):
    """(sujets, secondaires, mentions). Sujet = nommé dans le titre. Un nom de famille seul n'est admis que s'il est écrit avec une
    majuscule et qu'un seul joueur le porte ; un homonyme ou un mot courant doit être confirmé par le nom complet dans la description."""
    t, d = videos.plat(titre), videos.plat(desc)
    complet = {n for k, n in noms.items() if k in d} | {noms[f" {c} "] for a, c in videos.VARIANTES.items() if f" {a} " in d and f" {c} " in noms}
    L = [n for k, n in noms.items() if k in t]
    L += [noms[f" {c} "] for a, c in videos.VARIANTES.items() if f" {a} " in t and f" {c} " in noms]
    L += [n for s, n in videos.SURNOMS.items() if f" {s} " in t and n in noms.values()]
    majuscules = {videos.plat(m).strip() for m in re.findall(r"\b[A-ZÀ-Ž][\w’'-]+(?: [A-ZÀ-Ž][\w’'-]+)?", titre)}
    prenoms_poses = {k for n in L for k in videos.plat(n).split()}
    for f, C in F.items():
        if not f or f" {f} " not in t or f not in majuscules and not any(f in m.split() for m in majuscules) or set(f.split()) <= prenoms_poses:
            continue
        sur = C & complet
        if len(sur) == 1:
            L += sur
        elif len(C) == 1 and len(f) > 3 and f not in COURANTS:
            L += C
    L = list(dict.fromkeys(L))
    debut = videos.plat(desc[:320])
    autres = [n for n in complet if n not in L]
    second = [n for n in autres if videos.plat(re.sub(r"\b(Jr\.?|Sr\.?|II|III|IV)$", "", n)) in debut or d.count(videos.plat(n)) > 1]
    if len(L) > 3:  # une liste de noms n'est pas un épisode consacré à chacun
        second, L = L + second, []
    return L, second[:6], [n for n in autres if n not in second][:10]


def genre(titre, desc):
    for texte in (titre, desc[:300]):
        for g, motif in GENRES:
            if g == "debat" and texte is not titre:
                continue
            if re.search(motif, texte, re.I):
                return g
    return "analyse"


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
    E, (L, second, mention) = videos.equipes(titre), joueurs(titre, desc, noms, F)
    if HORS.search(titre) and not E:
        return None, "hors NBA"
    if not (E or L or NBA.search(titre) or videos.equipes(desc) or second or NBA.search(desc)):
        return None, "aucun sujet NBA reconnu"
    ed = [q for q in videos.equipes(desc[:320]) if q not in E]
    g = genre(titre, desc)
    e = {"id": str(x["trackId"]), "p": s["cle"], "titre": titre, "publie": date, "duree": sec, "genre": g,
         "joueurs": L, "second": second, "equipes": E if len(E) <= 3 else [], "equipes2": (ed if len(E) <= 3 else E)[:4]}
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
            if e["genre"] not in ("histoire", "scouting", "interview") or a > JOURS_LONGS or longs >= MAX_LONGS or not (e["joueurs"] or e["equipes"] or e["genre"] == "histoire"):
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
        images[s["cle"]] = tete.get("artworkUrl160") or tete.get("artworkUrl600") or tete.get("artworkUrl100") or images.get(s["cle"], "")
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
