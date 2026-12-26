#!/usr/bin/env python3
"""Palmarès NBA des joueurs de Découvrir, lu dans l'encadré « highlights » de Wikipédia en anglais (CC BY-SA 4.0).
Seuls les titres NBA reconnus ci-dessous sont gardés : les distinctions universitaires ou d'autres ligues sont ignorées.
Usage : python3 palmares_wiki.py <daily/joueurs.json> <sortie.json> · python3 palmares_wiki.py --test"""
import json, re, sys, time, urllib.parse, urllib.request

RANG = {"first": "1re", "second": "2e", "third": "3e"}
TITRES = [  # (motif complet du titre anglais, libellé), dans l'ordre d'affichage
    (r"NBA champion", "Champion NBA"),
    (r"NBA Most Valuable Player", "MVP de la saison"),
    (r"NBA Finals (MVP|Most Valuable Player)", "MVP des finales"),
    (r"NBA (Eastern|Western) Conference Finals (MVP|Most Valuable Player)", "MVP de la finale de conférence"),
    (r"NBA Defensive Player of the Year", "Défenseur de l'année"),
    (r"NBA All-Star", "All-Star"),
    (r"NBA All-Star Game (MVP|Most Valuable Player|Kobe Bryant MVP)", "MVP du All-Star Game"),
    (r"All-NBA (First|Second|Third) Team", "All-NBA {} équipe"),
    (r"NBA All-Defensive (First|Second) Team", "All-Defensive {} équipe"),
    (r"NBA Rookie of the Year", "Rookie de l'année"),
    (r"NBA All-Rookie (First|Second) Team", "All-Rookie {} équipe"),
    (r"NBA Most Improved Player", "Meilleure progression"),
    (r"NBA Sixth Man of the Year", "Meilleur sixième homme"),
    (r"NBA Clutch Player of the Year", "Joueur le plus décisif (Clutch Player)"),
    (r"NBA scoring champion", "Meilleur marqueur"),
    (r"NBA assists leader", "Meilleur passeur"),
    (r"NBA rebounding leader", "Meilleur rebondeur"),
    (r"NBA blocks leader", "Meilleur contreur"),
    (r"NBA steals leader", "Meilleur intercepteur"),
    (r"NBA Cup champion", "Vainqueur de la NBA Cup"),
    (r"NBA Cup (MVP|Most Valuable Player)", "MVP de la NBA Cup"),
    (r"NBA (Slam )?Dunk Contest champion", "Concours de dunks"),
    (r"NBA Three-Point (Contest|Shootout) champion", "Concours à 3 points"),
]

def saison(m):
    a, mode = int(m.group(1)), (m.group(2) or "").lower()
    if mode == "full":
        return f"{a}–{a + 1}"
    return str(a + 1) if mode == "end" else str(a) if mode == "start" else f"{a}–{str(a + 1)[2:]}"

def texte(s):
    s = re.sub(r"<!--.*?-->|<ref[^>]*/>|<ref.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"\{\{\s*nba ?y\s*\|\s*(\d{4})\s*(?:\|\s*(\w+))?[^}]*\}\}", saison, s, flags=re.I)
    s = re.sub(r"\{\{\s*nbafy\s*\|\s*(\d{4})[^}]*\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\{\{\s*(?:nasg|nbaasg|asg|nba all-star game)[^|}]*\|\s*(\d{4})[^}]*\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\{\{\s*(?:nowrap|nobr)\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    return s.replace("'''", "").replace("''", "").replace("&nbsp;", " ").replace("&ndash;", "–")

def palmares(wikitexte):
    m = re.search(r"\|\s*highlights\s*=(.*?)(?=\n\s*\|\s*[A-Za-z_0-9]+\s*=|\n\}\}\s*\n)", wikitexte, re.S)
    if not m:
        return []
    trouve = {}
    for ligne in texte(m.group(1)).split("\n"):
        x = re.match(r"\s*\*+\s*(?:(\d+)\s*[×x]\s*)?(.+?)\s*(?:\(([^()]*)\))?\s*$", ligne)
        if not x:
            continue
        n, titre, annees = x.groups()
        for rang, (motif, fr) in enumerate(TITRES):
            g = re.fullmatch(motif, titre.strip(), re.I)
            if g:
                if "{}" in fr:
                    fr = fr.format(RANG[g.group(1).lower()])
                annees = re.sub(r"\s+", " ", annees or "").strip(" ,")
                trouve[(rang, fr)] = {"titre": fr, "n": int(n or 1), "annees": annees if re.search(r"\d{4}", annees) else ""}
    return [v for _, v in sorted(trouve.items())]

def champ(w, nom):
    """valeur d'un champ de l'encadré, jusqu'au champ suivant (les liens contiennent des « | »)"""
    m = re.search(r"\|[ \t]*" + nom + r"[ \t]*=[ \t]*(.*?)(?=\s*\n\s*\|\s*[A-Za-z_0-9]+\s*=|\|[ \t]*(?:years\d+|team\d+|highlights|stats_league|draft\w*)[ \t]*=|\s*\n\}\})", w, re.S)
    return m.group(1) if m else ""

def periode(s):
    s = re.sub(r"(\d{2})(\d{2})\s*[–-]\s*(\d{2})(?!\d)", lambda m: f"{m[1]}{m[2]}–{int(m[1] + m[2]) + 1}", s)  # « 2020–21 »
    a = re.findall(r"\d{4}", s)
    if not a:
        return None, None
    ouvert = re.search(r"present", s, re.I)
    return int(a[0]), None if ouvert else int(a[-1])

def parcours(w):
    """université(s) puis clubs professionnels, dans l'ordre de l'encadré ; les prêts (« → ») sont ignorés"""
    out = []
    for m in re.finditer(r"(?:\A|\n)\s*(?:[*] *)?(.+?)\s*\((\d{4}[^()]*)\)", texte(champ(w, "college"))):
        de, a = periode(m.group(2))
        out.append({"club": m.group(1).strip(" *") + " (université)", "de": de, "a": a})
    for i in range(1, 40):
        brut = champ(w, f"team{i}")
        if not brut:  # la numérotation de l'encadré a des trous
            continue
        club = " ".join(texte(brut).split())
        if not club or club.startswith("→"):  # club écrit avec un modèle (souvent une ligue mineure) ou prêt
            continue
        de, a = periode(texte(champ(w, f"years{i}")))
        out.append({"club": club, "de": de, "a": a, "pro": True})
    return out

def lire(base, p):
    req = urllib.request.Request(base, data=urllib.parse.urlencode({**p, "format": "json"}).encode(),
                                 headers={"User-Agent": "PickAndScroll/1.0 (https://pickandscroll.fr)"})
    for essai in range(5):
        time.sleep(2)
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)
        except Exception as e:
            print("PALMARES échec", type(e).__name__, getattr(e, "code", ""), flush=True)
            time.sleep(20 * (essai + 1))
    sys.exit("PALMARES service indisponible")

def test():
    w = """{{Infobox
| highlights =
* 2× [[NBA Finals|NBA champion]] ({{nbafy|2018}}, {{nbay|2020|end}})
* {{nowrap|3× [[NBA All-Star]] ({{nasg|2019}}–{{nasg|2021}})}}
* [[All-NBA Team|All-NBA Second Team]] ({{nbay|2019|end}})
* Consensus first-team All-American (2014)
* NBA G League MVP (2017)
| stats_league = NBA
}}
"""
    r = palmares(w)
    assert [(x["titre"], x["n"], x["annees"]) for x in r] == [("Champion NBA", 2, "2018, 2021"), ("All-Star", 3, "2019–2021"), ("All-NBA 2e équipe", 1, "2020")], r
    v = """{{Infobox
| college = [[UNLV Runnin' Rebels basketball|UNLV]] (2015–2016)
| draft_year = 2016
| years1 = {{nbay|2016|start}}–2018
| team1 = [[Phoenix Suns]]
| years2 = 2017
| team2 = →{{nbagl|Northern Arizona Suns}}
| years4 = {{nbay|2020|full=y}}
| team4 = [[Portland Trail Blazers]]
| years5 = 2024–present | team5 = [[Los Angeles Clippers]]
| highlights =
}}
"""
    assert [(x["club"], x["de"], x["a"]) for x in parcours(v)] == [("UNLV (université)", 2015, 2016), ("Phoenix Suns", 2016, 2018), ("Portland Trail Blazers", 2020, 2021), ("Los Angeles Clippers", 2024, None)], parcours(v)
    print("test ok")

def main():
    ids = [p["id"] for p in json.load(open(sys.argv[1], encoding="utf-8"))["joueurs"]]
    titres = {}
    for i in range(0, len(ids), 50):
        d = lire("https://www.wikidata.org/w/api.php", {"action": "wbgetentities", "ids": "|".join(ids[i:i + 50]), "props": "sitelinks", "sitefilter": "enwiki"})
        for q, e in d.get("entities", {}).items():
            t = (e.get("sitelinks") or {}).get("enwiki", {}).get("title")
            if t:
                titres[t] = q
    out, L = {}, list(titres)
    for i in range(0, len(L), 20):
        d = lire("https://en.wikipedia.org/w/api.php", {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "titles": "|".join(L[i:i + 20])})
        for pg in d["query"]["pages"].values():
            if pg.get("title") in titres and pg.get("revisions"):
                out[titres[pg["title"]]] = {"titre": pg["title"], "liste": palmares(pg["revisions"][0]["slots"]["main"]["*"]),
                                          "parcours": parcours(pg["revisions"][0]["slots"]["main"]["*"])}
    avec = sum(1 for x in out.values() if x["liste"])
    print("PARCOURS avec clubs", sum(1 for x in out.values() if any(c.get("pro") for c in x["parcours"])))
    print("PALMARES pages", len(out), "avec au moins un titre NBA", avec, "sur", len(ids))
    if len(out) < len(ids) * .8 or avec < 60:
        sys.exit("PALMARES résultat douteux, rien n'est écrit")
    json.dump({"source": "Wikipédia en anglais, CC BY-SA 4.0", "joueurs": out}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

test() if sys.argv[1:] == ["--test"] else main()
