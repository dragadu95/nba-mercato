#!/usr/bin/env python3
"""Pages statiques pour Google et les partages : une page lisible par article, joueur et équipe, avec balises
(titre, description, Open Graph, adresse canonique, données structurées), plus sitemap.xml et robots.txt.
Anti-spoil : les articles qui donnent un résultat ont une adresse neutre (a/<code>/) et sont masqués à l'ouverture quand la Safe Zone est active.
Photos : seulement les portraits sous licence libre de photos/, toujours avec leur crédit.
Usage : python3 scripts/pages.py   (lit data.json et stats/*.json ; écrit a/, article/, radar/, joueur/, equipe/, sitemap.xml, robots.txt)"""
import json, pathlib, html, re, sys, unicodedata, shutil, os, datetime as dt

R = pathlib.Path(__file__).resolve().parent.parent
BASE = os.environ.get("NBA_BASE", "https://pickandscroll.fr/").rstrip("/") + "/"
J = lambda p: json.load(open(R / p, encoding="utf-8"))
D, FE, CL, EFF = J("data.json"), J("stats/feuilles.json"), J("stats/classement.json"), J("stats/effectifs.json")
esc = lambda t: html.escape(str(t if t is not None else ""), quote=True)
def slug(t):
    t = unicodedata.normalize("NFD", str(t)); t = "".join(c for c in t if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")
ok_url = lambda u: isinstance(u, str) and re.match(r"^https?://", u) and len(u.split("/")) > 3 and len(u.split("/", 3)[3]) > 12
try: QZ = J("quarantaine.json")["articles"]
except Exception: QZ = {}
A = sorted([a for a in D["articles"] if a.get("id") not in QZ], key=lambda a: (a["date"], a.get("ajouteLe") or ""), reverse=True)
CSS = ("body{margin:0;font:17px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;background:#0e0f12;color:#ececf1}"
       "main{max-width:720px;margin:0 auto;padding:14px 18px 60px}a{color:#ff8a3d}h1,.t{font-size:26px;line-height:1.22;margin:6px 0 10px}.t{font-weight:700}h2{font-size:20px;margin-top:28px}"
       ".m{color:#a6a6b2;font-size:14px}.app{display:block;margin:18px 0 8px;padding:12px 16px;border-radius:12px;background:#ff6a13;color:#fff;text-decoration:none;font-weight:600;text-align:center}"
       ".app.g{background:none;color:inherit;border:1px solid #3a3b44}ul{padding-left:20px}"
       "header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:6px}header a.l{color:#ececf1;text-decoration:none;font-weight:800;font-size:20px}header a.l span{color:#ff6a13}"
       "header a.o{color:inherit;text-decoration:none;font-size:13px;border:1px solid #3a3b44;border-radius:20px;padding:8px 12px}"
       ".k{color:#ff8a3d;font-size:13px;font-weight:700;text-transform:uppercase;margin:14px 0 0}"
       ".nx{border-top:1px solid #2a2b33;margin-top:22px;padding-top:6px}.nx a{display:block;padding:10px 0;text-decoration:none;color:inherit}"
       "@media(prefers-color-scheme:light){body{background:#fff;color:#16171a}header a.l{color:#16171a}.m{color:#5b5d66}.k{color:#b34700}.app.g,header a.o{border-color:#d5d6dc}.nx{border-color:#e4e5ea}}")

def court(t, n=158):
    """Description pour Google : coupée entre deux mots, à la longueur qu'il affiche."""
    t = " ".join(str(t).split())
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0].rstrip(" ,;:.") + "…"
MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()
def jour(d):
    d = dt.date.fromisoformat(d[:10]); return f'{"1er" if d.day == 1 else d.day} {MOIS[d.month - 1]}'

def page(url, titre, desc, corps, jsonld=None, typ="website", apercu=None, canon=None, image=None, appli=None, onglet=None):
    full = BASE + (canon or url)
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>' if jsonld else ""
    return f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(onglet[0] if onglet else titre)} · Pick & Scroll</title><meta name="description" content="{esc(court(onglet[1] if onglet else desc))}">
<link rel="canonical" href="{esc(full)}">
<meta property="og:type" content="{typ}"><meta property="og:site_name" content="Pick & Scroll"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{esc((apercu or (titre, desc))[0])}"><meta property="og:description" content="{esc((apercu or (titre, desc))[1][:300])}"><meta property="og:url" content="{esc(full)}">
<meta property="og:image" content="{esc(image or BASE + "og.png")}"><meta name="twitter:card" content="{"summary" if image else "summary_large_image"}"><link rel="icon" href="{BASE}icon-192.png">
{ld}<style>{CSS}</style>{GARDE_TETE}</head><body><main><header><a class="l" href="{BASE}">PICK <span>&amp; SCROLL</span></a><a class="o" href="{BASE}#/{(appli or url).rstrip('/')}">Ouvrir l'appli</a></header>
{corps}
<p><a class="app" href="{BASE}#/{(appli or url).rstrip('/')}">Ouvrir dans l'appli Pick & Scroll</a></p>
<p class="m">Pick & Scroll · actualité NBA, mercato, rumeurs et statistiques en français. Synthèses rédigées par une IA à partir de sources citées.</p>
</main>{GARDE_FIN}{MESURE}</body></html>'''

fr = lambda v: str(v).replace(".", ",")
RESULTAT = re.compile(r"\b\d{2,3}\s?[-–]\s?\d{2,3}\b|\b[2-9]\d points\b|triple-double|\b(bat|battent|battus?|victoires?|défaites?|s.imposent?|l.emportent?|domine(nt)?|renversent?|enchaîne(nt)?|arrachent?|écrasent?|sacrés?|champions?)\b", re.I)
def code_a(i):
    h = 2166136261
    for c in str(i).encode(): h = ((h ^ c) * 16777619) & 0xffffffff
    return f"{h:08x}"
# mêmes règles que la Safe Zone de l'appli (SZS, SZR, SPN, SPW, SZM dans index.html), en un peu plus prudent
SZ = re.compile(r"\b\d{2,3}\s?[-–]\s?\d{2,3}\b|victoires?|défaites?|succès|revers\b|l'emport|s'impos|\bbattus?\b|\bbattent\b|\ba battu\b|triomph|\bvien(t|nent) à bout|invaincu|terrass|surclass|humili", re.I)
SZ_MATCH = re.compile(r"buzzer|assomm|corrige|\bcoulent?\b|crucifi|s.effondr|game.?winner|\broulent? sur|\b(bat|battent|battus?|gagne|gagnent|s'impose|s'imposent|l'emporte|l'emportent|domine|dominent|plie|plient|écrase|écrasent|élimine|éliminent|remporte|remportent|victoire|défaite|perd|perdent|chute|tombe|renverse|punit|craque)\b|renvers|enchaîn|domin|écras|\bchut|\bperd|\bgagn|puni|élan|arrach|craqu|\b\d{1,2}-\d{1,2}\b|\b\d+ (points|rebonds|passes)\b", re.I)
def sensible(a):
    t = f'{a["titre"]} {a.get("resume") or ""}'.replace("’", "'")
    return ("matchs" in a.get("categories", []) or a.get("genre") == "recap" or bool(SZ.search(t)) or bool(SZ_MATCH.search(t) and "matchs" in a.get("categories", []))
            or bool(RESULTAT.search(re.sub(r"^\d{4}-\d\d-\d\d-?", "", a["id"]) + " " + t)))
def corps_sensible(a):
    # titre anodin, mais un score ou un vainqueur dans le texte : seul le texte est voilé
    f, p = a.get("fiche") or {}, a.get("papier") or {}
    e = p.get("encadre") or {}
    t = [f.get(k) for k in ("quoi", "contexte", "analyse", "suite")] + list(f.get("chiffres") or []) + [p.get("chapo"), e.get("titre")] + list(e.get("lignes") or [])
    t += [x.get(k) for x in p.get("sections") or [] if x for k in ("intertitre", "texte")]
    return bool(SZ.search(" ".join(x for x in t if isinstance(x, str)).replace("’", "'")))
# avant-match : titre et résumé visibles tout de suite s'ils ne ressemblent en rien à un résultat ;
# la suite reste masquée dès qu'elle cite un score ou un vainqueur
AVANT = re.compile(r"\brevient\b|rejouera|\bjouera|affront|\breçoit|recevr|ce soir|cette nuit|incertain|forfait|en direct sur|à suivre|\bsera\b|\bseront\b", re.I)
APRES = re.compile(r"\bsorti|\bquitt|\bhier\b|nuit dernière|\ba (signé|marqué|mis|réussi|fini)\b|ont marqué|prolongation|dernier quart|record|série", re.I)
def textes(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            if k not in ("sources", "url"): yield from textes(v)
    elif isinstance(o, list):
        for v in o: yield from textes(v)
def resultat_dans(t):
    t = t.replace("’", "'")
    return bool(SZ.search(t) or SZ_MATCH.search(t) or RESULTAT.search(t))
def avant_match(a):
    if "matchs" not in a.get("categories", []) or a.get("genre") == "recap": return False
    tete = f'{a["titre"]} {a.get("resume") or ""}'
    ident = re.sub(r"^\d{4}-\d\d-\d\d-?", "", a["id"])
    return bool(AVANT.search(tete)) and not (APRES.search(tete) or resultat_dans(tete) or RESULTAT.search(ident))
def suite_sensible(a):
    return resultat_dans(" ".join([*textes(a.get("fiche") or {}), *textes(a.get("papier") or {})]))
def url_art(a): return f'a/{code_a(a["id"])}/' if sensible(a) else f'article/{a["id"]}/'
# Safe Zone sur les pages ouvertes en direct : mêmes réglages que l'appli (activée par défaut, 48 h)
CSS += "html.sz [data-sp]:not(.ok){display:none}.szb{display:block;margin:6px 0;padding:8px 12px;border:1px solid #ff6a13;border-radius:10px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}li .szb{font-size:15px}html:not(.sz) .neutre,body:has(#art.ok) .neutre{display:none}.neutre~.szb{width:100%;text-align:center;background:#ff6a13;color:#fff;font-weight:600;padding:14px}"
GARDE_TETE = '<script>try{if(localStorage.getItem("nba:nospoil")!="0")document.documentElement.className="sz"}catch(e){document.documentElement.className="sz"}</script>'
GARDE_FIN = """<script>(function(){if(document.documentElement.className!="sz")return;var p=2;try{var v=localStorage.getItem("nba:szp");if(v!=null&&!isNaN(+v))p=+v}catch(e){}
var t=document.title;if(document.querySelector("[data-sp] h1"))setTimeout(function(){if(document.querySelector("[data-sp]:not(.ok) h1"))document.title="Actu NBA · résultat masqué · Pick & Scroll"},0);[].forEach.call(document.querySelectorAll("[data-sp]"),function(el){var age=Math.floor((Date.now()-Date.parse(el.getAttribute("data-sp")))/864e5);
if(p&&age>p){el.classList.add("ok");return}var b=document.createElement("button");b.className="szb";b.type="button";
b.textContent="🛡 "+(el.getAttribute("data-quoi")||"Résultat masqué")+" · Afficher (révèle le résultat)";
b.onclick=function(){el.classList.add("ok");b.remove();var h=el.querySelector("h1");if(h)document.title=h.textContent+" · Pick & Scroll"};
if(el.tagName=="LI"){var li=document.createElement("li");li.appendChild(b);el.parentNode.insertBefore(li,el);b.onclick=function(){el.classList.add("ok");li.remove()}}else el.parentNode.insertBefore(b,el)})})()</script>"""
# audience des pages ouvertes en direct (Google, partages) : mêmes règles que l'appli
MESURE = """<script>if(/pickandscroll\\.fr$/.test(location.hostname)&&!navigator.doNotTrack&&!navigator.globalPrivacyControl){var s=document.createElement("script");s.async=true;s.setAttribute("data-website-id","76a8a5ec-e60d-43a8-a8fa-112a1db46d59");s.src="https://cloud.umami.is/script.js";document.head.appendChild(s)}</script>"""
def voile(a, c, quoi=None):
    return f'<div data-sp="{esc(a["date"][:10])}" data-quoi="{esc(quoi or "Résultat masqué")}">{c}</div>' if sensible(a) else c
def li_art(a):
    x = f'<a href="{BASE}{url_art(a)}">{esc(a["titre"])}</a> <span class="m">· {esc(a["date"])}</span>'
    q = " et ".join(a.get("equipes", [])[:2]) or "Résultat masqué"
    return f'<li data-sp="{esc(a["date"][:10])}" data-quoi="{esc(q)}">{x}</li>' if sensible(a) else f"<li>{x}</li>"
def liste(arts): return "<ul>" + "".join(li_art(a) for a in arts) + "</ul>" if arts else ""
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sujets import sujets, partagees
import attribution
MASQUE = attribution.douteuses(A)
PT = J("photos/joueurs.json")["joueurs"]
try: CHOIX = J("photos/choisis.json")["joueurs"]
except FileNotFoundError: CHOIX = {}
PARTAGEES = partagees(PT)
def portrait(n):
    # même choix que l'appli (portraitOf) : le portrait vérifié, sinon la photo choisie à la main
    f = PT.get(n) or {}
    e = f.get("portrait") or {}
    if not e.get("url") and n in CHOIX:
        e = next((x for x in [f] + (f.get("autres") or []) if x.get("lien") == CHOIX[n]["lien"]), {})
    return e if e.get("url") and e.get("credit") and e.get("lien") and e["lien"] not in PARTAGEES else None
def insider(a, x):
    n = x.get("insider") or ""
    return "Source non précisée" if not n or n in MASQUE.get(a["id"], {}) else n
def figure(n, ph):
    return (f'<figure style="margin:14px 0"><img src="{esc(ph["url"])}" alt="{esc(n)}" loading="lazy" style="display:block;max-width:100%;max-height:360px;border-radius:14px">'
            f'<figcaption class="m"><a href="{esc(ph["lien"])}" rel="noopener" target="_blank">{esc(ph["credit"])}</a></figcaption></figure>')
def ul(L): return "<ul>" + "".join(f"<li>{x}</li>" for x in L) + "</ul>" if L else ""
def paras(t): return "".join(f"<p>{esc(p)}</p>" for p in str(t or "").split("\n") if p.strip())

files = {}
# --- articles
for a in A:
    f, p = a.get("fiche") or {}, a.get("papier") or {}
    c = f'<p class="m">{esc(a["date"])} · {esc(", ".join(a.get("categories", [])))}</p><h1>{esc(a["titre"])}</h1>'
    tete = len(c)
    if p:
        c += f"<p><b>{esc(p.get('chapo',''))}</b></p>"
        for s in p.get("sections", []): c += f"<h2>{esc(s.get('intertitre',''))}</h2>{paras(s.get('texte'))}"
        e = p.get("encadre") or {}
        if e: c += f"<h2>{esc(e.get('titre',''))}</h2>" + ul([esc(x) for x in e.get("lignes", [])])
        src = p.get("sources", [])
    else:
        c += paras(a.get("resume"))
        if f.get("quoi"): c += "<h2>Ce qui s'est passé</h2>" + paras(f["quoi"])
        if f.get("chiffres"): c += "<h2>Les chiffres clés</h2>" + ul([esc(x) for x in f["chiffres"] if isinstance(x, str)])
        if f.get("contexte"): c += "<h2>Le contexte</h2>" + paras(f["contexte"])
        if f.get("analyse"): c += "<h2>L'analyse</h2>" + paras(f["analyse"])
        if f.get("suite"): c += "<h2>La suite</h2>" + paras(f["suite"])
        src = f.get("sources", [])
    src = [s for s in src if s and ok_url(s.get("url"))]
    if not src and ok_url(a.get("url")): src = [{"nom": a.get("source") or "Source", "url": a["url"]}]
    if src: c += "<h2>Sources</h2>" + ul([f'<a href="{esc(s["url"])}" rel="noopener nofollow" target="_blank">{esc(s.get("nom") or "Article")}</a>' for s in src])
    elif a.get("source"): c += f'<p class="m">Source : {esc(a["source"])}</p>'
    liens = [f'<a href="{BASE}joueur/{slug(x)}/">{esc(x)}</a>' for x in a.get("joueurs", [])] + [f'<a href="{BASE}equipe/{slug(x)}/">{esc(x)}</a>' for x in a.get("equipes", [])]
    if liens: c += "<h2>Sur le même sujet</h2>" + ul(liens)
    desc = (a.get("resume") or p.get("chapo") or "")
    ld = {"@context": "https://schema.org", "@type": "NewsArticle", "headline": a["titre"][:110], "datePublished": a["date"], "inLanguage": "fr",
          "mainEntityOfPage": BASE + f'article/{a["id"]}/', "image": [BASE + "og.png"], "publisher": {"@type": "Organization", "name": "Pick & Scroll", "url": BASE}, "description": desc[:300]}
    # résultat dans l'article : aperçu neutre, texte masqué à l'ouverture, adresse de référence sans score.
    # Le titre d'onglet et la description redeviennent complets après 7 jours (référencement).
    ap = onglet = image = None
    masque, avant = sensible(a), avant_match(a)
    if avant: masque = False
    if masque:
        eq = " et ".join(a.get("equipes", [])[:2])
        ap = ((f"{eq} : " if eq else "") + f"une actu NBA du {jour(a['date'])}, sans spoiler", (f"{eq}, {jour(a['date'])}. " if eq else f"Le {jour(a['date'])}. ") + "Ouvre l'article quand tu veux connaître le résultat.")
        if (dt.date.today() - dt.date.fromisoformat(a["date"][:10])).days <= 7:
            onglet = ap
            ld["headline"], ld["description"] = ap   # les données structurées aussi restent neutres
        ld["mainEntityOfPage"] = BASE + url_art(a)
        # résultat masqué : pas de portrait, le choix du joueur pourrait trahir le match
        haut = ""
        neutre = (f'<div class="neutre"><p class="k">{esc(", ".join(a.get("categories", [])))}</p><p class="t">{esc((eq + " : " if eq else "") + "une actu NBA du " + jour(a["date"]))}</p>'
                  f'<p class="m">Synthèse rédigée par une IA, sources citées</p></div>')
        c = (haut + neutre + f'<div id="art" data-sp="{esc(a["date"][:10])}" data-quoi="Le résultat est caché">{c}</div>'
             + f'<nav class="nx"><p class="k">À lire ensuite</p><a href="{BASE}fil/">Le fil de l\'actu ›</a><a href="{BASE}radar/">Le radar des rumeurs ›</a></nav>')
    else:
        for n, ph in [(n, portrait(n)) for n in sujets(a) if portrait(n)][:1]:
            image = ph["url"]; ld["image"] = [image]; c = figure(n, ph) + c; tete += len(figure(n, ph))
        if avant:
            # le résumé reste en tête, le reste est voilé s'il cite un résultat
            r = paras(a.get("resume"))
            suite = c[tete:]
            if r and suite.startswith(r): suite = suite[len(r):]
            if suite_sensible(a): suite = f'<div data-sp="{esc(a["date"][:10])}" data-quoi="La suite cite des résultats">{suite}</div>'
            c = c[:tete] + r + suite
        elif corps_sensible(a):
            c = c[:tete] + f'<div data-sp="{esc(a["date"][:10])}" data-quoi="Texte qui cite un résultat">{c[tete:]}</div>'
        if avant:
            c += "".join(f'<a class="app g" href="{BASE}joueur/{slug(n)}/">Voir la fiche de {esc(n)}</a>' for n in a.get("joueurs", [])[:1])
    for u in (f'article/{a["id"]}/', f'a/{code_a(a["id"])}/'):
        files[u + "index.html"] = page(u, a["titre"], desc, c, ld, "article", ap, url_art(a), image, f"article/{code_a(a['id'])}", onglet)

# --- joueurs (moyennes de saison seulement : aucun score de match)
# moyennes : la source unique (scripts/agregats.py), la même que les fiches et les leaders de l'appli
def cle(n):
    n = unicodedata.normalize("NFD", n)
    return "".join(c for c in n if not unicodedata.combining(c)).lower().replace("’", "'").strip()
S = {m["nom"]: m for m in J("stats/moyennes.json")["joueurs"].values()}
noms = set(EFF["joueurs"]) | {x for a in A for x in a.get("joueurs", [])}
for n in sorted(noms):
    t = (EFF["joueurs"].get(n) or {}).get("equipe"); s = S.get(n)
    arts = [a for a in A if n in a.get("joueurs", [])][:12]
    c = f"<h1>{esc(n)}</h1>"
    c += f'<p class="m">{esc(t)}</p>' if t else ""
    if s:
        c += f'<h2>Moyennes de la saison régulière</h2><p>{fr(s["v"]["pts"])} points, {fr(s["v"]["trb"])} rebonds et {fr(s["v"]["ast"])} passes décisives en {s["g"]} matchs joués.</p>'
    if arts: c += "<h2>L'actualité</h2>" + liste(arts)
    if t: c += f'<p>Équipe : <a href="{BASE}equipe/{slug(t)}/">{esc(t)}</a></p>'
    desc = f"{n}" + (f" ({t})" if t else "") + (f" : {fr(s['v']['pts'])} pts, {fr(s['v']['trb'])} reb, {fr(s['v']['ast'])} pds en {s['g']} matchs." if s else ".") + " Actualité et statistiques."
    ld = {"@context": "https://schema.org", "@type": "Person", "name": n, "jobTitle": "Basketteur", "url": BASE + f"joueur/{slug(n)}/"}
    if t: ld["memberOf"] = {"@type": "SportsTeam", "name": t, "sport": "Basketball"}
    ph = portrait(n)
    if ph: c = c.replace("</h1>", "</h1>" + figure(n, ph), 1); ld["image"] = ph["url"]
    files[f"joueur/{slug(n)}/index.html"] = page(f"joueur/{slug(n)}/", n, desc, c, ld, "profile", image=ph and ph["url"])

# --- équipes
rec = {r["equipe"]: r for conf in ("est", "ouest") for r in CL[conf]}
for t in sorted(rec):
    r = rec[t]
    joueurs = sorted([n for n, e in EFF["joueurs"].items() if e.get("equipe") == t and S.get(n, {}).get("g", 0) >= 5], key=lambda n: -S[n]["v"]["pts"])
    arts = [a for a in A if t in a.get("equipes", [])][:15]
    # le bilan bouge avec le dernier résultat : voilé comme lui, et absent de la description
    c = f'<h1>{esc(t)}</h1><p data-sp="{esc(str(CL.get("maj") or dt.date.today().isoformat())[:10])}" data-quoi="Bilan masqué">Bilan de la saison : {r["v"]} victoires, {r["d"]} défaites.</p>'
    if joueurs: c += "<h2>Joueurs de la rotation</h2>" + ul([f'<a href="{BASE}joueur/{slug(n)}/">{esc(n)}</a>' for n in joueurs[:15]])
    if arts: c += "<h2>L'actualité</h2>" + liste(arts)
    ld = {"@context": "https://schema.org", "@type": "SportsTeam", "name": t, "sport": "Basketball", "url": BASE + f"equipe/{slug(t)}/"}
    files[f"equipe/{slug(t)}/index.html"] = page(f"equipe/{slug(t)}/", t, f"{t} : actualité, mercato, rumeurs et effectif.", c, ld)

# --- rubriques de l'appli : une adresse lisible par Google et pour les partages (aucun score)
files["fil/index.html"] = page("fil/", "Le fil de l'actu NBA", "Toute l'actualité NBA en français : matchs, mercato, blessures, Français.",
    "<h1>Le fil de l'actu NBA</h1>" + liste([a for a in A if "matchs" not in a.get("categories", [])][:40]))
files["radar/index.html"] = page("radar/", "Radar des rumeurs NBA", "Les rumeurs de transferts NBA, attribuées à leur source et classées par degré de certitude.",
    "<h1>Radar des rumeurs NBA</h1><p>Des rumeurs, pas des faits, tant que l'équipe n'a rien annoncé.</p>" + liste([a for a in A if a.get("rumeur")][:40]))
files["stats/index.html"] = page("stats/", "Stats NBA : calendrier, classement, leaders", "Calendrier à l'heure de Paris, classement et leaders NBA.",
    "<h1>Stats NBA</h1><p>Calendrier à l'heure de Paris, classement et leaders.</p><h2>Les équipes</h2>" + ul([f'<a href="{BASE}equipe/{slug(t)}/">{esc(t)}</a>' for t in sorted(rec)]))

# --- un dossier mercato = une page, avec la même clé que le Radar de l'appli : le joueur, sinon le nom du dossier
DOS = {}
for a in A:
    r = a.get("rumeur")
    for x in ([] if not r else r if isinstance(r, list) else [r]):
        if not x.get("degre"): continue
        for n in x.get("joueurs") or [""]:
            k = slug(n) if n else str(x.get("dossier") or code_a(a["id"]))
            if re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", k): DOS.setdefault(k, (n, []))[1].append((a, x))
for k, (joueur, L) in DOS.items():
    nom = joueur or " · ".join(L[0][1].get("equipes", [])[:1]) + " : joueur non cité"
    c = f'<h1>{esc(nom)} : le dossier mercato</h1><p>Des rumeurs attribuées, pas des faits tant que l\'équipe n\'a rien annoncé.</p>'
    for a, x in L[:12]:
        c += (f'<h2>{esc(a["date"][:10])} · {esc(x.get("degre", ""))}</h2>'
              f'{"<p>" + esc(x["resume"]) + "</p>" if x.get("resume") else ""}'
              f'<p class="m">{esc(insider(a, x))} ({esc(x.get("media", ""))})</p>' + liste([a]))
    ph = portrait(joueur) if joueur else None
    if ph: c = c.replace("</h1>", "</h1>" + figure(joueur, ph), 1)
    desc = L[0][1].get("resume") or ""
    if not desc or RESULTAT.search(desc): desc = f"Les rumeurs sur {nom}, avec leur degré de certitude et leurs sources."
    files[f"radar/{k}/index.html"] = page(f"radar/{k}/", f"{nom} : rumeurs mercato", desc, c, image=ph and ph["url"])

# --- écriture : on remplace entièrement les dossiers générés (jamais le reste du site)
for d in ("a", "article", "joueur", "equipe", "fil", "radar"):
    shutil.rmtree(R / d, ignore_errors=True)
for k, v in files.items():
    q = R / k; q.parent.mkdir(parents=True, exist_ok=True); q.write_text(v, encoding="utf-8")
today = dt.date.today().isoformat()
sm = [f"<url><loc>{BASE}</loc><lastmod>{today}</lastmod></url>"]
DATES = {url_art(a) + "index.html": a["date"] for a in A}
for k in sorted(files):
    if (k.startswith("a/") or k.startswith("article/")) and k not in DATES: continue  # une seule adresse par article
    u = BASE + k.replace("index.html", "")
    d = DATES.get(k, today)
    sm.append(f"<url><loc>{esc(u)}</loc><lastmod>{d}</lastmod></url>")
(R / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(sm) + "\n</urlset>\n", encoding="utf-8")
(R / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8")
n = {k: sum(1 for x in files if x.startswith(k + "/")) for k in ("article", "joueur", "equipe")}
print("pages :", n, "| taille :", round(sum(len(v) for v in files.values()) / 1e6, 2), "Mo | sitemap :", len(sm), "adresses")
