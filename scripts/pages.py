#!/usr/bin/env python3
"""Pages statiques pour Google et les partages : une page lisible par article, joueur et équipe, avec balises
(titre, description, Open Graph, adresse canonique, données structurées), plus sitemap.xml et robots.txt.
Aucun score de match n'est écrit dans les pages joueur/équipe (anti-spoil). Aucune photo (licences gérées dans l'appli).
Usage : python3 scripts/pages.py   (lit data.json et stats/*.json ; écrit article/, joueur/, equipe/, sitemap.xml, robots.txt)"""
import json, pathlib, html, re, unicodedata, shutil, os, datetime as dt

R = pathlib.Path(__file__).resolve().parent.parent
BASE = os.environ.get("NBA_BASE", "https://pickandscroll.fr/").rstrip("/") + "/"
J = lambda p: json.load(open(R / p, encoding="utf-8"))
D, FE, CL, EFF = J("data.json"), J("stats/feuilles.json"), J("stats/classement.json"), J("stats/effectifs.json")
esc = lambda t: html.escape(str(t if t is not None else ""), quote=True)
def slug(t):
    t = unicodedata.normalize("NFD", str(t)); t = "".join(c for c in t if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")
ok_url = lambda u: isinstance(u, str) and re.match(r"^https?://", u) and len(u.split("/")) > 3 and len(u.split("/", 3)[3]) > 12
A = sorted(D["articles"], key=lambda a: (a["date"], a.get("ajouteLe") or ""), reverse=True)
CSS = ("body{margin:0;font:17px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;background:#0e0f12;color:#ececf1}"
       "main{max-width:720px;margin:0 auto;padding:20px 18px 60px}a{color:#ff8a3d}h1{font-size:28px;line-height:1.2}h2{font-size:20px;margin-top:28px}"
       ".m{color:#9a9aa6;font-size:14px}.app{display:inline-block;margin:14px 0;padding:10px 16px;border-radius:12px;background:#ff6a13;color:#fff;text-decoration:none;font-weight:600}"
       "ul{padding-left:20px}header a.l{color:#ececf1;text-decoration:none;font-weight:700}"
       "@media(prefers-color-scheme:light){body{background:#fff;color:#16171a}header a.l{color:#16171a}.m{color:#5b5d66}}")

def page(url, titre, desc, corps, jsonld=None, typ="website", apercu=None):
    full = BASE + url
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    return f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(titre)} · Pick & Scroll</title><meta name="description" content="{esc(desc[:300])}">
<link rel="canonical" href="{esc(full)}">
<meta property="og:type" content="{typ}"><meta property="og:site_name" content="Pick & Scroll"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{esc((apercu or (titre, desc))[0])}"><meta property="og:description" content="{esc((apercu or (titre, desc))[1][:300])}"><meta property="og:url" content="{esc(full)}">
<meta property="og:image" content="{BASE}og.png"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="{BASE}icon-192.png">
{ld}<style>{CSS}</style></head><body><main><header><a class="l" href="{BASE}">Pick & Scroll</a></header>
{corps}
<p><a class="app" href="{BASE}#/{url.rstrip('/')}">Ouvrir dans l'appli Pick & Scroll</a></p>
<p class="m">Pick & Scroll · actualité NBA, mercato, rumeurs et statistiques en français. Synthèses rédigées par une IA à partir de sources citées.</p>
</main></body></html>'''

fr = lambda v: str(v).replace(".", ",")
RESULTAT = re.compile(r"\b\d{2,3}\s?[-–]\s?\d{2,3}\b|\b[2-9]\d points\b|triple-double|\b(bat|battent|battus?|victoires?|défaites?|s.imposent?|l.emportent?|domine(nt)?|renversent?|enchaîne(nt)?|arrachent?|écrasent?|sacrés?|champions?)\b", re.I)
def ul(L): return "<ul>" + "".join(f"<li>{x}</li>" for x in L) + "</ul>" if L else ""
def paras(t): return "".join(f"<p>{esc(p)}</p>" for p in str(t or "").split("\n") if p.strip())
def lien_art(a): return f'<a href="{BASE}article/{esc(a["id"])}/">{esc(a["titre"])}</a> <span class="m">· {esc(a["date"])}</span>'

files = {}
# --- articles
for a in A:
    f, p = a.get("fiche") or {}, a.get("papier") or {}
    c = f'<p class="m">{esc(a["date"])} · {esc(", ".join(a.get("categories", [])))}</p><h1>{esc(a["titre"])}</h1>'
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
          "mainEntityOfPage": BASE + f'article/{a["id"]}/', "publisher": {"@type": "Organization", "name": "Pick & Scroll", "url": BASE}, "description": desc[:300]}
    # aperçu de partage (messageries, réseaux) : neutre quand le titre ou le résumé donne un résultat
    ap = None
    if "matchs" in a.get("categories", []) or a.get("genre") == "recap" or RESULTAT.search(f'{a["titre"]} {desc}'):
        eq = " et ".join(a.get("equipes", [])[:2])
        ap = ((f"{eq} : " if eq else "") + "une actu NBA à lire, sans spoiler", "Ouvre l'article quand tu veux connaître le résultat.")
    files[f'article/{a["id"]}/index.html'] = page(f'article/{a["id"]}/', a["titre"], desc, c, ld, "article", ap)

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
    if arts: c += "<h2>L'actualité</h2>" + ul([lien_art(a) for a in arts])
    if t: c += f'<p>Équipe : <a href="{BASE}equipe/{slug(t)}/">{esc(t)}</a></p>'
    desc = f"{n}" + (f" ({t})" if t else "") + (f" : {fr(s['v']['pts'])} pts, {fr(s['v']['trb'])} reb, {fr(s['v']['ast'])} pds en {s['g']} matchs." if s else ".") + " Actualité et statistiques."
    ld = {"@context": "https://schema.org", "@type": "Person", "name": n, "jobTitle": "Basketteur", "url": BASE + f"joueur/{slug(n)}/"}
    if t: ld["memberOf"] = {"@type": "SportsTeam", "name": t, "sport": "Basketball"}
    files[f"joueur/{slug(n)}/index.html"] = page(f"joueur/{slug(n)}/", n, desc, c, ld, "profile")

# --- équipes
rec = {r["equipe"]: r for conf in ("est", "ouest") for r in CL[conf]}
for t in sorted(rec):
    r = rec[t]
    joueurs = sorted([n for n, e in EFF["joueurs"].items() if e.get("equipe") == t and S.get(n, {}).get("g", 0) >= 5], key=lambda n: -S[n]["v"]["pts"])
    arts = [a for a in A if t in a.get("equipes", [])][:15]
    c = f'<h1>{esc(t)}</h1><p>Bilan de la saison : {r["v"]} victoires, {r["d"]} défaites.</p>'
    if joueurs: c += "<h2>Joueurs de la rotation</h2>" + ul([f'<a href="{BASE}joueur/{slug(n)}/">{esc(n)}</a>' for n in joueurs[:15]])
    if arts: c += "<h2>L'actualité</h2>" + ul([lien_art(a) for a in arts])
    ld = {"@context": "https://schema.org", "@type": "SportsTeam", "name": t, "sport": "Basketball", "url": BASE + f"equipe/{slug(t)}/"}
    files[f"equipe/{slug(t)}/index.html"] = page(f"equipe/{slug(t)}/", t, f"{t} : {r['v']} victoires, {r['d']} défaites. Actualité, mercato, rumeurs et effectif.", c, ld)

# --- rubriques de l'appli : une adresse lisible par Google et pour les partages (aucun score)
files["fil/index.html"] = page("fil/", "Le fil de l'actu NBA", "Toute l'actualité NBA en français : matchs, mercato, blessures, Français.",
    "<h1>Le fil de l'actu NBA</h1>" + ul([lien_art(a) for a in A if "matchs" not in a.get("categories", [])][:40]))
files["radar/index.html"] = page("radar/", "Radar des rumeurs NBA", "Les rumeurs de transferts NBA, attribuées à leur source et classées par degré de certitude.",
    "<h1>Radar des rumeurs NBA</h1><p>Des rumeurs, pas des faits, tant que l'équipe n'a rien annoncé.</p>" + ul([lien_art(a) for a in A if a.get("rumeur")][:40]))
files["stats/index.html"] = page("stats/", "Stats NBA : calendrier, classement, leaders", "Calendrier à l'heure de Paris, classement et leaders NBA.",
    "<h1>Stats NBA</h1><p>Calendrier à l'heure de Paris, classement et leaders.</p><h2>Les équipes</h2>" + ul([f'<a href="{BASE}equipe/{slug(t)}/">{esc(t)}</a>' for t in sorted(rec)]))

# --- écriture : on remplace entièrement les dossiers générés (jamais le reste du site)
for d in ("article", "joueur", "equipe", "fil", "radar"):
    shutil.rmtree(R / d, ignore_errors=True)
for k, v in files.items():
    q = R / k; q.parent.mkdir(parents=True, exist_ok=True); q.write_text(v, encoding="utf-8")
today = dt.date.today().isoformat()
sm = [f"<url><loc>{BASE}</loc><lastmod>{today}</lastmod></url>"]
for k in sorted(files):
    u = BASE + k.replace("index.html", "")
    d = next((a["date"] for a in A if k == f'article/{a["id"]}/index.html'), today)
    sm.append(f"<url><loc>{esc(u)}</loc><lastmod>{d}</lastmod></url>")
(R / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(sm) + "\n</urlset>\n", encoding="utf-8")
(R / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8")
n = {k: sum(1 for x in files if x.startswith(k + "/")) for k in ("article", "joueur", "equipe")}
print("pages :", n, "| taille :", round(sum(len(v) for v in files.values()) / 1e6, 2), "Mo | sitemap :", len(sm), "adresses")
