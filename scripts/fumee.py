#!/usr/bin/env python3
"""Contrôle du site EN LIGNE et rapport de santé (vert / orange / rouge).

Rouge : le site ne rend pas son service (indisponible, fichier manquant, donnée illisible, erreur de code) : échec.
Orange : exploitable mais dégradé (donnée en retard, relais muet) : signalé, sans échec.
Aucun appel aux sources payantes : le relais n'est interrogé qu'avec une demande qu'il refuse sans appeler la source.
Usage : python3 scripts/fumee.py [adresse] [--navigateur] [--attendre SECONDES] [--commit IDENTIFIANT]
"""
import datetime as dt
import json
import os
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request

RACINE = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://pickandscroll.fr"
RELAIS = "https://nba-mercato-direct.dragadu95.workers.dev/"
# fichier -> (clé qui doit exister, champ de date, âge toléré en heures)
JSONS = {
    "data.json": ("articles", None, None), "data-accueil.json": ("articles", None, None),
    "quarantaine.json": ("articles", None, None), "radar-journal.json": ("rumeurs", None, None),
    "stats/calendrier.json": ("jours", "maj", 30), "stats/classement.json": (None, None, None),
    "stats/blessures.json": ("joueurs", "maj", 30), "videos/recentes.json": (None, "maj", 24),
    "podcasts/catalogue.json": (None, "maj", 36), "photos/joueurs.json": ("joueurs", None, None),
}
ROUTES = ["lecteur.html", "manifest.webmanifest", "sw.js", "robots.txt", "sitemap.xml", "radar/", "stats/", "icon-192.png"]


def lire(url, donnees=False):
    """(statut, corps, adresse finale). Deux reprises sur une panne de réseau ou 5xx."""
    for essai in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "PickAndScroll-controle/1.0", "Cache-Control": "no-cache"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.status, r.read(), r.geturl()
        except urllib.error.HTTPError as e:
            if e.code < 500:
                return e.code, e.read(), url
            statut = e.code
        except Exception:
            statut = 0
        time.sleep(5 * (essai + 1))
    return statut, b"", url


def age_heures(texte, maintenant):
    m = re.match(r"(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d))?", str(texte or ""))
    if not m:
        return None
    t = dt.datetime.fromisoformat(m.group(1) + "T" + (m.group(2) or "12:00"))
    return (maintenant - t).total_seconds() / 3600


def version_relais():
    m = re.search(r'^const VERSION = "([^"]*)";', (RACINE / "relais/worker.js").read_text(encoding="utf-8"), re.M)
    return m.group(1) if m else "?"


def verifier(site, lire=lire, maintenant=None, relais=RELAIS):
    """Renvoie (rouges, oranges, mesures)."""
    from zoneinfo import ZoneInfo
    maintenant = maintenant or dt.datetime.now(ZoneInfo("Europe/Paris")).replace(tzinfo=None)
    site = site.rstrip("/") + "/"
    rouges, oranges, mesures = [], [], {}
    statut, corps, fin = lire(site)
    if statut != 200:
        return [f"accueil indisponible ({statut})"], [], {}
    if not fin.startswith("https://"):
        rouges.append("l'accueil n'est pas servi en HTTPS")
    page = corps.decode("utf-8", "replace")
    for chemin in sorted(set(re.findall(r'(?:href|src)="((?:css|js)/[^"]+)"', page))):
        s, c, _ = lire(site + chemin)
        if s != 200 or not c:
            rouges.append(f"ressource manquante : {chemin.split('?')[0]} ({s})")
    for chemin in ROUTES:
        s, _, _ = lire(site + chemin)
        if s != 200:
            rouges.append(f"adresse indisponible : {chemin} ({s})")
    lus = {}
    for chemin, (cle, champ, limite) in JSONS.items():
        s, c, _ = lire(site + chemin)
        try:
            d = json.loads(c) if s == 200 else None
        except ValueError:
            d = None
        if d is None or (cle and cle not in d):
            rouges.append(f"donnée essentielle illisible : {chemin} ({s})")
            continue
        lus[chemin] = d
        if champ:
            age = age_heures(d.get(champ), maintenant)
            mesures[chemin] = d.get(champ)
            if age is None or age > limite:
                oranges.append(f"{chemin} : dernière génération {d.get(champ) or 'inconnue'} (attendu : moins de {limite} h)")
    A = (lus.get("data.json") or {}).get("articles") or []
    L = (lus.get("data-accueil.json") or {}).get("articles") or []
    if A and L and {a.get("id") for a in A} != {a.get("id") for a in L}:
        oranges.append("data.json et data-accueil.json ne viennent pas de la même génération")
    mesures.update({
        "articles en ligne": len(A),
        "articles en quarantaine": len((lus.get("quarantaine.json") or {}).get("articles") or {}),
        "lignes du journal Radar": len((lus.get("radar-journal.json") or {}).get("rumeurs") or []),
    })
    if relais:
        # aucune de ces deux demandes n'appelle la source : l'ancien relais refuse la seconde, sans appel non plus
        s, c, _ = lire(relais.rstrip("/") + "/match?d=controle")
        if s != 400:
            oranges.append(f"relais des scores en direct : réponse inattendue ({s})")
        s, c, _ = lire(relais.rstrip("/") + "/match?version=1")
        try:
            en_ligne = json.loads(c).get("version") if s == 200 else None
        except (ValueError, AttributeError):
            en_ligne = None
        attendue = version_relais()
        mesures["version du relais (en ligne / dépôt)"] = f"{en_ligne or 'non annoncée'} / {attendue}"
        if en_ligne != attendue:
            oranges.append("relais : la version en ligne n'est pas celle du dépôt (recopier relais/worker.js dans Cloudflare)")
        # alertes : la clé publique d'envoi ne doit jamais changer (elle rendrait muets tous les abonnements)
        s, c, _ = lire(relais.rstrip("/") + "/push/cle")
        try:
            cle = json.loads(c).get("cle") if s == 200 else None
        except (ValueError, AttributeError):
            cle = None
        attendue = (RACINE / "relais/vapid.pub").read_text(encoding="utf-8").strip()
        if cle != attendue:
            oranges.append("alertes : la clé d'envoi a changé" if cle else "alertes : le relais n'annonce pas de clé d'envoi")
        s, c, _ = lire(relais.rstrip("/") + "/push/etat")
        if s == 200:  # absent tant que le relais n'est pas recopié : la version le signale déjà
            try:
                d = json.loads(c)
                envois = d.get("envois") or []
                mesures["alertes : dernier passage du relais"] = d.get("passage") or "aucun"
                mesures["alertes : envois récents (réussis / refusés / abonnements éteints)"] = " / ".join(str(sum(x.get(k, 0) for x in envois)) for k in ("ok", "refus", "retires"))
                age = age_heures(str(d.get("passage") or "")[:13].replace("T", " ") + ":00", dt.datetime.utcnow())
                if 9 <= maintenant.hour < 23 and age is not None and age > 2:
                    oranges.append("alertes : le relais n'est pas passé depuis plus de 2 h (vérifier le Cron)")
            except (ValueError, AttributeError, TypeError):
                oranges.append("alertes : suivi illisible")
    return rouges, oranges, mesures


def navigateur(site):
    """Charge les écrans principaux dans un vrai navigateur, Service Worker actif."""
    from playwright.sync_api import sync_playwright
    erreurs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 390, "height": 844})
        pg.route(re.compile(r"umami|workers\.dev|youtube|ytimg|wikimedia|apple\.com|mzstatic"), lambda r: r.abort())
        pg.on("pageerror", lambda e: erreurs.append(f"erreur de code : {str(e)[:160]}"))
        pg.goto(site, wait_until="load", timeout=60000)
        pg.wait_for_selector("body:not(.boot)", state="attached", timeout=60000)
        # « attached » : l’après-midi, l’onglet « Ce soir » est ouvert et les matchs de la nuit sont masqués
        pg.wait_for_selector("#games .game, #games .nogame:not(.nattend)", timeout=60000, state="attached")
        for ecran in ("list", "videos", "stats", "mon", "home"):
            pg.evaluate("e=>go(e)", ecran)
            pg.wait_for_timeout(800)
        if pg.url.startswith("https") and not pg.evaluate("Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise(f=>setTimeout(f,20000,false))])"):
            erreurs.append("Service Worker inactif")
        pg.reload(wait_until="load")
        pg.wait_for_selector("body:not(.boot)", state="attached", timeout=60000)
        b.close()
    return erreurs


def attendre_version(site, secondes):
    """Après un envoi : attend que la page en ligne soit celle du dépôt."""
    ici = (RACINE / "index.html").read_bytes()
    fin = time.time() + secondes
    while time.time() < fin:
        if lire(site.rstrip("/") + "/index.html?v=%d" % time.time())[1] == ici:
            return True
        time.sleep(20)
    return False


def attendre_publication(site, commit, secondes):
    """Après une mise en ligne : la version servie doit être celle qui vient d'être contrôlée."""
    fin = time.time() + secondes
    while True:
        s, c, _ = lire(site.rstrip("/") + "/version.json?t=%d" % time.time())
        try:
            if s == 200 and json.loads(c).get("commit") == commit:
                return True
        except (ValueError, AttributeError):
            pass
        if time.time() >= fin:
            return False
        time.sleep(15)


def main():
    A = sys.argv[1:]
    site = next((a for a in A if a.startswith("http")), SITE)
    retard = []
    if "--attendre" in A and not attendre_version(site, int(A[A.index("--attendre") + 1])):
        retard = ["la version en ligne n'est pas encore celle du dépôt"]
    absente = []
    if "--commit" in A:
        commit = A[A.index("--commit") + 1]
        if not attendre_publication(site, commit, 300):
            absente = [f"la version publiée ({commit[:8]}) n'est pas celle servie par le site"]
    rouges, oranges, mesures = verifier(site)
    rouges, oranges = absente + rouges, retard + oranges
    if "--navigateur" in A and not rouges:
        try:
            rouges += navigateur(site)
        except Exception as e:
            rouges.append(f"les écrans ne s'affichent pas ({type(e).__name__})")
    etat = "ROUGE" if rouges else "ORANGE" if oranges else "VERT"
    lignes = [f"# Santé du site : {etat}", ""]
    lignes += [f"- 🔴 {x}" for x in rouges] + [f"- 🟠 {x}" for x in oranges]
    lignes += ["", "| Mesure | Valeur |", "|---|---|"] + [f"| {k} | {v} |" for k, v in mesures.items()]
    texte = "\n".join(lignes)
    print(texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(texte + "\n")
    for x in oranges:
        print(f"::warning::{x}")
    for x in rouges:
        print(f"::error::{x}")
    sys.exit(1 if rouges else 0)


if __name__ == "__main__":
    main()
