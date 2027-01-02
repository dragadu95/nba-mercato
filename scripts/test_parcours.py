#!/usr/bin/env python3
"""Tests de non-régression des parcours, sur des données entièrement fictives (aucune vraie statistique lue).

Safe Zone : chaque page est ouverte dans les trois réglages (désactivée, sans score, immersion totale) ;
les articles fictifs portent des marqueurs qui ne doivent pas apparaître quand ils sont protégés.
Usage : python3 scripts/test_parcours.py [daily|safezone|pages|donnees|catchup|pannes] (tout par défaut). Demande Playwright."""
import asyncio, datetime as dt, json, mimetypes, pathlib, re, shutil, subprocess, sys, tempfile
from zoneinfo import ZoneInfo
from playwright.async_api import async_playwright

R = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://pickandscroll.fr/"
AUJ = dt.datetime.now(ZoneInfo("Europe/Paris")).date()
J = lambda n: (AUJ - dt.timedelta(days=n)).isoformat()   # n jours avant aujourd'hui
NUIT = J(1)
MINUTES = {2: 2, 5: 5, 15: 15, 25: 25}   # durée promise par format
T = ["Denver Nuggets", "Los Angeles Lakers", "Boston Celtics", "Miami Heat", "New York Knicks", "Chicago Bulls",
     "Dallas Mavericks", "Phoenix Suns", "Utah Jazz", "Orlando Magic", "Detroit Pistons", "Toronto Raptors",
     "Atlanta Hawks", "Brooklyn Nets", "Charlotte Hornets", "Cleveland Cavaliers", "Golden State Warriors",
     "Houston Rockets", "Indiana Pacers", "LA Clippers", "Memphis Grizzlies", "Milwaukee Bucks",
     "Minnesota Timberwolves", "New Orleans Pelicans", "Oklahoma City Thunder", "Philadelphia 76ers",
     "Portland Trail Blazers", "Sacramento Kings", "San Antonio Spurs", "Washington Wizards"]


def calendrier(matchs_par_nuit=4, nuits=12, sans_match=()):
    jours, inte, feu = {}, {}, {}
    for n in range(nuits, -3, -1):
        d, lendemain = J(n), J(n - 1)
        L = []
        if n in sans_match:
            jours[d] = []
            continue
        for k in range(matchs_par_nuit):
            e, h = T[(2 * k) % 30], T[(2 * k + 1) % 30]
            x = {"ext": e, "dom": h, "dateParis": lendemain, "heure": "02h00", "sExt": None, "sDom": None}
            if n >= 1:
                x.update(sExt=187, sDom=163, feuille=True)  # feuille disponible, comme dans le vrai calendrier
                cle = f"{d}|{h}"
                inte.setdefault(d, []).append({"k": cle, "ext": e, "dom": h, "sExt": 187, "sDom": 163,
                                               "niveau": 5 - k % 5, "note": 90 - k, "accroche": "QZACCROCHE remontée folle",
                                               "tags": [["QZTAG prolongation", ""]]})
                noms = {"Denver Nuggets": "Nikola Jokic", "Los Angeles Lakers": "LeBron James"}
                feu[cle] = {"date": d, "ext": e, "dom": h, "sExt": 187, "sDom": 163, "prolongation": "1OT", "note": "",
                            "equipes": [{"equipe": t, "joueurs": [{"joueur": noms.get(t, "Joueur Test " + t.split()[-1]),
                                                                   "pts": 61, "trb": 13, "ast": 17, "mp": "40:00"}],
                                         "total": {}} for t in (e, h)]}
            L.append(x)
        jours[d] = L
    bilan = {c: [{"equipe": t, "v": 87 - i, "d": 3 + i} for i, t in enumerate(T[o::2])] for o, c in enumerate(("est", "ouest"))}
    moy = {t: {"nom": n, "g": 20, "v": {"pts": 20.5, "trb": 5.5, "ast": 4.5}} for t, n in enumerate(("Nikola Jokic", "LeBron James"))}
    return {"classement": dict(bilan, source="fictif", maj=NUIT),
            "leaders": {"source": "fictif", "maj": NUIT, "cats": [{"nom": "Points", "libelle": "Points", "unite": "pts",
                        "top": [{"joueur": "Nikola Jokic", "equipe": "Denver Nuggets", "val": 61.7}]}]},
            "moyennes": {"joueurs": moy}, "effectifs": {"joueurs": {"Nikola Jokic": {"equipe": "Denver Nuggets"}}},
            "calendrier": {"source": "fictif", "maj": J(0) + "T06:00:00", "jours": jours},
            "interet": {"nuits": inte}, "feuilles": {"source": "fictif", "matchs": feu},
            "feuilles-recentes": {"source": "fictif", "matchs": feu}}


def art(i, cats, titre, resume, joueurs=(), equipes=(), fiche=None, **plus):
    a = {"id": i, "date": J(0), "ajouteLe": J(0) + "T06:00", "categories": cats, "titre": titre, "resume": resume,
         "joueurs": list(joueurs), "equipes": list(equipes), "source": "Source fictive", "url": "https://example.org/a/" + i}
    if fiche is not None:
        a["fiche"] = dict({"quoi": resume, "chiffres": [], "sources": [{"nom": "Source fictive", "url": "https://example.org/a/" + i}]}, **fiche)
    a.update(plus)
    return a


EQ = ["Denver Nuggets", "Los Angeles Lakers"]
# Chaque « SPOIL… » est un indice de résultat ou de scénario : il ne doit pas être visible quand il est protégé.
ARTICLES = [
    art("m1", ["matchs"], "SPOILT1 Denver bat les Lakers 187-163", "SPOILR1 Victoire après une remontée de 25 points.",
        ["Nikola Jokic"], EQ, {"contexte": "SPOILF1 187-163."}),
    art("m2", ["matchs"], "SPOILT2 Jokic héroïque en prolongation", "SPOILR2 Le Serbe finit avec 61 points.",
        ["Nikola Jokic"], EQ, {}),
    art("m3", ["matchs"], "SPOILT3 Les Celtics renversent Miami au buzzer", "SPOILR3 Un game winner qui change tout.",
        [], ["Boston Celtics", "Miami Heat"], {}),
    art("b1", ["blessures"], "Jamal Murray touché à la cheville", "Le meneur passera des examens.",
        ["Jamal Murray"], ["Denver Nuggets"], {"contexte": "SPOILF4 Il est sorti lors de la victoire 187-163 de Denver."}),
    art("b2", ["blessures"], "SPOILT5 Jokic, 61 points puis une gêne au genou", "SPOILR5 Il s'est blessé en prolongation.",
        ["Nikola Jokic"], ["Denver Nuggets"], {}),
    art("c1", ["coulisses"], "SPOILT6 LeBron James salue la remontée des siens", "SPOILR6 Les Lakers étaient menés de 20 points.",
        ["LeBron James"], ["Los Angeles Lakers"], {}),
    art("mer", ["mercato"], "Le Magic suivrait un ailier NEUTREMERCATO", "Rien d'officiel pour l'instant.",
        ["Joueur Libre"], ["Orlando Magic"], {},
        rumeur={"dossier": "joueur-libre", "degre": "intéressé", "type": "interet", "insider": "Insider fictif",
                "media": "Média fictif", "joueurs": ["Joueur Libre"], "equipes": ["Orlando Magic"], "resume": "NEUTREPISTE"}),
    art("g1", ["coulisses"], "La semaine des Nuggets", "Retour sur sept jours.", ["Nikola Jokic"], ["Denver Nuggets"],
        format="grand", genre="analyse",
        papier={"chapo": "Un chapô neutre.", "sources": [{"nom": "S", "url": "https://example.org/s"}],
                "sections": [{"intertitre": "Le match", "texte": "SPOILF7 Denver s'est imposé 187-163 après prolongation."}],
                "encadre": {"titre": "Chiffres", "lignes": ["SPOILF8 61 points pour Jokic dans la victoire"]}}),
]
VIDEOS = [{"youtubeId": "AAAAAAAAAAA", "titre": "SPOILV1 Nuggets bat Lakers 187-163", "match": "Denver Nuggets - Los Angeles Lakers, 187-163",
           "date": NUIT, "publie": NUIT + "T07:00:00Z", "chaine": "Chaîne fictive"}]
ARCHIVE = {"maj": J(0), "videos": [{"youtubeId": "BBBBBBBBBBB", "titre": "Résumé SPOILV2 Lakers @ Nuggets, game winner 187-163",
           "publie": J(0) + "T07:00:00Z", "equipes": EQ, "chaine": "NBA"}]}


def donnees(articles=None, **plus):
    d = {"quand": "aujourd'hui", "articles": ARTICLES if articles is None else articles, "videos": VIDEOS}
    d.update(plus)
    return d


def fichiers(data=None, stats=None):
    data = donnees() if data is None else data
    F = {"data.json": data, "data-accueil.json": dict(data, leger=1), "videos/archive.json": ARCHIVE,
         "videos/recentes.json": {"videos": ARCHIVE["videos"]}, "quarantaine.json": {"articles": {}}}
    for n, o in (calendrier() if stats is None else stats).items():
        F[f"stats/{n}.json"] = o
    return F


class Site:
    """Un navigateur neuf qui ne voit que les fichiers du dépôt et les données fictives."""

    def __init__(self, nav, F=None, stockage=None, faute=None, largeur=390, hauteur=844):
        self.nav, self.F, self.stockage, self.faute = nav, fichiers() if F is None else F, stockage or {}, faute or (lambda q: None)
        self.taille, self.erreurs = {"width": largeur, "height": hauteur}, []

    async def __aenter__(self):
        self.ctx = await self.nav.new_context(viewport=self.taille, service_workers="block", locale="fr-FR", timezone_id="Europe/Paris")
        await self.ctx.add_init_script("""(S=>{try{if(sessionStorage.getItem('_init'))return;sessionStorage.setItem('_init','1');
            for(const k in S)localStorage.setItem(k,S[k])}catch(e){}})(%s)""" % json.dumps(self.stockage))
        await self.ctx.route("**/*", lambda r: r.abort())
        await self.ctx.route(BASE + "**", self.sert)
        self.pg = await self.ctx.new_page()
        self.pg.on("pageerror", lambda e: self.erreurs.append(str(e)[:200]))
        return self

    async def __aexit__(self, *x):
        await self.ctx.close()

    async def sert(self, route):
        q = route.request.url.split("#")[0].split("?")[0][len(BASE):] or "index.html"
        k = self.faute(q)
        if k == "503":
            return await route.fulfill(status=503, body="x")
        if k == "illisible":
            return await route.fulfill(body='{"pas fini', content_type="application/json")
        if k == "muet":
            return
        if q in self.F:
            return await route.fulfill(body=json.dumps(self.F[q]), content_type="application/json")
        f = R / q
        if f.is_dir():
            f = f / "index.html"
        if f.is_file() and not q.startswith(("stats/", "data", "videos/", "daily/", "podcasts/")):
            return await route.fulfill(path=str(f), content_type=mimetypes.guess_type(f.name)[0] or "text/plain")
        await route.fulfill(status=404, path=str(R / "404.html"), content_type="text/html")

    async def va(self, h="", attente=1500):
        await self.pg.goto("about:blank")
        await self.pg.goto(BASE + h)
        await self.pg.wait_for_timeout(attente)

    async def texte(self):
        """Tout ce qu'un lecteur voit ou entend : texte visible, libellés d'accessibilité, titre d'onglet."""
        return await self.pg.evaluate("""()=>{const v=e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden';
          const a=[...document.querySelectorAll('[aria-label],[title],[alt]')].filter(v).map(e=>[e.getAttribute('aria-label'),e.getAttribute('title'),e.getAttribute('alt')].filter(Boolean).join(' '));
          return [document.title,document.body.innerText,...a].join('\\n')}""")


# ---------- Accueil : les réglages sont dans le menu de My Catch Up, les matchs dans deux onglets (celui par défaut suit l'heure) ----------
async def ouvrir_reglages(s):
    await s.pg.locator(".mcu-sum").click()
    await s.pg.locator(".mcu-perso").click()


async def matchs(s, onglet):
    await s.pg.locator(f'[data-mx="{onglet}"]').click()
    await s.pg.wait_for_timeout(300)
    # cartes « Ce soir » : on ouvre « Infos » pour lire absents, santé et bilans
    await s.pg.evaluate("document.querySelectorAll('#soir .ap-plus[aria-expanded=false]').forEach(b=>b.click())")


# ---------- Safe Zone ----------
# indices que « Sans score » doit cacher (résultat) et que « Immersion totale » doit cacher en plus (scénario)
RESULTAT = re.compile(r"\b8\d[- ](\d\b|victoires)|\b61,7\b|SPOIL[TRF][123]\b|SPOILF[478]|SPOILV\d|\b187\b|\b163\b")
SCENARIO = re.compile(RESULTAT.pattern + r"|SPOIL[TRF]\d|QZACCROCHE|QZTAG|🔥|\b61 (pts|points)\b|prolongation|remontée|buzzer|game winner|à ne pas rater", re.I)
PAGES = ["", "#/fil", "#/fil/grands", "#/fil/matchs", "#/videos", "#/mon-nba", "#/radar", "#/stats",
         "#/joueur/nikola-jokic", "#/joueur/lebron-james", "#/equipe/denver-nuggets"] + ["#/article/" + a["id"] for a in ARTICLES]
MON = json.dumps({"teams": ["Denver Nuggets", "Boston Celtics"], "players": ["Nikola Jokic", "LeBron James"], "cats": ["matchs"],
                  "last": "2020-01-01T00:00:00Z", "prev": "2020-01-01T00:00:00Z"})


async def parcours_safezone(nav, niveau):
    """Renvoie {page: indices visibles} pour un niveau : 0 désactivée, 1 sans score, 2 immersion totale."""
    st = {"nba:nospoil": "0" if niveau == 0 else "1", "nba:szl": str(max(niveau, 1)), "nba:mon": MON}
    motif = SCENARIO if niveau == 2 else RESULTAT
    vu = {}

    async def releve(nom, s):
        m = sorted({x.group(0) for x in motif.finditer(await s.texte())})
        if m:
            vu[nom] = sorted(set(vu.get(nom, []) + m))

    async with Site(nav, stockage=st) as s:
        for h in PAGES:
            await s.va(h, 1200)
            await releve(h or "accueil", s)
        # Découvrir et chaque onglet de la fiche joueur
        await s.va("", 900)
        for rubrique in ("pick", "watch"):
            await s.pg.evaluate("r=>{DVsec=r;go('daily');dailyPage()}", rubrique)
            await s.pg.wait_for_timeout(900)
            await releve("découvrir " + rubrique, s)
        await s.va("#/joueur/nikola-jokic", 1500)
        onglets = s.pg.locator("#vPlayer [data-dponglet]")
        for k in range(await onglets.count()):
            await onglets.nth(k).click()
            await s.pg.wait_for_timeout(400)
            await releve(f"joueur onglet {k}", s)
        # recherche
        await s.va("", 1200)
        for mot in ("Jokic", "Lakers", "Denver"):
            await s.pg.fill("#q", mot)
            await s.pg.wait_for_timeout(500)
            await releve("recherche " + mot, s)
        # statistiques : chaque onglet
        await s.va("#/stats", 1200)
        for k in range(await s.pg.locator("#view-stats [role=tab], .tabs [role=tab]").count()):
            o = s.pg.locator("#view-stats [role=tab], .tabs [role=tab]").nth(k)
            if await o.is_visible():
                await o.click()
                await s.pg.wait_for_timeout(400)
                await releve(f"stats onglet {k}", s)
        # stories de l'accueil
        await s.va("", 1500)
        n = await s.pg.locator("#stw [data-st]").count()
        for k in range(min(n, 6)):
            await s.va("", 900)
            o = s.pg.locator("#stw [data-st]").nth(k)
            if not await o.is_visible():
                continue
            await o.click()
            for p in range(8):
                await s.pg.wait_for_timeout(350)
                if not await s.pg.locator("#sv").is_visible():
                    break
                await releve(f"story {k}.{p}", s)
                await s.pg.keyboard.press("ArrowRight")
        # My Catch Up : format 30 minutes, tous les écrans
        await s.va("", 1500)
        b = s.pg.locator('[data-cu="quick"][data-v="25"], .mcu-f button:has-text("30")').first
        if await b.count():
            await b.click()
        go = s.pg.locator(".mcu-go").first
        if await go.count():
            await go.click()
            for p in range(45):
                await s.pg.wait_for_timeout(250)
                if not await s.pg.locator("#cu").is_visible():
                    break
                await releve(f"catch-up écran {p}", s)
                for sel in ('#cu [data-cu="go"]', '#cu [data-cu="next"]', '#cu [data-cu="skip"]', '#cu [data-cu="start"]'):
                    c = s.pg.locator(sel).first
                    if await c.count() and await c.is_visible() and await c.is_enabled():
                        await c.click()
                        break
                else:
                    break
        else:
            vu["catch-up"] = ["TEST : bouton de lancement introuvable"]
        if s.erreurs:
            vu["erreurs JavaScript"] = sorted(set(s.erreurs))[:5]
    return vu


async def lecteur_et_feuille(nav):
    """Le lecteur externe prévient avant de s'ouvrir ; la feuille de match ne montre rien avant qu'on le demande."""
    echecs = []
    for niveau, nom in ((1, "sans score"), (2, "immersion totale")):
        async with Site(nav, stockage={"nba:nospoil": "1", "nba:szl": str(niveau), "nba:mon": MON}) as s:
            messages = []

            async def refuse(d):
                messages.append(d.message)
                await d.dismiss()
            s.pg.on("dialog", lambda d: asyncio.ensure_future(refuse(d)))
            await s.va("#/videos", 1800)
            b = s.pg.locator("[data-vp]:visible, [data-rpv]:visible").first
            if not await b.count():
                echecs.append(f"{nom} | vidéos | TEST : aucun bouton vidéo")
                continue
            await b.click()
            await s.pg.wait_for_timeout(600)
            if not messages or "révéler" not in messages[0]:
                echecs.append(f"{nom} | vidéos | pas d'avertissement avant le lecteur externe")
            if await s.pg.locator('iframe[src*="youtube"]').count():
                echecs.append(f"{nom} | vidéos | lecteur ouvert malgré le refus")
            f = s.pg.locator("[data-fm]:visible").first
            if not await f.count():
                echecs.append(f"{nom} | feuille de match | TEST : bouton introuvable")
                continue
            await f.click()
            await s.pg.wait_for_timeout(1200)
            m = sorted({x.group(0) for x in (SCENARIO if niveau == 2 else RESULTAT).finditer(await s.texte())})
            if m:
                echecs.append(f"{nom} | feuille de match | {', '.join(m)}")
            v = s.pg.locator("#fmC [data-sz]")
            if not await v.count():
                echecs.append(f"{nom} | feuille de match | pas de bouton « Afficher »")
                continue
            await v.click()
            await s.pg.wait_for_timeout(600)
            if "187" not in await s.texte():
                echecs.append(f"{nom} | feuille de match | « Afficher » ne révèle pas le score")
    return echecs


async def safezone(nav):
    echecs = await lecteur_et_feuille(nav)
    temoin = await parcours_safezone(nav, 0)
    if "#/fil" not in temoin or not any(k.startswith("catch-up") for k in temoin):
        echecs.append("témoin : sans Safe Zone, les marqueurs devraient être visibles (le test ne verrait rien)")
    for niveau, nom in ((1, "sans score"), (2, "immersion totale")):
        for page, indices in (await parcours_safezone(nav, niveau)).items():
            echecs.append(f"{nom} | {page} | {', '.join(indices)}")
    return echecs


async def pages(nav):
    """Pages vues depuis Google ou un partage : générées à partir des données fictives, dans une copie jetable."""
    echecs = []
    with tempfile.TemporaryDirectory() as tmp:
        T_ = pathlib.Path(tmp)
        (T_ / "scripts").mkdir()
        shutil.copy(R / "scripts/pages.py", T_ / "scripts")
        shutil.copy(R / "scripts/sujets.py", T_ / "scripts")
        shutil.copy(R / "scripts/attribution.py", T_ / "scripts")
        sup = [art("avantmatch", ["matchs"], "AVANTOK Denver reçoit Los Angeles ce soir", "Deux joueurs sont incertains.", equipes=EQ),
               art("avantpiege", ["matchs"], "Denver reçoit Los Angeles ce soir", "Denver avait gagné 187-163.", equipes=EQ),
               art("avantbilan", ["matchs"], "Denver reçoit Los Angeles ce soir", "Sur une série de victoires.", equipes=EQ),
               art("avantcorps", ["matchs"], "SUITEOK Denver reçoit Los Angeles ce soir", "Deux joueurs sont incertains.", equipes=EQ,
                   fiche={"contexte": "SUITECACHEE Denver avait gagné 187-163."})]
        for q, o in fichiers(donnees(ARTICLES + sup)).items():
            (T_ / q).parent.mkdir(parents=True, exist_ok=True)
            (T_ / q).write_text(json.dumps(o), encoding="utf-8")
        (T_ / "photos").mkdir()
        (T_ / "photos/joueurs.json").write_text('{"joueurs":{}}')
        g = subprocess.run([sys.executable, str(T_ / "scripts/pages.py")], capture_output=True, text=True)
        if g.returncode:
            return ["pages | génération impossible : " + g.stderr[-300:]]
        import re as _re
        lire = lambda q: (T_ / q / "index.html").read_text()
        if 'id="art"' in lire("article/avantmatch"):
            echecs.append("avant-match sans résultat : masqué à tort")
        for i in ("avantpiege", "avantbilan"):
            if 'id="art"' not in lire(f"article/{i}"):
                echecs.append(f"{i} : un résultat est lisible sans Safe Zone")
        page = lire("article/avantcorps")
        if 'id="art"' in page or "La suite cite des résultats" not in page or page.index("SUITEOK") > page.index("La suite cite"):
            echecs.append("avant-match avec résultats dans le texte : titre caché ou suite lisible")
        liste = ["article/avantcorps/", "article/avantmatch/", "article/avantpiege/", "article/avantbilan/", "fil/", "radar/", "stats/", "equipe/denver-nuggets/", "joueur/nikola-jokic/"] + [f"article/{a['id']}/" for a in ARTICLES]
        for niveau in (1, 2):
            ctx = await nav.new_context(service_workers="block")
            await ctx.add_init_script(f"localStorage.setItem('nba:szl','{niveau}')")
            await ctx.route("**/*", lambda r: r.abort())

            async def sert(route):
                f = T_ / route.request.url.split("#")[0][len(BASE):] / "index.html"
                await (route.fulfill(path=str(f), content_type="text/html") if f.is_file() else route.fulfill(status=404, body=""))
            await ctx.route(BASE + "**", sert)
            pg = await ctx.new_page()
            for h in liste:
                await pg.goto(BASE + h)
                await pg.wait_for_timeout(150)
                # ce que montrent la page, l'onglet, l'aperçu de partage et le résultat Google
                t = await pg.evaluate("""[document.title,document.body.innerText,...[...document.querySelectorAll('meta[name=description],meta[property^="og:"],script[type="application/ld+json"]')].map(e=>e.content||e.textContent.replace(/"(mainEntityOfPage|url)": *"[^"]*"/g,''))].join('\\n')""")
                m = sorted({x.group(0) for x in RESULTAT.finditer(t)})
                if m:
                    echecs.append(f"niveau {niveau} | page {h} | {', '.join(m)}")
            await ctx.close()
    return echecs


async def donnees_douteuses(nav):
    """Le contrôle écarte le faux score ; le site écarte en plus la date future, le doublon et l'article sans titre."""
    echecs = []
    faux = art("faux", ["matchs"], "DOUTEFAUX Denver l'emporte 150-149", "Résumé.", equipes=EQ)
    ancien = art("rappel", ["matchs"], "DOUTEOK Revanche attendue", "Denver avait gagné 187-163.", equipes=EQ)
    futur = art("futur", ["coulisses"], "DOUTEFUTUR", "x", date="2099-01-01")
    vide = art("vide", ["coulisses"], "", "DOUTEVIDE")
    double = art("mer", ["coulisses"], "DOUTEDOUBLE", "x")
    A = ARTICLES + [faux, ancien, futur, vide, double]
    with tempfile.TemporaryDirectory() as tmp:
        T_ = pathlib.Path(tmp)
        (T_ / "scripts").mkdir()
        (T_ / "stats").mkdir()
        shutil.copy(R / "scripts/quarantaine.py", T_ / "scripts")
        shutil.copy(R / "scripts/verif_articles.py", T_ / "scripts")
        shutil.copy(R / "scripts/identites.py", T_ / "scripts")
        shutil.copy(R / "scripts/chiffres.py", T_ / "scripts")
        shutil.copy(R / "scripts/attribution.py", T_ / "scripts")
        (T_ / "data.json").write_text(json.dumps(donnees(A)), encoding="utf-8")
        (T_ / "stats/calendrier.json").write_text(json.dumps(calendrier()["calendrier"]), encoding="utf-8")
        subprocess.run([sys.executable, "-I", str(T_ / "scripts/quarantaine.py")], capture_output=True)
        Q = json.loads((T_ / "quarantaine.json").read_text())["articles"] if (T_ / "quarantaine.json").is_file() else {}
    if "faux" not in Q:
        echecs.append("quarantaine : le faux score n'est pas écarté")
    for i in ("rappel", "m1", "mer", "g1"):
        if i in Q:
            echecs.append(f"quarantaine : article sain écarté ({i} : {Q[i]})")
    F = fichiers(donnees(A))
    F["quarantaine.json"] = {"articles": Q}
    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/fil", 2000)
        t = await s.texte()
        for mot in ("DOUTEFAUX", "DOUTEFUTUR", "DOUTEVIDE", "DOUTEDOUBLE"):
            if mot in t:
                echecs.append(f"le fil affiche un article à écarter : {mot}")
        for mot in ("DOUTEOK", "NEUTREMERCATO"):
            if mot not in t:
                echecs.append(f"le fil a perdu un article sain : {mot}")
        echecs += ["erreur JavaScript : " + e for e in s.erreurs]
    # sans le fichier de quarantaine, le site fonctionne quand même
    async with Site(nav, faute=lambda q: "503" if q == "quarantaine.json" else None, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/fil", 2500)
        if "NEUTREMERCATO" not in await s.texte():
            echecs.append("quarantaine indisponible : le fil est vide")
    return echecs


def etat(**plus):
    return json.dumps(plus)


async def lit(s, cle="nba:catchup"):
    return await s.pg.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')", cle)


async def lance(s):
    await s.va("", 1800)
    await s.pg.locator(".mcu-go").first.click()
    await s.pg.wait_for_timeout(900)


async def clic(s, action):
    c = s.pg.locator(f'#cu [data-cu="{action}"]').first
    if not (await c.count() and await c.is_visible()):
        return False
    await c.click()
    await s.pg.wait_for_timeout(300)
    return True


def plat(run):
    """Les contenus d'un programme dans l'ordre, cartes groupées ouvertes : une info ou un match regroupé compte comme les autres."""
    L = []
    for i in run["ids"]:
        c = (run.get("compo") or {}).get(i)
        L += [i] if not c or c[0] == "mod" else c[1] if c[0] == "journal" else ["m-" + k for k in c[1]]
    return L


def porte(run, i):
    """La carte du programme qui contient ce contenu."""
    k = i[2:] if i[:2] in ("m-", "v-") else i
    return next((c for c in run["ids"] if c in (i, "m-" + k, "v-" + k) or k in ((run.get("compo") or {}).get(c) or ["", []])[1]), None)


def doublons(run):
    L = plat(run)
    return [i for i in set(L) if L.count(i) > 1]


async def catchup(nav):
    echecs = []

    def vu(cond, msg):
        if not cond:
            echecs.append(msg)

    # première visite : rien de « raté » ; passer n'est pas consulter ; reprise après fermeture et rechargement
    async with Site(nav) as s:
        await s.va("", 1800)
        vu("Tu as raté" not in await s.texte(), "première visite : un faux rattrapage est annoncé")
        await lance(s)
        await clic(s, "next")
        await clic(s, "skip")
        a = (await lit(s))["run"]
        etats = [a["done"].get(i) for i in a["ids"][:3]]
        vu(etats == ["ok", "skip", None], f"états consulté / passé / non consulté : {etats}")
        vu(not doublons(a), f"doublons dans le programme : {doublons(a)}")
        vu(a["ids"][1] not in (await lit(s))["seen"], "un contenu passé est enregistré comme consulté")
        await s.va("", 2800)
        vu("reprendre" in (await s.pg.locator(".mcu-go").first.inner_text()).lower(), "après rechargement : pas de bouton Reprendre")
        await s.pg.locator(".mcu-go").first.click()
        await s.pg.wait_for_timeout(900)
        b = (await lit(s))["run"]
        vu(b["ids"] == a["ids"] and b["done"] == a["done"], "la reprise ne rend pas le même programme et les mêmes états")
        vu(not s.erreurs, f"reprise : {s.erreurs[:2]}")
        garde = await lit(s)
    # un article du programme disparaît entre deux visites
    F = fichiers(donnees([x for x in ARTICLES if x["id"] not in [i for i in plat(garde["run"]) if i in ("b1", "b2", "c1", "mer", "g1")][:2]]))
    async with Site(nav, F, stockage={"nba:catchup": json.dumps(garde)}) as s:
        await lance(s)
        for _ in range(3):
            if not await clic(s, "garder"):
                break
        r = (await lit(s))["run"]
        vu(all(i in r["ids"] or i not in garde["run"]["done"] for i in r["ids"]), "états perdus après un retrait")
        vu(not s.erreurs, f"article retiré pendant un programme : {s.erreurs[:2]}")
        vu("retiré" in await s.texte(), "un article retiré du programme n'est pas signalé")
    # nuits manquées : les soirées sans match ne comptent pas, dix au maximum
    repere = {"nba:catchup": etat(vue=J(7), used=True), "nba:visite": etat(premier=J(30), dernier=J(7))}
    async with Site(nav, fichiers(stats=calendrier(sans_match=(3, 4))), stockage=repere) as s:
        await s.va("", 2000)
        t = await s.texte()
        vu("Tu as raté 4 nuits" in t, "nuits manquées avec deux soirées sans match : on attend 4")
    async with Site(nav, fichiers(stats=calendrier(nuits=20)), stockage={"nba:catchup": etat(vue=J(18), used=True), "nba:visite": etat(premier=J(30))}) as s:
        await s.va("", 2000)
        vu("Tu as raté 10 nuits" in await s.texte(), "retour après 18 jours : on attend les dix dernières nuits")
    # une soirée incomplète n'est jamais comptée comme entièrement rattrapée
    st = calendrier()
    m = st["calendrier"]["calendrier"] if "calendrier" in st["calendrier"] else st["calendrier"]
    m["jours"][J(3)][0].update(sExt=None, sDom=None)
    async with Site(nav, fichiers(stats=st), stockage=repere) as s:
        await lance(s)
        await clic(s, "start")
        for _ in range(60):
            if not await clic(s, "next"):
                break
        v = (await lit(s))["vue"]
        vu(J(8) < v < J(3), f"soirée incomplète du {J(3)} comptée comme rattrapée (repère : {v})")
        vu(not s.erreurs, f"rattrapage : {s.erreurs[:2]}")
    # quinze matchs dans la nuit ; aucune rencontre la dernière nuit
    for nom, cal in (("15 matchs", calendrier(matchs_par_nuit=15, nuits=3)), ("nuit sans match", calendrier(sans_match=(1,)))):
        async with Site(nav, fichiers(stats=cal), stockage={"nba:catchup": etat(min=25)}) as s:
            await lance(s)
            r = (await lit(s) or {}).get("run") or {}
            vu(r.get("ids") and not doublons(r), f"{nom} : programme vide ou en double")
            vu(sum(r.get("secs", {}).values()) <= 25 * 60 * 1.1, f"{nom} : programme plus long qu'annoncé")
            vu(not s.erreurs, f"{nom} : {s.erreurs[:2]}")
    return echecs


async def ouvre_et_parcourt(s, nom, echecs, attendu="NEUTREMERCATO"):
    for h in ("", "#/fil", "#/mon-nba", "#/videos", "#/stats", "#/radar"):
        await s.va(h, 1500)
    await s.va("#/fil", 1500)
    if attendu not in await s.texte():
        echecs.append(f"{nom} : le fil est vide")
    await lance(s)
    if not await s.pg.locator("#cu").is_visible():
        echecs.append(f"{nom} : My Catch Up ne s'ouvre pas")
    if s.erreurs:
        echecs.append(f"{nom} : {sorted(set(s.erreurs))[:2]}")


async def pannes(nav):
    echecs = []
    # stockage du navigateur abîmé : chaque clé contient n'importe quoi
    cles = ["catchup", "mon", "fav", "gardes", "lus", "vbad", "vdur", "visite", "stseen", "szp", "szl", "nospoil", "cltab", "team"]
    for nom, val in (("stockage illisible", "{pas du json"), ("stockage de mauvais type", "null"), ("stockage inattendu", '"x"')):
        async with Site(nav, stockage={"nba:" + k: val for k in cles}) as s:
            await ouvre_et_parcourt(s, nom, echecs)
    async with Site(nav) as s:
        await s.ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('refusé','SecurityError')}})")
        await ouvre_et_parcourt(s, "stockage indisponible", echecs)
    # une source secondaire en panne ne vide pas la page
    for q in ("stats/calendrier.json", "stats/interet.json", "stats/feuilles.json", "videos/archive.json", "data-accueil.json"):
        for k in ("503", "illisible"):
            async with Site(nav, faute=lambda x, q=q, k=k: k if x == q else None) as s:
                await s.va("", 2000)
                await s.va("#/fil", 2000)
                if "NEUTREMERCATO" not in await s.texte():
                    echecs.append(f"{q} {k} : le fil est vide")
                await s.va("#/stats", 1500)
                await s.va("#/videos", 1500)
                if s.erreurs:
                    echecs.append(f"{q} {k} : {s.erreurs[:2]}")
    # les actus indisponibles : message clair, et le bouton Réessayer fonctionne vraiment
    panne = {"oui": True}
    async with Site(nav, faute=lambda q: "503" if panne["oui"] and q.startswith("data") else None) as s:
        await s.va("", 2500)
        if "momentanément indisponibles" not in await s.texte():
            echecs.append("actus en panne : pas de message d'erreur")
        panne["oui"] = False
        await s.pg.locator("#encore").click()
        await s.pg.wait_for_timeout(2500)
        await s.pg.goto(BASE + "#/fil")
        await s.pg.wait_for_timeout(1500)
        if "NEUTREMERCATO" not in await s.texte():
            echecs.append("Réessayer ne recharge pas les actus")
    return echecs


# ---------- Programme du soir ----------
def cal_soir():
    st = calendrier()
    jours = st["calendrier"]["jours"]
    d, lendemain = J(0), J(-1)
    for c in (J(0), J(-1), J(-2)):
        for x in jours.get(c, []):
            x.update(dateParis=(dt.date.fromisoformat(c) + dt.timedelta(days=1)).isoformat(), heure="23h50")
    jours[d] = [{"ext": e, "dom": h, "dateParis": lendemain, "heure": f"0{k}h30", "sExt": None, "sDom": None}
                for k, (e, h) in enumerate([("Atlanta Hawks", "Boston Celtics"), ("Chicago Bulls", "Dallas Mavericks"),
                                            ("Miami Heat", "Orlando Magic"), ("San Antonio Spurs", "Denver Nuggets")], 1)]
    st["effectifs"]["joueurs"]["Victor Wembanyama"] = {"equipe": "San Antonio Spurs"}
    return st


async def programme(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = cal_soir()
    sante = art("sante1", ["blessures"], "Victor Wembanyama ménagé", "Point santé fictif.", ["Victor Wembanyama"], ["San Antonio Spurs"])
    data = donnees(ARTICLES + [sante], diffuseurs={f"{J(0)}|Boston Celtics": "Chaine Fictive"}, absences=[
        {"joueur": "Absent Test", "equipe": "Dallas Mavericks", "date_match": J(0), "source": "Source Test", "url": "https://example.org/a"},
        {"joueur": "Vieil Absent", "equipe": "Dallas Mavericks", "date_match": J(5), "source": "x", "url": "https://example.org/b"},
        {"joueur": "Sans Lien", "equipe": "Dallas Mavericks", "date_match": J(0), "source": "x", "url": "javascript:alert(1)"}])
    mon = json.dumps({"teams": ["Miami Heat"], "players": [], "cats": []})
    for ns in ("1", "0"):
        async with Site(nav, fichiers(data, st), stockage={"nba:nospoil": ns, "nba:mon": mon}) as s:
            await s.va()
            bloc = s.pg.locator("#soir")
            await matchs(s, "soir")
            vu(await bloc.is_visible(), f"programme invisible (nospoil={ns})")
            t = await bloc.inner_text()
            tete = await s.pg.evaluate("[...document.querySelector('#soir .sm').querySelectorAll('[data-team]')].map(b=>b.dataset.team)")
            vu("TON ÉQUIPE" in t and any("Heat" in x for x in tete), "le favori n'est pas en tête")
            vu(await s.pg.evaluate("""(()=>{const c=[...document.querySelectorAll('#soir .sm')],h=document.querySelector('#soir .hs');return c.length==4&&new Set(c.map(x=>x.offsetTop)).size==1&&c.every(x=>x.offsetHeight)&&h.scrollWidth>h.clientWidth})()"""), "programme : pas sur une ligne à faire glisser")
            vu("Chaine Fictive" in t and "Diffuseur non confirmé" in t, "diffuseurs mal affichés")
            vu("Absent Test" in t and "Vieil Absent" not in t and "Sans Lien" not in t, "absences mal filtrées")
            vu("information indisponible" not in t and "Infos santé récentes" in t, "infos santé non reliées au programme")
            vu("Victor Wembanyama" in t, "joueur français non signalé")
            vu("h30" in t and "heure de Paris" in t, "horaire absent")
            if ns == "1":
                vu("soirées masquées" in t and "victoires de suite" not in t, "Safe Zone : bilan ou série non protégé")
                vu(not RESULTAT.search(t), f"Safe Zone : résultat visible {RESULTAT.findall(t)}")
            else:
                vu("victoires de suite" in t, "série non affichée sans Safe Zone")
            vu(not s.erreurs, f"erreurs : {s.erreurs}")
            vu(await s.pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), "débordement horizontal")
    async with Site(nav, fichiers(donnees(), calendrier(nuits=3, sans_match=(0, -1, -2)))) as s:
        await s.va()
        vu(not await s.pg.locator("#soir").is_visible(), "section affichée sans match à venir")
    async with Site(nav, fichiers(donnees(), st), faute=lambda q: "503" if q == "stats/calendrier.json" else None) as s:
        await s.va("", 4000)
        await matchs(s, "soir")
        vu("indisponible" in (await s.pg.locator("#soir").inner_text()), "calendrier en panne : pas d'état indisponible")
    return E


# ---------- Mon NBA ----------
async def mon_nba(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = calendrier()
    for m in st["feuilles"]["matchs"].values():
        for eq in m["equipes"]:
            eq["joueurs"] = [j for j in eq["joueurs"] if j["joueur"] != "Nikola Jokic"]
    for n in range(14, 2, -1):
        st["feuilles"]["matchs"][f"{J(n)}|Denver Nuggets"] = {
            "date": J(n), "ext": "Boston Celtics", "dom": "Denver Nuggets", "sExt": 90, "sDom": 100, "note": "",
            "equipes": [{"equipe": "Denver Nuggets", "joueurs": [{"joueur": "Nikola Jokic", "pts": 40 if n < 8 else 20, "trb": 9, "ast": 8, "mp": "36:00"}], "total": {}},
                        {"equipe": "Boston Celtics", "joueurs": [], "total": {}}]}
    st["feuilles-recentes"] = st["feuilles"]
    data = donnees(absences=[{"joueur": "LeBron James", "equipe": "Los Angeles Lakers", "date_match": J(0), "source": "Source Test", "url": "https://example.org/a"}])
    mon = {"teams": ["Denver Nuggets"], "players": ["Nikola Jokic", "LeBron James"], "cats": [], "prev": "2020-01-01T00:00:00Z", "last": "2020-01-01T00:00:00Z"}
    aller = lambda pg, k: pg.click(f'#vMon .mntabs [data-mtab="{k}"]')
    ouvrir = lambda pg: pg.evaluate("document.querySelectorAll('#vMon details[data-mpli]').forEach(d=>d.open=true)")
    for ns in ("1", "0"):
        async with Site(nav, fichiers(data, st), stockage={"nba:nospoil": ns, "nba:mon": json.dumps(mon)}) as s:
            await s.va("#/mon-nba", 2500)
            pg = s.pg
            vu(await pg.locator("#vMon .mntabs [data-mtab]").count() == 5, "cinq onglets")
            t = (await pg.inner_text("#vMon")).upper()
            vu("MES ARTICLES NON LUS" in t and "DEPUIS TA DERNIÈRE VISITE" not in t, f"Pour moi (nospoil={ns})")
            for k in ("favoris", "fil", "medias", "espace", "moi"):
                await aller(pg, k)
                await pg.wait_for_timeout(700)
                vu(await pg.locator(".mnpan h3").count() >= 1, f"onglet {k} vide (nospoil={ns})")
                vu(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"débordement : onglet {k}")
            await aller(pg, "favoris")
            await ouvrir(pg)
            await pg.wait_for_timeout(1200)
            await ouvrir(pg)
            t = await pg.inner_text("#vMon")
            vu("Forfait annoncé" in t, "forfait sourcé absent")
            vu("aucune information vérifiée" in t or "Santé" in t, "disponibilité inconnue non signalée")
            if ns == "1":
                vu("Tendance" not in t, "Safe Zone : tendance visible avant révélation")
                vu(await pg.locator('[data-sz="team|Denver Nuggets"]').count() == 1, "Safe Zone : forme non protégée")
                await pg.click('[data-sz="player|Nikola Jokic"]')
                await pg.wait_for_timeout(700)
                vu("Tendance" in await pg.inner_text("#vMon"), "tendance absente après révélation")
            else:
                vu("Tendance : 40,0 pts" in t, "tendance fausse ou absente")
                vu(await pg.locator(".mforme i").count() == 5, "forme sur 5 matchs absente")
            vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # articles non lus : ils restent d'une visite à l'autre, jusqu'à la lecture ou « Marquer comme lu »
    stock = {"nba:nospoil": "0", "nba:mon": json.dumps(mon)}
    async with Site(nav, fichiers(data, st), stockage=stock) as s:
        pg = s.pg
        await s.va("#/mon-nba", 2500)
        n = await pg.evaluate("monNonLus().length")
        badge = lambda: pg.evaluate("document.getElementById('monN').textContent")
        vu(n >= 2 and await badge() == str(n), f"badge et non-lus : {n} / {await badge()}")
        await aller(pg, "fil")
        vu(f"Non lus {n}" in await pg.inner_text("#vMon"), "compteur de Mon fil")
        premier = await pg.locator("#vMon .mnart [data-mlu]").first.get_attribute("data-mlu")
        await pg.locator(f'#vMon [data-mlu="{premier}"]').click()
        await pg.wait_for_timeout(500)
        vu(await pg.evaluate("monNonLus().length") == n - 1 and await badge() == (str(n - 1) if n > 1 else ""), "marquer comme lu : compteurs")
        vu(await pg.locator(f'#vMon [data-mart="{premier}"]').count() == 0, "article lu encore dans les non-lus")
        await pg.click('#vMon [data-mlf="tout"]')
        vu(await pg.locator(f'#vMon [data-mart="{premier}"].lu').count() == 1, "article lu absent du fil complet")
        garde = pg.locator(f'#vMon [data-mfav="{premier}"]')
        await garde.click()
        await pg.wait_for_timeout(400)
        await pg.click(f'#vMon [data-mlu="{premier}"]')
        await pg.wait_for_timeout(500)
        vu(await pg.evaluate("monNonLus().length") == n, "remettre en non-lu")
        vu(premier in json.loads(await pg.evaluate("localStorage.getItem('nba:fav')") or "[]"), "sauvegarde perdue avec le statut de lecture")
        await pg.click(f'#vMon [data-mlu="{premier}"]')
        await pg.wait_for_timeout(400)
        await pg.reload()
        await pg.wait_for_timeout(2500)
        vu(await pg.evaluate("monNonLus().length") == n - 1, "statut de lecture perdu au rechargement")
        ids = await pg.evaluate("monNonLus().map(o=>o.id)")
        vu(len(ids) == len(set(ids)), "doublons dans les non-lus")
        # une lecture dans le lecteur retire l'article des non-lus
        await pg.evaluate("id=>marqueLu(id)", ids[0])
        await pg.wait_for_timeout(400)
        vu(ids[0] not in await pg.evaluate("monNonLus().map(o=>o.id)"), "lecture non prise en compte")
        # un article retiré du site après 12 jours reste à lire sur l'appareil
        vu(await pg.evaluate("id=>{nlGarder();items=items.filter(o=>o.id!=id);return monNonLus().some(o=>o.id==id)&&!!article(id)}", ids[1]) if len(ids) > 1 else True, "non-lu perdu quand l'article quitte le site")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # favoris, filtres, médias, préférences
    async with Site(nav, fichiers(data, st), stockage={"nba:nospoil": "1", "nba:mon": json.dumps(dict(mon, players=mon["players"] + ["Stephen Curry"]))}) as s:
        pg = s.pg
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await s.va("#/mon-nba", 2500)
        await pg.click("#vMon .monh [data-madd]")
        vu(await pg.evaluate("document.activeElement.id=='monIn'"), "« + Suivre » n'ouvre pas la saisie")
        await pg.fill("#monIn", "celtics")
        await pg.click('#monSug [data-mtc="Boston Celtics"]')
        vu("Boston Celtics" in await pg.evaluate("MON.teams"), "équipe non ajoutée par la recherche")
        await pg.click('#vMon [data-mcoeur="Boston Celtics"]')
        vu(await pg.evaluate("MON.teams[0]") == "Boston Celtics", "équipe de cœur")
        await pg.click('#vMon .mnsuivi[data-mpr="Stephen Curry"]')
        vu("Stephen Curry" not in await pg.evaluate("MON.players"), "ne plus suivre")
        await aller(pg, "fil")
        await pg.click('#vMon [data-mcat="blessures"]')
        vu(await pg.locator('#vMon [data-mcat="blessures"]').get_attribute("aria-pressed") == "true", "filtre par rubrique")
        await aller(pg, "medias")
        for k in ("videos", "podcasts", "sauves", "tout"):
            await pg.click(f'#vMon [data-mmf="{k}"]')
            await pg.wait_for_timeout(300)
        await pg.click('#vMon [data-mqui="joueurs"]')
        await pg.select_option("#vMon .mnqui", "p:Nikola Jokic")
        await aller(pg, "espace")
        await pg.click("#vMon .mninter[data-msz]")
        await pg.wait_for_timeout(600)
        vu(await pg.evaluate("localStorage.getItem('nba:nospoil')") == "0", "Safe Zone non réglable depuis Mon espace")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # aucun favori : les cinq onglets restent utiles, sans erreur
    async with Site(nav) as s:
        await s.va("#/mon-nba", 2000)
        for k in ("moi", "favoris", "fil", "medias", "espace"):
            await aller(s.pg, k)
            await s.pg.wait_for_timeout(300)
            vu(len(await s.pg.inner_text("#vMon .mnpan")) > 20, f"sans favori : onglet {k} vide")
        vu(await s.pg.evaluate("document.getElementById('monN').textContent") == "" and not s.erreurs, f"sans favori : {s.erreurs}")
    return E


# ---------- Nuit sans match, résultats en retard, favoris en tête ----------
async def sans_match(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    for cas, attendu in (("vide", "Pas de match la nuit dernière"), ("attente", "Résultats en cours de mise à jour"), ("", "")):
        st = calendrier(sans_match=(1,)) if cas == "vide" else calendrier()
        if cas == "attente":
            for x in st["calendrier"]["jours"][J(1)]:
                x.update(sExt=None, sDom=None, dateParis=J(1), heure="00h00")  # commencés, quelle que soit l'heure du test
        async with Site(nav, fichiers(donnees(), st)) as s:
            await s.va("#/", 2500)
            await matchs(s, "nuit")
            visible = await s.pg.is_visible("#nmatch")
            if attendu:
                t = await s.pg.inner_text("#nmatch") if visible else ""
                vu(attendu in t, f"{cas} : bandeau absent ou faux ({t!r})")
                vu("Dernière nuit" in await s.pg.inner_text("#stw"), f"{cas} : My Catch Up sans mention de la dernière nuit")
            else:
                vu(not visible, "bandeau affiché alors que la nuit dernière est à jour")
            vu(not s.erreurs, f"erreurs : {s.erreurs}")
            vu(await s.pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), "débordement horizontal")
    st = calendrier()
    dernier = st["interet"]["nuits"][J(1)][-1]
    mon = {"teams": [dernier["dom"]], "players": [], "cats": []}
    async with Site(nav, fichiers(donnees(), st), stockage={"nba:mon": json.dumps(mon)}) as s:
        await s.va("#/", 2500)
        await matchs(s, "nuit")
        premiere = s.pg.locator("#rvRow .rc").first
        vu(await premiere.get_attribute("data-rk") == dernier["k"], "le match de l'équipe suivie n'est pas en premier")
        vu("TON ÉQUIPE" in (await premiere.inner_text()).upper(), "repère « Ton équipe » absent")
        vu("187" not in await premiere.inner_text(), "Safe Zone : score visible")
    return E


# ---------- Un même événement = une seule carte ----------
async def evenements(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    def a(i, titre, joueur, cats=("blessures",), jours=0, src="Source A", **plus):
        return art(i, list(cats), titre, "Résumé " + i, [joueur], ["Utah Jazz"], {}, date=J(jours), ajouteLe=J(jours) + "T06:00", source=src, **plus)

    A = [a("e1", "Darryn Peterson absent dix jours, précise le club", "Darryn Peterson", jours=0, src="Source B"),
         a("e2", "Darryn Peterson absent une à deux semaines", "Darryn Peterson", jours=1),
         a("f1", "Fait Alpha premier article", "Joueur Alpha", jours=1, fait={"id": "alpha", "apport": "nouveau"}),
         a("f2", "Tout autre titre sans rapport", "Joueur Alpha", src="Source C", fait={"id": "alpha", "apport": "contradiction"}),
         a("s1", "Norman Powell touché au genou droit", "Norman Powell"),
         a("s2", "Les Heat envisagent un échange pour Norman Powell", "Norman Powell", cats=("mercato",)),
         a("x1", "Keyonte George sorti cheville tordue", "Keyonte George", fait={"id": "k1", "apport": "nouveau"}),
         a("x2", "Keyonte George sorti cheville tordue hier", "Keyonte George", fait={"id": "k2", "apport": "nouveau"})]
    d = donnees()
    d["articles"] = A
    d.pop("retenir", None)
    async with Site(nav, fichiers(d), stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/fil", 2500)
        n = lambda i: s.pg.locator(f'#list [data-o="{i}"]').count()
        vu(await n("e1") == 1 and await n("e2") == 0, "même blessure : deux cartes au lieu d'une")
        vu(await n("f2") == 1 and await n("f1") == 0, "même « fait » : non réuni")
        vu(await n("s1") == 1 and await n("s2") == 1, "même joueur, sujets différents : réunis à tort")
        vu(await n("x1") + await n("x2") == 2, "deux « faits » différents réunis")
        chip, total = await s.pg.inner_text('[data-c="tout"]'), await s.pg.inner_text("#lP")
        vu(chip.split()[-1] == total.split()[0], f"compteurs incohérents : {chip!r} / {total!r}")
        t = await s.pg.inner_text('#list [data-o="e1"]')
        vu("2 articles · 2 sources" in t, f"ligne d'événement absente : {t}")
        await s.pg.click('#list [data-o="f2"]')
        await s.pg.wait_for_timeout(600)
        r = await s.pg.inner_text("#rdC")
        vu("Cet événement" in r or "CET ÉVÉNEMENT" in r, "chronologie absente")
        vu("Contradiction" in r and "Au départ" in r and "Source C" in r, f"évolution ou attribution absente : {r[:400]}")
        await s.pg.click('#rdC .evb [data-o="f1"]')
        await s.pg.wait_for_timeout(600)
        vu("Fait Alpha premier" in await s.pg.inner_text("#rdT"), "article précédent non ouvert")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
        vu(await s.pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), "débordement horizontal")
    return E


# ---------- NBA Scout : sous les radars et observation ----------
async def watch(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = calendrier()

    def ligne(nom, mn, pts, trb=4, ast=3):
        return {"joueur": nom, "pts": pts, "trb": trb, "ast": ast, "mp": f"{mn}:00", "fga": 10, "fta": 2, "stl": 0, "blk": 0, "fg3": 1, "fg3a": 3}

    M = {}
    for n in range(16, 0, -1):
        rec = n <= 5
        M[f"{J(n)}|Utah Jazz"] = {"date": J(n), "ext": "Miami Heat", "dom": "Utah Jazz", "sExt": 90, "sDom": 100, "note": "", "equipes": [
            {"equipe": "Utah Jazz", "total": {}, "joueurs": [ligne("Test Montant", 32 if rec else 20, 17 if rec else 7),
                                                            ligne("Test Unsoir", 20, 45 if n == 1 else 6),
                                                            ligne("Test Star", 36, 28 if not rec else 36),
                                                            ligne("Test Peu", 9 if rec else 5, 9 if rec else 2)]}]}
    st["feuilles"] = st["feuilles-recentes"] = {"source": "fictif", "matchs": M}
    async with Site(nav, dict(fichiers(donnees(), st), **{"daily/joueurs.json": daily_fictif()}), stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/stats/watch", 3000)          # ancien lien NBA Watch : mène à NBA Scout
        txt = lambda: s.pg.inner_text("#vDaily")
        etat = lambda: s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:scout')||'{}')")
        vu(await s.pg.locator(".sc-t").count() == 2, f"deux signaux solides dans ce jeu, pas de troisième inventé : {(await txt())[:400]}")
        vu("2 talents aujourd'hui" in await txt() and "3 talents" not in await txt(), "nombre réel de recommandations non affiché")
        t = await txt()
        vu(all(x.lower() in t.lower() for x in ("Nouveau rôle", "Révélation", "Test Montant", "Test Unsoir")), f"signaux absents : {t[:500]}")
        trio = (await etat())["trio"]["L"]
        vu(len({x["n"] for x in trio}) == len(trio) == 2, f"doublon dans le trio : {trio}")
        await s.pg.click('.sc-t [data-scprio] >> nth=1')
        vu((await etat())["prio"]["nom"] == trio[1]["n"], "priorité non enregistrée")
        await s.pg.click('.sc-t [data-scnom="Test Montant"]')
        await s.pg.wait_for_timeout(300)
        await s.pg.wait_for_timeout(1500)
        t = await s.pg.inner_text("#vPlayer")
        vu("son évolution" in t.lower() and "Temps de jeu".lower() in t.lower() and not re.search("undefined|NaN|null", t), f"profil incomplet : {t[:400]}")
        await s.pg.click('#vPlayer [data-scobs="Test Montant"]')
        await s.pg.wait_for_timeout(300)
        t = await txt()
        vu("0 match sur 5" in t and "à observer" in t.lower(), f"observation neuve mal affichée : {t[:300]}")
        await s.pg.click('[data-sconglet="decouverts"]')
        vu(await s.pg.locator(".dp-save").count() == 1, "onglet Découverts absent")
        vu(await s.pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), "débordement horizontal")
        await s.va("", 1500)
        vu((await etat())["trio"]["L"] == trio, "le trio change dans la journée")
        vu(await s.pg.locator("#wat").count() == 0 and await s.pg.locator("#uneH .gfs").count() == 1, "accueil : l'aperçu NBA Scout devait quitter l'accueil")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # cinq matchs réellement joués après la découverte : progression, verdict, prolongation, persistance
    base = lambda pts: {"n": 10, "pts": pts, "trb": 4, "ast": 3, "stl": 0, "blk": 0, "fg3": 1, "min": 20}
    ob = lambda pts, d: {"depuis": J(d), "le": J(d), "src": "Sous les radars", "k": "pts", "duree": 5, "base": base(pts), "matchs": [], "e": "Utah Jazz"}
    vieux = {"obs": {"Test Montant": ob(7, 7), "Test Star": ob(36, 7), "Test Peu": ob(2, 3), "Joueur Absent": ob(10, 7)}}
    async with Site(nav, dict(fichiers(donnees(), st), **{"daily/joueurs.json": daily_fictif()}), stockage={"nba:nospoil": "0", "nba:scout": json.dumps(vieux)}) as s:
        await s.va("#/", 1500)
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.wait_for_timeout(2000)
        await s.pg.click('[data-scvue="coll"]')
        await s.pg.click('[data-sconglet="observes"]')
        await s.pg.wait_for_timeout(500)
        t = await s.pg.inner_text("#vDaily")
        e = (await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:scout'))"))["obs"]
        vu([len(e[n]["matchs"]) for n in ("Test Montant", "Test Star", "Test Peu", "Joueur Absent")] == [5, 5, 2, 0], f"matchs observés : {[(n, len(o['matchs'])) for n, o in e.items()]}")
        statuts = await s.pg.locator(".sc-ob").evaluate_all("L=>Object.fromEntries(L.map(x=>[x.querySelector('b').textContent,x.querySelector('.sc-st').textContent]))")
        vu(statuts == {"Test Montant": "Signal confirmé", "Test Star": "Signal non confirmé", "Test Peu": "Sous observation", "Joueur Absent": "À observer"}, f"statuts : {statuts}")
        vu("dernières évolutions" in t.lower() and not re.search("undefined|NaN|null", t), "historique absent ou valeurs cassées")
        await s.pg.click('[data-scplus="Test Montant"]')
        await s.pg.click('.sc-ob [data-follow="Test Star"]')
        await s.pg.wait_for_timeout(400)
        vu("Test Star" in await s.pg.evaluate("localStorage.getItem('nba:mon')||''"), "suivi Mon NBA non enregistré")
        e = (await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:scout'))"))["obs"]
        vu(e["Test Montant"]["duree"] == 10 and len(e["Test Montant"]["matchs"]) == 6, f"prolongation incorrecte {e}")
        vu(e["Test Montant"]["cycles"] == [{"n": 5, "st": "Signal confirmé"}] and "cycles précédents : 5 matchs, signal confirmé" in (await s.pg.inner_text("#vDaily")).lower(), "conclusion du premier cycle perdue à la prolongation")
        await s.va("#/mon-nba", 1500)
        await s.pg.click('#vMon .mntabs [data-mtab="favoris"]')
        vu("sous observation" in await s.pg.inner_text("#vMon"), "Mon NBA : accès au suivi absent")
        await s.pg.click('#vMon [data-scvue="coll"]')
        await s.pg.wait_for_timeout(500)
        vu(await s.pg.locator(".sc-ob").count() == 4, "Mon NBA ne mène pas au suivi")
        await s.pg.click('[data-scstop="Test Peu"]')
        vu(await s.pg.locator(".sc-ob").count() == 3, "arrêt de l'observation")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    async with Site(nav, dict(fichiers(donnees(), st), **{"daily/joueurs.json": daily_fictif()}), stockage={"nba:nospoil": "1", "nba:scout": json.dumps(vieux)}) as s:
        await s.va("#/", 2000)
        vu("Test Montant" not in await s.pg.inner_text("#hRest"), "Safe Zone : signal Scout visible sur l'accueil")
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.wait_for_timeout(2000)
        t = await s.pg.inner_text("#vDaily")
        vu("masqué" in t and "d'habitude" not in t and "5 derniers matchs" not in t, f"Safe Zone : signaux visibles : {t[-500:]}")
        await s.pg.click('[data-scvue="coll"]')
        await s.pg.click('[data-sconglet="observes"]')
        t = await s.pg.inner_text("#vDaily")
        vu("Signal confirmé" not in t and "depuis la découverte" not in t, "Safe Zone : verdict visible")
        await s.pg.click('.sc [data-sz="scout"]')
        await s.pg.wait_for_timeout(1200)
        vu("Signal confirmé" in await s.pg.inner_text("#vDaily"), "Safe Zone : révélation sans effet")
    # critères propres à chaque profil, petits échantillons, matchs antérieurs, export et import
    typ = lambda ty, base, d=7, **k: dict({"depuis": J(d), "le": J(d), "src": "Daily Pick", "k": "pts", "type": ty, "duree": 5, "base": dict({"n": 10, "pts": 7, "trb": 4, "ast": 3, "min": 20}, **base), "matchs": [], "e": "Utah Jazz"}, **k)
    profils = {"Test Montant": typ("role", {"min": 25, "fga": 9}), "Test Star": typ("scoreur", {"pts": 40, "ts": 0.5}), "Test Unsoir": typ("shooter", {"p3": 0.36, "fg3a": 3}), "Test Peu": typ("souscote", {"pra36": 20}, t=4102444800000)}
    async with Site(nav, dict(fichiers(donnees(), st), **{"daily/joueurs.json": daily_fictif()}), stockage={"nba:nospoil": "0", "nba:scout": json.dumps({"obs": profils})}) as s:
        await s.va("#/", 1500)
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.wait_for_timeout(2000)
        await s.pg.click('[data-scvue="coll"]')
        await s.pg.wait_for_timeout(500)
        statuts = await s.pg.locator(".sc-ob").evaluate_all("L=>Object.fromEntries(L.map(x=>[x.querySelector('b').textContent,x.querySelector('.sc-st').textContent]))")
        vu(statuts == {"Test Montant": "Signal confirmé", "Test Star": "Signal non confirmé", "Test Unsoir": "Signal confirmé", "Test Peu": "À observer"}
           or statuts == {"Test Montant": "Signal confirmé", "Test Star": "Signal non confirmé", "Test Unsoir": "Signal non confirmé", "Test Peu": "À observer"}, f"verdicts par profil, ou matchs antérieurs comptés : {statuts}")
        kpi = await s.pg.inner_text(".sc-kpi")
        vu(kpi.split()[0] == "4" and all(x in kpi.lower() for x in ("découverts", "en cours", "confirmés", "non confirmés")), f"indicateurs personnels : {kpi}")
        await s.pg.click('[data-sconglet="decouverts"]')
        vu(await s.pg.locator(".dp-mini").count() == 4, "historique commun : observés absents des découvertes")
        async with s.pg.expect_download() as dl:
            await s.pg.click("[data-dpexport]")
        export = json.loads(open(await (await dl.value).path()).read())
        vu(set(export["scout"]["obs"]) == set(profils), f"export incomplet : {list(export)}")
        await s.pg.evaluate("()=>localStorage.removeItem('nba:scout')")
        await s.va("#/", 1500)
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.wait_for_timeout(1500)
        await s.pg.click('[data-scvue="coll"]')
        await s.pg.set_input_files("[data-dpimport]", files=[{"name": "c.json", "mimeType": "application/json", "buffer": json.dumps(export).encode()}])
        await s.pg.wait_for_timeout(600)
        vu(set((await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:scout'))"))["obs"]) == set(profils), "import : observations perdues")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # intersaison : aucun signal présenté comme actuel
    vieilles = {k: dict(v, date=J(60)) for k, v in list(M.items())[:1]}
    st2 = dict(st, feuilles={"source": "fictif", "matchs": vieilles}, **{"feuilles-recentes": {"source": "fictif", "matchs": vieilles}})
    async with Site(nav, dict(fichiers(donnees(), st2), **{"daily/joueurs.json": daily_fictif()}), stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/stats/watch", 2500)
        vu(await s.pg.locator(".sc-t").count() == 0 and "reviennent avec la saison" in await s.pg.inner_text("#vDaily"), "intersaison : signaux affichés")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    return E


# ---------- NBA Scout : données partielles, valeurs nulles, petits échantillons, journée ----------
async def calculs(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    async with Site(nav, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/", 1500)
        ev = s.pg.evaluate
        m = """(k,sans)=>Array.from({length:k},(_,i)=>{const x={d:'2026-12-0'+(i+1),min:30,pts:10,trb:5,ast:4,stl:2,blk:1,def:3,tov:2,fg3:2,fg3a:5,fga:10,fta:2};
            for(const [c,n] of Object.entries(sans||{}))if(i<n)x[c]=null;return x})"""
        r = await ev(f"(()=>{{const m={m};return[scMesures(m(5,{{fta:5}})),scMesures(m(5,{{stl:3,def:3}})),scMesures(m(5,{{stl:1,def:1}})),scMesures(m(1,{{}})),scMesures([])]}})()")
        vu(r[0]["ts"] is None and r[0]["pts"] == 10, f"efficacité calculée sans les lancers francs : {r[0]}")
        vu(r[1]["stl"] is None and r[1]["def36"] is None and r[1]["def"] is None, f"moyenne sur trop peu de matchs renseignés : {r[1]}")
        vu(r[2]["stl"] == 2 and r[2]["def"] == 3 and abs(r[2]["stl36"] - 2.4) < .01, f"donnée manquante comptée comme zéro : {r[2]}")
        vu(r[3]["pra36"] is None and r[3]["ts"] is None and r[3]["p3"] is None, f"ratio calculé sur un échantillon trop petit : {r[3]}")
        vu(all(r[4][k] is None for k in ("pts", "min", "ts", "pra", "pra36")), f"liste vide : {r[4]}")
        svg = await ev(f"(()=>{{const m={m};return scCourbe(m(5,{{pts:2}}),'pts')}})()")
        vu(svg.count("<circle") == 3 and ">–</text>" in svg and "non renseigné" in svg and ">0</text>" not in svg, f"graphique : donnée absente tracée comme zéro : {svg[:200]}")
        vu("Données insuffisantes" in await ev(f"(()=>{{const m={m};return scCourbe(m(3,{{pts:2}}),'pts')}})()"), "graphique à un seul point")
        r = await ev(f"""(()=>{{const m={m},o=(ty,base,L)=>scStatut({{type:ty,duree:5,k:'pts',base,matchs:L}})[1],b={{n:10,pts:10,avantPts:8,min:30,ts:.5,stl36:2}};
            return[o('scoreur',{{...b,n:4}},m(5)),o('scoreur',b,m(5,{{pts:4}})),o('inter',b,m(5,{{stl:4}})),o('scoreur',b,m(5)),o('surprise',b,m(5)),o('surprise',{{...b,avantPts:10}},m(5)),o('surprise',{{...b,avantPts:undefined}},m(5))]}})()""")
        vu(r == ["Données insuffisantes"] * 3 + ["Signal confirmé", "Signal confirmé", "Signal non confirmé", "Données insuffisantes"], f"verdicts : {r}")
        r = await ev("[scMetrique('cercle'),scMetrique('inter'),scMetrique('defenseur'),scMetrique('contreur'),scMetrique('passeur'),SCM.def[0]]")
        vu(r == ["blk", "stl", "def", "def", "ast", "Contres + interceptions"], f"métrique défensive par défaut : {r}")
        r = await ev("""(()=>{FEU={};const f=(d,pts)=>({date:d,equipes:[{equipe:'Utah Jazz',joueurs:[{joueur:'Test Trou',mp:'30:00',pts,trb:5,ast:4,stl:null,blk:null,fga:null,fta:null,fg3:null,fg3a:null}]}]});
            for(let i=1;i<=9;i++)FEU[i]=f('2026-11-0'+i,i==3?null:12);const c=watchCalc().find(x=>x.n=='Test Trou');FEU=null;return c?[c.quoi,c.cadre,c.val]:null})()""")
        vu(r is None or not re.search("NaN|null|undefined|à 3 points|défense", " ".join(r)), f"NBA Watch : signal tiré d'une donnée absente : {r}")
        # changement de journée : l'édition attend les résultats consolidés
        cal = """(prete)=>{CAL={jours:{'2026-12-14':[{ext:'Utah Jazz',dom:'Miami Heat',dateParis:'2026-12-15',heure:'01h30',sExt:prete?100:null,sDom:prete?90:null,feuille:prete}]}}}"""
        for instant, prete, attendu, quoi in (("2026-12-15T00:30:00+01:00", False, "2026-12-14", "après minuit"), ("2026-12-15T07:00:00+01:00", False, "2026-12-14", "nuit non consolidée"),
                                              ("2026-12-15T07:00:00+01:00", True, "2026-12-15", "nuit consolidée"), ("2026-12-15T18:00:00+01:00", False, "2026-12-15", "garde-fou de 12 heures"),
                                              ("2026-12-16T07:00:00+01:00", True, "2026-12-15", "nuit sans match, avant 8 h"), ("2026-12-16T09:00:00+01:00", True, "2026-12-16", "nuit sans match, après 8 h")):
            await s.pg.clock.set_fixed_time(dt.datetime.fromisoformat(instant))
            await ev(cal, prete)
            r = await ev("scEdition()")
            vu(r == attendu, f"édition ({quoi}) : {r} au lieu de {attendu}")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # renouvellement du Daily Pick à l'écran, et grand écran
    pick = {"v": 1, "jours": {J(1): {"id": "Q1", "nom": "Test Montant", "cat": "scoreur", "equipe": "Utah Jazz", "poste": "Meneur", "pays": "", "revele": True}}}
    for largeur in (390, 1280):
        async with Site(nav, dict(fichiers(), **{"daily/joueurs.json": daily_fictif()}), stockage={"nba:nospoil": "0", "nba:daily": json.dumps(pick)}, largeur=largeur) as s:
            await s.va("#/", 1500)
            await s.pg.click('.tab[data-go="daily"]' if largeur < 760 else '[data-go="daily"] >> visible=true')
            await s.pg.wait_for_timeout(2000)
            await s.pg.evaluate("j=>{window.scEdition=()=>j;dailyPage()}", J(1))
            vu(await s.pg.locator(".dp-rev").count() == 1 and "après les résultats" in await s.pg.inner_text("#dpCd"), "découverte de l'édition en cours absente")
            await s.pg.evaluate("j=>{window.scEdition=()=>j;dailyPage()}", J(0))
            vu(await s.pg.locator(".dp-rev").count() == 0 and await s.pg.locator(".sc-grid .dp-cat").count() == 10, "pas de renouvellement avec la nouvelle édition")
            vu(await s.pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"débordement horizontal à {largeur} px")
            await s.pg.click('[data-dpsel="surprise"]')
            vu("plus de chances" in await s.pg.inner_text("#vDaily"), "Surprends-moi : pondération non expliquée")
            vu((await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:daily'))"))["jours"] == pick["jours"], "collection modifiée")
            vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # saison en cours recalculée : une valeur absente reste absente
    import importlib.util, tempfile, pathlib
    racine = pathlib.Path(__file__).resolve().parent
    sys.path.insert(0, str(racine))
    spec = importlib.util.spec_from_file_location("dc", racine / "daily_courante.py")
    dc = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(dc)
    with tempfile.TemporaryDirectory() as t:
        t = pathlib.Path(t)
        (t / "stats").mkdir()
        (t / "daily").mkdir()
        j = lambda pts, stl: {"joueur": "Test Trou", "mp": "30:00", "pts": pts, "trb": 5, "ast": 4, "blk": 1, "stl": stl, "tov": 2, "fg": 4, "fga": 9, "fg3": None, "fg3a": None, "ft": 2, "fta": None}
        (t / "stats/feuilles.json").write_text(json.dumps({"matchs": {str(i): {"date": f"2026-11-0{i}", "equipes": [{"equipe": "Utah Jazz", "joueurs": [j(None if i == 1 else 10, None)]}]} for i in range(1, 6)}}))
        (t / "daily/joueurs.json").write_text(json.dumps({"joueurs": [{"id": "Q9", "nom": "Test Trou"}]}))
        dc.R = t
        dc.main()
        l = json.loads((t / "stats/daily-courante.json").read_text())["joueurs"]["Q9"]
        # an, gp, min, pts, reb, ast, blk, stl, tov, fg%, 3pts%, lf%, 3pts tentés, ts%
        vu(l[3] == 10 and l[7] is None and l[10] is None and l[11] is None and l[12] is None and l[13] is None, f"saison : donnée absente comptée comme zéro : {l}")
    return E


# ---------- My Catch Up : fiabilité, états, essentiels, arrivée tardive ----------
async def fiabilite(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    async def parcourt(s, saute=()):
        for _ in range(70):
            r = (await lit(s))["run"]
            i = r["ids"][r["idx"]] if r["ids"] else ""
            if not await clic(s, "skip" if any(porte(r, x) == i for x in saute) else "next"):
                break

    off = art("off", ["mercato"], "Transfert officiel chez les Nuggets", "Annonce officielle du club.", [], ["Denver Nuggets"], {}, une=True)
    D = donnees([off] + [x for x in ARTICLES if x["id"] in ("b1", "mer", "c1")])
    neutre = {"nba:nospoil": "0"}
    plein = qualite_test(calendrier())
    D["quand"] = "aujourd'hui"
    # tout consulté, données complètes : à jour, et le repère avance
    async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:catchup": etat(min=5)})) as s:
        await lance(s)
        await parcourt(s)
        t = await s.pg.inner_text("#cu")
        vu("tu es à jour" in t.lower() and "essentiels couverts : 2/2" in t.lower(), f"programme complet non reconnu : {t[:600]}")
        vu((await lit(s))["vue"] == NUIT, "repère non avancé alors que tout est couvert")
        vu(not s.erreurs, f"complet : {s.erreurs[:2]}")
    # essentiel ignoré : jamais « à jour », le repère ne bouge pas, et on peut compléter seulement l'essentiel
    async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:catchup": etat(min=5, vue=J(2), used=True)})) as s:
        await lance(s)
        await clic(s, "start")
        await parcourt(s, saute=("off",))
        t = (await s.pg.inner_text("#cu")).lower()
        a = (await lit(s))
        vu(a["run"]["done"].get(porte(a["run"], "off")) == "skip" and "tu es à jour" not in t and "encore à voir" in t, f"essentiel ignoré : {t[:300]}")
        vu(a["vue"] == J(2), f"repère avancé malgré un essentiel ignoré : {a['vue']}")
        n = len(a["run"]["ids"])
        await clic(s, "essentiels")
        await parcourt(s)
        a = await lit(s)
        vu(len(a["run"]["ids"]) == n and a["run"]["done"][porte(a["run"], "off")] == "ok" and a["vue"] == NUIT, "compléter l'essentiel : programme reconstruit ou repère bloqué")
        vu(not s.erreurs, f"ignoré : {s.erreurs[:2]}")
    # vidéo non lancée : jamais « regardée » ; lancée : « J'ai regardé »
    async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:catchup": etat(min=15)})) as s:
        await lance(s)
        await clic(s, "start")
        r = (await lit(s))["run"]
        vid = [i for i in r["ids"] if i.startswith("v-")]
        vu(vid, f"aucune vidéo dans le programme de 15 min : {r['ids']}")
        if vid:
            await s.pg.click('#cu [data-cu="plan"]')
            await s.pg.click(f'#cu [data-cu="jump"][data-k="{r["ids"].index(vid[0])}"]')
            await s.pg.wait_for_timeout(300)
            ft = await s.pg.inner_text("#cu .cu-ft")
            vu("sans regarder" in ft.lower(), f"vidéo non lancée : bouton trompeur : {ft!r}")
            await clic(s, "next")
            a = (await lit(s))["run"]
            connu = await s.pg.evaluate("()=>Object.keys(PG.historique()).filter(k=>/^vm?:/.test(k))")
            vu(a["done"][vid[0]] == "nv" and not connu, f"vidéo non regardée enregistrée comme vue : {a['done'].get(vid[0])} {connu}")
        vu(not s.erreurs, f"vidéo : {s.erreurs[:2]}")
    # Safe Zone : un résultat resté masqué n'est pas un essentiel couvert, et rien ne fuit
    async with Site(nav, fichiers(D, plein), stockage={"nba:nospoil": "1", "nba:catchup": etat(min=5)}) as s:
        await s.va("", 1800)
        await s.pg.locator(".mcu-go").first.click()
        await s.pg.wait_for_timeout(900)
        await parcourt(s)
        t = await s.pg.inner_text("#cu")
        a = (await lit(s))["run"]
        vu("mq" in a["done"].values() and "tu es à jour" not in t.lower() and "protégés par la safe zone" in t.lower(), f"Safe Zone : masqué compté comme consulté : {a['done']}")
        m_ = re.search(r"187|163|Triple-double|61 pts", t)
        vu(not m_, f"Safe Zone : résultat visible au bilan : {m_ and t[max(0,m_.start()-120):m_.end()+60]!r}")
        vu(not s.erreurs, f"masqué : {s.erreurs[:2]}")
    # nuit incomplète : une feuille manque, on ne dit pas « à jour »
    st = qualite_test(calendrier())
    d0 = st["calendrier"]["jours"][NUIT][1]
    del d0["feuille"]
    st["feuilles"]["matchs"].pop(f"{NUIT}|{d0['dom']}")
    async with Site(nav, fichiers(D, st), stockage=dict(neutre, **{"nba:catchup": etat(min=5, vue=J(2), used=True)})) as s:
        # à 20 h : avant 17 h 30, une nuit incomplète laisse encore la précédente à l'écran, et ce test dépendrait de l'heure
        await s.pg.clock.set_fixed_time(dt.datetime.combine(AUJ, dt.time(20), ZoneInfo("Europe/Paris")))
        await lance(s)
        await clic(s, "start")
        await parcourt(s)
        t = await s.pg.inner_text("#cu")
        vu("tu es à jour" not in t.lower() and "attendu" in t.lower(), f"nuit incomplète annoncée à jour : {t[:1500]}")
        vu((await lit(s))["vue"] == J(2), "nuit incomplète comptée comme rattrapée")
        vu(not s.erreurs, f"incomplète : {s.erreurs[:2]}")
    # favoris coupés : programme généraliste, sur une nuit comme sur plusieurs
    mon = json.dumps({"teams": [T[4], T[6]], "players": ["Joueur Libre"], "cats": ["coulisses"]})
    for per in ("nuit", "3"):
        async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:mon": mon, "nba:catchup": etat(min=15, boost=False, per=per)})) as s:
            await lance(s)
            await s.va("", 1500)
            await s.pg.locator(".mcu-go").first.click()
            await s.pg.wait_for_timeout(600)
            await s.pg.evaluate("()=>0")
            t = await s.pg.inner_text("#cu")
            vu(not re.search(r"Ton équipe|Ton joueur|Tu suis|Favori|Tes favoris|Tes joueurs et équipes", t, re.I), f"favoris coupés ({per}) : personnalisation visible : {t[:300]}")
            vu(await s.pg.evaluate("cuBoost()") is False, "réglage perdu")
            vu(not s.erreurs, f"favoris ({per}) : {s.erreurs[:2]}")
    # plusieurs nuits : reprise à l'identique, puis un essentiel arrivé après coup s'ajoute sans rien reconstruire
    async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:catchup": etat(min=5, per="3")})) as s:
        await s.va("", 1800)
        await ouvrir_reglages(s)
        await s.pg.wait_for_timeout(600)
        t = await s.pg.inner_text("#cu")
        vu("3 nuits, du" in t and "≈" in t, f"période ou aperçu absents : {t[:400]}")
        await clic(s, "go")
        await clic(s, "start")
        await clic(s, "next")
        await clic(s, "next")
        garde = await lit(s)
    tard = art("tard", ["blessures"], "Saison terminée pour un meneur du Heat", "Rupture confirmée par le club.", [], ["Miami Heat"], {}, une=True, date=J(1), ajouteLe=J(0) + "T09:00")
    async with Site(nav, fichiers(donnees(D["articles"] + [tard]), plein), stockage=dict(neutre, **{"nba:catchup": json.dumps(garde)})) as s:
        await s.va("", 1800)
        await s.pg.locator(".mcu-go").first.click()
        await s.pg.wait_for_timeout(900)
        vu(await clic(s, "actualiser"), f"donnée tardive non proposée : {(await s.pg.inner_text("#cu"))[:300]}")
        a, b = garde["run"], (await lit(s))["run"]
        vu("tard" in b["ids"] and [i for i in b["ids"] if i != "tard"] == a["ids"] and b["done"] == a["done"] and b["ratt"] == a["ratt"], f"actualisation : ordre, états ou période modifiés {a['ids']} / {b['ids']}")
        vu(all(b["secs"][i] == a["secs"][i] for i in a["ids"]), "durées modifiées à la reprise")
        vu(not s.erreurs, f"tardif : {s.erreurs[:2]}")
    # dernière nuit : rien de la veille ni de l'avant-veille, sauf ce qui est arrivé depuis
    vieux = art("vieux", ["blessures"], "Saison terminée pour un pivot du Magic", "Annonce du club.", [], ["Orlando Magic"], {}, une=True, date=J(2), ajouteLe=J(2) + "T20:00")
    veille = art("veille", ["blessures"], "Rupture confirmée pour un ailier du Jazz", "Annonce du club.", [], ["Utah Jazz"], {}, une=True, date=NUIT, ajouteLe=NUIT + "T15:00")
    soiree_ = art("soiree", ["blessures"], "Opération du genou pour un intérieur des Hornets", "Annonce du club.", [], ["Charlotte Hornets"], {}, une=True, date=NUIT, ajouteLe=NUIT + "T21:00")
    arrive = art("arrive", ["blessures"], "Forfait pour la saison d'un arrière des Bulls", "Annonce du club.", [], ["Chicago Bulls"], {}, une=True, date=NUIT, ajouteLe=J(0) + "T08:00")
    for m in (5, 25):
        async with Site(nav, fichiers(donnees(D["articles"] + [vieux, veille, arrive, soiree_]), plein), stockage=dict(neutre, **{"nba:catchup": etat(min=m)})) as s:
            await lance(s)
            ids = plat((await lit(s))["run"])
            vu("soiree" in ids, f"info de la veille au soir absente ({m} min) : {ids}")
            vu("arrive" in ids and "off" in ids, f"dernière nuit ({m} min) : frais manquant {ids}")
            vu("vieux" not in ids and "veille" not in ids, f"contenus d'avant la nuit injectés d'office : {ids}")
            await s.pg.click('#cu [data-cu="plan"]')
            t = (await s.pg.inner_text("#cu")).lower()
            vu("extension facultative" in t, f"extension non proposée ({m} min) : {t[-400:]}")
            await clic(s, "extension")
            ids = plat((await lit(s))["run"])
            t = (await s.pg.inner_text("#cu")).lower()
            vu("vieux" in ids and ids.index("vieux") > max(ids.index("arrive"), ids.index("off")) and "avant la période" in t, f"extension mal placée ou non signalée ({m} min) : {ids}")
            vu(not s.erreurs, f"fenêtre : {s.erreurs[:2]}")
    # complément : ce qui a été proposé un jour précédent ne revient pas
    passe = json.loads(etat(min=25))
    passe["prop"] = {"veille": J(2)}
    async with Site(nav, fichiers(donnees(D["articles"] + [vieux, veille, arrive]), plein), stockage=dict(neutre, **{"nba:catchup": json.dumps(passe)})) as s:
        await lance(s)
        await clic(s, "plan")
        await clic(s, "extension")
        ids = plat((await lit(s))["run"])
        vu("veille" not in ids and "vieux" in ids, f"complément : contenu déjà proposé resservi, ou neuf oublié {ids}")
        vu(not s.erreurs, f"complément : {s.erreurs[:2]}")
    # « Dernière nuit » : un programme laissé en cours la nuit d'avant n'est pas remis en avant, on lance du neuf
    reste = {"night": J(2), "per": "nuit", "min": 5, "ids": ["b1", "off"], "done": {"b1": "ok"}, "idx": 1, "t": 0}
    async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:catchup": etat(min=5, per="nuit", used=True, run=reste)})) as s:
        await s.va("", 2500)
        t = (await s.pg.locator(".mcu").inner_text()).lower()
        vu("reprendre" not in t and "lancer mes 5 min" in t, f"ancienne nuit proposée à la reprise : {t[-300:]}")
        vu(not s.erreurs, f"reprise ancienne : {s.erreurs[:2]}")
    # Daily Pick : on part tirer sa carte, puis on revient au programme au même endroit
    async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:catchup": etat(min=25)})) as s:
        await lance(s)
        r = (await lit(s))["run"]
        k = next((n for n, i in enumerate(r["ids"]) if i.startswith("pick-")), None)
        vu(k is not None, f"pas de Daily Pick dans le programme : {r['ids']}")
        if k is not None:
            await s.pg.click('#cu [data-cu="plan"]')
            await s.pg.click(f'#cu [data-cu="jump"][data-k="{k}"]')
            await s.pg.click('#cu [data-cu="dpick"]')
            await s.pg.wait_for_timeout(600)
            vu(not await s.pg.is_visible("#cu") and await s.pg.is_visible("#cuRetour"), "Daily Pick : aucun moyen de revenir")
            await s.pg.click('#cuRetour [data-cu="retour"]')
            await s.pg.wait_for_timeout(900)
            a = (await lit(s))["run"]
            vu(await s.pg.is_visible("#cu") and a["idx"] == k and a["ids"] == r["ids"] and not await s.pg.locator("#cuRetour").count(), f"retour au programme : {a['idx']} / {k}")
        vu(not s.erreurs, f"retour : {s.erreurs[:2]}")
    # tout revoir : mêmes contenus depuis le premier, rien d'effacé, « déjà vu » signalé
    async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:catchup": etat(min=5)})) as s:
        await lance(s)
        await parcourt(s)
        a = (await lit(s))["run"]
        hist = await s.pg.evaluate("()=>Object.keys(PG.historique()).length")
        vu(await clic(s, "revoir"), "bilan : « Tout revoir » absent")
        b = (await lit(s))["run"]
        vu(b["idx"] == 0 and not b["done"] and set(a["ids"]) <= set(b["ids"]), f"tout revoir : pas depuis le début {a['ids']} / {b}")
        vu(await s.pg.evaluate("()=>Object.keys(PG.historique()).length") >= hist, "tout revoir a effacé l'historique")
        await s.pg.click('#cu [data-cu="plan"]')
        vu("déjà vu" in (await s.pg.inner_text("#cu")).lower(), "tout revoir : contenus vus non signalés")
        # durée annoncée d'un article = temps de lecture de ce que la carte affiche
        ecart = await s.pg.evaluate("""()=>{const r=JSON.parse(localStorage.getItem('nba:catchup')).run,k=Object.keys(r.compo).find(k=>r.compo[k][0]=='journal'),L=r.compo[k][1].map(i=>items.find(x=>x.id==i)||cuFaits(r.ratt||[r.night]).find(x=>x.id==i));
            const n=L.flatMap(o=>[o._t,o._r]).join(' ').trim().split(/\\s+/).length;const f=o=>{const x=o.fiche||{};return(x.analyse||x.contexte||'').split(/\\s+/).filter(Boolean).length/200*60},p=r.plan[k][4],plus=(p>1?f(L[0]):0)+(p>2?L.slice(1).reduce((a,o)=>a+f(o),0):0);return Math.round(r.secs[k]-Math.max(10,Math.round(n/200*60))-2*L.length-Math.round(plus))}""")
        vu(ecart == 0, f"durée d'un article différente de son contenu : {ecart} s")
        await s.pg.click('#cu [data-cu="start"]')
        await clic(s, "next")
        await s.va("", 2200)
        await s.pg.locator('.mcu [data-cu="revoir"]').first.click()
        await s.pg.wait_for_timeout(900)
        c = (await lit(s))["run"]
        vu(c["idx"] == 0 and not c["done"] and await s.pg.is_visible("#cu"), f"accueil : tout revoir ne repart pas du début {c}")
        vu(not s.erreurs, f"revoir : {s.erreurs[:2]}")
    # À revoir : garder depuis le programme, retrouver dans la rubrique, titres protégés
    async with Site(nav, fichiers(D, plein), stockage=dict(neutre, **{"nba:catchup": etat(min=5)})) as s:
        await lance(s)
        await clic(s, "start")
        for _ in range(8):
            if await clic(s, "garde"):
                break
            await clic(s, "next")
        vu(len((await lit(s)).get("aRevoir", [])) == 1, "contenu non gardé")
        await s.va("#/videos", 2000)
        vu(await s.pg.locator("#cuG li").count() == 1, "contenu gardé absent d'À revoir")
        await s.pg.click("#cuG [data-cuot]")
        vu(await s.pg.locator("#cuG li").count() == 0, "retrait impossible")
        vu(not s.erreurs, f"à revoir : {s.erreurs[:2]}")
    return E


# ---------- Les parcours entre rubriques ----------
async def liens(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    devant = """(sel)=>{const e=document.elementFromPoint(innerWidth/2,innerHeight/2);return !!e&&!!e.closest(sel)}"""
    async with Site(nav, stockage={"nba:nospoil": "0"}) as s:
        pg = s.pg
        await s.va("", 2500)
        await pg.locator("#stw button", has_text="Lancer").click()
        await pg.wait_for_timeout(1200)
        lire = pg.locator('#cu .cu-sc [data-cu="read"]:visible')
        for _ in range(30):
            if await lire.count():
                break
            n = pg.locator('[data-cu="next"]:visible, [data-cu="go"]:visible')
            if not await n.count():
                break
            await n.first.click()
            await pg.wait_for_timeout(300)
        await lire.first.click()
        await pg.wait_for_timeout(600)
        vu(await pg.locator("#rdC .jchip[data-team]").count() > 0, "fiche d'article : pas de lien vers l'équipe")
        await pg.locator("#rdC .jchip[data-player]").first.click()
        await pg.wait_for_timeout(800)
        vu(await pg.evaluate(devant, "#vPlayer"), "My Catch Up : la fiche joueur reste cachée")
        await s.va("#/match/%s/los-angeles-lakers" % J(1), 2500)
        nom = pg.locator("#fmC button.plien[data-player]")
        vu(await nom.count() > 0, "feuille de match : noms sans lien")
        if await nom.count():
            await nom.first.click()
            await pg.wait_for_timeout(800)
            vu(await pg.evaluate(devant, "#vPlayer"), "feuille de match : fiche joueur cachée")
        await s.va("#/equipe/denver-nuggets", 2500)
        await pg.click("[data-tsuivre]")
        vu("Denver Nuggets" in (await pg.evaluate("localStorage.getItem('nba:mon')") or ""), "équipe non suivie")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    d = donnees()
    d["articles"] = d["articles"] + [art("r1", ["mercato"], "Le Heat se renseignerait sur Nikola Jokic", "Rumeur fictive.", ["Nikola Jokic"], ["Miami Heat"], {},
                                         rumeur={"type": "transfert", "degre": "interet", "joueurs": ["Nikola Jokic"], "equipes": ["Miami Heat"], "insider": "Insider Test", "dossier": "jokic-heat"})]
    async with Site(nav, fichiers(d), stockage={"nba:nospoil": "0"}) as s:
        pg = s.pg
        await s.va("#/radar", 2500)
        await pg.locator("#vRadar [data-rr-open]").first.click()
        await pg.wait_for_timeout(600)
        c = pg.locator("#rrC .jchip[data-player]")
        vu(await c.count() > 0, "Radar : pas de lien vers le joueur")
        if await c.count():
            await c.first.click()
            await pg.wait_for_timeout(800)
            vu(await pg.evaluate(devant, "#vPlayer"), "Radar : fiche joueur cachée")
        vu(not s.erreurs, f"erreurs (radar) : {s.erreurs}")
    return E


# ---------- Feuille de match en direct (relais simulé) ----------
def match_direct(pts, fini=False, temps="Q3 8:00", periode=3, age=0):
    maj = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(seconds=age)).strftime("%Y-%m-%dT%H:%M:%SZ")
    j = lambda nom, p, reb=2: {"joueur": nom, "mp": "20:00", "pts": p, "trb": reb, "ast": 1, "stl": 0, "blk": 0, "tov": 1, "pf": 1,
                               "fg": 4, "fga": 9, "fg3": 1, "fg3a": 3, "ft": 2, "fta": 2, "plus_minus": 3}
    base = {"date": "2026-12-26", "ext": "Indiana Pacers", "dom": "Utah Jazz", "sExt": pts, "sDom": 49, "fini": fini,
            "periode": 4 if fini else periode, "temps": "Final" if fini else temps, "statut": "Final" if fini else "3rd Qtr"}
    feuille = dict(base, maj=maj, quarts={"ext": [27, 34, pts - 61, None], "dom": [17, 32, 0, None]},
                   equipes=[{"equipe": base["ext"], "joueurs": [j("Pascal Siakam", pts - 10, 11), j("Obi Toppin", 10)]},
                            {"equipe": base["dom"], "joueurs": [j("Lauri Markkanen", 49)]}])
    return base, feuille


async def en_direct(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    etat = {"m": match_direct(64), "appels": 0, "panne": False}
    async with Site(nav) as s:
        pg = s.pg

        async def relais(route):
            etat["appels"] += 1
            if etat["panne"]:
                return await route.abort()
            base, feuille = etat["m"]
            corps = feuille if "/match" in route.request.url else {"maj": feuille["maj"], "matchs": [base]}
            await route.fulfill(body=json.dumps(corps), content_type="application/json", headers={"access-control-allow-origin": "*"})

        await s.ctx.route("https://nba-mercato-direct.dragadu95.workers.dev/**", relais)
        await s.va("", 3000)
        carte = pg.locator('#dG article[data-fm="2026-12-26|Utah Jazz"]')
        vu(await carte.count() == 1, "accueil : la carte en direct n'ouvre pas la feuille")
        couleur = await carte.evaluate("e=>getComputedStyle(e.querySelector('.row')).color")
        vu(couleur != "rgb(17, 18, 20)", "accueil : score écrit en noir sur la carte sombre")
        lu = await carte.aria_snapshot()
        vu("64" not in lu and "49" not in lu and "64" not in await carte.inner_text(), f"Safe Zone : score masqué lisible par VoiceOver : {lu[:200]!r}")
        await carte.click()
        await pg.wait_for_timeout(800)
        vu(await pg.locator("#fmC .szbox").count() == 1 and "64" not in await pg.inner_text("#fmd"), "Safe Zone : le direct s'affiche sans accord")
        await pg.locator("#fmC [data-sz]").click()
        await pg.wait_for_timeout(1500)
        t = await pg.inner_text("#fmC")
        vu("données provisoires" in t and "3e quart-temps · 8:00" in t and "Actualisé à " in t, "direct : statut, heure ou mention provisoire absents")
        await pg.locator('#fmC [data-lvt="b"]').click()
        vu(await pg.locator("#fmC .lv-tag").inner_text() == "DD", "box score : double-double non signalé")
        etat["m"] = match_direct(66)
        await pg.wait_for_timeout(31000)
        vu(await pg.locator("#fmC td.lv-up").count() >= 1 and "66" in await pg.inner_text("#fmC .fh-sc"), "direct : pas d'actualisation ou changement non signalé")
        etat["panne"] = True
        await pg.wait_for_timeout(31000)
        t = await pg.inner_text("#fmC")
        vu("Actualisation impossible" in t and "Siakam" in t, "panne : les dernières données doivent rester, avec un message")
        etat["panne"] = False
        # mi-temps, prolongation, puis source muette (le relais renvoie les derniers scores connus)
        for cas, attendu in ((match_direct(66, temps="Halftime"), "Mi-temps"), (match_direct(100, temps="OT 2:10", periode=5), "Prolongation · 2:10"),
                             (match_direct(100, age=600), "La source ne répond plus")):
            etat["m"] = cas
            await pg.wait_for_timeout(31000)
            t = await pg.inner_text("#fmC")
            vu(attendu in t, f"direct : « {attendu} » absent")
        vu("En direct" not in await pg.inner_text("#fmC .fh-k"), "données anciennes présentées comme du direct")
        td = await pg.locator("#direct").text_content()
        vu("En direct" not in td and "Scores en retard" in td, f"accueil : données anciennes présentées comme du direct : {td[:160]!r}")
        etat["m"] = match_direct(120, fini=True)
        await pg.wait_for_timeout(31000)
        vu("Fin du match" in await pg.inner_text("#fmC"), "fin de match non affichée")
        n = etat["appels"]
        await pg.locator("#fmX").click()
        await pg.wait_for_timeout(32000)
        vu(etat["appels"] - n <= 1, "l'actualisation de la feuille continue après la fin et la fermeture")
        E.extend(s.erreurs)

    # match joué mais pas encore actualisé : il reste à l'accueil avec son score final et sa feuille
    async with Site(nav) as s:
        pg = s.pg
        etat = {}

        async def relais2(route):
            m = etat.get("m")
            if not m:
                return await route.fulfill(body='{"matchs":[]}', content_type="application/json", headers={"access-control-allow-origin": "*"})
            corps = m[1] if "/match" in route.request.url else {"maj": m[1]["maj"], "matchs": [m[0]]}
            await route.fulfill(body=json.dumps(corps), content_type="application/json", headers={"access-control-allow-origin": "*"})

        await s.ctx.route("https://nba-mercato-direct.dragadu95.workers.dev/**", relais2)
        await s.va("", 3000)
        x = await pg.evaluate("""()=>{const n=String(J.scores.date),d=Object.keys(CAL.jours).sort().find(d=>d>n&&CAL.jours[d].some(x=>x.sExt==null));
            const m=d&&CAL.jours[d].find(x=>x.sExt==null);return m&&{date:d,ext:m.ext,dom:m.dom}}""")
        if x:
            base, feuille = match_direct(120, fini=True)
            for o in (base, feuille):
                o.update(x)
            for e, nom in zip(feuille.get("equipes", []), (x["ext"], x["dom"])):
                e["equipe"] = nom
            etat["m"] = (base, feuille)
            await pg.reload()
            await pg.wait_for_timeout(4000)
            await pg.locator('[data-mx="nuit"]').first.click()
            await pg.wait_for_timeout(600)
            carte = pg.locator(f'#dG article[data-fm="{x["date"]}|{x["dom"]}"]')
            vu(await carte.is_visible(), "match terminé non actualisé : absent de l'accueil")
            t = await carte.inner_text()
            vu("terminé" in t.lower() and "Score masqué" in t and "120" not in t, f"match terminé non actualisé, Safe Zone : {t!r}")
            await carte.click()
            await pg.wait_for_timeout(1000)
            await pg.locator("#fmC [data-sz]").click()
            await pg.wait_for_timeout(1500)
            vu("Fin du match" in await pg.inner_text("#fmC") and "120" in await pg.inner_text("#fmC .fh-sc"), "match terminé non actualisé : fiche ou score final absents")
            await pg.locator("#fmX").click()
            await pg.wait_for_timeout(1000)
            vu("120" in await carte.inner_text(), "match terminé non actualisé : score absent de la carte après révélation")
        E.extend(s.erreurs)
    return E


# ---------- Une seule application : mêmes règles partout ----------
async def coherence(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    async with Site(nav) as s:
        pg = s.pg
        await s.va("", 2500)
        cle = await pg.locator("#games article[data-k]").first.get_attribute("data-k")
        vu(await pg.locator(f'#games [data-sz="{cle}"]').count() == 1, "accueil : score non protégé au départ")
        dom = cle.split("|")[1]

        async def aller(h, attente=1500):
            await pg.evaluate("h=>{location.hash=h}", h)
            await pg.wait_for_timeout(attente)

        await pg.evaluate("t=>localStorage.setItem('nba:mon',JSON.stringify({teams:[t],players:[],cats:[]}))", dom)
        await pg.reload()
        await pg.wait_for_timeout(2500)
        await aller("#/mon-nba")
        await pg.locator('#vMon .mntabs [data-mtab="favoris"]').click()
        await pg.evaluate("document.querySelectorAll('#vMon details[data-mpli]').forEach(d=>d.open=true)")
        await pg.wait_for_timeout(500)
        mt = pg.locator("#vMon .mteam").first
        vu(await mt.locator(f'[data-sz="{cle}"]').count() == 1, "Mon NBA : le dernier match n'est pas masqué avec la même règle")
        await pg.locator(f'#vMon [data-sz="{cle}"]:visible').first.click()
        await pg.wait_for_timeout(800)
        vu(await pg.locator("#vMon .mteam .mtl b.v, #vMon .mteam .mtl b.d").count() > 0, "Mon NBA : résultat absent après révélation")
        await aller("#/")
        vu(await pg.locator(f'#games [data-sz="{cle}"]').count() == 0, "score révélé dans Mon NBA mais caché à l'accueil")
        await aller("#/match/%s/%s" % (cle.split("|")[0], dom.lower().replace(" ", "-")), 2000)
        vu("Fin du match" in await pg.inner_text("#fmC") and await pg.locator("#fmC .szbox").count() == 0, "feuille de match : redemande un score déjà révélé")
        await pg.go_back()
        await pg.wait_for_timeout(800)
        await aller("#/videos", 2000)
        vu(await pg.locator(f'#rpl [data-sz="{cle}"]').count() == 0, "À revoir : redemande un score déjà révélé")
        autres = pg.locator("#rpl button[data-sz]", has_text="Voir le score")
        if await autres.count():
            autre = await autres.first.get_attribute("data-sz")
            await autres.first.click()
            await pg.wait_for_timeout(1200)
            vu(await pg.locator(f'#rpl button[data-sz="{autre}"]').count() == 0, "À revoir : le score reste masqué après le clic")
            await aller("#/")
            vu(await pg.locator(f'#games [data-sz="{autre}"]').count() == 0, "score révélé dans À revoir mais caché à l'accueil")
        await aller("#/equipe/" + dom.lower().replace(" ", "-"), 1500)
        t = await pg.inner_text("#vTeam")
        vu("PROCHAIN" in t.upper() and not re.search(r"\b\d\d:\d\d\b", t), "page équipe : heure dans un autre format")
        await aller("#/", 800)
        t = await pg.inner_text("body")
        for mot in ("Voir ce score", "Révéler ce score", "Voir le résultat", "information indisponible"):
            vu(mot not in t, f"libellé non harmonisé : {mot}")
        for route, zone in (("#/fil", "#vList"), ("#/matchs", "#contenu")):
            await aller(route, 1500)
        await aller("#/radar", 2000)
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    code = "".join(p.read_text(encoding="utf-8") for p in sorted((pathlib.Path(__file__).resolve().parent.parent / "js").glob("*.js")))
    for mot in (">Voir ce score<", ">Révéler ce score<", ">Feuille →<", ">Sa fiche →<", ">Fiche →<", "Voir le résultat<"):
        vu(mot not in code, f"libellé non harmonisé : {mot}")
    # ouverture directe de Mon NBA : les matchs apparaissent dès que le calendrier arrive
    mon = json.dumps({"teams": ["Los Angeles Lakers"], "players": [], "cats": []})
    async with Site(nav, stockage={"nba:mon": mon}) as s:
        await s.va("#/mon-nba", 3000)
        await s.pg.click('#vMon .mntabs [data-mtab="favoris"]')
        await s.pg.evaluate("document.querySelectorAll('#vMon details[data-mpli]').forEach(d=>d.open=true)")
        vu("Dernier match" in await s.pg.inner_text("#vMon"), "Mon NBA ouvert directement : matchs absents")
    return E


# ---------- Une rubrique en panne n'arrête pas les autres ----------
# ---------- Centre de match ----------
async def centre_match(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    async with Site(nav) as s:
        pg = s.pg
        await s.va("", 3000)
        k = await pg.evaluate("""()=>{const D=Object.keys(CAL.jours).sort();
            const f=D.filter(d=>CAL.jours[d].some(x=>x.feuille)).pop(),a=D.find(d=>CAL.jours[d].some(x=>x.sExt==null&&aSuivre(x)));
            return [f&&f+"|"+CAL.jours[f].find(x=>x.feuille).dom, a&&a+"|"+CAL.jours[a].find(x=>x.sExt==null&&aSuivre(x)).dom]}""")
        fin, avant = k
        vu(bool(fin), "centre : aucun match terminé avec feuille à tester")
        vu(bool(avant), "centre : aucun match à venir à tester")
        if fin:
            await pg.evaluate("k=>openFm(k)", fin)
            await pg.wait_for_timeout(3000)
            if await pg.locator("#fmC .szbox").count():
                vu(await pg.locator("#fmC .cm-int, #fmC .cm-sc, #fmC .cm-ev").count() == 0, "Safe Zone : intérêt ou scénario visibles avant accord")
                vu(await pg.locator("#fmC [data-mg]").count() == 1, "fiche masquée : impossible de garder le match")
                await pg.locator("#fmC [data-sz]").first.click()
                await pg.wait_for_timeout(2500)
            vu(await pg.locator("#fmC .cm-pg li").count() >= 2, "fiche terminée : progression absente")
            await pg.locator("#fmC [data-mg]").click()
            vu(await pg.evaluate("k=>MG.a(k)", fin), "match gardé : non enregistré")
            await pg.locator('#fmC [data-fmt="b"]').click()
            await pg.wait_for_timeout(500)
            vu(await pg.locator('#fmC [data-mg][aria-pressed="true"]').count() == 1, "match gardé : état perdu en changeant d'onglet")
            await pg.locator("#fmX").click()
            await pg.reload()
            await pg.wait_for_timeout(2500)
            vu(await pg.evaluate("k=>MG.a(k)", fin), "match gardé : perdu au rechargement")
        if avant:
            await pg.evaluate("k=>openFm(k)", avant)
            await pg.wait_for_timeout(2000)
            vu(await pg.locator("#fmC [data-mg]").count() == 1 and await pg.locator("#fmC .cm-pg").count() == 0, "avant-match : bouton absent ou progression prématurée")
        if fin:
            await pg.evaluate("()=>{localStorage.removeItem('nba:progres');localStorage.setItem('nba:mon',JSON.stringify({teams:['Denver Nuggets'],players:[],cats:[]}))}")
            await pg.reload()
            await pg.wait_for_timeout(2500)
            await pg.evaluate("location.hash='#/mon-nba'")
            await pg.wait_for_timeout(2000)
            await pg.click('#vMon .mntabs [data-mtab="espace"]')
            await pg.evaluate("document.querySelectorAll('#vMon details[data-mpli]').forEach(d=>d.open=true)")
            carte = pg.locator(f'#vMon [data-fm="{fin}"]').first
            try:
                await pg.wait_for_function("k=>(document.querySelectorAll('#vMon details').forEach(d=>d.open=true),true)&&[...document.querySelectorAll('#vMon [data-fm]')].some(e=>e.dataset.fm==k&&e.innerText.includes('à consulter'))", arg=fin, timeout=8000)
            except Exception:
                pass
            vu(await carte.count() == 1 and "à consulter" in await carte.inner_text(), "Mon NBA : le match gardé n'est pas à consulter")
            vu("Mes matchs à regarder" in await pg.inner_text("#vMon"), "Mon NBA : Mon espace sans les matchs gardés")
        r = await pg.evaluate("""()=>[cmScenario("Denver Nuggets","Utah Jazz",[20,25,30,35],[35,25,20,20]),cmScenario("Denver Nuggets","Utah Jazz",[20,null],[10,3]),cmScenario("Denver Nuggets","Utah Jazz",[25],[20])]""")
        vu(any("15 points de retard" in x for x in r[0]) and r[1] == [] and r[2] == [], f"scénario : faits faux ou inventés {r!r}")
        E.extend(s.erreurs)
    return E


# ---------- NBA Pulse ----------
async def nba_pulse(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    sig = lambda n, e, t, f, j=False: {"joueur": n, "equipe": e, "type": t, "texte": "Texte d'essai.", "force": f, "jeune": j, "saison": 20,
                                       "recent": {"du": "2026-12-01", "au": "2026-12-20", "n": 5}, "chiffres": [["Points", 22.0, 12.0, 11.0]]}
    donnees = {"au": "2026-12-20", "joueurs": [sig("Nikola Jokic", "Denver Nuggets", "progression", 3), sig("Victor Wembanyama", "San Antonio Spurs", "serie", 2, True)],
               "equipes": [{"equipe": "Utah Jazz", "type": "difficulte", "texte": "En difficulté.", "force": 1, "saison": 20,
                            "recent": {"du": "2026-12-01", "au": "2026-12-20", "n": 10}, "chiffres": [["Victoires", 2, 5, None]]}]}
    async with Site(nav) as s:
        pg = s.pg
        await s.ctx.route("**/stats/pulse.json*", lambda r: r.fulfill(body=json.dumps(donnees), content_type="application/json"))
        await s.va("", 2500)
        await pg.evaluate("location.hash='#/stats'")
        await pg.wait_for_timeout(2000)
        zone = pg.locator("#vStats section[data-pu]")
        vu(await zone.locator(".pu-c").count() == 0 and await zone.locator('[data-sz="pulse"]').count() == 1, "Safe Zone : tendances visibles sans accord")
        await zone.locator('[data-sz="pulse"]').click()
        await pg.wait_for_timeout(1000)
        vu(await zone.locator(".pu-c").count() == 3, "tendances absentes après accord")
        await zone.locator('[data-puvoir="equipes"]').click()
        await pg.wait_for_timeout(600)
        vu(await zone.locator(".pu-c").count() == 1 and "Jazz" in await zone.inner_text(), "filtre Équipes")
        await zone.locator('[data-puvoir="jeunes"]').click()
        await pg.wait_for_timeout(600)
        vu(await zone.locator(".pu-c").count() == 1 and "Wembanyama" in await zone.inner_text(), "filtre Jeunes")
        await zone.locator("[data-pobs]").click()
        await pg.wait_for_timeout(2500)
        vu(await pg.evaluate("()=>!!scEtat().obs['Victor Wembanyama']") and "Sous observation" in await zone.inner_text(), "Observer depuis Pulse : non relié à NBA Scout")
        await pg.evaluate("()=>localStorage.setItem('nba:mon',JSON.stringify({teams:[],players:['Nikola Jokic'],cats:[]}))")
        await pg.evaluate("()=>localStorage.setItem('nba:nospoil','0')")
        await pg.reload()
        await pg.wait_for_timeout(2500)
        await pg.evaluate("location.hash='#/mon-nba'")
        await pg.wait_for_timeout(2000)
        t = await pg.inner_text("#vMon")
        vu(await pg.locator("#vMon .pu-c").count() == 1 and "Texte d'essai" in t, "Mon NBA : tendances des favoris absentes ou non filtrées")
        await pg.click('#vMon .mntabs [data-mtab="favoris"]')
        await pg.evaluate("document.querySelectorAll('#vMon details[data-mpli]').forEach(d=>d.open=true)")
        vu("tes joueurs observés" in (await pg.inner_text("#vMon")).lower(), "Mon NBA : joueur observé non relié")
        E.extend(s.erreurs)
    return E


# ---------- Radar : opérations à plusieurs joueurs ----------
async def radar_operations(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    async with Site(nav) as s:
        pg = s.pg
        await s.va("", 2500)
        r = await pg.evaluate("""()=>{const r=(degre,de,vers,joueurs,resume,statut)=>({degre,type:"transfert",equipes:[de,vers],joueurs,resume,insider:"Essai",media:"Essai",dossier:joueurs.join(),...(statut?{statut}:{})});
          const a=(id,date,rumeur)=>({id,date,source:"Essai",titre:id,resume:id,url:"https://example.org/"+id,categories:["mercato"],equipes:[],joueurs:[],rumeur});
          const W="Washington Wizards",G="Golden State Warriors",garde=items;
          const essai=L=>{items=L;return radarOperations()};
          const accord=[a("a1","2026-12-29",[r("attendu",W,G,["Anthony Davis"],"Accord."),r("attendu",G,W,["Draymond Green","Moses Moody"],"Avec un premier tour 2032.")])];
          const out={accord:essai(accord),
            confirme:essai(accord.concat(a("a2","2026-12-30",[r("officiel",W,G,["Anthony Davis"],"Officiel."),r("officiel",G,W,["Draymond Green","Moses Moody"],"Officiel.")]))),
            partiel:essai(accord.concat(a("a2","2026-12-30",[r("officiel",W,G,["Anthony Davis"],"Officiel.")]))),
            abandon:essai(accord.concat(a("a3","2026-12-30",[r("attendu",W,G,["Anthony Davis"],"Rompu.","abandonnee")]))),
            hypotheses:essai([a("h","2026-12-29",[r("pourrait",W,G,["Anthony Davis"],"Peut-être."),r("pourrait",G,W,["Draymond Green"],"Peut-être.")])]),
            cibles:essai([a("c","2026-12-29",[r("attendu",W,G,["Anthony Davis","Moses Moody"],"Cibles.")])])};
          items=garde;return out}""")
        vu(len(r["accord"]) == 1 and len(r["accord"][0]["joueurs"]) == 3 and r["accord"][0]["statut"] == "Rapportée, pas officielle", "échange croisé non réuni")
        vu(r["accord"] and r["accord"][0]["choix"] == ["un premier tour 2032"], "choix de draft cité non repris")
        vu(len(r["confirme"]) == 1 and r["confirme"][0]["statut"] == "Confirmée", "opération confirmée : doublon ou statut faux")
        vu(len(r["partiel"]) == 1 and r["partiel"][0]["statut"] != "Confirmée", "confirmation partielle présentée comme complète")
        vu(len(r["abandon"]) == 1 and r["abandon"][0]["statut"] == "Abandonnée", "abandon non signalé")
        vu(r["hypotheses"] == [] and r["cibles"] == [], "hypothèses ou cibles alternatives réunies en opération")
        E.extend(s.erreurs)
    return E


# ---------- Radar en cercle : aucun dossier caché sous un autre ----------
async def radar_cercle(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    d = donnees()
    d["articles"] = d["articles"] + [art(f"o{i}", ["mercato"], f"Officiel {i}", "Annonce.", [n], [t], {},
                                         rumeur={"type": "transfert", "degre": "officiel", "joueurs": [n], "equipes": [u, t], "dossier": f"o{i}"})
                                     for i, (n, u, t) in enumerate((("Joueur Un", "Utah Jazz", "Miami Heat"), ("Joueur Deux", "Denver Nuggets", "Chicago Bulls"), ("Joueur Trois", "Phoenix Suns", "Orlando Magic")))]
    async with Site(nav, fichiers(d), stockage={"nba:nospoil": "0"}) as s:
        pg = s.pg
        await s.va("#/radar", 2500)
        vu(await pg.locator("#rrRad").count() == 1, "le cercle n'est pas la vue principale")
        # chaque rond et chaque nom reçoivent bien le toucher, et chaque dossier dessiné reste atteignable
        r = await pg.evaluate("""async()=>{const vus=new Set(),caches=[];
          const sel='#rrRad .rr-dot,#rrRad .rr-gr',n=document.querySelectorAll(sel).length;
          for(let i=0;i<n;i++){const b=document.querySelectorAll(sel)[i];b.scrollIntoView({block:'center'});const R=b.getBoundingClientRect(),h=document.elementFromPoint(R.x+R.width/2,R.y+R.height/2);
            if(!h||!h.closest('[data-rr-sel]'))caches.push(b.getAttribute('aria-label'));b.click();document.querySelectorAll('#rrPrev [data-rr-open]').forEach(x=>vus.add(x.dataset.rrOpen))}
          return{caches,vus:[...vus]}}""")
        vu(not r["caches"], f"ronds recouverts : {r['caches']}")
        vu({"joueur-un", "joueur-deux", "joueur-trois"} <= set(r["vus"]), f"officiels inaccessibles au centre : {r['vus']}")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    return E


# ---------- Radar : évolution, radar par joueur, analyse ----------
async def radar_evolution(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    def r(i, jour, joueur, de, vers, degre, insider="Insider A", statut="", heure="08:00"):
        x = {"dossier": joueur, "degre": degre, "type": "transfert", "joueurs": [joueur], "equipes": [de] + ([vers] if vers else []), "insider": insider, "media": "Média", "resume": f"{joueur} : {degre} {vers}."}
        if statut:
            x["statut"] = statut
        return art(i, ["mercato"], f"{joueur} {i}", "Résumé.", [joueur], [de], {}, rumeur=x, date=J(jour), ajouteLe=J(jour) + "T" + heure)

    U, H, M, K, C, B = "Utah Jazz", "Miami Heat", "Denver Nuggets", "New York Knicks", "Chicago Bulls", "Boston Celtics"
    A = [r("m1", 5, "Monte Haut", U, H, "pourrait"), r("m2", 2, "Monte Haut", U, H, "attendu", "Insider B"),
         r("d1", 5, "Recul Net", U, K, "attendu"), r("d2", 2, "Recul Net", U, K, "intéressé", "Insider B"),
         r("s1", 5, "Reste Là", U, C, "intéressé"), r("s2", 2, "Reste Là", U, C, "intéressé"),
         r("n1", 2, "Info Neuve", U, H, "intéressé"), r("n0", 10, "Info Neuve", U, H, "intéressé", "Insider B"),
         r("c1", 4, "Dément Fort", U, B, "intéressé"), r("c2", 1, "Dément Fort", U, B, "intéressé", statut="contredite"),
         r("g1", 6, "Grand Joueur", M, H, "intéressé"), r("g2", 3, "Grand Joueur", M, K, "pourrait"), r("g3", 2, "Grand Joueur", M, C, "attendu", "Insider B"),
         ]
    for i, jour, degre in (("e1", 5, "attendu"), ("e2", 2, "officiel")):
        a_ = r(i, jour, "Échange Un", U, M, degre, "")
        a_["rumeur"] = [a_["rumeur"], r(i, jour, "Échange Deux", M, U, degre, "")["rumeur"]]
        a_["joueurs"] = ["Échange Un", "Échange Deux"]
        A.append(a_)
    A += [r(f"f{i}", 1, f"Foule Numéro{i}", U, [H, K, C, B][i % 4], "pourrait") for i in range(12)]
    async with Site(nav, fichiers(donnees(A)), stockage={"nba:nospoil": "0"}) as s:
        pg = s.pg
        await s.va("#/radar", 2500)
        som = await pg.inner_text("#rrSom")
        vu("2 progressions" in som and "2 reculs" in som and "1 officiel" in som, f"résumé 7 jours : {som!r}")
        vu(await pg.locator('.rr-traj.progression[data-cle="monte-haut"]').count() == 1, "progression sans trajectoire")
        vu(await pg.locator('.rr-traj.recul[data-cle="recul-net"]').count() == 1, "recul documenté sans trajectoire")
        vu(await pg.locator('.rr-traj[data-cle="reste-la"], .rr-traj[data-cle="info-neuve"]').count() == 0, "mouvement inventé sur un niveau inchangé")
        vu("1 échange officiel" in await pg.inner_text("#rrRad"), "un échange à deux joueurs doit compter pour une opération")
        await pg.click('[data-rr-per="1"]')
        som = await pg.inner_text("#rrSom")
        vu("0 progression" in som and "0 officiel" in som, f"résumé 24 h : {som!r}")
        vu(await pg.locator(".rr-traj.progression").count() == 0, "trajectoire hors période")
        await pg.click('[data-rr-per="3"]')
        vu("2 progressions" in await pg.inner_text("#rrSom"), "résumé 3 jours")
        # aucun dossier perdu dans la foule, disposition identique après actualisation
        vu(await pg.locator("#rrRad .rr-gr").count() >= 1, "pas de regroupement quand c'est dense")
        pos = "()=>JSON.stringify([...document.querySelectorAll('#rrRad .rr-dot')].map(b=>[b.dataset.rrSel,b.style.left,b.style.top]).sort())"
        avant = await pg.evaluate(pos)
        await s.va("#/radar", 2500)
        await pg.click('[data-rr-per="3"]')
        vu(await pg.evaluate(pos) == avant, "la disposition change à l'actualisation")
        # radar d'un joueur, filtres et période conservés au retour
        await pg.select_option("#rrEq", U)
        await pg.evaluate("document.querySelector('#rrRad [data-rr-sel=\"grand-joueur\"]')?.click()")
        await pg.select_option("#rrEq", "all")
        await pg.select_option("#rrEq", M)
        await pg.click('#rrRad .rr-dot[data-rr-sel="grand-joueur"]')
        await pg.click('#rrTit [data-rr-focus]')
        t = await pg.inner_text("#rrTit")
        vu("PISTES DE" in t.upper() and await pg.locator("#rrRad .rr-dot").count() == 3, f"radar par joueur : {t}")
        await pg.click('#rrRad .rr-dot[data-rr-sel="grand-joueur|New York Knicks"]')
        vu("New York Knicks" in await pg.inner_text("#rrPrev"), "franchise touchée sans justification")
        await pg.click('#rrTit [data-rr-focus]')
        vu(await pg.evaluate("document.querySelector('#rrEq').value") == M and await pg.get_attribute('[data-rr-per="3"]', "aria-pressed") == "true", "retour : filtre ou période perdus")
        vu("MARCHÉ NBA" in (await pg.inner_text("#rrTit")).upper(), "retour au radar global")
        await pg.select_option("#rrEq", "all")
        # analyse du dossier
        await pg.evaluate("radarDossier('monte-haut')")
        t = await pg.inner_text("#rrC")
        vu("ÉVOLUTION DU DOSSIER" in t.upper() and "DESTINATIONS ÉVOQUÉES" in t.upper() and "de « Pourrait » à « Attendu »" in t, f"analyse : {t[:500]}")
        vu(await pg.locator("#rrC .rr-gr7 path").count() == 1 and "rien n'est tracé avant" in t, "graphique des paliers")
        vu(await pg.evaluate("document.querySelector('#rrC .rr-pq dd').textContent") == "2", "insiders cités")
        await pg.click("#rrC .rr-cmp")
        await pg.wait_for_timeout(400)
        vu(not await pg.locator("#rrOv").is_visible() and "PISTES DE HAUT" in (await pg.inner_text("#rrTit")).upper(), "comparer sur le radar")
        # la même largeur de barre pour le même niveau
        await pg.evaluate("radarDossier('grand-joueur')")
        r_ = await pg.evaluate("[...document.querySelectorAll('#rrC .rr-dest li')].map(l=>l.querySelectorAll('i.on').length)")
        vu(sorted(r_) == [1, 2, 3], f"barres de niveau : {r_}")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # finitions : bulles, filtres, retour arrière, comparaison, dates
    async with Site(nav, fichiers(donnees(A)), stockage={"nba:nospoil": "0"}) as s:
        pg = s.pg
        await s.va("#/radar", 2500)
        await pg.click("#rrRad .rr-gr")
        vu(await pg.locator("#rrPrev [data-rr-open]").count() >= 1 and not s.erreurs, f"bulle de regroupement muette : {s.erreurs}")
        await pg.click('#rrSom [data-rr-sel="#officiel"]')
        vu(await pg.locator("#rrPrev .rr-op").count() == 1 and await pg.locator("#rrPrev .rr-l").count() == 0, "officiels : l'échange n'est pas réuni")
        await pg.click('[data-rr-d="attendu"]')
        som = await pg.inner_text("#rrSom")
        vu("0 officiel" in som and "0 recul" in som and "Attendu ✕" in som, f"compteurs non filtrés : {som!r}")
        vu(await pg.locator('#rrRad .rr-dot:not(.rr-off)[aria-pressed="true"]').count() == 1, "sélection hors du niveau filtré")
        await pg.click("#rrSom .rr-fd")
        vu("1 officiel" in await pg.inner_text("#rrSom"), "filtre non retiré")
        await pg.click('#rrRad .rr-dot[data-rr-sel="grand-joueur"]')
        t = await pg.inner_text("#rrPrev")
        vu(all(x in t for x in ("Évolution", "Dernière info", "Source publiée")), f"dates de la carte : {t!r}")
        await pg.click("#rrTit [data-rr-focus]")
        vu(await pg.locator(".rr-conc button").count() == 3 and "3 PISTES EN CONCURRENCE" in (await pg.inner_text(".rr-conc")).upper(), "comparaison des destinations")
        await pg.click(".rr-conc button >> nth=1")
        vu(await pg.locator('.rr-conc button[aria-pressed="true"]').count() == 1, "destination comparée non sélectionnée")
        # dossier, retour du navigateur, puis retour au marché
        await pg.click("#rrPrev .rr-fc [data-rr-open]")
        t = await pg.inner_text("#rrC")
        vu("Publication de sa source" in t and "Dernière information reçue" in t, "dates de l'analyse")
        await pg.evaluate("history.back()")
        await pg.wait_for_timeout(500)
        vu(not await pg.locator("#rrOv").is_visible() and "PISTES DE" in (await pg.inner_text("#rrTit")).upper(), "retour : le radar du joueur est perdu")
        await pg.click("#rrPrev .rr-fc [data-rr-open]")
        await pg.click("#rrX")
        await pg.wait_for_timeout(500)
        vu("PISTES DE" in (await pg.inner_text("#rrTit")).upper(), "croix : le radar du joueur est perdu")
        await pg.evaluate("history.back()")
        await pg.wait_for_timeout(500)
        vu("MARCHÉ NBA" in (await pg.inner_text("#rrTit")).upper() and await pg.evaluate("location.hash") == "#/radar", "retour au marché")
        # retour depuis l'article source : le dossier revient
        await pg.evaluate("radarDossier('monte-haut')")
        await pg.evaluate("document.querySelectorAll('#rrC details').forEach(d=>d.open=true)")
        await pg.click("#rrC [data-rr-art]")
        await pg.wait_for_timeout(500)
        await pg.evaluate("history.back()")
        await pg.wait_for_timeout(600)
        vu(await pg.locator("#rrOv").is_visible(), "retour d'un article : dossier perdu")
        vu(not s.erreurs, f"finitions : {s.erreurs}")
    # échange passé connu du journal, et chaque publication gardée dans la chronologie
    F = fichiers(donnees([r("g1", 3, "Passé Connu", "LA Clippers", "", "pourrait", "Insider A"), r("g2", 2, "Passé Connu", "LA Clippers", "", "pourrait", "Insider B")]))
    F["radar-journal.json"] = {"rumeurs": [{"id": "x", "article": "", "date": J(20), "joueurs": ["Passé Connu"], "equipes": ["Denver Nuggets", "LA Clippers"], "degre": "officiel", "type": "transfert", "media": "ESPN", "url": "https://example.org/x"}]}
    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/radar", 2000)
        await s.pg.evaluate("radarDossier('passe-connu')")
        await s.pg.wait_for_timeout(700)
        t = await s.pg.inner_text("#rrC")
        vu("arrivé des Nuggets le" in t and "Échange officiel : des Nuggets aux Clippers" in t, f"échange passé absent : {t[:600]}")
        vu(await s.pg.locator("#rrC .rr-faits li").count() == 3, "chronologie : une publication manque")
        vu(not s.erreurs, f"passé : {s.erreurs}")
    # deux écritures d'un même nom : un seul joueur, un seul échange, même quand l'effectif arrive après
    W, G = "Washington Wizards", "Golden State Warriors"
    x = r("p1", 2, "Anthony Davis", W, G, "officiel", "")
    x["rumeur"] = [x["rumeur"], r("p1", 2, "Kristaps Porzingis", G, W, "officiel", "")["rumeur"]]
    x["joueurs"] = ["Anthony Davis", "Kristaps Porzingis"]
    B_ = [x, r("p2", 3, "Kristaps Porziņģis", G, W, "attendu")]
    async with Site(nav, fichiers(donnees(B_)), stockage={"nba:nospoil": "0"}) as s:
        pg = s.pg
        await s.va("#/radar", 2500)
        for essai in ("sans effectif", "effectif arrivé"):
            await pg.click('#rrRad .rr-centre')
            vu("1 échange officiel" in await pg.inner_text("#rrRad") and "1 officiel" in await pg.inner_text("#rrSom"), f"{essai} : échange compté deux fois")
            noms = await pg.locator("#rrPrev .rr-op li").all_inner_texts()
            vu(len(noms) == 2 and await pg.locator("#rrPrev .rr-l").count() == 0, f"{essai} : doublon {noms}")
            await pg.evaluate("()=>{NOM_SRC.eff.set('kristaps porzingis','Kristaps Porziņģis');nomsUnifier()}")
            await pg.wait_for_timeout(500)
        vu(await pg.evaluate("radarSuivis(['Kristaps Porzingis'],[],true).length") == 1, "Mon NBA : dossier en double")
        vu(await pg.evaluate("radarEvolution('2000-01-01').length") == 1, "My Catch Up : l'échange en plusieurs entrées")
        vu(not s.erreurs, f"noms : {s.erreurs}")
    # petit écran : rien ne se recouvre, rien ne déborde
    for L in (320, 390):
        async with Site(nav, fichiers(donnees(A)), stockage={"nba:nospoil": "0"}, largeur=L) as s:
            await s.va("#/radar", 2500)
            x = await s.pg.evaluate("""()=>{const R=[...document.querySelectorAll('#rrRad .rr-dot,#rrRad .rr-gr,#rrRad .rr-lb:not(.rr-lc)')].map(b=>[b.textContent+b.dataset.rrSel,b.getBoundingClientRect(),b.dataset.rrSel,b.classList.contains('rr-lb')]),o=[];
              R.forEach((a,i)=>R.slice(i+1).forEach(b=>{if(a[2]==b[2]&&a[3]!=b[3])return;const A=a[1],B=b[1],w=Math.min(A.right,B.right)-Math.max(A.left,B.left),h=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(w>8&&h>8)o.push(a[0]+' / '+b[0])}));
              return{o,l:document.documentElement.scrollWidth}}""")
            vu(not x["o"], f"recouvrements à {L} px : {x['o'][:4]}")
            vu(x["l"] <= L, f"débordement à {L} px : {x['l']}")
    # sans donnée : dit clairement, rien d'inventé
    async with Site(nav, fichiers(donnees([ARTICLES[0]])), stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/radar", 2000)
        vu("Pas de rumeur classée" in await s.pg.inner_text("#vRadar"), "radar vide non expliqué")
        vu(not s.erreurs, f"radar vide : {s.erreurs}")
    # données anciennes : plus rien d'actif, et l'historique conservé reste consultable
    vieux = [r("v1", 11, "Vieux Dossier", U, H, "intéressé")]
    F = fichiers(donnees(vieux))
    F["radar-journal.json"] = {"rumeurs": [{"id": "z#0", "article": "z", "date": J(30), "joueurs": ["Vieux Dossier"], "equipes": [U, K], "degre": "pourrait", "insider": "Ancien", "url": "https://example.org/z"}]}
    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/radar", 2000)
        vu(await s.pg.locator("#rrRad .rr-dot").count() == 0 and "Aucun dossier actif" in await s.pg.inner_text("#rrPrev"), "vieille rumeur montrée comme active")
        await s.pg.evaluate("radarDossier('vieux-dossier')")
        await s.pg.wait_for_timeout(600)
        await s.pg.evaluate("document.querySelectorAll('#rrC details').forEach(d=>d.open=true)")
        t = await s.pg.inner_text("#rrC")
        vu("Plus anciennement (1)" in t and "Ancien" in t, f"journal non relu : {t[-300:]}")
        vu(not s.erreurs, f"journal : {s.erreurs}")
    return E


# ---------- Maturation : un score révélé l'est partout, aucun match provisoire pendant le chargement ----------
async def maturation(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = {"nba:nospoil": "1", "nba:szl": "1"}
    async with Site(nav, stockage=st) as s:
        await s.va("#/fil")
        lire = "()=>[...document.querySelectorAll('#list .mf-h')].map(e=>e.innerText)"
        avant = await s.pg.evaluate(lire)
        vu(avant and "187" not in " ".join(avant), f"Le fil : score masqué au départ : {avant}")
        cle = await s.pg.evaluate("document.querySelector('#list .mf-f').dataset.fm")
        await s.pg.evaluate("k=>openFm(k)", cle)
        await s.pg.wait_for_timeout(500)
        await s.pg.locator("#fmC [data-sz]").first.click()
        await s.pg.wait_for_timeout(800)
        apres = " ".join(await s.pg.evaluate(lire))
        vu("187" in apres, f"Le fil : score révélé dans la feuille, encore masqué : {apres}")
        vu(await s.pg.evaluate("k=>matchVu(k)&&!matchMasque(k)", cle), "règle commune")
        autres = await s.pg.evaluate("k=>Object.entries(CAL.jours).flatMap(([d,L])=>L.map(x=>d+'|'+x.dom)).filter(c=>c.slice(0,10)==k.slice(0,10)&&c!=k&&!matchMasque(c))", cle)
        vu(not autres, f"un match révélé en dévoile d'autres : {autres}")
        texte = await s.pg.evaluate("document.querySelector('#list').innerText")
        vu(not re.search(r"SPOIL[TR][123]\b", texte), "révéler un score ne révèle pas les articles")
        vu(await s.pg.evaluate("d=>{RV.add('cal|'+d);return Object.values(CAL.jours[d]).every(x=>!matchMasque(d+'|'+x.dom))}", cle[:10]), "soirée révélée depuis le calendrier : partout")
        vu(not s.erreurs, f"erreurs : {s.erreurs}")
    # calendrier qui tarde : un état de chargement, jamais la liste partielle de secours
    secours = {"date": NUIT, "matchs": [{"ext": EQ[0], "dom": EQ[1], "sExt": 101, "sDom": 99}]}
    async with Site(nav, fichiers(donnees(scores=secours)), faute=lambda q: "muet" if q == "stats/calendrier.json" else None) as s:
        await s.va()
        n = await s.pg.evaluate("[document.querySelectorAll('#games article[data-k]').length,(document.querySelector('#games .nattend')||{}).textContent||'']")
        vu(n[0] == 0 and "Chargement" in n[1], f"match provisoire affiché avant le calendrier : {n}")
    async with Site(nav, fichiers(donnees(scores=secours)), faute=lambda q: "503" if q == "stats/calendrier.json" else None) as s:
        await s.va()
        vu(await s.pg.evaluate("document.querySelectorAll('#games article[data-k]').length") == 1, "calendrier en panne : le secours reste affiché")
    # onglet « La nuit » : les affiches à venir ne s'ajoutent jamais au nombre de matchs de la nuit
    async with Site(nav) as s:
        await s.va("", 2500)
        await s.pg.evaluate("""()=>{document.querySelectorAll('#rvRow>.rc').forEach(e=>e.remove());
            const g=$('games');g.insertAdjacentHTML('beforeend','<article class="game soon" data-k="x|y"></article>'.repeat(3))}""")
        await s.pg.wait_for_timeout(500)
        n = await s.pg.evaluate("[document.querySelectorAll('#games article[data-k]:not(.soon)').length,$('mxN').textContent]")
        vu(n[0] > 0 and n[1].split()[-1] == str(n[0]), f"onglet « La nuit » : nombre de matchs faux : {n}")
    # la vente d'une franchise est un fait majeur ; un « rachat » de contrat n'en est pas un
    async with Site(nav) as s:
        await s.va("", 2500)
        n = await s.pg.evaluate("""()=>{const n=(titre,c)=>RECO.importance({id:'x'+titre,titre,resume:'',categories:[c],joueurs:[],equipes:[]});
            return[n('Lakers : un repreneur signe pour 12,5 milliards','coulisses'),n('Un vétéran se positionne en cas de rachat','mercato'),n('Le club en cas de rachat','coulisses'),RECO.ESSENTIEL]}""")
        vu(n[0] >= n[3] and n[1] < n[3] and n[2] < n[3], f"importance des faits hors terrain : {n}")
    # un dossier mercato antérieur à l'officialisation d'un transfert de son titre le dit
    async with Site(nav, stockage={"nba:nospoil": "0"}) as s:
        await s.va("", 1500)
        r = await s.pg.evaluate("""()=>{const d={genre:"dossier",date:"2026-12-29",titre:"Tant que Zed Test n'a pas bougé",joueurs:["Zed Test","Autre Nom"]},
          deal=(date,j)=>({date,rumeur:[{degre:"officiel",type:"transfert",joueurs:[j]}]});const out=[];
          for(const a of [deal("2026-12-31","Zed Test"),deal("2026-12-20","Zed Test"),deal("2026-12-31","Autre Nom")]){items.push(a);out.push(avantOfficiel(d)!="");items.pop()}return out}""")
        vu(r == [True, False, False], "dossier antérieur à l'officialisation : %s" % r)
    # pendant un direct, « Les Français cette nuit » montre la soirée en cours et non les matchs de la veille
    async with Site(nav, stockage={"nba:nospoil": "1"}) as s:
        await s.va("", 2000)
        await s.pg.evaluate("""()=>{const p=new Date(Date.now()-6e5).toLocaleString("sv-SE",{timeZone:"Europe/Paris"}),d="2099-01-01";
          CAL={jours:{[d]:[{ext:"San Antonio Spurs",dom:"Washington Wizards",heure:p.slice(11,16).replace(":","h"),dateParis:p.slice(0,10),sExt:null,sDom:null}]}};
          EFF[nrm("Victor Wembanyama")]="San Antonio Spurs";J.scores={date:"2000-01-01",matchs:[]};
          document.getElementById("mx").dataset.on="nuit";document.getElementById("games").appendChild(document.createElement("i"))}""")
        await s.pg.wait_for_timeout(500)
        t = await s.pg.evaluate("(document.getElementById('frH')||{}).textContent||''")
        vu("cette nuit" in t and "Wembanyama" in t and "Spurs – Wizards" in t, "Français pendant un direct : %s" % t[:160])
    return E


RUBRIQUES = ["programme", "a-revoir", "fil", "stats", "watch", "equipe", "stories", "mon-nba", "audio", "match", "live", "direct", "radar", "catch-up", "recherche"]


async def modules(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    racine = pathlib.Path(__file__).resolve().parent.parent
    r = subprocess.run([sys.executable, str(racine / "scripts" / "versions.py"), "--verifier"], capture_output=True, text=True)
    vu(r.returncode == 0, "versions des fichiers : " + (r.stderr or r.stdout).strip())
    for nom in RUBRIQUES:
        async with Site(nav) as s:
            await s.ctx.route(re.compile(r"/js/%s\.js" % nom), lambda q: q.fulfill(body="throw new Error('panne simulée')", content_type="text/javascript"))
            await s.va("", 2200)
            etat = await s.pg.evaluate("[document.querySelectorAll('#hRest [data-o]').length, document.querySelectorAll('#games article').length, document.body.classList.contains('boot')]")
            vu(etat[0] > 0 and etat[1] > 0 and not etat[2], f"panne de « {nom} » : l'accueil ne s'affiche plus ({etat})")
    return E


# ---------- Morning Ready : état de la nuit, cohérence, reprise, Safe Zone ----------
sys.path.insert(0, str(R / "scripts"))
import matin as MR  # noqa: E402
PARIS = ZoneInfo("Europe/Paris")


def heure(h, m=0):
    return dt.datetime.combine(AUJ, dt.time(h, m), PARIS)


def nuit_test(total=4, dispo=None, **k):
    """Données fictives d'une nuit de « total » matchs dont « dispo » ont un score, avec son contrôle qualité."""
    dispo = total if dispo is None else dispo
    st = calendrier(matchs_par_nuit=total, nuits=4)
    cal = st["calendrier"]
    for d, L in cal["jours"].items():
        for x in L:
            if x["sExt"] is not None:
                x["feuille"] = True
    for x in cal["jours"][NUIT][dispo:]:
        cle = f'{NUIT}|{x["dom"]}'
        x.update(sExt=None, sDom=None, feuille=False)
        st["interet"]["nuits"][NUIT] = [m for m in st["interet"]["nuits"][NUIT] if m["k"] != cle]
        st["feuilles"]["matchs"].pop(cle, None)
    for x in cal["jours"][NUIT][:dispo]:
        x.update(k)
    return qualite_test(st)


def qualite_test(st):
    st["qualite"] = {"jeux": {}, "soirees": {d: dict(MR.couverture(d, L, st["feuilles"]["matchs"]), statut="confirmee")
                                             for d, L in st["calendrier"]["jours"].items() if L}}
    return st


async def releve_bloc(s):
    await s.pg.wait_for_selector(".mcu small.mr", timeout=6000)
    return await s.pg.evaluate("[matinee().etat, document.querySelector('.mcu').innerText]")


async def morning(nav):
    echecs = []

    def vu(cond, msg):
        if not cond:
            echecs.append(msg)

    def site(st, quand=None, **k):
        class S(Site):
            async def __aenter__(self):
                await super().__aenter__()
                await self.ctx.clock.set_fixed_time(quand or heure(10))
                return self
        return S(nav, fichiers(stats=st), **k)

    def python(st, quand):
        jours = st["calendrier"]["jours"]
        d = MR.cible(jours, quand)
        c = MR.couverture(d, jours.get(d, []), st["feuilles"]["matchs"])
        return MR.etat(d, jours.get(d, []), c, quand)

    sans = calendrier(nuits=4, sans_match=(1,))
    qualite_test(sans)
    reporte = nuit_test(4, 3)
    reporte["calendrier"]["jours"][NUIT][3]["note"] = "Postponed"
    qualite_test(reporte)
    double = nuit_test(4, 4)
    double["calendrier"]["jours"][NUIT].append(dict(double["calendrier"]["jours"][NUIT][0]))
    contra = nuit_test(4, 4)
    cle = next(k for k in contra["feuilles"]["matchs"] if k.startswith(NUIT))
    contra["feuilles"]["matchs"][cle] = dict(contra["feuilles"]["matchs"][cle], sExt=101)
    qualite_test(contra)
    cas = [  # nom, données, instant, état attendu, texte attendu
        ("nuit complète", nuit_test(12), heure(10), "prete", "12/12 résultats disponibles"),
        ("nuit partielle récente : la précédente reste", nuit_test(12, 9), heure(10), "prete", "12/12 résultats disponibles"),
        ("nuit partielle persistante", nuit_test(12, 9), heure(22), "retard", "Dernières données fiables disponibles"),
        ("matchs en cours : la précédente reste", nuit_test(12, 3), heure(3), "prete", "12/12 résultats disponibles"),
        ("scores provisoires : la précédente reste", nuit_test(4, sourceScore="BALLDONTLIE", prov=True), heure(10), "prete", "4/4 résultats disponibles"),
        ("feuilles manquantes", nuit_test(4, feuille=False), heure(22), "prete", "4 feuilles à venir"),
        ("match reporté", reporte, heure(10), "prete", "3/3 résultats disponibles"),
        ("nuit sans match", sans, heure(10), "sans", "Pas de match cette nuit"),
        ("doublon au calendrier", double, heure(10), "prete", "4/4"),
        ("sources contradictoires", contra, heure(10), "actu", "provisoire"),
    ]
    for nom, st, quand, attendu, texte in cas:
        async with site(st, quand) as s:
            await s.va("", 2200)
            e, t = await releve_bloc(s)
            vu(e == attendu, f"{nom} : état {e}, attendu {attendu}")
            # le script juge la nuit commencée, le bloc peut afficher la précédente
            vu("la précédente reste" in nom or python(st, quand) == attendu, f"{nom} : le script donne {python(st, quand)}, attendu {attendu}")
            vu(texte.lower() in t.lower(), f"{nom} : « {texte} » absent de {t!r}")
            vu(not re.search(r"187|163", t), f"{nom} : un score apparaît dans le bloc")
            vu(await s.pg.locator(".mcu .m>button").count() == 4 and await s.pg.locator(".mcu-go").count() == 1, f"{nom} : durées ou bouton absents")
            vu(not s.erreurs, f"{nom} : {s.erreurs[:2]}")

    # arrivée progressive puis correction, sans recharger la page
    st = nuit_test(12, 3)
    async with site(st, heure(22), stockage={"nba:catchup": etat(min=25), "nba:mon": json.dumps({"teams": [T[0]], "players": [], "cats": []})}) as s:
        await lance(s)
        await clic(s, "start")
        for _ in range(60):
            if not await clic(s, "next"):
                break
        fin = await s.texte()
        vu("Tu es à jour" not in fin and "n’est pas complète" in fin, "nuit partielle : la fin du programme annonce « à jour »")
        avant = await lit(s)
        await clic(s, "close")
        s.F.update(fichiers(stats=nuit_test(12)))
        s.F["stats/calendrier.json"]["maj"] = J(0) + "T09:00:00"
        await s.pg.evaluate("load()")
        await s.pg.wait_for_timeout(2500)
        e, t = await releve_bloc(s)
        vu(e == "prete" and "12/12" in t, f"arrivée progressive : {e} {t!r}")
        n = await s.pg.evaluate("[games.length, INT.nuits[J.scores.date].length, new Set(INT.nuits[J.scores.date].map(x=>x.k)).size]")
        vu(n == [12, 12, 12], f"accueil et recommandations non alignés après arrivée : {n}")
        b = s.pg.locator('.mcu-go[data-cu="complement"]')
        vu(await b.count() == 1, "complément non proposé")
        if await b.count():
            await b.click()
            await s.pg.wait_for_timeout(900)
            apres = await lit(s)
            a, r = avant["run"], apres["run"]
            vu(all(r["done"].get(i) == v for i, v in a["done"].items()), f"complément : progression perdue {[i for i,v in a['done'].items() if r['done'].get(i)!=v]}")
            vu(not doublons(r), f"complément : doublons {doublons(r)}")
            neufs = [i for i in r["ids"] if i not in r["done"]]
            vu(neufs and not set(neufs) & set(avant["seen"]), f"complément : contenus déjà vus reproposés ({neufs})")
            await clic(s, "close")
        # correction d'un résultat
        c = nuit_test(12)
        x = c["calendrier"]["jours"][NUIT][0]
        x.update(sExt=100, sDom=99)
        c["calendrier"]["maj"] = J(0) + "T09:30:00"
        s.F.update(fichiers(stats=c))
        await s.pg.evaluate("load()")
        await s.pg.wait_for_timeout(2500)
        v = await s.pg.evaluate("d=>{const m=games.find(g=>g.dom==d),r=INT.nuits[J.scores.date].filter(x=>x.dom==d);return[m.sExt,m.sDom,r.length,r[0].sExt,r[0].sDom]}", x["dom"])
        vu(v == [100, 99, 1, 100, 99], f"correction non répercutée : {v}")
        # calendrier devenu indisponible : on garde les dernières données valides et on le dit
        s.faute = lambda q: "503" if q == "stats/calendrier.json" else None
        await s.pg.evaluate("load()")
        await s.pg.wait_for_timeout(2500)
        e, t = await releve_bloc(s)
        vu(e == "retard" and await s.pg.evaluate("games.length") == 12, f"source perdue : {e}, dernières données non conservées")
        vu(not s.erreurs, f"actualisation : {s.erreurs[:2]}")

    # recommandations indisponibles : jamais « Prête »
    async with site(nuit_test(4), faute=lambda q: "503" if q == "stats/interet.json" else None) as s:
        await s.va("", 2500)
        e, t = await releve_bloc(s)
        vu(e == "actu", f"recommandations indisponibles : {e}")

    # relais : un seul score final arrivé avant les stats, la nuit partielle s'affiche en provisoire
    st = nuit_test(4, 0)
    async with site(st, heure(22)) as s:
        await s.va("", 2200)
        m = st["calendrier"]["jours"][NUIT][0]
        await s.pg.evaluate("m=>{DIRECT=[m];promouvoir();apply(J,true)}", {"date": NUIT, "dom": m["dom"], "ext": m["ext"], "sExt": 90, "sDom": 80, "fini": True, "periode": 4})
        await s.pg.wait_for_timeout(500)
        v = await s.pg.evaluate("[J.scores.date,matinee().dispo,matinee().prov,matinee().etat,INT.nuits[J.scores.date].length]")
        vu(v == [NUIT, 1, 1, "retard", 1], f"relais partiel : {v}")

    # nuit partielle : les rechargements ne transforment jamais un match non joué en 0-0
    async with site(nuit_test(12, 3), heure(22)) as s:
        await s.va("", 2200)
        for _ in range(2):
            await s.pg.evaluate("load()")
            await s.pg.wait_for_timeout(2000)
        v = await s.pg.evaluate("[matinee().dispo,CAL.jours[J.scores.date].filter(x=>x.sExt==null&&x.sDom==null).length,games.filter(g=>g.sExt===0).length]")
        vu(v == [3, 9, 0], f"rechargement d'une nuit partielle : matchs non joués altérés {v}")

    # résultat corrigé : la feuille périmée est relue, et n'alimente plus les recommandations entre-temps
    with tempfile.TemporaryDirectory() as tmp:
        T_ = pathlib.Path(tmp)
        for d in ("scripts", "stats"):
            (T_ / d).mkdir()
        for f in ("stats.py", "interet.py"):
            shutil.copy(R / "scripts" / f, T_ / "scripts")
        c = calendrier(nuits=2)
        x = c["calendrier"]["jours"][NUIT][0]
        x.update(sExt=120, sDom=110)
        cle = f'{NUIT}|{x["dom"]}'
        (T_ / "stats/calendrier.json").write_text(json.dumps(c["calendrier"]), encoding="utf-8")
        (T_ / "stats/feuilles.json").write_text(json.dumps(c["feuilles"]), encoding="utf-8")
        r = subprocess.run([sys.executable, str(T_ / "scripts/interet.py")], capture_output=True, text=True)
        assert r.returncode == 0, r.stderr[-600:]
        n = json.loads((T_ / "stats/interet.json").read_text())["nuits"][NUIT]
        e = [m for m in n if m["k"] == cle]
        vu(len(e) == 1 and (e[0]["sExt"], e[0]["sDom"]) == (120, 110), f"recommandation sur une feuille périmée : {e}")
        for J_ in c["calendrier"]["jours"].values():
            for m in J_:
                m["box"] = ""
        L = c["calendrier"]["jours"][NUIT]
        L[0]["box"] = "/boxscores/x.html"
        code = ("import json,sys,os;sys.path.insert(0,'scripts');import stats as S;lus=[];"
                "S.calendrier=lambda a,b:json.load(open('stats/calendrier.json'))['jours'];"
                "S.feuille=lambda l:lus.append(l);S.classement=lambda:None;S.main();print('LUS',len(lus))")
        (T_ / "stats/calendrier.json").write_text(json.dumps(c["calendrier"]), encoding="utf-8")
        r = subprocess.run([sys.executable, "-c", code], cwd=T_, capture_output=True, text=True)
        vu("LUS 1" in r.stdout, f"feuille d'un résultat corrigé non relue : {r.stdout[-200:]} {r.stderr[-200:]}")

    # la Safe Zone « dernière nuit » reste calée sur la dernière nuit complète
    async with site(nuit_test(4, 1), heure(22)) as s:
        await s.va("", 2200)
        v = await s.pg.evaluate("d=>[J.scores.date,szProt(d),szProt(J.scores.date)]", J(2))
        vu(v == [NUIT, True, True], f"nuit partielle : la nuit précédente n'est plus protégée ({v})")

    # ordinateur
    async with site(nuit_test(12, 9), largeur=1280, hauteur=800) as s:
        await s.va("", 2200)
        await releve_bloc(s)
        vu(await s.pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), "ordinateur : la page déborde")
    for largeur in (320, 390):
        async with site(nuit_test(12, 9), largeur=largeur) as s:
            await s.va("", 2200)
            await releve_bloc(s)
            vu(await s.pg.evaluate("[...document.querySelectorAll('.mcu,.mcu .k,.mcu .n')].every(e=>e.scrollWidth<=e.clientWidth+1||e.classList.contains('mcu'))&&document.documentElement.scrollWidth<=innerWidth"), f"mobile {largeur} : débordement")

    # changements d'heure (États-Unis et Europe ne basculent pas le même jour)
    from stats import heure_paris
    for jour, attendu in ((dt.date(2026, 10, 24), "01h00"), (dt.date(2026, 10, 25), "00h00"), (dt.date(2026, 11, 1), "01h00"),
                          (dt.date(2027, 3, 14), "00h00"), (dt.date(2027, 3, 28), "01h00")):
        h = heure_paris(jour, "7:00p")[0]
        vu(h == attendu, f"heure de Paris le {jour} : {h}, attendu {attendu}")
    return echecs


# ---------- My Progress : mémoire de consultation commune ----------
async def progres(nav):
    echecs = []

    def vu(cond, msg):
        if not cond:
            echecs.append(msg)

    ouvert = {"nba:nospoil": "0"}
    etat_de = lambda s, i: s.pg.evaluate("i=>PG.etat(i)", i)
    ids_programme = lambda s, m: s.pg.evaluate("m=>{const S=JSON.parse(localStorage.getItem('nba:catchup')||'{}');return (S.run||{ids:[]}).ids}", m)

    async def lire_article(s, i, secondes, bas=True):
        await s.pg.evaluate("i=>openRd(i)", i)
        await s.pg.wait_for_timeout(int(secondes * 1000))
        if bas:
            await s.pg.evaluate("document.getElementById('rd').scrollTop=1e6")
            await s.pg.wait_for_timeout(1500)
        await s.pg.evaluate("document.getElementById('rdX').click()")
        await s.pg.wait_for_timeout(300)

    async with Site(nav, stockage=ouvert) as s:
        await s.va("", 2000)
        vu(await etat_de(s, "a:b1") == "neuf", "un contenu seulement affiché à l'accueil est compté comme consulté")
        await lire_article(s, "b1", 1.5, bas=False)
        vu(await etat_de(s, "a:b1") == "partiel", "article ouvert un instant : il devrait être « commencé »")
        vu(await s.pg.evaluate("!LUS.has('b1')"), "article ouvert un instant : grisé comme lu")
        # sur grand écran un article court tient en entier : la fin est alors visible sans défiler, et il peut être terminé
        await s.pg.evaluate("openRd('b1')")
        await s.pg.wait_for_timeout(500)
        entier = await s.pg.evaluate("(()=>{const r=document.getElementById('rd');return r.scrollTop+r.clientHeight>=r.scrollHeight-120})()")
        await s.pg.evaluate("document.getElementById('rdX').click()")
        await s.pg.wait_for_timeout(300)
        await lire_article(s, "b1", 7, bas=False)
        vu(await etat_de(s, "a:b1") == ("fini" if entier else "partiel"), "article jamais fait défiler jusqu'en bas : mauvais état")
        await lire_article(s, "b1", 7)
        vu(await etat_de(s, "a:b1") == "fini", "article lu jusqu'au bout : pas « terminé »")
        vu(await s.pg.locator('#home .mini.lu[data-o="b1"]').count() >= 1, "article terminé : la carte de l'accueil ne suit pas")

        # la même information n'est pas reproposée dans My Catch Up
        await lance(s)
        ids = await ids_programme(s, 5)
        vu(ids and "b1" not in ids, f"article lu dans Le fil reproposé par My Catch Up : {ids}")
        await clic(s, "close")

        # persistance après fermeture et réouverture
        await s.va("", 2000)
        vu(await etat_de(s, "a:b1") == "fini", "l'historique est perdu au rechargement")

        # score, feuille et vidéo restent distincts
        cle = await s.pg.evaluate("INT.nuits[J.scores.date][0].k")
        await s.pg.evaluate("k=>PG.note('sc:'+k,'f',3)", cle)
        v = await s.pg.evaluate("k=>[PG.etat('sc:'+k),PG.etat('fm:'+k),PG.etat('vm:'+k)]", cle)
        vu(v == ["fini", "neuf", "neuf"], f"score, feuille et vidéo confondus : {v}")
        await s.pg.evaluate("k=>openFm(k)", cle)
        await s.pg.wait_for_timeout(3500)
        vu(await etat_de(s, "fm:" + cle) == "partiel", "feuille ouverte brièvement : pas « commencée »")
        await s.pg.wait_for_timeout(9000)
        vu(await etat_de(s, "fm:" + cle) == "fini", "feuille consultée : pas « terminée »")
        await s.pg.evaluate("document.getElementById('fmX').click()")

        # correction d'un score et texte enrichi : « actualisé », pas « neuf » ni « lu »
        await s.pg.evaluate("k=>{const[d,h]=k.split('|');CAL.jours[d].find(x=>x.dom==h).sExt=99}", cle)
        vu(await etat_de(s, "sc:" + cle) == "maj", "score corrigé : pas signalé comme actualisé")
        data = donnees([dict(a, resume="Les examens confirment une entorse.") if a["id"] == "b1" else a for a in ARTICLES])
        s.F.update(fichiers(data))
        await s.pg.evaluate("load()")
        await s.pg.wait_for_timeout(2500)
        vu(await etat_de(s, "a:b1") == "maj", "information confirmée : pas signalée comme actualisée")
        vu(await s.pg.locator('#home .mini[data-o="b1"] .pg.maj').count() >= 1, "repère « Actualisé » absent de la carte")
        vu(await s.pg.evaluate("!PG.connuArticle(items.find(o=>o.id=='b1'),1)"), "information actualisée : jamais reproposée")
        vu(not s.erreurs, f"consultation : {s.erreurs[:2]}")

    # une story regardée jusqu'au bout fait connaître le résumé, pas l'article entier
    async with Site(nav, stockage=ouvert) as s:
        await s.va("", 2000)
        i = await s.pg.evaluate("ST.findIndex(x=>x.id=='blessures')")
        vu(i >= 0, "story Blessures absente")
        await s.pg.evaluate("i=>stOpen(i)", i)
        sid = await s.pg.evaluate("ST[stI].sl[0].id")
        await s.pg.wait_for_timeout(4500)
        v = await s.pg.evaluate("i=>[PG.etat('a:'+i),PG.connu('a:'+i,1),PG.connu('a:'+i,3)]", sid)
        vu(v == ["partiel", True, False], f"story vue : {v}")
        await s.pg.evaluate("stClose()")

    # dossier du Radar : consulté, puis actualisé par une nouvelle information
    async with Site(nav, stockage=ouvert) as s:
        await s.va("#/radar", 2000)
        await s.pg.click('[data-rr-vue="liste"]')
        await s.pg.locator("#rrCards [data-rr-open]").first.click()
        await s.pg.wait_for_timeout(7000)
        v = await s.pg.evaluate("[PG.etat('a:mer'),window.radarCle]")
        vu(v[0] == "partiel", f"radar : l'article source devrait être connu ({v})")
        await s.pg.evaluate("document.getElementById('rrX').click()")
        await s.va("#/radar", 2000)
        await s.pg.click('[data-rr-vue="liste"]')
        vu("Consulté" in await s.pg.inner_text("#rrCards"), "radar : dossier consulté non repéré")
        suite = art("mer2", ["mercato"], "Le Magic relance son ailier", "Nouvel élément.", ["Joueur Libre"], ["Orlando Magic"], {},
                    rumeur={"dossier": "joueur-libre", "degre": "attendu", "type": "interet", "insider": "Autre insider",
                            "media": "Média fictif", "joueurs": ["Joueur Libre"], "equipes": ["Orlando Magic"], "resume": "SUITE"})
        s.F.update(fichiers(donnees(ARTICLES + [suite])))
        await s.va("#/radar", 2000)
        await s.pg.click('[data-rr-vue="liste"]')
        vu("Actualisé" in await s.pg.inner_text("#rrCards"), "radar : dossier actualisé non signalé")

    # reprise d'un programme interrompu, même après consultation ailleurs ; « Passer » = ignoré
    async with Site(nav, stockage=ouvert) as s:
        await s.va("", 2000)
        await lance(s)
        await clic(s, "start")
        await clic(s, "next")
        await clic(s, "skip")
        avant = (await lit(s))["run"]
        await clic(s, "close")
        passe = [k for k, v in avant["done"].items() if v == "skip"]
        h = await s.pg.evaluate("JSON.parse(localStorage.getItem('nba:progres')).c")
        vu(any(x["e"] == "i" for x in h.values()) or passe == ["brief"] or passe == ["perfs"] or [p[:4] for p in passe] == ["mod-"], f"contenu passé non retenu : {passe} {list(h)}")
        await s.va("", 2000)
        b = s.pg.locator('.mcu-go[data-cu="resume"]')
        vu(await b.count() == 1, "programme interrompu : reprise non proposée")
        if await b.count():
            await b.click()
            await s.pg.wait_for_timeout(900)
            apres = (await lit(s))["run"]
            vu(apres["ids"] == avant["ids"] and apres["done"] == avant["done"], "reprise : programme ou progression modifiés")

    # retour après un programme terminé : rattrapage des seules nouveautés, nombre et durée exacts
    async with Site(nav, stockage=ouvert) as s:
        await s.va("", 2000)
        await lance(s)
        await clic(s, "start")
        for _ in range(60):
            if not await clic(s, "next"):
                break
        fait = (await lit(s))["run"]
        await clic(s, "close")
        vu(await s.pg.locator(".mcu-neuf:not(.mcu-ok)").count() == 0, "rattrapage proposé alors que rien n'est nouveau")
        vu(await s.pg.locator(".mcu-ok").count() == 1, "programme terminé sans nouveauté : « Tu es à jour » absent")
        neuf = [art("n1", ["mercato"], "Transfert officiel NEUF1", "Signature annoncée.", equipes=["Orlando Magic"], fiche={}),
                art("n2", ["blessures"], "Saison terminée NEUF2", "Opération confirmée.", ["Joueur Deux"], ["Utah Jazz"], fiche={})]
        s.F.update(fichiers(donnees(ARTICLES + neuf)))
        await s.pg.evaluate("load()")
        await s.pg.wait_for_timeout(2500)
        ligne = await s.pg.locator(".mcu-neuf").all_inner_texts()
        bouton = await s.pg.locator(".mcu-go").inner_text()
        vu(ligne and "depuis ton dernier passage" in ligne[0] and re.search(r"Rattraper les nouveautés · \d+ min", bouton, re.I), f"rattrapage absent : {ligne} {bouton!r}")
        if ligne:
            annonce = int(ligne[0].split()[0])
            await s.pg.locator(".mcu-go").click()
            await s.pg.wait_for_timeout(900)
            r = (await lit(s))["run"]
            reste = [i for i in r["ids"] if i not in r["done"]]
            vu(len(reste) == annonce, f"annoncé {annonce}, composé {reste}")
            vu(set(reste) >= {"n1", "n2"} and not set(reste) & set(fait["ids"]), f"rattrapage : {reste}")

    # « depuis ton dernier passage » ne repart pas au rafraîchissement, seulement après 30 minutes sans activité
    async with Site(nav) as s:
        await s.va("", 1500)
        a = await s.pg.evaluate("PG.ref()")
        await s.va("#/fil", 1500)
        vu(await s.pg.evaluate("PG.ref()") == a, "un rafraîchissement déplace le repère")
        await s.pg.goto(BASE + "robots.txt")
        await s.pg.evaluate("()=>{const d=JSON.parse(localStorage.getItem('nba:progres'));d.actif=Date.now()-36e5;localStorage.setItem('nba:progres',JSON.stringify(d))}")
        await s.va("", 1500)
        v = await s.pg.evaluate("Date.now()-PG.ref()")
        vu(3.5e6 < v < 4e6, f"nouveau passage non détecté : {v}")

    # reprise des anciens historiques, puis réinitialisation sans toucher aux favoris
    mon = json.dumps({"teams": [EQ[0]], "players": [], "cats": [], "last": "2020-01-01T00:00:00Z", "prev": "2020-01-01T00:00:00Z"})
    ancien = {"nba:lus": json.dumps(["b1"]), "nba:catchup": etat(seen={"c1": NUIT, f"m-{NUIT}|{T[1]}": NUIT}), "nba:mon": mon, "nba:fav": '["mer"]', "nba:nospoil": "0"}
    async with Site(nav, stockage=ancien) as s:
        await s.va("#/mon-nba", 2000)
        v = await s.pg.evaluate("[PG.etat('a:b1'),PG.etat('a:c1'),PG.etat('mc:'+%s)]" % json.dumps(f"{NUIT}|{T[1]}"))
        vu(v == ["fini", "fini", "fini"], f"migration incomplète : {v}")
        vu(await s.pg.evaluate("!!localStorage.getItem('nba:lus')&&!!JSON.parse(localStorage.getItem('nba:catchup')).seen.c1"), "anciennes données effacées à la migration")
        s.pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await s.pg.click('#vMon .mntabs [data-mtab="espace"]')
        await s.pg.click("[data-pgraz]")
        await s.pg.wait_for_timeout(600)
        v = await s.pg.evaluate("[PG.etat('a:b1'),MON.teams.length,localStorage.getItem('nba:fav'),JSON.parse(localStorage.getItem('nba:catchup')).seen.c1||null,localStorage.getItem('nba:nospoil')]")
        vu(v == ["neuf", 1, '["mer"]', None, "0"], f"réinitialisation : {v}")

    # stockage corrompu ou refusé : le site marche quand même
    for nom, casse in (("illisible", "{pas fini"), ("mauvais type", '{"v":1,"c":[1,2]}'), ("entrées abîmées", '{"v":1,"c":{"a:b1":null,"a:c1":{"e":"?"}}}')):
        async with Site(nav, stockage={"nba:progres": casse}) as s:
            await s.va("", 2000)
            vu(await s.pg.locator(".mcu-go").count() == 1 and await etat_de(s, "a:b1") == "neuf" and not s.erreurs, f"stockage {nom} : {s.erreurs[:2]}")
    async with Site(nav) as s:
        await s.ctx.add_init_script("Storage.prototype.setItem=()=>{throw new Error('plein')};Storage.prototype.getItem=()=>{throw new Error('refusé')}")
        await s.va("", 2000)
        await lire_article(s, "mer", 7)  # Safe Zone active par défaut : un article sans résultat
        vu(await etat_de(s, "a:mer") == "fini" and await s.pg.locator(".mcu-go").count() == 1 and not s.erreurs, f"stockage refusé : {s.erreurs[:2]}")

    # Safe Zone : repères et synthèse ne dévoilent rien, même avec un historique « actualisé »
    vieux = {"v": 1, "actif": 1, "ref": 1, "c": {"a:" + a["id"]: {"e": "f", "n": 3, "s": "autre", "t": 9e12} for a in ARTICLES}}
    for niveau, motif in ((1, RESULTAT), (2, SCENARIO)):
        async with Site(nav, stockage={"nba:progres": json.dumps(vieux), "nba:mon": MON, "nba:nospoil": "1", "nba:szl": str(niveau)}) as s:
            for h in ("", "#/fil", "#/mon-nba", "#/videos", "#/radar"):
                await s.va(h, 1800)
                lu = await s.texte()
                if h == "#/mon-nba":
                    for k in ("favoris", "fil", "medias", "espace"):
                        await s.pg.click(f'#vMon .mntabs [data-mtab="{k}"]')
                        await s.pg.wait_for_timeout(500)
                        lu += await s.texte()
                m = sorted({x.group(0) for x in motif.finditer(lu)})
                vu(not m, f"Safe Zone {niveau} {h or 'accueil'} : {m}")
    return echecs


async def reco(nav):
    """My Catch Up 2.0 : barème, habitudes, priorités, durées."""
    echecs = []

    def vu(cond, msg):
        if not cond:
            echecs.append(msg)

    def info(i, cat, titre, eq, joueur="Joueur " , **k):
        return art(i, [cat], titre, "Précision sur " + titre.lower() + ".", [joueur + i], [eq], {}, **k)

    A = [info("off", "mercato", "Signature bouclée chez Brooklyn pour le pivot", "Brooklyn Nets",
              rumeur={"dossier": "x", "degre": "officiel", "type": "signature", "insider": "Insider", "media": "Média",
                      "joueurs": ["Joueur off"], "equipes": ["Brooklyn Nets"], "resume": "Signature."})]
    for i, (cat, titre) in enumerate([
            ("mercato", "Phoenix sonde le marché des arrières"), ("mercato", "Toronto écoute les offres intérieures"),
            ("mercato", "Chicago regarde un ailier polyvalent"), ("mercato", "Indiana prépare son budget hivernal"),
            ("blessures", "Douleur au dos signalée à Memphis"), ("blessures", "Entorse légère pour un Rocket"),
            ("blessures", "Repos décidé chez les Hawks"), ("coulisses", "Ambiance détendue dans le vestiaire de Cleveland"),
            ("coulisses", "Nouveau maillot présenté par Milwaukee"), ("francais", "Un Tricolore gagne sa place à Charlotte")]):
        A.append(info(f"n{i}", cat, titre, T[(i + 6) % 30]))
    st = nuit_test(8)
    F = fichiers(donnees(A), st)
    hist = lambda cat, jours, n=4: {f"a:vieux{cat}{i}": {"e": "f", "n": 3, "k": [cat],
                                    "t": int(dt.datetime.now().timestamp() * 1000) - 864 * 10 ** 5 * (i % jours)} for i in range(n)}

    async def programme(minutes, mon=None, h=None, niveau=0):
        stock = {"nba:nospoil": "1" if niveau else "0", "nba:szl": str(max(niveau, 1)), "nba:catchup": etat(min=minutes)}
        if mon:
            stock["nba:mon"] = json.dumps({"teams": mon, "players": [], "cats": []})
        if h:
            stock["nba:progres"] = json.dumps({"v": 1, "c": h, "actif": 0, "ref": 0})
        async with Site(nav, F, stockage=stock) as s:
            await s.va("", 2000)
            await ouvrir_reglages(s)
            await s.pg.wait_for_timeout(1200)
            reglages = await s.pg.inner_text("#cu")
            await clic(s, "go")
            r = (await lit(s))["run"]
            r["ecrans"], r["ids"] = r["ids"], plat(r)
            texte = await s.pg.inner_text("#cu")
            hab = await s.pg.evaluate("RECO.habitudes()")
            if minutes == 2:
                await clic(s, "start")
                texte = await s.pg.inner_text("#cu")
                vu("Signature bouclée" in texte, "express : l'annonce officielle de la nuit manque")
                vu("Ambiance détendue" not in texte and "Phoenix sonde" not in texte, "express : information secondaire affichée")
            vu(not s.erreurs, f"{minutes} min : {s.erreurs[:2]}")
            return r, texte, reglages, hab

    # nouvel utilisateur : programme généraliste, quatre durées, sans doublon ni dépassement
    tailles = []
    for m in (2, 5, 15, 25):
        r, texte, _, hab = await programme(m)
        ids, total = r["ids"], sum(r["secs"].values())
        vu(len(r["ecrans"]) <= {2: 5, 5: 9, 15: 16, 25: 24}[m], f"{m} min : {len(r['ecrans'])} écrans")
        tailles.append(len(ids))
        vu(hab == {}, f"nouvel utilisateur : habitudes inventées {hab}")
        vu(not re.search(r"Ton équipe|Tu suis", texte), f"{m} min : raison personnelle sans préférence")
        vu(total <= MINUTES[m] * 60 * 1.1, f"{m} min : {total} s, durée dépassée")
        vu(not doublons(r), f"{m} min : doublons {doublons(r)}")
        vu(not {i[2:] for i in ids if i.startswith("m-")} & {i[2:] for i in ids if i.startswith("v-")}, f"{m} min : match répété en carte et en vidéo")
        if m > 2:
            vu("off" in ids, f"{m} min : l'annonce officielle de la nuit manque {ids}")
        if m == 2:
            vu([i[:2] for i in r["ecrans"][:2]] == ["jr", "mm"], f"express : infos puis matchs regroupés attendus en ouverture {r['ecrans']}")
            secondaires = [i for i in ids if i in ("n7", "n8", "n1", "n3")]
            vu(all(ids.index(i) > ids.index("off") for i in secondaires), f"express : informations secondaires avant l’essentiel {ids}")
        else:
            vu(any(i.startswith(("m-" + NUIT, "v-" + NUIT)) and i.endswith(st["calendrier"]["jours"][NUIT][k]["dom"]) for k in (0, 5) for i in ids),
               f"{m} min : aucun grand match de la nuit")
    vu(tailles == sorted(tailles), f"un format plus long propose moins de contenus : {tailles}")

    # trois équipes favorites sur des matchs moyens : le grand match et l'annonce officielle restent
    favs = [T[2], T[4], T[6]]
    r, texte, _, _ = await programme(5, favs)
    grands = [st["calendrier"]["jours"][NUIT][k]["dom"] for k in (0, 5)]
    vu(any(i.startswith("m-") and i.split("|")[1] in grands for i in r["ids"]), f"bulle : grand match évincé par les favoris {r['ids']}")
    vu("off" in r["ids"], f"bulle : annonce officielle évincée {r['ids']}")
    vu("Ton équipe" in texte, "favori : raison absente")
    vu("Annonce officielle" in texte, "raison « Annonce officielle » absente")

    # une seule interaction n'est pas une préférence ; plusieurs, sur plusieurs jours, si
    r, _, _, hab = await programme(5, h=hist("blessures", 1, 1))
    vu(hab == {}, f"une interaction isolée devient une préférence : {hab}")
    _, _, _, hab = await programme(5, h=hist("blessures", 1, 5))
    vu(hab == {}, f"une seule séance devient une préférence durable : {hab}")
    bless, texte_b, reglages, hab = await programme(5, h=hist("blessures", 3, 6))
    vu(hab.get("blessures", 0) > 0, f"habitude non reconnue : {hab}")
    vu("les blessures" in reglages, "habitude non expliquée dans les réglages")
    vu("Tu suis souvent les blessures" in texte_b, "raison liée à l'habitude absente")
    merc, _, _, _ = await programme(5, h=hist("mercato", 3, 6))
    nb = lambda r, L: len([i for i in r["ids"] if i in L])
    blessures, mercato = ("n4", "n5", "n6"), ("n0", "n1", "n2", "n3")
    vu(bless["ids"] != merc["ids"] and nb(bless, blessures) > nb(merc, blessures) and nb(merc, mercato) > nb(bless, mercato), f"deux profils, même programme : {bless['ids']} / {merc['ids']}")
    vu("off" in bless["ids"], "habitude : l'annonce officielle est évincée")

    # Safe Zone : les raisons ne disent rien du résultat
    for niveau in (1, 2):
        r, texte, _, _ = await programme(15, [T[0]], niveau=niveau)
        m_ = re.search(r"Performance incontournable|187|163", texte)
        vu(not m_, f"Safe Zone {niveau} : résultat suggéré dans le programme : {m_ and texte[max(0,m_.start()-150):m_.end()+80]!r}")
        if niveau == 2:
            vu("à ne pas manquer" not in texte, f"Immersion : l'intérêt du match est révélé {[l for l in texte.splitlines() if 'manquer' in l]}")

    # vidéo indisponible : elle sort, le programme reste cohérent
    async with Site(nav, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=15)}) as s:
        await lance(s)
        ids = (await lit(s))["run"]["ids"]
        v = [i for i in ids if i.startswith("v-")]
        if v:
            await s.pg.evaluate("i=>{cuVideoFail(i)}", await s.pg.evaluate("k=>{const x=INT.nuits[J.scores.date].find(y=>y.k==k);return (vids[videoFor(x,J.scores.date)]||recapOf(J.scores.date,x,[])||{}).youtubeId||''}", v[0][2:]))
            await s.pg.wait_for_timeout(500)
            apres = (await lit(s))["run"]
            vu(not doublons(apres), f"vidéo indisponible : doublons {doublons(apres)}")
        vu(not s.erreurs, f"vidéo indisponible : {s.erreurs[:2]}")
    return echecs


def daily_fictif():
    """Catalogue Daily Pick entièrement fictif."""
    J_ = []
    for i in range(1, 7):
        J_.append({"id": f"Q{i}", "nom": f"Joueur Fictif{i}", "naissance": "2006-05-01" if i < 4 else "1996-05-01",
                   "equipe": T[i], "numero": i, "pays": "France" if i % 2 else "Canada", "postes": ["Meneur" if i % 2 else "Pivot"],
                   "parcours": [{"club": "Club fictif", "de": 2023, "a": 2025}], "palmares": [],
                   "categories": {"espoir": "age", "dribbleur": "choix"} if i < 4 else ({"passeur": "choix"} if i == 4 else {})})
    J_[0]["taille_cm"] = 198
    J_[1]["nom"] = "<img src=x onerror=window.__pirate=1>"
    return {"maj": J(1), "source": "fictif", "joueurs": J_}


async def daily(nav):
    echecs = []
    vu = lambda ok, m: ok or echecs.append(m)
    F = dict(fichiers(), **{"daily/joueurs.json": daily_fictif()})
    stock = lambda s: s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:daily')||'{}').jours||{}")
    async with Site(nav, F=F, largeur=360) as s:
        await s.va("", 2000)
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.wait_for_timeout(800)
        vu(await s.pg.locator(".dp-cat").count() == 11 and await s.pg.locator(".dp-cat:not([disabled])").count() == 3, "attendu : 11 tuiles, 3 actives (dribbleur, passeur, surprise)")
        vu(await s.pg.locator(".dp-go").is_disabled(), "bouton Révéler actif sans choix")
        await s.pg.click('[data-dpsel="dribbleur"]')
        await s.pg.click('.dp-go')
        await s.pg.wait_for_timeout(1500)
        e = await stock(s)
        vu(len(e) == 1 and list(e.values())[0]["id"] in ("Q1", "Q2", "Q3"), f"tirage dribbleur incorrect : {e}")
        await s.va("", 1500)
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.wait_for_timeout(600)
        vu(await s.pg.locator(".dp-cat").count() == 0 and await s.pg.locator(".dp-card").count() == 1, "le rafraîchissement permet un nouveau tirage")
        vu(await stock(s) == e, "la carte du jour change au rechargement")
        await s.pg.click(".dp-card")
        await s.pg.wait_for_timeout(300)
        vu("pourquoi lui" in (await s.pg.inner_text("#vDaily")).lower(), "écran Ta découverte absent")
        await s.pg.click('#vDaily .dp-go')
        await s.pg.wait_for_timeout(300)
        await s.pg.wait_for_timeout(1500)
        vu("son évolution" in (await s.pg.inner_text("#vPlayer")).lower(), "fiche : bloc Son évolution absent")
        t = await s.pg.inner_text("#vPlayer")        # fiche unique : la même que partout ailleurs
        vu(await s.pg.locator("#vPlayer .dp-onglets button").count() == 5, "fiche unique : cinq onglets attendus")
        for onglet in ("carriere", "jeu"):
            await s.pg.click(f'[data-dponglet="{onglet}"]')
            t += await s.pg.inner_text("#vPlayer")
        vu("pourquoi ce joueur" in t.lower() and "Wikidata" in t and not re.search("undefined|NaN|null", t), f"fiche incomplète : {t[:200]}")
        await s.pg.click("#vPlayer [data-follow]")
        vu(len(await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:mon')).players")) == 1, "ajout à Mon NBA")
        await s.pg.click('#vPlayer [data-jback]')
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.click('[data-scvue="coll"]')
        vu(await s.pg.locator(".dp-mini").count() == 1, "collection : une carte attendue")
        vu(await s.pg.locator("[data-dpq]").count() == 0, "nouvel utilisateur : filtres affichés pour une seule carte")
        vu(await s.pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth"), "débordement horizontal à 360 px")
        vu(not await s.pg.evaluate("()=>window.__pirate"), "injection par le nom d'un joueur")
        vu(not s.erreurs, f"erreurs : {s.erreurs[:2]}")
    # jours passés : pas de doublon, puis catalogue épuisé ; jour de Paris
    anciens = {"v": 1, "jours": {J(n): {"id": f"Q{n}", "nom": f"Joueur Fictif{n}", "cat": "surprise", "revele": True} for n in range(1, 6)}}
    async with Site(nav, F=F, stockage={"nba:daily": json.dumps(anciens)}) as s:
        await s.va("", 2000)
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.wait_for_timeout(600)
        await s.pg.click('[data-dpsel="surprise"]')
        await s.pg.click('.dp-go')
        e = await stock(s)
        vu(len(e) == 6 and e[J(0)]["id"] == "Q6", f"doublon alors qu'il restait un joueur : {e.get(J(0))}")
        vu(await s.pg.evaluate("()=>dpJour(Date.parse('2026-12-26T23:30:00Z'))") == "2026-12-27", "le jour ne suit pas l'heure de Paris")
        # export / import : ajout sans rien effacer, fichier illisible refusé
        await s.pg.click('.tab[data-go="daily"]')
        await s.pg.click('[data-scvue="coll"]')
        ajout = {"v": 1, "jours": {J(20): {"id": "Q99", "nom": "Ancien", "cat": "surprise", "revele": True},
                                   J(1): {"id": "Q98", "nom": "Écraseur", "cat": "surprise", "revele": True}}}
        await s.pg.set_input_files("[data-dpimport]", files=[{"name": "c.json", "mimeType": "application/json", "buffer": json.dumps(ajout).encode()}])
        await s.pg.wait_for_timeout(500)
        e = await stock(s)
        vu(len(e) == 7 and e[J(1)]["id"] == "Q1", "import : ajout ou protection incorrects")
        await s.pg.set_input_files("[data-dpimport]", files=[{"name": "c.json", "mimeType": "application/json", "buffer": b"pas du json"}])
        await s.pg.wait_for_timeout(500)
        vu(len(await stock(s)) == 7 and "non reconnu" in await s.pg.inner_text("#dpMsg"), "import illisible mal géré")
        vu(not s.erreurs, f"erreurs : {s.erreurs[:2]}")
    # fichier absent ou illisible : message clair, collection toujours lisible
    for faute in ("503", "illisible"):
        async with Site(nav, F=F, stockage={"nba:daily": json.dumps(anciens)}, faute=lambda q, k=faute: k if q == "daily/joueurs.json" else None) as s:
            await s.va("", 2000)
            await s.pg.click('.tab[data-go="daily"]')
            await s.pg.wait_for_timeout(800)
            vu("indisponibles" in await s.pg.inner_text("#vDaily"), f"{faute} : pas de message")
            await s.pg.click('[data-scvue="coll"]')
            vu(await s.pg.locator(".dp-mini").count() == 5, f"{faute} : collection illisible")
            vu(not s.erreurs, f"{faute} : {s.erreurs[:2]}")
    return echecs


# ---------- P0 : attribution, photos, fiche unique, mobile et ordinateur ----------
async def p0(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    photo = lambda n: {"joueur": n, "url": "https://upload.wikimedia.org/x/%s.jpg" % n.split()[-1], "lien": "https://commons.wikimedia.org/wiki/File:%s.jpg" % n.replace(" ", "_"),
                       "auteur": "A", "licence": "CC0", "credit": "Photo : PHOTO-%s" % n.split()[-1].upper(), "titre": "File:%s.jpg" % n, "date": "2026-01-01"}
    paire = dict(photo("Josh Green"), lien="https://commons.wikimedia.org/wiki/File:Duo.jpg", credit="Photo : PHOTO-DUO", titre="File:Duo.jpg")
    d = donnees()
    d["articles"] = d["articles"] + [
        art("pet", ["blessures"], "Darryn Peterson absent une semaine de plus", "Peterson reste à l'infirmerie.", ["Darryn Peterson", "Josh Green"], ["Utah Jazz"]),
        art("att", ["mercato"], "Anthony Davis à Boston ? Jay King n'y croit pas", "Jay King doute.", ["Anthony Davis"], ["Washington Wizards", "Boston Celtics"],
            rumeur={"type": "transfert", "degre": "pourrait", "joueurs": ["Anthony Davis"], "equipes": ["Washington Wizards", "Boston Celtics"], "insider": "Chris Mannix", "media": "Sports Illustrated", "dossier": "davis-celtics"})]
    F = fichiers(d)
    F["photos/joueurs.json"] = {"joueurs": {"Josh Green": dict(photo("Josh Green"), autres=[paire]), "Desmond Bane": paire, "Darryn Peterson": {"aucune": True}}, "salles": {}}
    F["quarantaine.json"] = {"articles": {}, "attributions": {"att": {"Chris Mannix": "autre journaliste"}}}
    F["daily/joueurs.json"] = {"maj": "2026-12-26", "joueurs": []}
    for largeur, hauteur in ((390, 844), (1280, 800)):
        async with Site(nav, F, stockage={"nba:nospoil": "0"}, largeur=largeur, hauteur=hauteur) as s:
            pg = s.pg
            await s.va("", 2500)
            vu(await pg.evaluate("()=>{const o=items.find(x=>x.id=='pet');return !media(o,'m').p&&!thumb(o)}"), "photo : un autre joueur illustre l'article sur Peterson")
            vu(await pg.evaluate("()=>photosOf('Josh Green').every(x=>!x.credit.includes('DUO'))&&!photosOf('Desmond Bane').length"), "photo à deux joueurs encore utilisée")
            await s.va("#/radar", 2000)
            await pg.click('[data-rr-vue="liste"]')
            await pg.locator('#vRadar [data-rr-open="anthony-davis"]').first.click()
            await pg.wait_for_timeout(600)
            await pg.evaluate("document.querySelectorAll('#rrC details').forEach(d=>d.open=true)")
            t = await pg.inner_text("#rrC")
            vu("Mannix" not in t and "source non précisée" in t.lower(), "radar : attribution non justifiée affichée")
            for sz in ("0", "1"):
                await pg.evaluate("v=>localStorage.setItem('nba:nospoil',v)", sz)
                await s.va("#/joueur/darryn-peterson", 1800)
                vu(await pg.locator("#vPlayer [data-dponglet]").count() == 5, f"joueur hors catalogue : onglets absents (Safe Zone {sz})")
            for h in ("", "#/fil", "#/radar", "#/stats", "#/videos", "#/mon-nba", "#/equipe/denver-nuggets", "#/joueur/darryn-peterson"):
                await s.va(h, 900)
                trop = await pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
                vu(trop <= 1, f"{largeur}px : la page {h or 'accueil'} déborde de {trop}px")
            vu(not s.erreurs, f"{largeur}px : erreurs {s.erreurs[:3]}")
    # une personne = un seul nom, même si la source l'écrit de deux façons (« Au programme »)
    st = cal_soir()
    for n in ("Alexandre Sarr", "Alex Sarr"):
        st["effectifs"]["joueurs"][n] = {"equipe": "Boston Celtics", "date": J(1), "matchs": 1}
    async with Site(nav, fichiers(donnees(), st), stockage={"nba:nospoil": "0"}) as s:
        await s.va("", 2500)
        await matchs(s, "soir")
        t = await s.pg.inner_text("#soir")
        vu(t.count("Sarr") == 1 and "Alexandre Sarr" in t, f"joueur en double au programme ({t.count('Sarr')})")
    return E


async def p1(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = calendrier()
    maintenant = dt.datetime.now().astimezone().strftime("%Y-%m-%dT%H:%M")
    st["blessures"] = {"maj": maintenant, "source": "BALLDONTLIE", "sortis": {}, "joueurs": {"Nikola Jokic": {
        "equipe": "Denver Nuggets", "etat": "incertain", "statut": "Day-To-Day", "retour": "", "depuis": J(0), "historique": [{"vu": J(0), "statut": "Day-To-Day", "retour": ""}]}}}
    d = donnees()
    d["articles"] = d["articles"] + [art("gf", ["mercato"], "Analyse fictive", "Résumé fictif.", ["Nikola Jokic"], ["Denver Nuggets"], genre="analyse", format="grand", papier={"sections": [{"titre": "T", "texte": "Texte fictif."}]})]
    mon = json.dumps({"teams": ["Denver Nuggets"], "players": ["Nikola Jokic"], "cats": []})
    for largeur, hauteur in ((390, 844), (1280, 800)):
        for ns in ("0", "1"):
            async with Site(nav, fichiers(d, st), stockage={"nba:nospoil": ns, "nba:mon": mon}, largeur=largeur, hauteur=hauteur) as s:
                pg = s.pg
                await s.va("#/equipe/denver-nuggets", 2500)
                t = await pg.inner_text("#tC")
                vu("Incertain" in t and "pas de date de retour" in t, f"{largeur}/{ns} : indisponibilités absentes")
                vu(("Effectif et contributeurs" in t.replace("\n", " ") or "EFFECTIF ET CONTRIBUTEURS" in t) == (ns == "0"), f"{largeur}/{ns} : effectif (Safe Zone)")
                await s.va("#/mon-nba", 2000)
                await pg.click('#vMon .mntabs [data-mtab="favoris"]')
                await pg.evaluate("document.querySelectorAll('#vMon details[data-mpli]').forEach(d=>d.open=true)")
                await pg.wait_for_timeout(500)
                try:  # les indisponibilités et les feuilles arrivent après l'écran : on attend qu'elles soient dessinées
                    await pg.wait_for_function("()=>{const d=document.querySelector('#vMon .mjou');if(d)d.open=true;return !!d&&d.innerText.includes('Incertain')}", timeout=8000)
                except Exception:
                    pass
                t = await pg.inner_text("#vMon .mjou")
                vu("Incertain" in t and "découvrir" not in t.lower(), f"{largeur}/{ns} : Mon NBA : " + t[:300].replace("\n", " ¦ "))
                await pg.evaluate("openRd('gf')")
                await pg.wait_for_timeout(1800)
                vu(await pg.locator("#rdC .angraphes").count() == (1 if ns == "0" else 0), f"{largeur}/{ns} : graphiques du grand format")
                if ns == "1":
                    await pg.locator("#rdC .anszg [data-sz]").click()
                    await pg.wait_for_timeout(1500)
                    vu(await pg.locator("#rdC .angraphes").count() == 1, f"{largeur}/{ns} : graphiques non révélés à la demande")
                await pg.evaluate("hideRd()")
                if ns == "0":
                    await s.va("#/stats", 1500)
                    await pg.locator("#tbL").click()
                    await pg.wait_for_timeout(500)
                    await pg.locator('[data-ldp="r"]').click()
                    await pg.wait_for_timeout(1200)
                    t = await pg.inner_text("#pL")
                    vu("au moins 7" in t, f"{largeur} : filtre des leaders et seuil non expliqués")
                    await pg.evaluate("go('daily');scAller('choisir')")
                    await pg.wait_for_timeout(1500)
                    vu(await pg.locator('#vDaily .sc-ban').count() == 1, f"{largeur} : NBA Scout absent")
                trop = await pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
                vu(trop <= 1, f"{largeur}px : débordement de {trop}px")
                vu(not s.erreurs, f"{largeur}/{ns} : erreurs {s.erreurs[:3]}")
    st["blessures"]["maj"] = J(5) + "T08:00"
    async with Site(nav, fichiers(d, st), stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/equipe/denver-nuggets", 2000)
        vu("Incertain" not in await s.pg.inner_text("#tC"), "liste d'indisponibilités périmée présentée comme actuelle")
    return E


def saison_fictive():
    """24 nuits : une série à casser, un joueur au-dessus de ses habitudes, des moyennes différentes."""
    st = qualite_test(calendrier(nuits=24))
    for n, (d, L) in enumerate(sorted(st["interet"]["nuits"].items())):
        for k, x in enumerate(L):
            f = st["feuilles"]["matchs"][x["k"]]
            for c, E in enumerate(f["equipes"]):
                j = E["joueurs"][0]
                j.update(pts=18 + 2 * k + c, trb=5 + k, ast=4 + c, mp="34:00", fg=8, fga=16, ft=4, fta=5, stl=1, blk=0, tov=2)
    # dernière nuit : le visiteur perd (sa série s'arrête) et un joueur explose
    x = st["interet"]["nuits"][NUIT][0]
    for o in [x, st["feuilles"]["matchs"][x["k"]]] + [y for y in st["calendrier"]["jours"][NUIT] if y["dom"] == x["dom"]]:
        o.update(sExt=101, sDom=140)
    st["feuilles"]["matchs"][x["k"]]["equipes"][1]["joueurs"][0].update(pts=55, trb=14, ast=12)
    # un match renversé, lu dans les quarts-temps
    y = st["interet"]["nuits"][NUIT][1]
    st["feuilles"]["matchs"][y["k"]]["quarts"] = {"periodes": ["Q1", "Q2", "Q3", "Q4"], "equipes": {y["ext"]: [30, 30, 37, 90], y["dom"]: [45, 45, 43, 30]}}
    # trois joueurs sans poste connu : un en hausse, un en baisse, un avec une soirée hors norme
    def ligne(t, d):
        return next(j for f in st["feuilles"]["matchs"].values() if f["date"] == d for E in f["equipes"] if E["equipe"] == t for j in E["joueurs"])
    for n in range(1, 25):
        if J(n) not in st["interet"]["nuits"]:
            continue
        ligne("Chicago Bulls", J(n)).update(pts=26 if n <= 5 else 14, trb=5, ast=4)
        ligne("Dallas Mavericks", J(n)).update(pts=9 if n <= 5 else 24, trb=5, ast=4)
        ligne("Phoenix Suns", J(n)).update(pts=22 if n == 1 else 8, trb=3, ast=2)
    for t in ("Boston Celtics", "Miami Heat", "New York Knicks"):
        ligne(t, NUIT).update(pts=41, trb=9, ast=9)
    # Dallas : une longue série, un trou de quatre défaites, puis une nouvelle série en cours
    for n in range(9, 13):
        z = st["interet"]["nuits"][J(n)][3]
        for o in [z, st["feuilles"]["matchs"][z["k"]]] + [y for y in st["calendrier"]["jours"][J(n)] if y["dom"] == z["dom"]]:
            o.update(sExt=163, sDom=187)
    st["feuilles-recentes"] = st["feuilles"]
    return st


def catalogue_cinq():
    """Assez de postes connus pour composer un cinq ; un joueur éligible à deux postes."""
    postes = {"LeBron James": ["Arrière"], "Joueur Test Celtics": ["Arrière"], "Joueur Test Bulls": ["Arrière"], "Joueur Test Heat": ["Ailier"], "Joueur Test Knicks": ["Ailier"],
              "Joueur Test Mavericks": ["Ailier"], "Nikola Jokic": ["Pivot"], "Joueur Test Suns": ["Pivot", "Ailier fort"]}
    F = catalogue_fictif()
    F["daily/joueurs.json"] = {"joueurs": [{"id": f"Q{n}", "nom": x, "equipe": "", "postes": p, "categories": {}} for n, (x, p) in enumerate(postes.items(), 1)]}
    return F


def catalogue_fictif():
    """Postes de cinq joueurs, et saisons passées de l'un d'eux."""
    postes = {"Nikola Jokic": "Pivot", "LeBron James": "Arrière", "Joueur Test Celtics": "Arrière", "Joueur Test Heat": "Ailier", "Joueur Test Knicks": "Ailier"}
    an = int(NUIT[:4]) - (int(NUIT[5:7]) < 9)
    return {"daily/joueurs.json": {"joueurs": [{"id": f"Q{n}", "nom": x, "equipe": "", "postes": [p], "categories": {}} for n, (x, p) in enumerate(postes.items(), 1)]},
            "daily/saisons.json": {"champs": ["an", "gp", "pts", "reb", "ast"], "joueurs": {"Q2": [[an - 3, 70, 14.1, 5, 4], [an - 2, 72, 15.2, 5, 4], [an - 1, 71, 16.3, 5, 4], [an, 24, 21.4, 5, 4]]}},
            "stats/daily-courante.json": {"joueurs": {}}}


async def emission(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    base = next(x for x in ARTICLES if x["id"] == "mer")
    neutres = [dict(base, rumeur=dict(base["rumeur"], degre="attendu")), dict(base, id="mer0", date=J(6), ajouteLe=J(6) + "T06:00", titre="Un premier écho NEUTREAVANT")]
    F = dict(fichiers(donnees(neutres), saison_fictive()), **catalogue_fictif())
    libre = {"nba:nospoil": "0"}

    async def programme(m, stockage, fichiers_=F):
        s = Site(nav, fichiers_, stockage=dict({"nba:catchup": etat(min=m, jeu="pick")}, **stockage))
        await s.__aenter__()
        await lance(s)
        return s

    async def va(s, mod):
        run = (await lit(s))["run"]
        k = next((n for n, i in enumerate(run["ids"]) if i.startswith(f"mod-{mod}-")), None)
        if k is None:
            return None
        if await s.pg.locator('#cu [data-cu="plan"]').count():
            await clic(s, "plan")
        await s.pg.locator(f'#cu [data-cu="jump"][data-k="{k}"]').click()
        await s.pg.wait_for_timeout(300)
        return await s.pg.inner_text("#cu")

    fixes = {"ripple", "spotlight", "mvp", "call"}
    tous = fixes | {"debat", "anomaly", "pulse", "mystery", "iq", "stock", "story", "time"}
    ordre = {2: ["une", "matchs", "joueurs", "retenir", "suite"], 5: ["une", "matchs", "joueurs", "change", "mvp", "suite"], 15: ["une", "matchs", "joueurs", "mvp", "ligue", "debat", "pause", "suite"],
             25: ["une", "matchs", "joueurs", "mvp", "ligue", "debat", "dossier", "cinq", "culture", "suite"]}
    attendus = {2: {"chiffre", "ripple"}, 5: fixes, 15: None, 25: tous}
    for m, veut in attendus.items():
        s = await programme(m, libre)
        S_ = await lit(s)
        if not (S_ or {}).get("run"):
            vu(False, f"{m} min : pas de programme ; {s.erreurs[:3]} {(await s.pg.inner_text('body'))[:400]}")
            await s.__aexit__(None, None, None)
            continue
        ids = S_["run"]["ids"]
        eu = {i.split("-")[1] for i in ids if i.startswith("mod-")}
        if veut is None:
            vu(fixes <= eu <= tous, f"{m} min : modules {sorted(eu)}")
        else:
            vu(eu == veut, f"{m} min : modules {sorted(eu)} au lieu de {sorted(veut)}")
        chap = [S_["run"]["plan"][i][0] for i in ids]
        vu(all(c in ordre[m] for c in chap) and [ordre[m].index(c) for c in chap] == sorted(ordre[m].index(c) for c in chap), f"{m} min : chapitres hors conducteur {chap}")
        vu({"une", "matchs", "joueurs"} <= set(chap) and chap[-1] in ("suite", "retenir"), f"{m} min : chapitre manquant {chap}")
        vu(all(S_["run"]["plan"][i][1] and S_["run"]["plan"][i][2] for i in ids), f"{m} min : carte sans rôle ou sans justification")
        S_ = S_["run"]["secs"]
        vu(sum(S_.values()) <= MINUTES[m] * 60, f"{m} min : programme trop long ({sum(S_.values())} s)")
        vu(not doublons((await lit(s))["run"]), f"{m} min : doublon {ids}")
        vu(not s.erreurs, f"{m} min : {s.erreurs[:2]}")
        await s.__aexit__(None, None, None)

    s = await programme(2, libre)
    t = await va(s, "chiffre") or ""
    vu(re.search(r"55\s*points", t) and "fiche joueur" in t.lower(), f"chiffre de la nuit : {t[:300]}")
    await s.__aexit__(None, None, None)

    s = await programme(25, libre)
    # complémentaires : une équipe racontée par Ripple n'est reprise ni par Pulse ni par Storyline ; le dossier déjà au journal n'est pas dans Mercato Evolution
    eq = await s.pg.evaluate("(()=>{const N=[J.scores.date],L=CUM.candidats(25,N,()=>false),d=m=>{const x=L.find(i=>i.mod==m);return x?x.d:[]};return{r:d('ripple').map(x=>x.t),p:d('pulse').map(x=>x.t),s:[d('story').t],m:d('mercato').map(e=>e.aid)}})()")
    vu(not set(eq["r"]) & (set(eq["p"]) | set(eq["s"])), f"même équipe dans Ripple et Pulse ou Storyline : {eq}")
    r0 = (await lit(s))["run"]
    vu(eq["m"] == ["mer"] and "mer" in plat(r0) and not any("mercato" in i for i in r0["ids"]), f"mercato : dossier répété {eq['m']} {r0['ids']}")
    t = await va(s, "ripple") or ""
    vu("s’arrête" in t and "Aucune projection" in t, f"ripple : {t[:300]}")
    t = await va(s, "pulse") or ""
    vu("victoires sur 10" in t and "avant :" in t, f"pulse : {t[:300]}")
    t = await va(s, "spotlight") or ""
    vu("joueur test" in t.lower(), f"spotlight : {t[:300]}")
    vu("41" in t and "d’habitude" in t.lower(), f"spotlight sans comparaison : {t[:300]}")
    t = await va(s, "mvp") or ""
    vu("Score :" not in t and "choix de Pick" not in t and t.count("Je vote pour lui") == 3, f"mvp avant le vote : {t[:400]}")
    await s.pg.locator("#cu [data-cum=vote]").first.click()
    await s.pg.wait_for_timeout(300)
    t = await s.pg.inner_text("#cu")
    V = (await lit(s, "nba:modules"))["votes"]
    vu(t.count("Face à") == 2 and await s.pg.locator("#cu .cum-tab").count() == 1, f"mvp : verdict non argumenté : {t[:600]}")
    vu(len(V) == 1 and "Pick & Scroll" in t and "Score :" in t and "Je vote pour lui" not in t, f"mvp après le vote : {t[:400]}")
    # Turning Point est dans la carte du match, avec ses chiffres et ses marqueurs : un seul écran
    r0 = (await lit(s))["run"]
    await clic(s, "plan")
    await s.pg.locator(f'#cu [data-cu="jump"][data-k="{r0["ids"].index(porte(r0, "m-" + F["stats/interet.json"]["nuits"][NUIT][1]["k"]))}"]').click()
    await s.pg.wait_for_timeout(300)
    t = await s.pg.inner_text("#cu")
    vu("Menés de 36 points après le 3e quart-temps, les Celtics gagnent le 4e quart-temps 90-30" in t and "meilleurs marqueurs" in t.lower(), f"turning point absent de la carte du match : {t[:500]}")
    for mod, motif in (("anomaly", r"22 points[\s\S]*D’habitude 8[\s\S]*jamais dépassé 8"),
                       ("stock", r"EN HAUSSE[\s\S]*Bulls[\s\S]*EN BAISSE[\s\S]*Mavericks"), ("story", r"Mavericks[\s\S]*8 victoires de suite[\s\S]*Nouveau"), ("time", r"21,4 points par match : au-dessus de sa meilleure saison \(16,3")):
        t = await va(s, mod) or ""
        vu(re.search(motif, t, re.I), f"{mod} : {t[:500]}")
    t = await va(s, "call") or ""
    vu(t.count("Je choisis") == 2 and "ni argent, ni cote" in t, f"call : {t[:400]}")
    await s.pg.locator("#cu [data-cum=appel]").first.click()
    await s.pg.wait_for_timeout(300)
    C_ = (await lit(s, "nba:modules"))["calls"]
    vu(len(C_) == 1 and "C’est noté" in await s.pg.inner_text("#cu") and await s.pg.locator("#cu [data-cum=appel]").count() == 0, f"call non enregistré : {C_}")
    await va(s, "iq")
    await s.pg.locator("#cu [data-cum=iq]").first.click()
    await s.pg.wait_for_timeout(300)
    vu(len((await lit(s, "nba:modules"))["iq"]) == 1 and await s.pg.locator("#cu .cum-rep.bon").count() == 1, "iq : réponse non corrigée")
    await va(s, "mystery")
    await s.pg.locator("#cu [data-cum=indice]").click()
    await s.pg.wait_for_timeout(200)
    vu(await s.pg.locator("#cu .cum-ind li").count() == 2, "mystery : deuxième indice absent")
    await s.pg.locator("#cu [data-cum=repond]").first.click()
    await s.pg.wait_for_timeout(300)
    R_ = (await lit(s, "nba:modules"))["mystere"]
    t = await s.pg.inner_text("#cu")
    vu(len(R_) == 1 and "C’était" in t and await s.pg.locator("#cu [data-cum=repond]:not([disabled])").count() == 0, f"mystery : {t[:300]}")
    # le bilan reprend les choix, la reprise après rechargement garde les modules
    ids = (await lit(s))["run"]["ids"]
    await s.pg.reload()
    await s.pg.wait_for_timeout(2500)
    await s.pg.locator(".mcu-go").first.click()
    await s.pg.wait_for_timeout(900)
    vu((await lit(s))["run"]["ids"] == ids, "reprise : le programme a changé après rechargement")
    if await s.pg.locator('#cu [data-cu="plan"]').count():
        await clic(s, "plan")
    await s.pg.locator('#cu [data-cu="jump"]').first.click()
    for _ in range(60):
        if not await clic(s, "next"):
            break
    t = await s.pg.inner_text("#cu")
    vu(all(x in t for x in ("Ton MVP :", "NBA Mystery :", "Ta prédiction :", "Capsule découverte :")), f"bilan : {t[:900]}")
    largeur = await s.pg.evaluate("document.documentElement.scrollWidth")
    vu(largeur <= 390, f"débordement : {largeur}")
    await clic(s, "close")
    await s.va("", 800)
    await s.pg.evaluate("monTab='espace';go('mon')")
    await s.pg.wait_for_timeout(600)
    await s.pg.evaluate("document.querySelectorAll('#vMon details[data-mpli]').forEach(d=>d.open=true)")
    t = (await s.pg.inner_text("#vMon")).lower()
    vu("tes mvp" in t and "1 en attente" in t and "1 capsule découverte" in t, "Mon NBA : historique des jeux absent")
    vu(not s.erreurs, f"modules : {s.erreurs[:2]}")
    await s.__aexit__(None, None, None)

    # Safe Zone : rien avant la demande explicite, ni dans le sommaire ni sur la carte
    s = await programme(25, {"nba:nospoil": "1"})
    if await s.pg.locator('#cu [data-cu="plan"]').count():
        await clic(s, "plan")
    plan = await s.pg.inner_text("#cu")
    vu("conséquence" not in plan and "Joueur Test" not in plan and "Masqué" in plan, f"safe zone, sommaire : {plan[:600]}")
    t = await va(s, "call") or ""
    vu("Je choisis" in t and await s.pg.locator("#cu .cum-forme").count() == 0, f"safe zone call : {t[:300]}")
    for mod in ("ripple", "pulse", "spotlight", "mvp", "anomaly", "stock", "story", "time"):
        t = await va(s, mod) or ""
        vu("Afficher la carte" in t and not re.search(r"victoires|défaites|55|Joueur Test|LeBron|Jokic", t), f"safe zone {mod} : {t[:300]}")
    await va(s, "mvp")
    await s.pg.locator('#cu [data-cu="reveal"]').first.click()
    await s.pg.wait_for_timeout(300)
    vu(await s.pg.locator("#cu [data-cum=vote]").count() == 3, "safe zone : la carte demandée ne s'affiche pas")
    # un seul geste pour toutes les cartes masquées
    await va(s, "ripple")
    vu(await s.pg.locator('#cu [data-cu="devoile"]').count() == 1, "safe zone : pas de bouton pour tout afficher")
    await s.pg.locator('#cu [data-cu="devoile"]').click()
    await s.pg.wait_for_timeout(300)
    vu("Afficher la carte" not in await s.pg.inner_text("#cu") and "Afficher la carte" not in (await va(s, "pulse") or ""), "safe zone : tout afficher ne révèle pas les autres cartes")
    vu(not s.erreurs, f"safe zone : {s.erreurs[:2]}")
    await s.__aexit__(None, None, None)
    s = await programme(25, {"nba:nospoil": "1"})
    await va(s, "ripple")
    await s.pg.locator('#cu [data-cu="sautevoiles"]').click()
    await s.pg.wait_for_timeout(300)
    r = (await lit(s))["run"]
    saut = [r["done"].get(i) for i in r["ids"] if i.startswith("mod-") and i.split("-")[1] not in ("mystery", "iq", "call", "mercato")]
    vu(saut and set(saut) == {"mq"}, f"safe zone : cartes masquées non passées {saut}")
    vu(not s.erreurs, f"safe zone : {s.erreurs[:2]}")
    await s.__aexit__(None, None, None)

    # un sujet déjà raconté ne revient pas dans la semaine
    s = await programme(25, dict(libre, **{"nba:modules": json.dumps({"sujets": {"time:LeBron James": J(3)}})}))
    vu(await va(s, "time") is None, "Time Machine reprend un joueur raconté il y a deux jours")
    await va(s, "story")
    await clic(s, "next")
    vu(any(k.startswith("story:") for k in (await lit(s, "nba:modules"))["sujets"]), "Storyline lue mais non retenue")
    await s.__aexit__(None, None, None)

    # une prédiction faite avant la nuit : résultat au programme suivant, masqué en Safe Zone, une seule fois
    x = F["stats/interet.json"]["nuits"][NUIT][1]
    appel = json.dumps({"calls": {x["k"]: {"choix": x["ext"], "t": 1, "nuit": J(2)}}})
    s = await programme(5, dict(libre, **{"nba:modules": appel}))
    t = await va(s, "callr") or ""
    vu("bien vu" in t and "1 bonne prédiction sur 1" in t, f"call résultat : {t[:300]}")
    vu(not s.erreurs, f"call résultat : {s.erreurs[:2]}")
    await s.__aexit__(None, None, None)
    s = await programme(5, {"nba:nospoil": "1", "nba:modules": appel})
    t = await va(s, "callr") or ""
    vu("Afficher la carte" in t and "bien vu" not in t and "187" not in t, f"call résultat en Safe Zone : {t[:300]}")
    await clic(s, "close")
    await s.va("", 800)
    await s.pg.evaluate("go('mon')")
    await s.pg.wait_for_timeout(500)
    vu("bonne prédiction" not in await s.pg.inner_text("#vMon"), "Mon NBA révèle une prédiction protégée")
    await s.__aexit__(None, None, None)

    # sans feuilles de match : aucun module qui en dépend, aucun chiffre inventé
    st = saison_fictive()
    st["feuilles"] = st["feuilles-recentes"] = {"source": "fictif", "matchs": {}}
    s = await programme(15, libre, fichiers(donnees(neutres), st))
    eu = {i.split("-")[1] for i in (await lit(s))["run"]["ids"] if i.startswith("mod-")}
    vu(eu <= {"ripple", "pulse", "call", "iq", "mercato", "story"}, f"sans feuilles : {sorted(eu)}")
    vu(not s.erreurs, f"sans feuilles : {s.erreurs[:2]}")
    await s.__aexit__(None, None, None)
    return E



# ---------- Le conducteur : chaque format, chaque période, chaque profil (cahier du 30 décembre 2026) ----------
async def conducteur(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    PL = {2: 5, 5: 9, 15: 16, 25: 24}
    ech = art("ech", ["mercato"], "C'est officiel : Joueur Libre rejoint Orlando", "L'échange est validé par la ligue.", ["Joueur Libre"], ["Orlando Magic"], {},
              rumeur={"dossier": "jl", "degre": "officiel", "type": "transfert", "insider": "I", "media": "M", "joueurs": ["Joueur Libre"], "equipes": ["Orlando Magic"], "resume": "x"})
    ble = art("ble", ["matchs", "blessures"], "Rupture confirmée pour un meneur de Miami", "Le club l'annonce après le match.", ["Meneur Fictif"], ["Miami Heat"], {})
    rum = art("rum", ["mercato"], "Un ailier intéresserait Utah", "Une piste parmi d'autres.", ["Ailier Fictif"], ["Utah Jazz"], {},
              rumeur={"dossier": "af", "degre": "pourrait", "type": "interet", "insider": "I", "media": "M", "joueurs": ["Ailier Fictif"], "equipes": ["Utah Jazz"], "resume": "x"})
    vieux = art("vieux", ["blessures"], "Saison terminée pour un pivot du Magic", "Annonce du club.", [], ["Orlando Magic"], {}, date=J(2), ajouteLe=J(2) + "T10:00")
    A = [ech, ble, rum, vieux] + [x for x in ARTICLES if x["id"] in ("m1", "b1", "c1", "g1")]
    libre = {"nba:nospoil": "0"}
    riche = lambda arts=A, st=None, **k: dict(fichiers(donnees(arts, **k), saison_fictive() if st is None else st), **catalogue_fictif())
    sans_video = lambda F: dict(F, **{"videos/archive.json": {"maj": J(0), "videos": []}, "videos/recentes.json": {"videos": []}})
    partiel = saison_fictive()
    d0 = partiel["calendrier"]["jours"][NUIT][1]
    d0.pop("feuille", None)
    partiel["feuilles"]["matchs"].pop(f"{NUIT}|{d0['dom']}")
    favoris = json.dumps({"teams": ["Chicago Bulls"], "players": ["Joueur Test Suns"], "cats": []})
    visite = {"nba:visite": etat(premier=J(30), dernier=J(6))}
    profils = {
        "nouveau visiteur": (riche(), libre, ("nuit", "3", "7")),
        "quotidien": (riche(), dict(libre, **{"nba:visite": etat(premier=J(30), dernier=J(1))}), ("nuit",)),
        "absent six jours": (riche(), dict(libre, **visite), ("visite",)),
        "favoris": (riche(), dict(libre, **{"nba:mon": favoris}), ("nuit", "7")),
        "personnalisation coupée": (riche(), dict(libre, **{"nba:mon": favoris}), ("nuit", "7")),
        "Safe Zone": (riche(), {"nba:nospoil": "1"}, ("nuit", "3", "7")),
        "immersion totale": (riche(), {"nba:nospoil": "1", "nba:szl": "2"}, ("nuit", "7")),
        "peu de matchs": (riche(st=qualite_test(calendrier(matchs_par_nuit=1, nuits=24))), libre, ("nuit",)),
        "quinze matchs": (riche(st=qualite_test(calendrier(matchs_par_nuit=15, nuits=8))), libre, ("nuit", "7")),
        "sans vidéo": (sans_video(riche(videos=[])), libre, ("nuit", "3")),
        "données partielles": (riche(st=partiel), libre, ("nuit",)),
    }
    for nom, (F, stock, pers) in profils.items():
        cu = dict(used=True, vue=J(6)) if nom == "absent six jours" else {}
        if nom == "personnalisation coupée":
            cu["boost"] = False
        async with Site(nav, F, stockage=dict(stock, **{"nba:catchup": etat(min=5, **cu)})) as s:
            await s.va("", 2500)
            await s.pg.evaluate("Promise.all([ensureFeu(),dpTout()])")
            await s.pg.wait_for_timeout(500)
            for per in pers:
                ess = await s.pg.evaluate("p=>cuEssentiels(p)", per)
                infos = [e["id"] for e in sorted((e for e in ess if e["type"] == "news"), key=lambda e: -e["p"])]
                avant = 0
                for m in (2, 5, 15, 25):
                    q = f"{nom}, {per}, {m} min"
                    L = await s.pg.evaluate("([m,p])=>cuConducteur(m,p)", [m, per])
                    vu(L, f"{q} : programme vide")
                    vu(len(L) <= PL[m], f"{q} : {len(L)} écrans")
                    vu(sum(x["sec"] for x in L) <= MINUTES[m] * 60, f"{q} : trop long")
                    vu(len(L) >= avant, f"{q} : moins riche que le format plus court")
                    avant = len(L)
                    arts, mats = [a for x in L for a in x["articles"]], [k for x in L for k in x["matchs"]]
                    vu(len(arts) == len(set(arts)) and len(mats) == len(set(mats)), f"{q} : info ou match répété")
                    vu(all(x["role"] and x["raison"] for x in L), f"{q} : choix non justifié")
                    vu(set(infos[:2]) <= set(arts), f"{q} : incontournable absent {infos[:2]} / {arts}")
                    if per == "nuit":
                        vu("vieux" not in arts, f"{q} : contenu d'avant la période injecté")
                    if m == 2:
                        vu("rum" not in arts, f"{q} : rumeur secondaire en express")
                        vu(not any(x["carte"] in ("grand", "video", "mystery", "iq", "match") for x in L), f"{q} : contenu interdit en express")
                        vu([x["chapitre"] for x in L] == [c for c in ("Les faits incontournables", "Les matchs marquants", "Le joueur ou le chiffre", "La conséquence majeure", "Le prochain rendez-vous") if c in [x["chapitre"] for x in L]], f"{q} : ordre ou séquence répétée {[x['chapitre'] for x in L]}")
                        vu(all(len(x["matchs"]) <= 2 and len(x["articles"]) <= 3 for x in L), f"{q} : plus de deux matchs ou de trois faits")
                        vu(not any(x["role"] == "Interaction" for x in L), f"{q} : jeu en express")
                    if m >= 15:
                        vu(L[-1]["chapitre"] in ("La prochaine nuit", "La suite du programme NBA"), f"{q} : dernière séquence sacrifiée")
                    if m == 15:
                        vu(len(mats) <= 4, f"{q} : {len(mats)} matchs")
                        vu(all(x["sec"] < 120 for x in L if x["carte"] == "grand"), f"{q} : grand format imposé")
                    if m == 25:
                        vu(sum(x["carte"] == "grand" for x in L) <= 1, f"{q} : plusieurs dossiers")
                    if m == 5:
                        vu(not any(x["carte"] == "grand" for x in L), f"{q} : dossier imposé")
                    if m >= 15:
                        vu(sum(x["carte"] in ("match", "video") for x in L) <= (6 if m == 25 else 4), f"{q} : trop de fiches de match")
                        vu(not any(x["carte"] in ("stats", "turning") for x in L), f"{q} : comparatif ou Turning Point isolé")
                    if nom == "sans vidéo" and m == 15:
                        vu(sum(x["carte"] in ("match", "video") for x in L) <= 3 and (nom != "sans vidéo" or sum(x["role"] == "Interaction" for x in L) >= 3), f"{q} : vidéos remplacées par des fiches {[x['carte'] for x in L]}")
                    if nom == "personnalisation coupée":
                        vu(not any("favori" in x["raison"] for x in L), f"{q} : favori pris en compte")
                    if nom == "immersion totale":
                        vu(not any(x["carte"] in ("mvp", "ripple", "spotlight", "chiffre", "perfs") for x in L), f"{q} : module révélateur")
            vu(not s.erreurs, f"{nom} : {s.erreurs[:2]}")

    # le bon timing : avec de vrais textes, les cartes s'approfondissent jusqu'à la durée choisie, sans la dépasser ni ajouter d'écran
    para = lambda n, m: " ".join(f"{m}{k}" for k in range(n)) + "."
    F_ = riche()
    longs = []
    for k, x in enumerate(F_["stats/interet.json"]["nuits"][NUIT]):
        longs.append(art(f"cr{k}", ["matchs"], f"Compte rendu {k}", para(40, "resume"), [], [x["ext"], x["dom"]], {"quoi": para(90, f"RECIT{k}x"), "contexte": para(60, "ctx"), "analyse": para(70, "ana"), "suite": para(25, "suite")}))
    for k, a in enumerate((ech, ble, *[dict(rum, id=f"f{n}", titre=f"Franchise {T[20 + n]} : sujet {n}", equipes=[T[20 + n]], joueurs=[f"Nom{n} Fictif"], rumeur=None) for n in range(3)])):
        a = {c: v for c, v in a.items() if v is not None}
        longs.append(dict(a, resume=f"Sujet{k} " + para(40, f"r{k}x"), fiche=dict(a["fiche"], quoi=para(70, f"q{k}x"), contexte=para(50, f"c{k}x"), analyse=para(60, f"a{k}x"), suite=para(20, f"s{k}x"))))
    F_ = sans_video(riche(longs, videos=[]))
    for m, plancher in ((2, .8), (5, .85), (15, .6), (25, .45)):
        async with Site(nav, F_, stockage=dict(libre, **{"nba:catchup": etat(min=m)})) as s:
            await lance(s)
            r = (await lit(s))["run"]
            tot = sum(r["secs"].values())
            vu(plancher * 60 * MINUTES[m] <= tot <= 60 * MINUTES[m] and len(r["ids"]) <= PL[m], f"timing {m} min : {tot} s, {len(r['ids'])} écrans")
            if m == 15:
                k = next((n for n, i in enumerate(r["ids"]) if i.startswith("m-") and r["plan"][i][5]), None)
                vu(k is not None, f"aucun récit de match : {r['plan']}")
                if k is not None:
                    await clic(s, "plan")
                    await s.pg.locator(f'#cu [data-cu="jump"][data-k="{k}"]').click()
                    await s.pg.wait_for_timeout(300)
                    t = await s.pg.inner_text("#cu")
                    vu("RECIT" in t and "récit du match" in t.lower(), f"récit absent de la carte : {t[:300]}")
                    await clic(s, "next")
                    lu = list(r["plan"][r["ids"][k]][5].values())[0]
                    vu(await s.pg.evaluate("i=>PG.connu('a:'+i,2)", lu), "récit lu mais non retenu")
                    await s.va("", 2500)
                    vu((await lit(s))["run"]["plan"] == r["plan"], "reprise : profondeur perdue")
            vu(not s.erreurs, f"timing {m} min : {s.erreurs[:2]}")
    async with Site(nav, F_, stockage={"nba:nospoil": "1", "nba:catchup": etat(min=15)}) as s:
        await lance(s)
        for _ in range(20):
            vu("RECIT" not in await s.pg.inner_text("#cu"), "Safe Zone : récit du match visible avant le score")
            if not await clic(s, "next"):
                break

    # l'aperçu annonce les chapitres et chaque module, puis le programme est exactement celui-là, même après rechargement
    async with Site(nav, riche(), stockage=dict(libre, **{"nba:catchup": etat(min=25)})) as s:
        await s.va("", 2500)
        await ouvrir_reglages(s)
        await s.pg.wait_for_timeout(900)
        vu("recommandé" in (await s.pg.inner_text('#cu [data-cu="min"][data-v="5"]')).lower(), "nouveau lecteur : Essentiel non recommandé")
        vu("highlights" in (await s.pg.inner_text('#cu [data-cu="min"][data-v="15"]')).lower(), "vidéos disponibles : Highlights absent")
        vu("25" in await s.pg.inner_text('#cu [data-cu="min"][data-v="25"]'), "Immersion : durée de 25 min non affichée")
        t = await s.pg.inner_text("#cu .cu-apercu")
        vu(all(x in t for x in ("Le journal NBA", "My MVP", "NBA Ripple", "NBA Pulse", "NBA Turning Point", "NBA Call", "Le dossier approfondi")) and "≈" in t, f"aperçu incomplet : {t}")
        vu(not re.search(r"Test|LeBron|187|140", t), f"aperçu : un nom ou un résultat est donné : {t}")
        await clic(s, "go")
        await clic(s, "start")
        for _ in range(4):
            await clic(s, "next")
        a = (await lit(s))["run"]
        await s.va("", 2800)
        await s.pg.locator(".mcu-go").first.click()
        await s.pg.wait_for_timeout(900)
        b = (await lit(s))["run"]
        vu(all(a[k] == b[k] for k in ("ids", "secs", "compo", "plan", "done", "idx")), "reprise : programme, chapitres ou position modifiés")
        vu("chapitre 2" in (await s.pg.inner_text("#cu")).lower(), "reprise : chapitre absent")
        vu(not s.erreurs, f"aperçu : {s.erreurs[:2]}")

    # sans vidéo, le format de 15 minutes s'appelle Décryptage, au réglage, au sommaire et à l'accueil ; un grand format n'y est qu'une synthèse
    async with Site(nav, sans_video(riche([ech] + [x for x in A if x["id"] in ("b1", "g1")], videos=[])), stockage=dict(libre, **{"nba:catchup": etat(min=15)})) as s:
        await s.va("", 3500)
        vu("décryptage" in (await s.pg.text_content(".mcu .m")).lower(), "sans vidéo : accueil sans Décryptage")
        await ouvrir_reglages(s)
        await s.pg.wait_for_timeout(900)
        t = await s.pg.inner_text("#cu")
        vu("décryptage" in t.lower() and "highlights" not in t.lower(), f"sans vidéo : nom du format {t[:400]}")
        await clic(s, "go")
        t = await s.pg.inner_text("#cu")
        vu("décryptage" in t.lower() and "highlights" not in t.lower(), f"sans vidéo : nom au sommaire {t[:300]}")
        run = (await lit(s))["run"]
        g = [i for i in run["ids"] if i == "g1"]
        if g:
            await s.pg.locator(f'#cu [data-cu="jump"][data-k="{run["ids"].index("g1")}"]').click()
            await s.pg.wait_for_timeout(300)
            vu("lire le grand format" in (await s.pg.inner_text("#cu")).lower(), "synthèse sans accès à l'article")
            await clic(s, "next")
            vu(not await s.pg.evaluate("PG.connu('a:g1',1)"), "synthèse vue comptée comme article lu")
        else:
            vu(False, f"synthèse du grand format absente {run['ids']}")
        vu(not s.erreurs, f"décryptage : {s.erreurs[:2]}")

    # une vidéo d'un match sans intérêt, absent du programme, ne fait pas revenir le nom Highlights
    F_v = riche()
    for x in F_v["stats/interet.json"]["nuits"][NUIT]:
        if x["k"].endswith("Los Angeles Lakers"):
            x["niveau"], x["note"] = 1, 5
    async with Site(nav, F_v, stockage=dict(libre, **{"nba:catchup": etat(min=15)})) as s:
        await s.va("", 3500)
        L = await s.pg.evaluate("cuConducteur(15,'nuit').map(x=>x.carte)")
        nom = "highlights" if "video" in L else "décryptage"
        vu("video" not in L and nom in (await s.pg.text_content(".mcu .m")).lower(), f"nom du format 15 min différent du programme : {L}")

    # P0 : aucun incontournable identifié et presque rien consulté, jamais « à jour »
    calme = calendrier(matchs_par_nuit=2)
    for L in calme["interet"]["nuits"].values():
        for x in L:
            x["niveau"] = 2
    for saute in (True, False):
        async with Site(nav, fichiers(donnees([x for x in ARTICLES if x["id"] in ("b1", "c1")]), qualite_test(calme)), stockage=dict(libre, **{"nba:catchup": etat(min=2, vue=J(2), used=True)})) as s:
            await lance(s)
            await clic(s, "start")
            for _ in range(8):
                if not await clic(s, "skip" if saute else "next"):
                    break
            t = (await s.pg.inner_text("#cu")).lower()
            vu("tu es à jour" not in t and "aucun incontournable" in t and "programme terminé" in t, f"essentiel vide pris pour une couverture complète (saute={saute}) : {t[:400]}")
            v = (await lit(s))["vue"]
            vu(not saute or v == J(2), f"repère avancé sans rien consulter : {v}")
            await clic(s, "close")
            await s.va("", 2000)
            t = (await s.pg.locator(".mcu").inner_text()).lower()
            vu("tu es à jour" not in t and "déjà vu ta nuit" not in t, f"accueil : faux « à jour » (saute={saute}) : {t[-300:]}")
            vu(not s.erreurs, f"p0 : {s.erreurs[:2]}")
    # Safe Zone : ce qui reste masqué est « protégé », ni couvert, ni « laissé de côté » ; dévoiler puis valider suffit
    async with Site(nav, riche(), stockage={"nba:nospoil": "1", "nba:catchup": etat(min=2)}) as s:
        await lance(s)
        t = await s.pg.inner_text("#cu")
        for _ in range(6):
            t += await s.pg.inner_text("#cu")
            if not await clic(s, "next"):
                break
        m_ = re.search(r"\b(101|140|187|163)\b|\b55 (pts|points)|série de", t)
        vu(not m_, f"Safe Zone : résultat visible en express : {m_ and t[max(0, m_.start() - 80):m_.end() + 60]!r}")
        t = (await s.pg.inner_text("#cu")).lower()
        vu("tu es à jour" not in t and "protégé" in t and "safe zone" in t, f"Safe Zone : état protégé absent : {t[:400]}")
        await clic(s, "essentiels")
        for _ in range(4):
            if not await clic(s, "reveal"):
                break
        await clic(s, "next")
        t = (await s.pg.inner_text("#cu")).lower()
        vu("tu es à jour" in t, f"Safe Zone : essentiel dévoilé puis vu, toujours pas couvert : {t[:400]}")
        vu(not s.erreurs, f"protégé : {s.erreurs[:2]}")
    # MVP d'une semaine : échantillon indiqué, verdict seulement après le vote ; écrans étroits sans débordement
    for largeur in (320, 390):
        async with Site(nav, riche(), stockage=dict(libre, **{"nba:catchup": etat(min=25, per="7")}), largeur=largeur) as s:
            await lance(s)
            r = (await lit(s))["run"]
            for k, i in enumerate(r["ids"]):
                trop = await s.pg.evaluate("[...document.querySelectorAll('#cu .cu-sc')].some(e=>e.scrollWidth>e.clientWidth+1)")
                vu(not trop, f"{largeur}px : {i} déborde")
                if i.startswith("mod-mvp"):
                    t = await s.pg.inner_text("#cu")
                    vu("Échantillon" in t and "semaine" in t.lower() and "choix de Pick" not in t, f"mvp semaine : {t[:300]}")
                    await s.pg.locator("#cu [data-cum=vote]").first.click()
                    await s.pg.wait_for_timeout(200)
                    vu(not await s.pg.evaluate("[...document.querySelectorAll('#cu .cu-sc')].some(e=>e.scrollWidth>e.clientWidth+1)"), f"{largeur}px : verdict déborde")
                await clic(s, "next")
            vu(not s.erreurs, f"semaine : {s.erreurs[:2]}")
    return E


# ---------- NBA Debate et My Starting Five ----------
async def interactions(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    F = dict(fichiers(donnees(), saison_fictive()), **catalogue_cinq())
    libre = {"nba:nospoil": "0"}
    cu = lambda m, **k: {"nba:catchup": etat(min=m, **k)}

    async def va(s, mod):
        run = (await lit(s))["run"]
        k = next((n for n, i in enumerate(run["ids"]) if i.startswith(f"mod-{mod}-")), None)
        if k is None:
            return ""
        if await s.pg.locator('#cu [data-cu="plan"]').count():
            await clic(s, "plan")
        await s.pg.locator(f'#cu [data-cu="jump"][data-k="{k}"]').click()
        await s.pg.wait_for_timeout(300)
        return await s.pg.inner_text("#cu")

    place = lambda s, n: s.pg.locator(f'#cu [data-cum="place"][data-v="{n}"]')

    # une saison où les données permettent un débat : ordre des chapitres, équilibre, vote unique, rien avant le vote
    for m in (2, 5, 15, 25):
        async with Site(nav, F, stockage=dict(libre, **cu(m))) as s:
            await lance(s)
            run = (await lit(s))["run"]
            eu = [i.split("-")[1] for i in run["ids"] if i.startswith("mod-")]
            vu(("debat" in eu) == (m >= 15), f"{m} min : débat {eu}")
            vu(("cinq" in eu) == (m == 25), f"{m} min : cinq {eu}")
            chap = list(dict.fromkeys(run["plan"][i][0] for i in run["ids"]))
            if m == 15:
                vu(chap == ["une", "matchs", "joueurs", "mvp", "ligue", "debat", "pause", "suite"], f"ordre Décryptage : {chap}")
            if m == 25:
                vu([c for c in chap if c != "dossier"] == ["une", "matchs", "joueurs", "mvp", "ligue", "debat", "cinq", "culture", "suite"], f"ordre Immersion : {chap}")
            vu(sum(run["secs"].values()) <= 60 * MINUTES[m], f"{m} min : trop long")
            if m < 15:
                continue
            t = await va(s, "debat")
            vu(await s.pg.locator("#cu .cum-pos").count() == 2 and await s.pg.locator("#cu [data-cum=debat]").count() == 2, f"{m} min : deux positions attendues : {t[:300]}")
            n0, n1 = [await s.pg.locator(f"#cu .cum-pos.c{c} .cum-args li").count() for c in (0, 1)]
            vu(n0 == n1 >= 2 and n0 <= (3 if m == 25 else 2), f"{m} min : arguments {n0}/{n1}")
            vu(await s.pg.locator("#cu .cum-revele").count() == 0 and "pèse le plus" not in t and "arguments complémentaires" not in t.lower(), f"{m} min : analyse visible avant le vote")
            vu(not re.search(r"NaN|undefined|null|Infinity", t), f"{m} min : valeur absente affichée : {t[:500]}")
            await s.pg.locator("#cu [data-cum=debat]").last.click()
            await s.pg.wait_for_timeout(400)
            t = await s.pg.inner_text("#cu")
            D = (await lit(s, "nba:modules"))["debats"]
            vu(len(D) == 1 and list(D.values())[0]["choix"] == 1, f"vote non enregistré : {D}")
            vu("pèse le plus" in t and "ce qu’on ne sait pas" in t.lower() and "Ta position" in t and await s.pg.locator("#cu [data-cum=debat]").count() == 0, f"{m} min : analyse absente après le vote : {t[:500]}")
            vu(not re.search(r"NaN|undefined|null|Infinity", t) and "% des lecteurs" not in t, f"{m} min : analyse : {t[:600]}")
            vu(await s.pg.locator('#cu .cu-sc [data-cu="fiche"], #cu .cu-sc [data-cu="equipe"]').count() > 0, "débat sans fiche ni équipe")
            q = (await s.pg.locator("#cu .cu-sc h2").first.inner_text()).lower()
            # reprise : même débat, même position
            await s.va("", 2500)
            await s.pg.evaluate("ensureFeu()")
            await s.pg.locator(".mcu-go").first.click()
            await s.pg.wait_for_timeout(900)
            t = await va(s, "debat")
            vu(q in t.lower() and "Ta position" in t, f"{m} min : débat différent à la reprise")
            vu(not s.erreurs, f"{m} min : {s.erreurs[:2]}")

    # accueil d'un nouveau visiteur : la durée annoncée est celle du programme, jamais un calcul fait avant les statistiques
    async with Site(nav, F, stockage=dict(libre, **cu(5))) as s:
        await s.va("", 3500)
        await s.pg.locator('.mcu [data-cu="pick"][data-min="25"]').click()
        await s.pg.wait_for_timeout(1500)
        t = await s.pg.inner_text(".mcu")
        m_ = re.search(r"≈ (.+?) de contenu réel", t)
        await ouvrir_reglages(s)
        await s.pg.wait_for_timeout(900)
        vrai = re.search(r"≈ (.+?) ·", await s.pg.inner_text("#cu .cu-apercu"))
        vu(m_ and vrai and m_.group(1) == vrai.group(1), f"accueil : {m_ and m_.group(1)} annoncé, {vrai and vrai.group(1)} réel")
        vu(not s.erreurs, f"accueil : {s.erreurs[:2]}")

    # composer, changer d'avis, valider, comparer
    async with Site(nav, F, stockage=dict(libre, **cu(25))) as s:
        await lance(s)
        t = await va(s, "cinq")
        vu("Pick & Scroll apparaît après" in t and "en commun" not in t and "Là où" not in t, f"cinq : résultat visible avant validation : {t[:400]}")
        vu(await s.pg.locator("#cu .cum-pion.vide").count() == 5 and await s.pg.locator("#cu [data-cum=valide]").is_disabled(), "cinq : terrain de départ")
        noms = []
        for n in range(5):
            c = s.pg.locator("#cu [data-cum=prend]:not([disabled])[aria-pressed=false]").last
            noms.append(await c.get_attribute("data-v"))
            vu(await c.get_attribute("data-n") == str(n), f"cinq : place {n} non proposée d'elle-même")
            await c.click()
            await s.pg.wait_for_timeout(150)
        vu(len(set(noms)) == 5, f"cinq : joueur pris deux fois {noms}")
        # le même joueur ne peut pas occuper l'autre place d'arrière
        await place(s, 0).click()
        await s.pg.wait_for_timeout(150)
        vu(await s.pg.locator(f'#cu [data-cum=prend][data-v="{noms[1]}"]').is_disabled(), "cinq : doublon possible")
        libre_ = s.pg.locator("#cu [data-cum=prend]:not([disabled])[aria-pressed=false]").first
        nouveau = await libre_.get_attribute("data-v")
        await libre_.click()
        await s.pg.wait_for_timeout(150)
        c = list((await lit(s, "nba:modules"))["cinqs"].values())[0]
        vu(c["choix"][0] == nouveau and not c.get("ok"), f"cinq : changement perdu {c}")
        # interruption avant validation : la composition est retrouvée
        await s.va("", 2500)
        await s.pg.evaluate("Promise.all([ensureFeu(),dpTout()])")
        await s.pg.locator(".mcu-go").first.click()
        await s.pg.wait_for_timeout(900)
        t = await va(s, "cinq")
        vu(await s.pg.locator("#cu .cum-pion.vide").count() == 0 and "en commun" not in t, "cinq : composition perdue à la reprise")
        await s.pg.locator("#cu [data-cum=valide]").click()
        await s.pg.wait_for_timeout(400)
        t = await s.pg.inner_text("#cu")
        vu("/5" in t and "efficacité" in t.lower() and await s.pg.locator("#cu .cum-tab").count() == 1 and await s.pg.locator("#cu [data-cum=prend]").count() == 0, f"cinq : comparaison absente : {t[:500]}")
        await s.pg.locator('#cu [data-cum=vue][data-v="algo"]').click()
        await s.pg.wait_for_timeout(200)
        algo = await s.pg.locator("#cu .cum-pion").evaluate_all("L=>L.map(b=>b.dataset.v)")
        vu(len(set(algo)) == 5 and "LeBron James" in algo and "Nikola Jokic" in algo, f"cinq de Pick & Scroll : {algo}")
        hors = await s.pg.evaluate("(()=>{const t=document.querySelector('#cu .cum-terrain').getBoundingClientRect();return[...document.querySelectorAll('#cu .cum-pion')].filter(b=>{const r=b.getBoundingClientRect();return r.left<t.left-1||r.right>t.right+1||r.top<t.top-1||r.bottom>t.bottom+1}).length})()")
        vu(hors == 0, f"cinq : {hors} joueur(s) hors du terrain")
        await clic(s, "next")
        for _ in range(40):
            if not await clic(s, "next"):
                break
        vu("Ton cinq :" in await s.pg.inner_text("#cu"), "bilan sans le cinq")
        await clic(s, "close")
        await s.va("", 800)
        await s.pg.evaluate("monTab='espace';go('mon')")
        await s.pg.wait_for_timeout(600)
        vu("tes cinq majeurs" in (await s.pg.locator("#vMon").evaluate("e=>e.textContent")).lower(), "Mon NBA : historique des cinq absent")
        vu(not s.erreurs, f"cinq : {s.erreurs[:2]}")

    # passer sans jouer ne bloque rien
    async with Site(nav, F, stockage=dict(libre, **cu(25))) as s:
        await lance(s)
        for mod in ("debat", "cinq"):
            await va(s, mod)
            await clic(s, "skip")
            r_ = (await lit(s))["run"]
            vu(any(i.startswith(f"mod-{mod}-") and r_["done"].get(i) == "skip" for i in r_["ids"]), f"{mod} : passage bloqué")
        vu(not s.erreurs, f"passer : {s.erreurs[:2]}")

    # Safe Zone : ni question, ni statistique, ni candidat avant la demande
    async with Site(nav, F, stockage=dict({"nba:nospoil": "1"}, **cu(25))) as s:
        await lance(s)
        plan = await s.pg.inner_text("#cu")
        for mod in ("debat", "cinq"):
            t = await va(s, mod)
            vu("Afficher la carte" in t and not re.search(r"Joueur Test|LeBron|Jokic|matchs de suite|points par", t), f"Safe Zone {mod} : {t[:300]}")
            await s.pg.locator('#cu [data-cu="reveal"]').first.click()
            await s.pg.wait_for_timeout(300)
            vu("Afficher la carte" not in await s.pg.inner_text("#cu .cu-sc"), f"Safe Zone {mod} : la carte demandée ne s'affiche pas")
        vu(not s.erreurs, f"Safe Zone : {s.erreurs[:2]}")

    # périodes : titre et échantillon adaptés ; écrans étroits et larges sans débordement, avant et après
    for per, mot in (("3", "3 nuits"), ("7", "semaine")):
        for largeur in (320, 1280):
            async with Site(nav, F, stockage=dict(libre, **cu(25, per=per)), largeur=largeur) as s:
                await lance(s)
                deborde = lambda: s.pg.evaluate("[...document.querySelectorAll('#cu .cu-sc')].some(e=>e.scrollWidth>e.clientWidth+1)")
                t = await va(s, "cinq")
                vu(mot in t.lower() and "au moins" in t, f"cinq {per} : période ou échantillon absent : {t[:300]}")
                vu(not await deborde(), f"cinq {per} {largeur}px : déborde")
                for n in range(5):
                    await s.pg.locator("#cu [data-cum=prend]:not([disabled])[aria-pressed=false]").first.click()
                    await s.pg.wait_for_timeout(80)
                await s.pg.locator("#cu [data-cum=valide]").click()
                await s.pg.wait_for_timeout(300)
                vu(not await deborde(), f"cinq {per} {largeur}px : comparaison déborde")
                if await va(s, "debat"):
                    vu(not await deborde(), f"débat {per} {largeur}px : déborde")
                    await s.pg.locator("#cu [data-cum=debat]").first.click()
                    await s.pg.wait_for_timeout(300)
                    vu(not await deborde(), f"débat {per} {largeur}px : analyse déborde")
                vu(not s.erreurs, f"{per} {largeur}px : {s.erreurs[:2]}")

    # le moteur : jamais de sujet bancal, jamais deux fois le même en trois semaines, jamais une piste dépassée
    rum = lambda i, d, club, n: art(i, ["mercato"], f"Sujet {i}", "Une piste.", ["Joueur Test Suns"], [club], {}, rumeur={"dossier": f"{club.split()[-1].lower()}-test-suns", "degre": d, "type": "transfert", "insider": "I", "media": "M", "joueurs": ["Joueur Test Suns"], "equipes": [club], "resume": "Une piste relayée."})
    MOTEUR = """fait=>{const N=[J.scores.date],out=[],suj={};for(let k=0;k<12;k++){localStorage.setItem('nba:modules',JSON.stringify({sujets:suj}));const i=CUM.candidats(25,N,()=>false).find(x=>x.mod=='debat');if(!i)break;
        out.push({id:i.d.id,q:i.d.q,g:i.d.G.map(g=>g.length),txt:i.d.G.flat().map(a=>a.n+' '+a.t).join('|'),lies:i.d.lies.length});suj['debat:'+i.d.id]=new Date(Date.parse(N[0])-3*864e5).toISOString().slice(0,10)}localStorage.removeItem('nba:modules');return out}"""
    async with Site(nav, dict(fichiers(donnees([rum("a", "attendu", "Miami Heat", 1), rum("b", "pourrait", "Dallas Mavericks", 2)] + ARTICLES), saison_fictive()), **catalogue_cinq()), stockage=libre) as s:
        await s.va("", 2500)
        await s.pg.evaluate("Promise.all([loadINT(),ensureFeu(),dpTout()])")
        L = await s.pg.evaluate(MOTEUR, None)
        vu(L and len({x["id"] for x in L}) == len(L), f"débat répété : {[x['id'] for x in L]}")
        vu(all(min(x["g"]) >= 2 for x in L), f"débat à un seul camp : {L}")
        vu(not any(re.search(r"NaN|undefined|null|Infinity", x["txt"] + x["q"]) for x in L), f"argument sans donnée : {L}")
        vu(not any(x["id"] == "mercato:mavericks-test-suns" for x in L), "piste dépassée par un accord annoncé")
        vu(not s.erreurs, f"moteur : {s.erreurs[:2]}")

    # données manquantes : ni débat ni cinq, et le programme reste complet
    st = saison_fictive()
    st["feuilles"] = st["feuilles-recentes"] = {"source": "fictif", "matchs": {}}
    async with Site(nav, dict(fichiers(donnees(), st), **{"daily/joueurs.json": {"joueurs": []}}), stockage=dict(libre, **cu(25))) as s:
        await lance(s)
        run = (await lit(s))["run"]
        vu(run["ids"] and not any("mod-cinq" in i for i in run["ids"]), f"sans feuilles : {run['ids']}")
        vu(not s.erreurs, f"sans feuilles : {s.erreurs[:2]}")
    async with Site(nav, fichiers(donnees(), qualite_test(calendrier(nuits=4))), stockage=dict(libre, **cu(15))) as s:
        await lance(s)
        run = (await lit(s))["run"]
        vu(run["ids"] and not any("mod-debat" in i for i in run["ids"]), f"saison trop courte : débat quand même {run['ids']}")
        vu(not s.erreurs, f"saison courte : {s.erreurs[:2]}")
    return E


# ---------- Vidéos : chaînes autorisées, un résumé par match, source affichée, jamais de lecteur vide ----------
async def videos_(nav):
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = saison_fictive()
    L = st["interet"]["nuits"][NUIT]
    a, b, c, d = L[0], L[1], L[2], L[3]
    vid = lambda i, x, chaine, titre=None, **k: dict({"youtubeId": i * 11, "titre": titre or f"TITREYT {x['ext']} at {x['dom']} | FULL GAME HIGHLIGHTS", "chaine": chaine, "publie": J(0) + "T06:00:00Z",
                                                       "equipes": [x["ext"], x["dom"]], "match": x["k"], "lecture": True, "verifie": "api", "duree": 200}, **k)
    arch = [vid("n", a, "NBA"), vid("p", a, "Prime Video Sport France"), vid("t", b, "Chaîne de fans"), vid("m", b, "NBA", match=c["k"], equipes=[b["ext"], b["dom"]]),
            vid("l", d, "NBA Europe", duree=1500)]
    F = dict(fichiers(donnees(videos=[]), st), **catalogue_fictif())
    F["videos/archive.json"] = {"maj": J(0), "videos": arch}
    # erreurs du lecteur : un refus est retenu, une panne passagère ne l'est pas et se relance
    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/a-revoir", 2500)
        for code, retenu in ((150, True), (101, True), (100, True), (5, False), (2, False), (153, False)):
            r = await s.pg.evaluate("""c=>{const id="e"+String(c).padStart(10,"0"),b=document.createElement("div"),f=document.createElement("iframe");
                f.className="rpe";b.append(f);document.body.append(b);vFail(id,c,f);
                const r={retenu:!!VBAD[id],texte:b.innerText,retry:!!b.querySelector("[data-vretry]"),lien:!!b.querySelector('a[href$="'+id+'"]')};
                if(r.retry){b.querySelector("[data-vretry]").click();r.relance=!!b.querySelector("iframe.rpe")}b.remove();return r}""", code)
            vu(r["retenu"] == retenu and r["retry"] == (not retenu) and r["lien"] and f"code {code}" in r["texte"], f"lecteur, code {code} : {r}")
            vu(retenu or r.get("relance"), f"lecteur, code {code} : relance impossible")
    for ns in ("0", "1"):
        async with Site(nav, F, stockage={"nba:nospoil": ns}) as s:
            s.pg.on("dialog", lambda x: asyncio.ensure_future(x.accept()))
            await s.va("#/a-revoir", 2500)
            await s.pg.evaluate("go('videos')")
            await s.pg.wait_for_timeout(1500)
            await s.pg.locator('[data-rpf="all"]').click()
            await s.pg.wait_for_timeout(500)
            ids = await s.pg.locator("#rpl [data-rpe]").evaluate_all("L=>L.map(b=>[b.closest('.rpr').dataset.k,b.dataset.rpe[0]])")
            vu(sorted(map(tuple, ids)) == sorted([(a["k"], "p"), (c["k"], "m"), (d["k"], "l")]), f"À revoir (Safe Zone {ns}) : {ids}")
            t = await s.pg.inner_text("#rpl")
            vu("Source : Prime Video Sport France" in t and "Source : NBA" in t and "Chaîne de fans" not in t and "TITREYT" not in t, f"À revoir : source ou titre {t[:400]}")
            vu(await s.pg.locator(f'#rpl a[href="https://www.youtube.com/watch?v={"p" * 11}"]').count() == 1, "À revoir : lien YouTube d'origine absent")
            # la fiche du match : résumé trouvé dans l'archive, rien quand il n'y en a pas
            for x, attendu in ((a, 1), (b, 0)):
                await s.pg.evaluate("k=>openFm(k)", x["k"])
                await s.pg.wait_for_timeout(700)
                if ns == "1":
                    vu(await s.pg.locator("#fmd [data-rpe]").count() == 0, "fiche : vidéo visible avant d'avoir levé la Safe Zone")
                    await s.pg.locator("#fmd [data-sz]").first.click()
                    await s.pg.wait_for_timeout(500)
                vu(await s.pg.locator("#fmd [data-rpe]").count() == attendu, f"fiche {x['k']} : {attendu} résumé attendu")
                vu(await s.pg.locator("#fmd iframe").count() == 0, "fiche : lecteur chargé sans demande")
                if attendu:
                    vu("Source : Prime Video Sport France" in await s.pg.inner_text("#fmC"), "fiche : source absente")
                    await s.pg.locator("#fmd [data-rpe]").click()
                    await s.pg.wait_for_timeout(300)
                    vu(await s.pg.locator('#fmd iframe[src*="youtube-nocookie.com/embed/ppppppppppp"]').count() == 1, "fiche : lecteur officiel absent")
                await s.pg.evaluate("$('fmd').hidden=true;document.body.style.overflow=''")
            vu(not s.erreurs, f"vidéos : {s.erreurs[:2]}")
    # My Catch Up : durée réelle comptée, vidéo trop longue écartée, source affichée
    for m in (15, 25):
        async with Site(nav, F, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=m)}) as s:
            await lance(s)
            r = (await lit(s))["run"]
            v = [i for i in r["ids"] if i.startswith("v-")]
            vu(f"v-{a['k']}" in v and f"v-{d['k']}" not in v, f"{m} min : vidéos {v}")
            vu(sum(r["secs"].values()) <= 60 * MINUTES[m] and r["secs"].get(f"v-{a['k']}", 0) >= 200, f"{m} min : durée {r['secs']}")
            await clic(s, "plan")
            await s.pg.locator(f'#cu [data-cu="jump"][data-k="{r["ids"].index("v-" + a["k"])}"]').click()
            await s.pg.wait_for_timeout(300)
            t = await s.pg.inner_text("#cu")
            vu("Source : Prime Video Sport France" in t and "TITREYT" not in t, f"{m} min : source {t[:300]}")
            k = next((n for n, i in enumerate(r["ids"]) if i == f"m-{d['k']}"), None)
            if k is not None:
                await clic(s, "plan")
                await s.pg.locator(f'#cu [data-cu="jump"][data-k="{k}"]').click()
                await s.pg.wait_for_timeout(300)
                t = (await s.pg.inner_text("#cu")).lower()
                vu("en option · 25 min" in t and "source : nba europe" in t, f"{m} min : résumé long non proposé en option {t[:300]}")
            vu(not s.erreurs, f"{m} min : {s.erreurs[:2]}")
    return E


async def showtime(nav):
    """NBA Showtime : les neuf parcours de recette, avec des données fictives."""
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = saison_fictive()
    a = st["interet"]["nuits"][NUIT][0]
    base = lambda i, cat, joueurs=(), chaine="NBA", **k: dict({"youtubeId": i * 11, "titre": "TITREYT 187-163", "chaine": chaine, "publie": J(0) + "T06:00:00Z", "equipes": [],
                                                              "lecture": True, "verifie": "api", "duree": 200, "cat": cat, "joueurs": list(joueurs), "profils": [], "langue": "en"}, **k)
    arch = [base("d", "dunks", ["Anthony Edwards"], profils=["dunker"]), base("r", "perf", ["Joueur Rookie"]), base("t", "top10", evenement=NUIT),
            base("i", "interview", ["Anthony Edwards"], "Prime Video Sport France", langue="fr"), base("b", "actions", ["Anthony Edwards"], "NBA Extra - beIN SPORTS France"),
            base("m", None, chaine="Prime Video Sport France", equipes=[a["ext"], a["dom"]], match=a["k"]), base("o", "actions", ["Vieux Joueur"], publie=J(20) + "T06:00:00Z")]
    F = dict(fichiers(donnees(videos=[]), st), **catalogue_fictif())
    F["videos/archive.json"] = {"maj": J(0), "videos": arch}
    F["videos/recentes.json"] = {"videos": []}

    async def zone(s, vue, o):
        await s.pg.evaluate("""async a=>{document.getElementById("essai")?.remove();document.body.insertAdjacentHTML("beforeend",'<div id="essai">'+stZone(a[0],a[1])+'</div>')}""", [vue, o])
        await s.pg.wait_for_timeout(350)
        return await s.pg.evaluate("""()=>{const z=document.querySelector("#essai [data-shw]");return{cache:z.hidden,texte:z.textContent,ids:[...z.querySelectorAll("[data-rpe]")].map(b=>b.dataset.rpe[0]),fonds:[...z.querySelectorAll(".st-img")].filter(b=>b.style.backgroundImage).length,iframes:z.querySelectorAll("iframe").length}}""")

    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/a-revoir", 2500)
        r = await zone(s, "profil", {"n": "Anthony Edwards", "p": "dunker"})
        vu(r["ids"][:1] == ["d"] and "b" not in r["ids"] and "profil Dunker" in r["texte"] and not r["iframes"], f"Edwards, profil Dunker : {r}")
        r = await zone(s, "profil", {"n": "Joueur Rookie", "p": "souscote"})
        vu(r["ids"] == ["r"], f"rookie sous les radars : {r}")
        r = await zone(s, "joueur", {"n": "Sans Video"})
        vu(r["cache"] and not r["texte"], f"joueur sans vidéo : {r}")
        r = await zone(s, "liste", {"n": ["Anthony Edwards"], "max": 3})
        vu("i" in r["ids"] and "Anthony Edwards en interview" in r["texte"] and "Prime Video Sport France" in r["texte"] and "TITREYT" not in r["texte"], f"interview Prime liée à une actu : {r}")
        r = await zone(s, "liste", {"k": a["k"], "max": 1})
        vu(r["ids"] == ["m"] and "résumé" in r["texte"].lower(), f"match avec résumé : {r}")
        for m, attendu in ((2, []), (5, ["t"]), (15, [])):  # en 15 et 25 min, le Top 10 a sa place dans l’écran Showtime
            r = await zone(s, "opt", {"m": m, "n": [], "top": 1})
            vu(r["ids"] == attendu, f"My Catch Up {m} min, premier écran : {r}")
        # sous une info : seuls les joueurs nommés dans le titre
        for titre, attendu in (("Anthony Edwards forfait ce soir", ["Anthony Edwards"]), ("Edwards forfait ce soir", ["Anthony Edwards"]), ("L’absence d’Edwards inquiète", ["Anthony Edwards"]),
                               ("Les Wolves changent de cinq majeur", []), ("James Harden prolonge", ["James Harden"]), ("LeBron s’arrête", ["LeBron James"])):
            r = await s.pg.evaluate("t=>stNommes({titre:t,joueurs:['Anthony Edwards','LeBron James','James Harden']})", titre)
            vu(r == attendu, f"joueurs nommés dans « {titre} » : {r}")
        r = await zone(s, "opt", {"m": 15, "n": ["Anthony Edwards"]})
        vu(r["ids"] == ["d"] and "hors durée" in r["texte"], f"My Catch Up, performance : {r}")
        await s.pg.evaluate("go('videos')")
        await s.pg.wait_for_timeout(800)
        await s.pg.locator('[data-sto="st"]').click()
        await s.pg.wait_for_timeout(600)
        t = await s.pg.inner_text("#vVideos")
        ids = await s.pg.locator("#stPage [data-rpe]").evaluate_all("L=>L.map(b=>b.dataset.rpe[0])")
        vu("Les meilleures actions".upper() in t.upper() and len(ids) == len(set(ids)) and "b" not in ids and "o" not in ids, f"À revoir, onglet Showtime : {ids}")
        vu(await s.pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), "Showtime : débordement horizontal")
        # lecture à la demande puis vidéo soudain refusée
        r = await s.pg.evaluate("""()=>{document.querySelector('#stPage [data-rpe="ttttttttttt"]').click();const f=document.querySelector("#stPage iframe");
            const ouvert=!!f&&f.src.includes("ttttttttttt");if(!ouvert)return{ouvert,texte:"DBG "+(document.querySelector("#stPage [data-rpe]").outerHTML)+" "+location.hash};if(f)vFail("ttttttttttt",150,f);return{ouvert,texte:document.getElementById("stPage").textContent}}""")
        vu(r["ouvert"], "lecteur non ouvert au toucher")
        vu(await s.pg.evaluate("()=>{const vus=[],f=window.cuPing;window.cuPing=n=>vus.push(n);const b=document.querySelector('#stPage .st-img');if(b)b.click();window.cuPing=f;return vus}") == ["showtime-lecture"], "lecture non comptée")
        vu("code 150" in r["texte"], f"refus non expliqué : {r['texte'][:200]}")
        r = await zone(s, "opt", {"m": 5, "n": [], "top": 1})
        vu(r["ids"] == [], f"vidéo refusée encore proposée : {r}")
        vu(not s.erreurs, f"erreurs : {s.erreurs[:3]}")
    # beIN : un lien, jamais de lecteur, y compris pour les vidéos livrées avec les articles
    bein = {"youtubeId": "kkkkkkkkkkk", "titre": "Résumé : " + a["ext"] + " @ " + a["dom"], "chaine": "NBA Extra - beIN SPORTS France", "publie": J(0) + "T06:00:00Z", "date": NUIT, "equipes": [a["ext"], a["dom"]], "match": a["ext"] + " @ " + a["dom"]}
    G = dict(fichiers(donnees(videos=[bein]), st), **catalogue_fictif())
    G["videos/archive.json"] = {"maj": J(0), "videos": [dict(bein, match=a["k"], lecture=True)]}
    G["videos/recentes.json"] = {"videos": []}
    async with Site(nav, G, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/a-revoir", 2500)
        await s.pg.evaluate("go('videos')")
        await s.pg.wait_for_timeout(1200)
        lecteurs = await s.pg.locator('[data-rpv],[data-vp],[data-rpe="kkkkkkkkkkk"]').count()
        liens = await s.pg.locator('#rpl a.bt[href$="kkkkkkkkkkk"]').count()
        vu(lecteurs == 0 and liens == 1, f"beIN, À revoir : {lecteurs} lecteur(s), {liens} lien")
        await s.pg.evaluate("k=>openFm(k)", a["k"])
        await s.pg.wait_for_timeout(900)
        vu(await s.pg.locator("#fmd [data-rpe],#fmd [data-vp],#fmd [data-v]").count() == 0 and await s.pg.locator('#fmd a[href$="kkkkkkkkkkk"]').count() >= 1, "beIN, feuille de match : lien seul attendu")
    async with Site(nav, F, stockage={"nba:nospoil": "1"}) as s:
        await s.va("#/a-revoir", 2500)
        r = await zone(s, "liste", {"n": ["Anthony Edwards"], "max": 3})
        vu(r["ids"] and not r["fonds"] and "Edwards" not in r["texte"] and "miniature masquée" in r["texte"], f"Safe Zone : {r}")
    # À revoir : interview et performance individuelle ne passent jamais pour le résumé du match
    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/a-revoir", 2500)
        r = await s.pg.evaluate("""([d,x])=>{const base={publie:d+"T23:30:00Z",equipes:[x.ext,x.dom],lecture:true},deux=x.ext+" vs "+x.dom;
            const faux=[{...base,youtubeId:"a",chaine:"Phoenix Suns",titre:"Star Highlights "+deux},{...base,youtubeId:"b",chaine:"NBA",titre:deux+" Postgame Press Conference",cat:"interview"},
              {...base,youtubeId:"c",chaine:"NBA",titre:"Star (32 PTS) "+deux,cat:"perf"}];
            const vrai={...base,youtubeId:"v",chaine:"Prime Video Sport France",titre:"Résumé : "+deux},lien={...base,youtubeId:"l",chaine:"NBA Extra - beIN SPORTS France",titre:"Résumé : "+deux,lecture:"lien"};
            return[recapOf(d,x,faux),(recapOf(d,x,[lien,...faux,vrai])||{}).youtubeId,(recapOf(d,x,[lien,...faux])||{}).youtubeId]}""", [NUIT, {"ext": a["ext"], "dom": a["dom"]}])
        vu(r == [None, "v", "l"], f"faux résumés écartés, vrai résumé intégrable d'abord : {r}")
    # périodes, compilations, sections, « voir plus »
    K = dict(F)
    K["videos/archive.json"] = {"maj": J(0), "videos": [base(i, "perf", [f"Joueur {i}"]) for i in "abcdefg"] + [base("z", "top10", compil=True), base("y", "top10"), base("x", "top10")]}
    async with Site(nav, K, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/a-revoir", 2500)
        await s.pg.evaluate("go('videos')")
        await s.pg.locator('[data-sto="st"]').click()
        await s.pg.wait_for_timeout(600)
        lire = "()=>[...document.querySelectorAll('#stPage [data-rpe]')].map(b=>b.dataset.rpe[0]).join('')"
        nuit = await s.pg.evaluate(lire)
        vu("z" not in nuit and sum(c in "xy" for c in nuit) == 1 and sum(c in "abcdefg" for c in nuit) == 4, f"dernière nuit : un Top 10, pas de compilation : {nuit}")
        await s.pg.locator('#stPage [data-stm="perf"]').click()
        await s.pg.wait_for_timeout(400)
        vu(sum(c in "abcdefg" for c in await s.pg.evaluate(lire)) == 7, "voir plus : toutes les performances attendues")
        await s.pg.locator('#stPage [data-stp="archives"]').click()
        await s.pg.wait_for_timeout(400)
        vu(await s.pg.evaluate(lire) == "z", f"archives : {await s.pg.evaluate(lire)}")
    # Safe Zone : visuel neutre et catégorie, sans miniature YouTube ; l'adversaire n'est pas le sujet d'une fiche équipe
    A = [base("p", "perf", ["Anthony Edwards"], "Phoenix Suns", franchise="Phoenix Suns", equipe="Phoenix Suns", adversaire="Golden State Warriors", equipes=["Golden State Warriors"])]
    K["videos/archive.json"] = {"maj": J(0), "videos": A}
    for nospoil in ("0", "1"):
        async with Site(nav, K, stockage={"nba:nospoil": nospoil}) as s:
            await s.va("#/a-revoir", 2500)
            r = await zone(s, "liste", {"e": ["Golden State Warriors"], "max": 3})
            vu(r["cache"], f"équipe adverse : rien attendu : {r}")
            r = await zone(s, "liste", {"e": ["Phoenix Suns"], "max": 3})
            vu(r["ids"] == ["p"], f"équipe sujet : {r}")
            if nospoil == "1":
                neutre = await s.pg.locator("#essai .st-neutre u").all_inner_texts()
                vu(not r["fonds"] and [t.lower() for t in neutre] in (["performance"], ["nba"]) and "Edwards" not in r["texte"], f"visuel neutre : {neutre} {r}")
    # My Catch Up : jamais plus de vidéos que le plafond, tous emplacements confondus, ni deux fois la même
    Q = dict(fichiers(donnees(), st), **catalogue_fictif())
    for m, n in ((2, 0), (5, 1), (15, 3), (25, 5)):
        Q["videos/archive.json"] = {"maj": J(0), "videos": [base(i, c, chaine="NBA") for i, c in zip("cdefghjk", ("top10", "dunks", "actions", "interview", "debat", "perf", "tirs", "passes"))]}
        Q["videos/recentes.json"] = {"videos": []}
        async with Site(nav, Q, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=m)}) as s:
            await lance(s)
            await clic(s, "start")
            tous = {}
            for k in range(70):
                await s.pg.wait_for_timeout(120)
                for i in await s.pg.locator("#cu .st-c [data-rpe]").evaluate_all("L=>L.map(b=>b.dataset.rpe[0])"):
                    tous.setdefault(i, set()).add(k)
                if await s.pg.locator('#cu [data-cu="showfin"]').count():
                    await clic(s, "showfin")
                elif not await clic(s, "next"):
                    break
            vu(len(tous) <= n and all(max(v) - min(v) == len(v) - 1 for v in tous.values()), f"{m} min : plafond {n}, vu {sorted(tous)}")
            vu(m < 15 or "c" in tous, f"{m} min : Top 10 absent, vu {sorted(tous)}")
    # le Top 10 reste obligatoire en 15 et 25 min : déjà regardé, tout passé d'un coup, Safe Zone, ou très demandé par d'autres vidéos
    top = base("t", "top10", chaine="NBA")
    pleins = [base(i, "perf", [n], chaine="NBA") for i, n in zip("ABCDEFGH", ["Nikola Jokic", "LeBron James", "Jamal Murray", "Jayson Tatum", "Anthony Edwards", "Victor Wembanyama", "Stephen Curry", "Devin Booker"])]
    Q["videos/archive.json"] = {"maj": J(0), "videos": pleins + [top, base("z", "top10", compil=True)]}
    for m in (15, 25):
        for cas, sz in (("normal", "0"), ("déjà regardé", "0"), ("tout passé", "0"), ("Safe Zone", "1")):
            async with Site(nav, Q, stockage={"nba:nospoil": sz, "nba:catchup": etat(min=m)}) as s:
                if cas == "déjà regardé":
                    await s.va("", 1500)
                    await s.pg.evaluate("i=>PG.note('v:'+i,'f',3)", top["youtubeId"])
                await lance(s)
                await clic(s, "start")
                n, tous = 0, []
                for k in range(70):
                    await s.pg.wait_for_timeout(100)
                    tous += await s.pg.locator("#cu .st-c [data-rpe]").evaluate_all("L=>L.map(b=>b.dataset.rpe[0])")
                    if await s.pg.locator('#cu [data-cu="showfin"]').count():
                        n += 1
                        await clic(s, "showfin")
                    elif not await clic(s, "skip" if cas == "tout passé" else "next"):
                        break
                vu(tous.count("t") == 1 and "z" not in tous and n == 1, f"Top 10, {m} min, {cas} : {tous}, écrans {n}")
                vu(not s.erreurs, f"Top 10, {m} min, {cas}, erreurs : {s.erreurs[:2]}")
    # My Catch Up : un écran à part, une seule fois, vers le milieu ; 1, 3 ou 5 vidéos ; rien en 2 minutes
    H = dict(fichiers(donnees(), st), **catalogue_fictif())
    H["videos/archive.json"] = {"maj": J(0), "videos": [base(i, c, chaine="Prime Video Sport France" if i in "fg" else "NBA") for i, c in zip("cdefgh", ("top10", "dunks", "actions", "interview", "debat", "perf"))]}
    H["videos/recentes.json"] = {"videos": []}
    for m, n in ((2, 0), (5, 1), (15, 3), (25, 5)):
        async with Site(nav, H, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=m)}) as s:
            await lance(s)
            await clic(s, "start")
            vus, cartes, position = 0, 0, ""
            for _ in range(60):
                if await s.pg.locator('#cu [data-cu="showfin"]').count():
                    vus += 1
                    cartes = await s.pg.locator("#cu .st-c").count()
                    await clic(s, "showfin")
                    vu(await s.pg.locator('#cu [data-cu="next"]').count() == 1, f"{m} min : le programme ne reprend pas")
                if not await clic(s, "next"):
                    break
            vu((vus, cartes) == ((1, n) if n else (0, 0)), f"écran Showtime, {m} min : vu {vus} fois, {cartes} vidéo(s)")
            vu(not s.erreurs, f"{m} min : {s.erreurs[:2]}")
    return E


async def passerelles(nav):
    """Avant-match, rebonds entre rubriques, non lus, dates et accords."""
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = saison_fictive()
    F = dict(fichiers(donnees(), st), **catalogue_fictif())
    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("", 2500)
        # dates et accords
        r = await s.pg.evaluate("[longDate('2027-01-01'),nightLabel('2026-12-31'),nightLabel('2027-01-01'),longDate('2027-01-21'),dayLabel('2025-02-01')]")
        vu(r[0] == "1er janvier" and r[1] == "Nuit du 31 décembre au 1er janvier" and r[2] == "Nuit du 1er au 2 janvier" and r[3] == "21 janvier" and "1er février" in r[4], f"dates : {r}")
        t = await s.pg.locator(".sb").evaluate_all("L=>L.map(b=>b.getAttribute('aria-label'))")
        vu(not [x for x in t if " 1 écrans" in x], f"accord des stories : {t}")
        # une donnée absente n'est pas un zéro
        vu(await s.pg.evaluate("anMoy([{v:10},{v:null},{v:20}],'v')") == 15, "moyenne : une valeur absente compte pour zéro")
        # une vidéo affichée sans être lancée n'est pas « commencée »
        r = await s.pg.evaluate("""async()=>{const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/zzzzzzzzzzz';document.querySelector('#home').prepend(f);await new Promise(r=>setTimeout(r,2300));const e=PG.etat('v:zzzzzzzzzzz',null);f.remove();return e}""")
        vu(r == "neuf", f"vidéo seulement affichée : {r}")
        # avant-match
        k = await s.pg.evaluate("()=>{const d=Object.keys(CAL.jours).sort().find(d=>CAL.jours[d].some(x=>etatMatch(x)=='avenir'));return d+'|'+CAL.jours[d].find(x=>etatMatch(x)=='avenir').dom}")
        await s.pg.evaluate("k=>openFm(k)", k)
        await s.pg.wait_for_timeout(1500)
        t = (await s.pg.inner_text("#fmC")).lower()
        vu("heure de paris" in t and "la forme" in t and "undefined" not in t and "nan" not in t.split(), f"avant-match : {t[:300]}")
        vu("#/match/" in s.pg.url, f"avant-match sans adresse : {s.pg.url}")
        await s.pg.evaluate("$('fmX').click()")
        # Découvrir a son adresse, qui se rouvre
        await s.pg.evaluate("go('daily')")
        vu(s.pg.url.endswith("#/decouvrir") and "Découvrir" in await s.pg.title(), f"Découvrir : {s.pg.url}")
        # non lus
        await s.pg.evaluate("go('list')")
        n = await s.pg.evaluate("()=>{const o=items.find(o=>!isGrand(o)&&!EV.get(o.id)&&document.querySelector('#list [data-o=\"'+o.id+'\"]'));PG.note('a:'+o.id,'f',3);return o.id}")
        await s.pg.locator("[data-nlu]").click()
        vu(await s.pg.locator(f'#list [data-o="{n}"]').count() == 0 and await s.pg.locator("#list [data-o]").count() > 0, "« Non lus » montre un article lu, ou plus rien")
        await s.pg.locator("[data-nlu]").click()
        vu(await s.pg.locator(f'#list [data-o="{n}"]').count() == 1, "la liste entière ne revient pas")
        # nouvel utilisateur : Mon NBA utile sans favori
        await s.pg.evaluate("go('mon')")
        vu(await s.pg.locator("#vMon [data-mpick]").count() > 0 and await s.pg.locator("#vMon [data-o]").count() > 0, "Mon NBA vide pour un nouvel utilisateur")
        await s.pg.locator("#vMon [data-mpick]").first.click()
        vu(await s.pg.evaluate("MON.players.length") == 1, "suggestion non suivie")
        vu(not s.erreurs, f"erreurs : {s.erreurs[:3]}")
    # Safe Zone, aux deux niveaux : rien de neuf ne donne un résultat, ni le scénario en immersion totale
    for szl, motif in (("1", RESULTAT), ("2", SCENARIO)):
        async with Site(nav, F, stockage={"nba:nospoil": "1", "nba:szl": szl}) as s:
            await s.va("", 2500)

            async def propre(sel, nom):
                t = await s.pg.inner_text(sel)
                m = motif.search(t)
                vu(not m, f"Safe Zone {szl}, {nom} : « {t[max(0, m.start() - 60):m.end() + 60] if m else ''} »")
                return t
            await s.pg.evaluate("k=>openFm(k)", k)
            await s.pg.wait_for_timeout(1200)
            t = await propre("#fmC", "avant-match")
            vu("à surveiller" not in t.lower(), f"Safe Zone {szl} : statistiques visibles avant le match")
            n = await s.pg.locator("#fmC [data-sz^='team|']").count()
            if n:
                await s.pg.locator("#fmC [data-sz^='team|']").first.click()
                await s.pg.wait_for_timeout(300)
                vu(await s.pg.locator("#fmC [data-sz^='team|']").count() == n - 1 and "–" in await s.pg.title(), f"Safe Zone {szl} : forme récente non révélée sur demande")
            await s.pg.evaluate("$('fmX').click();go('list')")
            await propre("#list", "fil compact")
            await s.pg.evaluate("go('mon')")
            await propre("#vMon", "Mon NBA sans favori")
            for d in await s.pg.evaluate("items.filter(o=>o.fiche).map(o=>o.id)"):
                await s.pg.evaluate("i=>openRd(i)", d)
                await propre("#rdC", f"article {d}")
                await s.pg.evaluate("hideRd()")
            await s.pg.evaluate("go('radar')")
            await propre("#vRadar", "radar en cercle")
            await s.pg.click('[data-rr-vue="liste"]')
            for d in await s.pg.locator("[data-rr-open]").evaluate_all("L=>[...new Set(L.map(b=>b.dataset.rrOpen))]"):
                await s.pg.evaluate("i=>radarDossier(i)", d)
                await s.pg.evaluate("document.querySelectorAll('#rrC details').forEach(d=>d.open=true)")
                await propre("#rrC", f"dossier {d}")
            vu(not s.erreurs, f"Safe Zone {szl}, erreurs : {s.erreurs[:3]}")
    return E


async def emission(nav):
    """My Catch Up : ni score ni atout répété, transitions justes, vidéo externe hors durée, reprise à l'identique."""
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = saison_fictive()
    F = dict(fichiers(donnees(), st), **catalogue_fictif())
    lire = "()=>document.querySelector('#cu').innerText"
    for m in (2, 5, 15, 25):
        async with Site(nav, F, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=m)}) as s:
            await lance(s)
            await clic(s, "start")
            n = await s.pg.locator("#cu .cu-lien").count()
            vu(n == (0 if m == 2 else 1), f"{m} min : {n} phrase d'ouverture")
            T, liens = [], []
            for _ in range(70):
                T.append(await s.pg.evaluate(lire))
                liens += await s.pg.locator("#cu .cu-lien").all_inner_texts()
                d = await s.pg.locator("#cu .cu-duel > span.sc").count()
                vu(d == 0 or await s.pg.locator("#cu .cu-card .cu-team").count() == 0, f"{m} min : score affiché deux fois")
                A = [x for x in T[-1].split("\n") if x.startswith("Son atout face")]
                vu(len(A) == len(set(A)), f"{m} min : même atout pour deux candidats : {A}")
                if await s.pg.locator('#cu [data-cu="showfin"]').count():
                    await clic(s, "showfin")
                elif not await clic(s, "next"):
                    break
                await s.pg.wait_for_timeout(60)
            vu(len(liens) == len(set(liens)), f"{m} min : transition répétée {liens}")
            vu(not any("undefined" in x or "NaN" in x for x in T), f"{m} min : texte cassé")
            vu(not s.erreurs, f"{m} min, erreurs : {s.erreurs[:3]}")
    # transitions sans résultat, aux deux niveaux de Safe Zone
    for szl, motif in (("1", RESULTAT), ("2", SCENARIO)):
        async with Site(nav, F, stockage={"nba:nospoil": "1", "nba:szl": szl, "nba:catchup": etat(min=25)}) as s:
            await lance(s)
            await clic(s, "start")
            for _ in range(70):
                for t in await s.pg.locator("#cu .cu-lien").all_inner_texts():
                    vu(not motif.search(t) and "bien mieux" not in t, f"Safe Zone {szl}, transition : {t}")
                if await s.pg.locator('#cu [data-cu="showfin"]').count():
                    await clic(s, "showfin")
                elif not await clic(s, "next"):
                    break
            vu(not s.erreurs, f"Safe Zone {szl}, erreurs : {s.erreurs[:3]}")
    # reprise : le même programme, avec les mêmes performances et les mêmes durées
    async with Site(nav, F, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=25)}) as s:
        await lance(s)
        await clic(s, "start")
        clair = "()=>{const r=JSON.parse(localStorage.getItem('nba:catchup')).run;return JSON.stringify([r.ids,r.secs,(r.compo||{}).perfs||0])}"
        a = await s.pg.evaluate(clair)
        k = await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:catchup')).run.ids.indexOf('perfs')")
        noms = "()=>[...document.querySelectorAll('#cu .cu-perf b')].map(b=>b.textContent).join('|')"
        if k >= 0:
            await clic(s, "plan")
            await s.pg.click(f'#cu [data-cu="jump"][data-k="{k}"]')
            avant = await s.pg.evaluate(noms)
            faux = await s.pg.evaluate("""()=>[...document.querySelectorAll('#cu .cu-perf')].map(d=>{const n=(d.querySelector('[data-cu="fiche"]')||{dataset:{}}).dataset.v,
                e=(d.querySelector('.ecu')||{getAttribute(){return''}}).getAttribute('aria-label')||'',f=Object.values(FEU).flatMap(m=>m.equipes||[]).filter(q=>(q.joueurs||[]).some(j=>canon(j.joueur)==n)).map(q=>shortT(q.equipe));
                return n&&f.length&&!f.some(t=>e.includes(t))?n+' : '+e:''}).filter(Boolean)""")
            vu(not faux, f"écusson d'une autre équipe : {faux}")
            await s.pg.reload()
            await s.pg.wait_for_timeout(2500)
            await s.pg.locator(".mcu-go, .stw button:has-text('Reprendre')").last.click()
            await s.pg.wait_for_timeout(1500)
            vu(await s.pg.evaluate(clair) == a, "reprise : programme ou durées changés")
            vu(await s.pg.evaluate(noms) == avant and avant, f"reprise : performances changées : {avant[:120]}")
        else:
            vu(False, "pas d'écran de performances à reprendre")
    # une vidéo qui s'ouvre sur YouTube est proposée, sans compter dans la durée ni remplacer la fiche du match
    L = dict(F)
    async with Site(nav, L, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=25)}) as s:
        await lance(s)
        r = await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:catchup')).run.ids.filter(i=>i.startsWith('v-'))")
        base = json.loads(json.dumps(L["videos/archive.json"]))
    for v in base["videos"]:
        v["lecture"] = "lien"
    L = dict(fichiers(donnees(videos=[]), st), **catalogue_fictif())
    L["videos/archive.json"], L["videos/recentes.json"] = base, {"videos": []}
    async with Site(nav, L, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=25)}) as s:
        await lance(s)
        x = await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:catchup')).run.ids.filter(i=>i.startsWith('v-'))")
        vu(not x, f"vidéo externe comptée dans la durée : {x} (avant : {r})")
        vu(not s.erreurs, f"vidéo externe, erreurs : {s.erreurs[:3]}")
    return E


async def finalisation(nav):
    """Finalisation du 31 décembre 2026 : hiérarchie des infos, passage de 30 à 25, Radar, événements, dates des vidéos, Français."""
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = saison_fictive()
    H = J(0)

    def art(i, titre, cats, joueurs, jour=H, **k):
        return dict({"id": i, "titre": titre, "resume": titre + ".", "format": "breve", "categories": cats, "equipes": [], "joueurs": joueurs, "source": "ESPN", "langue": "en",
                     "url": "https://www.espn.com/" + i, "date": jour, "ajouteLe": jour + "T08:00:00", "fiche": {"quoi": titre + ".", "contexte": "", "analyse": "", "suite": "", "sources": []}}, **k)

    rum = lambda deg, vers, typ="transfert", resume="", j="Grande Star": {"dossier": "star-" + vers.split()[-1].lower(), "degre": deg, "type": typ, "joueurs": [j], "equipes": [T[8], vers], "insider": "Shams Charania", "media": "ESPN", "resume": resume}
    A = [art("accord", "Grande Star aux " + T[9] + " : l'accord serait trouvé", ["mercato"], ["Grande Star"], rumeur=rum("attendu", T[9], resume="Un accord serait trouvé pour Grande Star.")),
         art("vieille", "Grande Star plairait aux " + T[10], ["mercato"], ["Grande Star"], J(4), rumeur=rum("pourrait", T[10])),
         art("reaction", "Grande Star : son agent y pensait dès l'an dernier", ["mercato"], ["Grande Star"]),
         art("bobo", "Petit Joueur absent deux à quatre semaines (entorse du genou)", ["blessures"], ["Petit Joueur"])]
    A += [art(f"star{n}", f"Grande Star, épisode {n}", ["coulisses"], ["Grande Star"], J(12 + n)) for n in range(12)]
    F = dict(fichiers(donnees(A, videos=[]), st), **catalogue_fictif())
    F["daily/francais.json"] = {"joueurs": [f"Français {n}" for n in range(9)]}
    async with Site(nav, F, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=30)}) as s:
        await s.va("", 2500)
        # réglage de l'ancien format « 30 » repris sous 25
        vu(await s.pg.locator('.mcu [data-min="25"].on').count() == 1 and await s.pg.locator('[data-min="30"]').count() == 0, "ancien réglage 30 minutes non repris en 25")
        r = await s.pg.evaluate("()=>Object.fromEntries(items.map(o=>[o.id,RECO.importance(o)]))")
        vu(r["accord"] >= 50 and r["accord"] > 2 * r["bobo"] and r["bobo"] < 30 and r["reaction"] == 0, f"hiérarchie : {r}")
        r = await s.pg.evaluate("()=>[2,5,15,25].map(m=>cuConducteur(m,'nuit').length)")
        vu(r == sorted(r), f"formats non croissants : {r}")
        # Radar : un accord rapporté n'est ni une rumeur ordinaire ni une annonce ; les autres destinations sont dépassées, jamais effacées
        await s.pg.evaluate("go('radar')")
        await s.pg.click('[data-rr-vue="liste"]')
        await s.pg.wait_for_timeout(400)
        t = await s.pg.inner_text("#rrCards")
        vu("Accord rapporté" in t and "Confirmé" not in t, f"Radar, accord : {t[:300]}")
        await s.pg.evaluate("radarDossier('grande-star')")
        await s.pg.evaluate("document.querySelectorAll('#rrC details').forEach(d=>d.open=true)")
        t = (await s.pg.inner_text("#rrC")).lower()
        vu("pas encore officiel" in t and "piste dépassée" in t and "chronologie" in t, f"dossier : {t[:400]}")
        await s.pg.evaluate("document.querySelector('#rrX').click()")
        vu(await s.pg.evaluate("[radarDepasse('vieille'),radarDepasse('accord')].join()") == "accord,", "article dépassé mal désigné")
        # Le fil : l'événement regroupé, l'info principale d'abord ; l'ancien article prévient
        await s.pg.evaluate("go('list')")
        await s.pg.wait_for_timeout(500)
        r = await s.pg.locator("#list .mf-ev [data-o]").evaluate_all("L=>L.map(b=>b.dataset.o)")
        vu(r[:2] == ["accord", "reaction"], f"événement : {r}")
        vu(await s.pg.locator('#list [data-o="vieille"]').count() == 1, "article dépassé retiré du fil")
        await s.pg.evaluate("openRd('vieille')")
        vu("Info dépassée" in await s.pg.inner_text("#rdC"), "article dépassé sans avertissement")
        # un seul statut par article, le même partout ; un article dépassé n'ouvre aucun programme
        r = await s.pg.evaluate("()=>['accord','vieille','reaction'].map(i=>statutDe(items.find(o=>o.id==i)))")
        vu(r == ["accord", "depassee", ""], f"statuts : {r}")
        r = await s.pg.evaluate("()=>[5,15,25].flatMap(m=>cuConducteur(m,'7')).flatMap(x=>x.articles)")
        vu("vieille" not in r, f"article dépassé au programme : {r}")
        # le même joueur ne suffit pas : une blessure n'entre pas dans l'événement du transfert
        r = await s.pg.evaluate("()=>{const o=Object.assign({},items.find(o=>o.id=='bobo'),{id:'autre',joueurs:['Grande Star'],titre:'Grande Star malade',_t:'Grande Star malade'});items=[...items,o];const e=evenementDe(items.find(o=>o.id=='accord'));return e.L.map(x=>x.id)}")
        vu("autre" not in r and "reaction" in r, f"événement réuni par le seul nom du joueur : {r}")
        await s.pg.evaluate("hideRd()")
        # Français : le référentiel seul fait foi
        vu(await s.pg.evaluate("FRA.length==9&&!FRA.includes('Mouhamed Gueye')"), "référentiel des Français non lu")
        # Top 10 : « de la nuit » seulement si l'événement l'est, jamais d'après la mise en ligne
        r = await s.pg.evaluate("""n=>{const v=(e,x)=>stDeLaNuit(Object.assign({cat:'top10',publie:new Date().toISOString(),evenement:e},x));const av=new Date(Date.parse(n)-864e5).toISOString().slice(0,10);return[v(n),v(av),v(undefined),v(n,{compil:true})]}""", NUIT)
        vu(r == [True, False, False, False], f"Top 10 de la nuit : {r}")
        # deux vidéos du même joueur, du même match, du même type : une seule, la française
        r = await s.pg.evaluate("n=>{const v=(i,l,d)=>({youtubeId:i,cat:'perf',joueurs:['Grande Star'],evenement:n,langue:l,duree:d});const L=[v('a','en',300),v('b','fr',90),Object.assign(v('c','en',60),{cat:'interview'})];return L.filter(stUnique).map(x=>x.youtubeId).join('')}", NUIT)
        vu(r == "bc", f"doublons vidéo : {r}")
        # Safe Zone : l'affiche et la date, ni joueur ni performance
        r = await s.pg.evaluate("""n=>{const b=document.body.classList.contains('nospoil');if(!b)$('nsp').click();const v={cat:'perf',publie:new Date().toISOString(),evenement:n,joueurs:['Grande Star'],equipe:'Utah Jazz',adversaire:'Boston Celtics',titre:'Grande Star 50 PTS'};const t=stTitre(v);if(!b)$('nsp').click();return t}""", NUIT)
        vu("Celtics – Jazz" in r and "Star" not in r and "erformance" not in r, f"titre en Safe Zone : {r}")
        vu(not s.erreurs, f"erreurs : {s.erreurs[:3]}")
    # un fait établi par les chiffres entre au journal sans article, se retrouve à la reprise, et disparaît en Safe Zone
    st2 = saison_fictive()
    x = st2["interet"]["nuits"][NUIT][0]
    f = st2["feuilles"]["matchs"][x["k"]]
    f["equipes"][0]["joueurs"][0].update(pts=52, trb=8, ast=5)
    heros = f["equipes"][0]["joueurs"][0]["joueur"]
    F2 = dict(fichiers(donnees(A[:1] + A[3:], videos=[]), st2), **catalogue_fictif())
    for sz in ("0", "1"):
        async with Site(nav, F2, stockage={"nba:nospoil": sz, "nba:catchup": etat(min=2)}) as s:
            await lance(s)
            r = await s.pg.evaluate("()=>JSON.parse(localStorage.getItem('nba:catchup')).run")
            ids = [i for c in r["compo"].values() if c[0] == "journal" for i in c[1]]
            vu(any(i.startswith("stat-") for i in ids) == (sz == "0"), f"fait statistique, Safe Zone {sz} : {ids}")
            if sz == "0":
                t = await s.pg.inner_text("#cu")
                vu("52 points" in t and heros.split()[-1].lower() in t.lower() and "undefined" not in t, f"fait statistique : {t[:300]}")
                await s.pg.reload()
                await s.pg.wait_for_timeout(2500)
                await s.pg.evaluate("document.querySelector('.mcu-go').click()")
                await s.pg.wait_for_timeout(1500)
                vu("52 points" in await s.pg.inner_text("#cu"), "fait statistique perdu à la reprise")
            vu(not s.erreurs, f"faits, erreurs : {s.erreurs[:3]}")
    # Mon NBA : gardés, votes et jeux au même endroit
    async with Site(nav, F, stockage={"nba:nospoil": "0", "nba:fav": json.dumps(["accord"]), "nba:modules": json.dumps({"votes": {f"{NUIT}_{NUIT}": {"choix": "Grande Star", "algo": "Grande Star"}}})}) as s:
        await s.va("", 2000)
        await s.pg.evaluate("monTab='espace';go('mon')")
        t = (await s.pg.locator("#vMon").evaluate("e=>e.textContent"))
        vu("Mes sauvegardes" in t and await s.pg.locator('#vMon [data-o="accord"]').count() == 1 and "Tes MVP" in t, f"Mon espace : {t[-500:]}")
        vu(not s.erreurs, f"Mon NBA, erreurs : {s.erreurs[:3]}")
    return E


def podcasts_fictifs():
    """Catalogue NBA On Air fictif : sujets, mention, débrief à résultat, épisodes ancien et intemporel."""
    ep = lambda i, titre, genre, h=5, p="a", **k: dict({"id": str(1000 + i), "p": p, "titre": titre, "publie": (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M:%SZ"),
                                                        "duree": 1200, "genre": genre, "themes": [genre], "joueurs": [], "second": [], "equipes": [], "equipes2": []}, **k)
    return {"maj": J(0) + "T08:00+00:00", "podcasts": [{"cle": c, "nom": n, "producteur": n, "apple": a, "image": ""} for c, n, a in (("a", "Podcast Alpha", 111), ("b", "Podcast Beta", 222))],
            "episodes": [ep(1, "Que vaut Joueur Phare ?", "analyse", joueurs=["Joueur Phare"], duree=500), ep(2, "Le tour de la ligue", "debrief", second=["Joueur Phare"], resultat=True),
                         ep(3, "Les Bulls battent les Heat 120-99", "debrief", p="b", equipes=["Chicago Bulls", "Miami Heat"], resultat=True), ep(4, "Vieux débrief sur Joueur Phare", "debrief", h=200, joueurs=["Joueur Phare"]),
                         ep(5, "Origines : Joueur Phare", "histoire", h=5000, p="b", joueurs=["Joueur Phare"], duree=4000), ep(8, "Langage cru", "analyse", h=20, explicite=True, equipes=["Miami Heat"]), ep(6, "Une simple mention", "debat", mentions=["Joueur Phare"]),
                         ep(7, "Faut-il échanger Joueur Phare ?", "mercato", h=60, p="b", joueurs=["Joueur Phare"], duree=2400)]}


async def onair(nav):
    """NBA On Air : onglet, sections, filtres, lecteur au toucher, états déclarés, Safe Zone, associations, pannes."""
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    st = saison_fictive()
    F = dict(fichiers(donnees(), st), **catalogue_fictif())
    F["podcasts/catalogue.json"] = podcasts_fictifs()
    ids = "()=>[...document.querySelectorAll('#oaPage [data-oae]')].map(e=>e.dataset.oae)"
    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/on-air", 2500)
        t = await s.pg.inner_text("#vVideos")
        L = await s.pg.evaluate(ids)
        vu(len(L) == len(set(L)) and len(L) >= 5, f"épisode répété ou manquant : {L}")
        vu("Les derniers épisodes".upper() in t.upper() and "POUR TOI" not in t.upper(), f"sections : {t[:300]}")
        vu(await s.pg.locator("iframe").count() == 0, "lecteur chargé sans toucher")
        vu(s.pg.url.endswith("#/on-air"), f"adresse : {s.pg.url}")
        # les deux autres onglets restent en place
        await s.pg.click('[data-sto="st"]')
        vu(await s.pg.locator("#stPage").is_visible() and not await s.pg.locator("#oaPage").is_visible(), "onglet Showtime perdu")
        await s.pg.click('[data-sto="m"]')
        vu(await s.pg.locator("#rpl").is_visible() and not await s.pg.locator("#oaPage").is_visible(), "onglet Matchs perdu")
        await s.pg.click('[data-sto="oa"]')
        # filtres
        await s.pg.click("[data-oaplus]")
        await s.pg.select_option('[data-oafil="duree"]', "10")
        await s.pg.wait_for_timeout(200)
        vu(await s.pg.evaluate(ids) == ["1001"], "filtre de durée")
        await s.pg.click("[data-oaraz]")
        await s.pg.select_option('[data-oafil="theme"]', "histoire")
        await s.pg.wait_for_timeout(200)
        vu(await s.pg.evaluate(ids) == ["1005"], "filtre de thème")
        await s.pg.click("[data-oaraz]")
        # langage cru : Apple ne le lit pas dans son lecteur intégré, donc jamais présenté comme lisible ici
        c8 = s.pg.locator('#oaPage [data-oae="1008"]').first
        vu(await c8.locator("[data-oaj]").count() == 0 and "hors du site" in await c8.inner_text(), "écoute externe présentée comme intégrée")
        # sauvegarde : gardée après rechargement
        await s.pg.locator('#oaPage [data-oas="1001"]').click()
        await s.va("#/on-air", 2500)
        await s.pg.click('[data-oaq="sauve"]')
        await s.pg.wait_for_timeout(200)
        vu(await s.pg.evaluate(ids) == ["1001"], "sauvegarde perdue")
        # lecture : au toucher, un seul lecteur, conservé d'une rubrique à l'autre ; l'ouvrir ne vaut pas une écoute
        await s.pg.locator('#oaPage [data-oaj="1001"]').click()
        await s.pg.wait_for_timeout(300)
        u = await s.pg.locator("#oaDock iframe").get_attribute("src")
        vu("embed.podcasts.apple.com/fr/podcast/id111?i=1001" in u, f"lecteur : {u}")
        vu(await s.pg.evaluate("oaSuivi('1001')") == "neuf", "lecteur ouvert compté comme écoute")
        await s.pg.evaluate("document.querySelector('#oaDock iframe').dataset.temoin='1'")
        await s.pg.evaluate("go('list')")
        await s.pg.evaluate("go('stats')")
        vu(await s.pg.locator('#oaDock iframe[data-temoin="1"]').count() == 1 and await s.pg.locator("#oaDock").is_visible(), "lecteur perdu en changeant de rubrique")
        b = await s.pg.evaluate("()=>[document.querySelector('.tabs').getBoundingClientRect().bottom,document.querySelector('#oaDock').getBoundingClientRect().top]")
        vu(abs(b[0] - b[1]) < 2, f"le lecteur recouvre la navigation : {b}")
        # réduire puis agrandir : la même instance, ni rechargée ni redimensionnée
        haut = await s.pg.evaluate("document.querySelector('#oaDock').offsetHeight")
        await s.pg.evaluate("window.__f=document.querySelector('#oaDock iframe');__f.addEventListener('load',()=>window.__recharge=1)")
        await s.pg.click("[data-oar]")
        m = await s.pg.evaluate("()=>({h:document.querySelector('#oaDock').offsetHeight,meme:document.querySelector('#oaDock iframe')===__f,ih:__f.offsetHeight,t:document.querySelector('.tabs').getBoundingClientRect().bottom,d:document.querySelector('#oaDock').getBoundingClientRect().top})")
        vu(m["h"] < 80 < haut and m["meme"] and m["ih"] == 175 and abs(m["t"] - m["d"]) < 2, f"lecteur réduit : {m}")
        await s.pg.evaluate("go('mon')")
        await s.pg.click("[data-oar]")
        await s.pg.wait_for_timeout(200)
        vu(await s.pg.evaluate("document.querySelector('#oaDock iframe')===__f&&!window.__recharge&&document.querySelector('#oaDock').offsetHeight>200"), "lecteur rechargé ou non agrandi")
        await s.pg.click("[data-oac]")
        vu(await s.pg.evaluate("oaSuivi('1001')") == "partiel", "« En cours » non enregistré")
        await s.pg.evaluate("()=>{go('videos');stOnglet('oa');OAF.q='tout';oaTout()}")
        await s.pg.wait_for_timeout(300)
        vu("REPRENDRE MON ÉCOUTE" in (await s.pg.inner_text("#oaPage")).upper(), "« Reprendre mon écoute » absent")
        await s.pg.click("[data-oaf]")
        vu(await s.pg.evaluate("oaSuivi('1001')") == "fini", "« Écouté » non enregistré")
        await s.pg.click("[data-oax]")
        vu(await s.pg.locator("iframe").count() == 0 and not await s.pg.locator("#oaDock").is_visible(), "lecteur non fermé")
        # associations : sujet principal seulement, encore valable, pas déjà écouté
        r = await s.pg.evaluate("async()=>{const d=document.createElement('div');d.innerHTML=oaZone('joueur',{n:'Joueur Phare'});document.querySelector('#vStats').append(d);await new Promise(r=>setTimeout(r,200));return [...d.querySelectorAll('[data-oae]')].map(e=>e.dataset.oae).sort()}")
        vu(r == ["1005", "1007"], f"associations du joueur : {r}")
        vu(await s.pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), "débordement horizontal")
        vu(not s.erreurs, f"erreurs : {s.erreurs[:3]}")
    # dossier : l'heure tranche dans une même journée ; une affirmation n'est jamais prise pour une rumeur ; sans preuve, rien n'est dépassé
    async with Site(nav, F, stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/on-air", 2500)
        r = await s.pg.evaluate("""()=>{const j=ilya(1),o={id:"x-off",resume:"",_r:"",equipes:[],titre:"C'est officiel : Joueur Phare change d'équipe",_t:"C'est officiel : Joueur Phare change d'équipe",date:j,ajouteLe:j+"T15:00",categories:["mercato"],joueurs:["Joueur Phare"],rumeur:[{degre:"officiel",joueurs:["Joueur Phare"]}]};items.unshift(o);
            const e=(h,t)=>({id:"1",p:"a",titre:t,publie:new Date(j+"T"+h+":00+01:00").toISOString(),genre:"mercato",themes:["mercato"],joueurs:["Joueur Phare"],second:[],equipes:[]}),f=(h,t)=>{const D=oaDossier(e(h,t));return D&&[D.k,D.depasse].join()};
            return[statutDe(o),f("10:00","Faut-il échanger Joueur Phare ?"),f("18:00","Joueur Phare, et maintenant ?"),f("10:00","Joueur Phare tradé"),oaDossier(Object.assign(e("10:00","Trade ?"),{joueurs:["Un Autre"]}))]}""")
        vu(r == ["officiel", "avant,true", "apres,false", "apres,false", None], f"évolution d'une même journée : {r}")
        # descriptions : rien si le titre dit déjà tout, sinon ce qu'il ne dit pas
        r = await s.pg.evaluate("()=>{const e={publie:'2026-01-01T00:00:00Z',genre:'debat',themes:[],joueurs:['Joueur Phare'],second:[],equipes:[]};return[oaResume({...e,titre:'Que vaut Phare ?'}),oaResume({...e,titre:'Que vaut Phare ?',second:['Autre Nom']})]}")
        vu(r == ["", "Avec aussi Autre Nom."], f"description redondante : {r}")
    # favoris : « Pour toi » apparaît, avec sa raison
    async with Site(nav, F, stockage={"nba:nospoil": "0", "nba:mon": json.dumps({"teams": [], "players": ["Joueur Phare"], "cats": []})}) as s:
        await s.va("#/on-air", 2500)
        vu("Parce que tu suis Joueur Phare" in await s.pg.inner_text("#oaPage"), "raison du favori absente")
    # Safe Zone, deux niveaux : titres neutres, confirmation, puis seulement cet épisode
    for szl in ("1", "2"):
        async with Site(nav, F, stockage={"nba:nospoil": "1", "nba:szl": szl}) as s:
            await s.va("#/on-air", 2500)
            t = await s.pg.inner_text("#oaPage")
            vu("120-99" not in t and "battent" not in t, f"Safe Zone {szl} : résultat visible {t[:300]}")
            await s.pg.locator('#oaPage [data-oaj="1003"]').first.click()
            await s.pg.wait_for_timeout(200)
            vu(await s.pg.locator("iframe").count() == 0 and await s.pg.locator("[data-oaok]").count() == 1, f"Safe Zone {szl} : pas de confirmation")
            await s.pg.click("[data-oaok]")
            await s.pg.wait_for_timeout(200)
            vu(await s.pg.locator("#oaDock iframe").count() == 1 and await s.pg.evaluate("nsOn()"), f"Safe Zone {szl} : coupée ou lecteur absent")
            vu(not s.erreurs, f"Safe Zone {szl} : {s.erreurs[:3]}")
    # My Catch Up : jamais en 2 minutes, au plus une ou deux ensuite, jamais dans la durée
    F2 = dict(F)
    c = podcasts_fictifs()
    for e in c["episodes"]:
        e["joueurs"] = e["joueurs"] and ["LeBron James"]
    F2["podcasts/catalogue.json"] = c
    for m, mx in ((2, 0), (5, 1), (15, 1), (25, 2)):
        async with Site(nav, F2, stockage={"nba:nospoil": "0", "nba:catchup": etat(min=m)}) as s:
            await lance(s)
            affiches = set()
            for _ in range(80):
                await s.pg.wait_for_timeout(120)
                affiches |= set(await s.pg.evaluate("()=>[...document.querySelectorAll('#cu [data-oae]')].map(e=>e.dataset.oae)"))
                if not (await clic(s, "start") or await clic(s, "next") or await clic(s, "showfin")):
                    break
            await s.pg.wait_for_timeout(300)
            vu(len(affiches) <= mx, f"{m} min : podcasts affichés {affiches}")
            n = await s.pg.evaluate("()=>Object.keys((JSON.parse(localStorage.getItem('nba:catchup')).run||{}).oa||{}).length")
            vu(n <= mx, f"{m} min : {n} podcasts proposés")
            vu(m > 2 or await s.pg.locator("#cu [data-oae]").count() == 0, "podcast en 2 minutes")
            vu(not s.erreurs, f"{m} min : {s.erreurs[:3]}")
    # panne : aucun bloc vide ailleurs, un message dans l'onglet
    async with Site(nav, dict(fichiers(donnees(), st), **catalogue_fictif()), stockage={"nba:nospoil": "0"}) as s:
        await s.va("#/on-air", 2500)
        vu("momentanément indisponibles" in await s.pg.inner_text("#oaPage"), "panne non dite")
        await s.pg.evaluate("go('home')")
        await s.pg.wait_for_timeout(400)
        vu(not await s.pg.locator("#oaHome").is_visible(), "bloc vide sur l'accueil")
    return E


async def appli(nav):
    """Installation, hors connexion, nouvelle version."""
    E = []
    def vu(c, m):
        if not c:
            E.append(m)
    visible = "id=>{const e=document.getElementById(id);return !!e&&!e.hidden&&e.offsetParent!==null||!!e&&!e.hidden&&getComputedStyle(e).position=='fixed'}"
    iphone = "Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'})"
    async with Site(nav) as s:
        await s.va("", 1500)
        vu(not await s.pg.evaluate(visible, "pwaI") and not await s.pg.evaluate(visible, "pwaH"), "rien à la première visite sur ordinateur")
        await s.ctx.set_offline(True)
        await s.pg.wait_for_timeout(300)
        t = await s.pg.evaluate("document.getElementById('pwaH').textContent")
        vu(await s.pg.evaluate(visible, "pwaH") and t.startswith("Hors connexion"), "bandeau hors connexion : " + t)
        await s.ctx.set_offline(False)
        await s.pg.wait_for_timeout(300)
        vu(not await s.pg.evaluate(visible, "pwaH"), "bandeau retiré au retour du réseau")
        # Android / ordinateur : invitation native, jamais à la première visite, mais le lien en bas de page est là
        await s.pg.evaluate("""()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{window.demande=1};e.userChoice=Promise.resolve({});dispatchEvent(e)}""")
        vu(not await s.pg.evaluate(visible, "pwaI") and await s.pg.evaluate(visible, "pwaPied"), "première visite : lien seul")
        await s.pg.click("#pwaPied")
        await s.pg.click("#pwaOui")
        vu(await s.pg.evaluate("window.demande===1"), "la demande d'installation du navigateur est lancée")
        vu(not s.erreurs, "erreurs : %s" % s.erreurs)
    async with Site(nav, stockage={"nba:visite": json.dumps({"premier": "2000-01-01", "dernier": "2000-01-01"})}) as s:
        await s.pg.add_init_script(iphone)
        await s.va("", 1500)
        t = await s.pg.evaluate("document.getElementById('pwaI').textContent")
        vu(await s.pg.evaluate(visible, "pwaI") and "Sur l’écran d’accueil" in t and "repart à zéro" in t, "mode d'emploi iPhone : " + t[:80])
        await s.pg.click("#pwaNon")
        await s.va("", 1200)
        vu(not await s.pg.evaluate(visible, "pwaI"), "refus retenu")
        vu(await s.pg.evaluate(visible, "pwaTete"), "le bouton du haut reste après un refus")
        await s.pg.click("#pwaTete")
        vu(await s.pg.evaluate(visible, "pwaI"), "le bouton du haut rouvre le mode d'emploi")
        await s.va("?installer", 2000)
        vu(await s.pg.evaluate(visible, "pwaI"), "le lien à partager ouvre le mode d'emploi")
        await s.va("", 1200)
        # nouvelle version : la page en ligne appelle un autre fichier
        vu(not await s.pg.evaluate(visible, "pwaN"), "pas de faux avis de mise à jour")
        page = (R / "index.html").read_text(encoding="utf-8").replace("js/socle.js?v=", "js/socle.js?v=neuf")
        await s.ctx.route(BASE + "index.html", lambda r: r.fulfill(body=page, content_type="text/html"))
        await s.pg.evaluate("()=>{const n=Date.now;Date.now=()=>n()+4e5;document.dispatchEvent(new Event('visibilitychange'))}")
        await s.pg.wait_for_timeout(800)
        vu(await s.pg.evaluate(visible, "pwaN"), "avis de nouvelle version")
        await s.pg.click("#pwaTard")
        vu(not await s.pg.evaluate(visible, "pwaN"), "avis refermé")
        vu(not s.erreurs, "erreurs : %s" % s.erreurs)
    # alertes : invisibles sans clé ; abonnement sur un geste seulement ; désabonnement
    faux = """(()=>{window.envois=[];window.permissions=0;let s=null;
      window.PushManager=function(){};window.Notification={permission:'default',requestPermission:async()=>{permissions++;return 'granted'}};
      const reg={pushManager:{getSubscription:async()=>s,subscribe:async()=>(s={endpoint:'https://web.push.apple.com/essai',toJSON:()=>({keys:{p256dh:'p',auth:'a'}}),unsubscribe:async()=>{s=null}})}};
      Object.defineProperty(navigator,'serviceWorker',{get:()=>({ready:Promise.resolve(reg),register:async()=>reg})});})()"""
    for cle in (None, "A" * 87):
        async with Site(nav, stockage={"nba:visite": json.dumps({"premier": "2000-01-01", "dernier": "2000-01-01"})}) as s:
            await s.pg.add_init_script(faux)
            async def relais(r):
                if r.request.method == "POST":
                    await r.fulfill(body='{"ok":true}', headers={"access-control-allow-origin": "*"})
                    envoyes.append((r.request.url.rsplit("/", 1)[1], r.request.post_data))
                else:
                    await r.fulfill(body=json.dumps({"cle": cle}), headers={"access-control-allow-origin": "*"})
            envoyes = []
            await s.ctx.route("https://nba-mercato-direct.dragadu95.workers.dev/push/**", relais)
            await s.va("", 1500)
            if not cle:
                vu(not await s.pg.evaluate(visible, "pwaA") and not await s.pg.evaluate(visible, "pwaAl") and not await s.pg.evaluate(visible, "pwaCl"), "relais non réglé : aucune trace des alertes")
                continue
            vu(await s.pg.evaluate(visible, "pwaA") and await s.pg.evaluate("permissions") == 0, "carte proposée sans demander la permission")
            vu(await s.pg.evaluate(visible, "pwaCl"), "cloche en haut de l'écran")
            await s.pg.evaluate("MON.teams=['Miami Heat']")
            await s.pg.click("[data-al=fin]")
            await s.pg.click("#pwaAOui")
            await s.pg.wait_for_timeout(600)
            d = json.loads(envoyes[0][1]) if envoyes else {}
            vu(d.get("choix") == {"nuit": True, "articles": False, "moi": False, "fin": True} and d.get("matchs") == ["Miami Heat"] and d.get("equipes") == [] and not await s.pg.evaluate(visible, "pwaA"), "abonnement : %s" % envoyes)
            vu(await s.pg.evaluate("document.getElementById('pwaAl').textContent") == "Mes alertes", "lien vers les choix")
            await s.pg.click("#pwaAl")
            vu(await s.pg.is_checked("[data-al=fin]"), "choix retrouvés")
            await s.pg.evaluate("document.getElementById('pwaA').hidden=true")
            await s.pg.click("#pwaCl")
            vu(await s.pg.evaluate(visible, "pwaA") and await s.pg.evaluate("document.getElementById('pwaCl').classList.contains('on')"), "la cloche ouvre les choix, orange quand actives")
            await s.pg.click("#pwaANon")
            await s.pg.wait_for_timeout(600)
            x = json.loads(envoyes[-1][1])
            vu(envoyes[-1][0] == "desabonner" and x["keys"] == {"auth": "a"}, "désabonnement envoyé avec le secret du navigateur : %s" % envoyes[-1:])
            vu(await s.pg.evaluate("localStorage.getItem('nba:alertes-retrait')") == "[]", "rien en attente après réussite")
            vu(not s.erreurs, "erreurs : %s" % s.erreurs)
    # désabonnement pendant une panne réseau : gardé, puis rejoué ; abonnement perdu par le navigateur : recréé
    visite = {"nba:visite": json.dumps({"premier": "2000-01-01", "dernier": "2000-01-01"})}
    async with Site(nav, stockage=visite) as s:
        await s.pg.add_init_script(faux.replace("window.envois=[]", "window.envois=[];Notification0=1"))
        panne, recus = [False], []
        async def relais2(r):
            entetes = {"access-control-allow-origin": "*"}
            if r.request.method != "POST":
                await r.fulfill(body=json.dumps({"cle": "A" * 87}), headers=entetes)
            elif panne[0]:
                await r.abort()
            else:
                recus.append(r.request.url.rsplit("/", 1)[1])
                await r.fulfill(body='{"ok":true}', headers=entetes)
        await s.ctx.route("https://nba-mercato-direct.dragadu95.workers.dev/push/**", relais2)
        await s.va("", 1500)
        await s.pg.click("#pwaAOui")
        await s.pg.wait_for_timeout(600)
        # rechargement : le faux navigateur a « perdu » l'abonnement, la permission reste accordée
        await s.pg.add_init_script("window.Notification.permission='granted'")
        await s.va("", 1500)
        vu(recus.count("abonner") >= 2, "abonnement perdu : recréé (%s)" % recus)
        panne[0] = True
        await s.pg.click("#pwaCl")
        await s.pg.click("#pwaANon")
        await s.pg.wait_for_timeout(800)
        vu("web.push.apple.com/essai" in await s.pg.evaluate("localStorage.getItem('nba:alertes-retrait')"), "hors réseau : effacement gardé en attente")
        vu(not await s.pg.evaluate("document.getElementById('pwaCl').classList.contains('on')"), "coupées tout de suite sur l'appareil")
        panne[0] = False
        n = len(recus)
        await s.va("", 1800)
        vu(recus[n:] == ["desabonner"], "rejoué à la visite suivante, sans réinscription : %s" % recus[n:])
        vu(await s.pg.evaluate("localStorage.getItem('nba:alertes-retrait')") == "[]", "file vidée")
        vu(not [e for e in s.erreurs if "Failed to load" not in str(e)], "erreurs : %s" % s.erreurs)
    return E


async def edition_du_matin(nav):
    """My Catch Up s'ouvre en une fois, quand l'édition du matin est complète (ou à 10 h 30 au plus tard)."""
    E = []
    def vu(c, m):
        if not c:
            E.append(m)
    async def bloc(edition, h, m=0, nuit=None):
        F = fichiers()
        F["nuit.json"] = {"edition": edition, "jours": {}, "articles": []}
        if nuit:
            F["nuit.json"]["nuit"] = nuit
        class S(Site):
            async def __aenter__(self):
                await super().__aenter__()
                await self.ctx.clock.set_fixed_time(dt.datetime.combine(AUJ, dt.time(h, m), ZoneInfo("Europe/Paris")))
                return self
        async with S(nav, F) as s:
            await s.va("", 2500)
            texte = await s.pg.inner_text(".mcu")
            bloque = await s.pg.evaluate("!!document.querySelector('.mcu .mcu-go:disabled')&&!document.querySelector('.mcu [data-cu]')")
            vu(not s.erreurs, "erreurs : %s" % s.erreurs)
        return texte, bloque
    t, b = await bloc(J(1), 9)
    vu(b and "vers 9 h" in t, "avant l'édition, rien à lancer : " + t)
    t, b = await bloc(J(0), 9)
    vu(not b and "vers 9 h" not in t, "édition complète, le programme s'ouvre : " + t)
    t, b = await bloc(J(1), 11)
    vu(not b and "vers 9 h" not in t, "passé 10 h 30, plus rien n'est retenu : " + t)
    # règle partagée avec les alertes : rédaction passée mais un résultat manque, on attend encore
    t, b = await bloc(J(0), 9, nuit={"d": J(1), "prete": False})
    vu(b and "vers 9 h" in t, "résultat manquant avant 10 h 30 : " + t)
    t, b = await bloc(J(0), 9, nuit={"d": J(1), "prete": True})
    vu(not b, "nuit complète : ouvert : " + t)
    return E


async def dossiers_suivis(nav):
    """Dossiers Radar suivis un par un, et Safe Zone alignée sur la période de My Catch Up."""
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    U, H = "Utah Jazz", "Miami Heat"

    def r(i, jour, joueur, degre, vers=H, insider="Insider A"):
        x = {"dossier": joueur, "degre": degre, "type": "transfert", "joueurs": [joueur], "equipes": [U, vers], "insider": insider, "media": "Média", "resume": f"{joueur} : {degre} {vers}."}
        return art(i, ["mercato"], f"{joueur} {i}", "Résumé.", [joueur], [U], {}, rumeur=x, date=J(jour), ajouteLe=J(jour) + "T08:00")

    A = [r("a1", 3, "Suivi Un", "pourrait"), r("b1", 3, "Autre Deux", "intéressé")]
    cle = "suivi-un"
    async with Site(nav, fichiers(donnees(A)), stockage={"nba:nospoil": "0"}) as s:
        pg = s.pg
        await s.va("#/radar", 2500)
        vu(not await pg.locator("#rrSuivis").is_visible(), "bloc de suivi visible sans aucun dossier suivi")
        await pg.click(f'#rrRad .rr-dot[data-rr-sel="{cle}"]')
        b = pg.locator("#rrPrev [data-rr-suivre]")
        vu(await b.get_attribute("aria-pressed") == "false", "bouton déjà actif")
        await b.click()
        t = await pg.inner_text("#rrSuivis")
        vu("Suivi Un" in t and "Rien de neuf" in t, f"dossier suivi absent : {t!r}")
        vu(await pg.locator(f'#rrRad .rr-dot[data-rr-sel="{cle}"] .rr-et').count() == 1, "pas de repère sur le cercle")
        garde = await pg.evaluate("localStorage.getItem('nba:dossiers')")
        vu(bool(garde) and cle in json.loads(garde), "suivi non conservé")
        # la fiche porte le même état, et permet de ne plus suivre
        await pg.evaluate(f"radarDossier('{cle}')")
        vu(await pg.locator("#rrC [data-rr-suivre]").get_attribute("aria-pressed") == "true", "fiche : état du suivi")
        await pg.click("#rrC [data-rr-suivre]")
        vu(await pg.evaluate("localStorage.getItem('nba:dossiers')") == "{}", "arrêt du suivi depuis la fiche")
        vu(not s.erreurs, f"suivi : {s.erreurs[:2]}")
    # le dossier évolue entre deux visites, même hors des favoris
    A2 = A + [r("a2", 0, "Suivi Un", "attendu", insider="Insider B")]
    for largeur, hauteur in ((390, 844), (1280, 800)):
        async with Site(nav, fichiers(donnees(A2)), stockage={"nba:nospoil": "0", "nba:dossiers": garde}, largeur=largeur, hauteur=hauteur) as s:
            pg = s.pg
            await s.va("#/radar", 2500)
            t = await pg.inner_text("#rrSuivis")
            vu("Passe de « Simple rumeur » à « Ça se précise »" in t and "1 avec du nouveau" in t, f"{largeur} : évolution : {t!r}")
            await s.va("#/mon-nba", 2000)
            t = await pg.inner_text("#vMon")
            vu("★ Suivi" in t and "Suivi Un" in t, f"{largeur} : dossier suivi absent de Mon NBA")
            await s.va("#/radar", 1500)
            await pg.click(f'#rrSuivis [data-rr-open="{cle}"]')
            await pg.click("#rrX")
            await pg.wait_for_timeout(300)
            t = await pg.inner_text("#rrSuivis")
            vu("Rien de neuf" in t, f"{largeur} : repère non remis à jour après lecture : {t!r}")
            if largeur >= 1000:
                c, p = await pg.locator("#rrRad").bounding_box(), await pg.locator("#rrPrev").bounding_box()
                vu(p["x"] >= c["x"] + c["width"], f"ordinateur : dossier pas à côté du cercle ({c}, {p})")
            else:
                vu(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), "mobile : défilement horizontal")
            vu(not s.erreurs, f"{largeur} : {s.erreurs[:2]}")
    # le dossier a quitté les articles en ligne : dit tel quel, et retirable
    async with Site(nav, fichiers(donnees([A[1]])), stockage={"nba:nospoil": "0", "nba:dossiers": garde}) as s:
        pg = s.pg
        await s.va("#/radar", 2500)
        t = await pg.inner_text("#rrSuivis")
        vu("Plus dans les articles en ligne" in t and "Suivi Un" in t, f"dossier disparu : {t!r}")
        await pg.click("#rrSuivis .rr-st")
        vu(not await pg.locator("#rrSuivis").is_visible(), "dossier disparu impossible à retirer")
        vu(not s.erreurs, f"disparu : {s.erreurs[:2]}")
    # Safe Zone : la période choisie dans My Catch Up protège aussi l'accueil
    for per, vue, attendu in (("nuit", J(4), False), ("3", J(4), True), ("3", J(0), False)):
        async with Site(nav, stockage={"nba:nospoil": "1", "nba:szl": "1", "nba:visite": json.dumps({"premier": J(30), "dernier": J(1)}), "nba:catchup": etat(min=15, per=per, vue=vue, used=True)}) as s:
            await s.va("", 4500)
            z = await s.pg.evaluate("({p:localStorage.getItem('nba:szper')||'',l:typeof szLimite=='function'?szLimite():'',d:SZPER})")
            vu(bool(z["d"]) == attendu and (not attendu or z["d"] < z["l"]), f"période {per}, vu {vue} : {z}")
            vu(not s.erreurs, f"période {per} : {s.erreurs[:2]}")


    # une vidéo refusée laisse sa place à un autre résumé autorisé du même match, s'il en existe un
    async with Site(nav, stockage={"nba:nospoil": "0"}) as s:
        await s.va("", 4000)
        z = await s.pg.evaluate("""()=>{const d='2027-01-01',x={k:d+'|Miami Heat',ext:'Denver Nuggets',dom:'Miami Heat'};
          const v=(id,chaine)=>({youtubeId:id,chaine,lecture:true,titre:'Résumé',match:d+'|'+x.dom,publie:d});
          const A=[v('AAAAAAAAAAA','Prime Video Sport France'),v('BBBBBBBBBBB','NBA')];
          const un=recapOf(d,x,A);VBAD.AAAAAAAAAAA=Date.now();const deux=recapOf(d,x,A);VBAD.BBBBBBBBBBB=Date.now();const trois=recapOf(d,x,A);
          delete VBAD.AAAAAAAAAAA;delete VBAD.BBBBBBBBBBB;return[un&&un.youtubeId,deux&&deux.youtubeId,trois&&trois.youtubeId]}""")
        vu(z == ["AAAAAAAAAAA", "BBBBBBBBBBB", None], f"vidéo de secours : {z}")

    # My Catch Up : pas d'images d'avant les nuits rattrapées, même récentes
    async with Site(nav, stockage={"nba:nospoil": "0"}) as s:
        await s.va("", 4000)
        z = await s.pg.evaluate("""()=>{const n=dkey(J.scores.date),j=k=>new Date(Date.parse(n)+k*864e5).toISOString().slice(0,10);
          const v=(x)=>Object.assign({youtubeId:'AAAAAAAAAAA',publie:j(1)+'T06:00:00+00:00'},x);
          window.cuNuits=()=>[n];
          const une=[v({}),v({publie:j(-2)+'T13:57:00+00:00'}),v({evenement:j(-2)}),v({match:j(-1)+'|Miami Heat'}),v({evenement:n}),v({ancien:true})].map(stDansPeriode);
          window.cuNuits=()=>[j(-2),j(-1),n];
          return[une,[v({publie:j(-1)+'T13:57:00+00:00'}),v({evenement:j(-3)})].map(stDansPeriode)]}""")
        vu(z == [[True, False, False, False, True, False], [True, False]], f"vidéos hors période : {z}")

    return E


async def mesure_anonyme(nav):
    """Retours et fidélité : des compteurs sans identifiant, calculés dans le navigateur."""
    E = []

    def vu(cond, msg):
        if not cond:
            E.append(msg)

    visite = json.dumps({"premier": J(7), "dernier": J(1), "j": [J(9), J(3), J(1)], "u": ["radar", "article"]})
    async with Site(nav, stockage={"nba:nospoil": "0", "nba:visite": visite}) as s:
        await s.va("?de=alerte", 3500)
        st = (await lit(s))["stats"]
        for n in ("site-j7", "revient-apres-radar", "revient-apres-article", "jours-sur-7-3", "alerte-ouverte"):
            vu(st.get(n) == 1, f"{n} non compté : {sorted(st)}")
        vu("de=alerte" not in await s.pg.evaluate("location.href"), "le repère d'alerte reste dans l'adresse")
        await s.va("#/radar", 2000)
        v = await lit(s, "nba:visite")
        vu("radar" in v["u"] and v["dernier"] == J(0) and len(v["j"]) == 3, f"rubriques du jour : {v}")
        vu(not s.erreurs, f"mesure : {s.erreurs[:2]}")
        # aucun contenu ni nom propre dans les noms d'événements
        st = (await lit(s))["stats"]
        vu(all(re.fullmatch(r"[a-z0-9-]+", n) for n in st), f"noms d'événements : {sorted(st)}")
    return E


GROUPES = {"edition": edition_du_matin, "appli": appli, "maturation": maturation, "evolution": radar_evolution, "cercle": radar_cercle, "operations": radar_operations, "pulse": nba_pulse, "centre": centre_match, "onair": onair, "finalisation": finalisation, "emission": emission, "passerelles": passerelles, "showtime": showtime, "videos": videos_, "interactions": interactions, "daily": daily, "reco": reco, "progres": progres, "morning": morning, "modules": modules, "coherence": coherence, "safezone": safezone, "pages": pages, "donnees": donnees_douteuses, "catchup": catchup, "pannes": pannes, "soir": programme, "sansmatch": sans_match, "monnba": mon_nba, "evenements": evenements, "watch": watch, "calculs": calculs, "fiabilite": fiabilite, "liens": liens, "direct": en_direct, "p0": p0, "p1": p1, "emission": emission, "conducteur": conducteur, "suivi": dossiers_suivis, "mesure": mesure_anonyme}


async def main():
    voulus = sys.argv[1:] or list(GROUPES)
    if voulus[0].startswith("--lot="):  # « --lot=2/6 » : la CI répartit les groupes sur plusieurs machines
        i, n = map(int, voulus[0][6:].split("/"))
        voulus = list(GROUPES)[i - 1::n]
    total = 0
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        for g in voulus:
            E = await GROUPES[g](nav)
            total += len(E)
            print(f"== {g} : " + ("ok" if not E else f"{len(E)} échec(s)"))
            for e in E:
                print("  -", e)
        await nav.close()
    sys.exit(1 if total else 0)


if __name__ == "__main__":
    asyncio.run(main())
