#!/usr/bin/env python3
"""Les écrans principaux dans plusieurs moteurs et largeurs : aucune erreur de code, aucun débordement
horizontal, des boutons nommés, des images décrites. WebKit n'est pas Safari sur un iPhone réel.
Le site du dépôt est servi en local ; tout appel extérieur est coupé. Seuls des noms d'écrans et de classes sont affichés.
Usage : python3 scripts/test_navigateurs.py [chromium firefox webkit]"""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright

R = pathlib.Path(__file__).resolve().parent.parent
LARGEURS = (320, 375, 390, 430, 768, 1024, 1440)
ECRANS = ("home", "list", "videos", "stats", "mon", "#/radar", "#/on-air")
CONTROLE = """()=>{const W=document.documentElement.clientWidth,vu=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden";
 const nom=e=>(e.id||String(e.className&&e.className.baseVal===undefined?e.className:"")||e.tagName).slice(0,40);
 return{large:document.documentElement.scrollWidth-W,
  muets:[...document.querySelectorAll("button,a[href]")].filter(e=>vu(e)&&!(e.getAttribute("aria-label")||e.getAttribute("aria-labelledby")||e.title||e.textContent.trim()||e.querySelector("img[alt]:not([alt=''])"))).map(nom),
  sansAlt:[...document.querySelectorAll("img:not([alt])")].filter(vu).map(nom)}}"""


class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def main():
    moteurs = sys.argv[1:] or ["chromium", "firefox", "webkit"]
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=str(R)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:%d/" % s.server_port
    echecs, n = [], 0
    with sync_playwright() as p:
        for moteur in moteurs:
            b = getattr(p, moteur).launch()
            for largeur in LARGEURS:
                c = b.new_context(viewport={"width": largeur, "height": 844}, service_workers="block", reduced_motion="reduce")
                c.route(lambda u: not u.startswith(base), lambda r: r.abort())
                pg = c.new_page()
                erreurs = []
                pg.on("pageerror", lambda e: erreurs.append(str(e)[:150]))
                pg.goto(base, wait_until="load")
                pg.wait_for_selector("body:not(.boot)", state="attached", timeout=60000)
                for ecran in ECRANS:
                    if ecran.startswith("#"):
                        pg.evaluate("h=>{location.hash=h}", ecran)
                    else:
                        pg.evaluate("e=>go(e)", ecran)
                    pg.wait_for_timeout(1200)
                    m = pg.evaluate(CONTROLE)
                    n += 1
                    ici = f"{moteur} {largeur}px {ecran}"
                    if m["large"] > 1: echecs.append(f"{ici} : dépasse de {m['large']} px")
                    if m["muets"]: echecs.append(f"{ici} : bouton ou lien sans nom ({', '.join(sorted(set(m['muets']))[:4])})")
                    if m["sansAlt"]: echecs.append(f"{ici} : image sans description ({', '.join(sorted(set(m['sansAlt']))[:4])})")
                echecs += [f"{moteur} {largeur}px : erreur de code : {e}" for e in sorted(set(erreurs))]
                c.close()
            b.close()
    s.shutdown()
    for e in echecs:
        print("ÉCHEC", e)
    print(f"test_navigateurs : {n} écrans vus ({', '.join(moteurs)}), {len(echecs)} anomalie(s)")
    sys.exit(1 if echecs else 0)


if __name__ == "__main__":
    main()
