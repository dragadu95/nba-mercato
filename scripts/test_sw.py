#!/usr/bin/env python3
"""Service Worker actif, sur une copie du site servie en local avec des fichiers fictifs :
mise à jour après une mise en ligne, mode hors connexion, reconnexion, anciens fichiers retirés du cache.
Comme la vraie page, celle-ci précharge son script : la même adresse y figure deux fois."""
import functools, http.server, pathlib, shutil, sys, tempfile, threading, time
from playwright.sync_api import sync_playwright

R = pathlib.Path(__file__).resolve().parent.parent
D = pathlib.Path(tempfile.mkdtemp())
shutil.copy(R / "sw.js", D / "sw.js")
(D / "css").mkdir(); (D / "js").mkdir()
for f in ("manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-badge.png"):
    (D / f).write_bytes(b"{}")

def publier(version):
    (D / "js/a.js").write_text(f"window.CODE={version};", encoding="utf-8")
    (D / "data.json").write_text('{"v":%d}' % version, encoding="utf-8")
    (D / "index.html").write_text(
        f'<!doctype html><link rel="preload" href="js/a.js?v={version}" as="script"><script src="js/a.js?v={version}"></script>'
        '<script>navigator.serviceWorker.register("sw.js");window.lire=()=>fetch("data.json",{cache:"no-cache"}).then(r=>r.json()).then(j=>j.v)</script>',
        encoding="utf-8")

LENT = [0]  # secondes d'attente avant chaque réponse : réseau très lent simulé
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        time.sleep(LENT[0])
        try:
            super().do_GET()
        except (BrokenPipeError, ConnectionResetError):
            pass

def verifie(c, quoi):
    if not c:
        sys.exit("ÉCHEC : " + quoi)

publier(1)
s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=str(D)))
threading.Thread(target=s.serve_forever, daemon=True).start()
url = "http://127.0.0.1:%d/" % s.server_port
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context()
    pg = c.new_page()
    pg.goto(url)
    verifie(pg.evaluate("Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise(f=>setTimeout(f,15000,false))])"), "installation du Service Worker")
    verifie(pg.evaluate("caches.match(new URL('data.json',location.href).href).then(x=>!!x)"), "infos gardées dès la première visite")
    pg.reload()
    verifie(pg.evaluate("[window.CODE, !!navigator.serviceWorker.controller]") == [1, True], "page servie par le Service Worker")
    verifie(pg.evaluate("lire()") == 1, "donnée lue")
    time.sleep(1.1)  # date de fichier différente pour la revalidation
    publier(2)
    pg.reload()
    verifie(pg.evaluate("window.CODE") == 2 and pg.evaluate("lire()") == 2, "nouvelle version après une mise en ligne")
    pg.wait_for_timeout(500)
    cles = pg.evaluate("caches.open('pns-v8').then(c=>c.keys()).then(k=>k.map(x=>x.url))")
    verifie([x for x in cles if "js/a.js" in x] == [url + "js/a.js?v=2"], "ancienne version retirée du cache : %s" % cles)
    c.set_offline(True)
    pg.reload()
    verifie(pg.evaluate("window.CODE") == 2 and pg.evaluate("lire()") == 2, "hors connexion : dernière version connue")
    c.set_offline(False)
    time.sleep(1.1)
    publier(3)
    pg.reload()
    verifie(pg.evaluate("window.CODE") == 3, "reconnexion : version à jour")
    pg.wait_for_timeout(500)
    # réseau très lent : la dernière version connue s'affiche sans attendre la réponse
    LENT[0] = 12
    t = time.time(); pg.reload(wait_until="domcontentloaded", timeout=20000)
    verifie(pg.evaluate("window.CODE") == 3 and time.time() - t < 10, "réseau lent : repli sur le cache (%.1f s)" % (time.time() - t))
    LENT[0] = 0
    # l'état de la nuit n'est jamais servi depuis le cache
    (D / "nuit.json").write_text('{"edition":"x"}', encoding="utf-8")
    verifie(pg.evaluate("fetch('nuit.json').then(r=>r.json()).then(j=>j.edition)") == "x", "nuit.json lu")
    pg.wait_for_timeout(500)
    verifie(not pg.evaluate("caches.match(new URL('nuit.json',location.href).href).then(x=>!!x)"), "nuit.json pas gardé")
    # page d'accueil neuve : ses fichiers sont gardés avec elle, même ceux qu'elle n'a pas encore demandés
    (D / "js/b.js").write_text("window.B=1;", encoding="utf-8")
    (D / "index.html").write_text((D / "index.html").read_text(encoding="utf-8") + '<template><script src="js/b.js?v=9"></script></template>', encoding="utf-8")
    time.sleep(1.1); (D / "index.html").touch()
    pg.reload(); pg.wait_for_timeout(1500)
    verifie(pg.evaluate("caches.match(new URL('js/b.js?v=9',location.href).href).then(x=>!!x)"), "fichier de la nouvelle page gardé")
    # les pages consultées ne s'accumulent pas
    (D / "article").mkdir()
    for i in range(34):
        (D / ("article/p%d.html" % i)).write_text("<p>%d</p>" % i, encoding="utf-8")
        pg.goto(url + "article/p%d.html" % i)
    pg.wait_for_timeout(1000)
    n = pg.evaluate("caches.open('pns-v8').then(c=>c.keys()).then(k=>k.filter(x=>x.url.includes('/article/')).length)")
    verifie(n <= 30, "au plus 30 pages consultées gardées : %d" % n)
    b.close()
s.shutdown(); shutil.rmtree(D)
print("test_sw : 12 vérifications ok")
