#!/usr/bin/env python3
"""Service Worker actif, sur une copie du site servie en local avec des fichiers fictifs :
mise à jour après une mise en ligne, mode hors connexion, reconnexion, anciens fichiers retirés du cache.
Comme la vraie page, celle-ci précharge son script : la même adresse y figure deux fois."""
import functools, http.server, pathlib, shutil, sys, tempfile, threading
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

class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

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
    import os, time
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
    b.close()
s.shutdown(); shutil.rmtree(D)
print("test_sw : 7 vérifications ok")
