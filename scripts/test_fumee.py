#!/usr/bin/env python3
"""Le contrôle du site en ligne, face à un site simulé. Aucun appel réseau."""
import datetime as dt, json, sys
import fumee

T = dt.datetime(2027, 1, 1, 18, 0)
PAGE = b'<link href="css/base.css?v=1"><script src="js/a.js?v=2"></script>'
def site(**pannes):
    F = {"": PAGE, "css/base.css?v=1": b"x", "js/a.js?v=2": b"x"}
    for r in fumee.ROUTES:
        F[r] = b"x"
    for f, (cle, champ, _) in fumee.JSONS.items():
        d = {cle or "k": []}
        if champ:
            d[champ] = "2027-01-01T17:00"
        F[f] = json.dumps(d).encode()
    version = pannes.pop("relais", fumee.version_relais())
    cle = pannes.pop("cle", (fumee.RACINE / "relais/vapid.pub").read_text().strip())
    F.update({k.replace("__", "/").replace("_", "."): v for k, v in pannes.items()})
    def lire(url):
        if "version=1" in url:
            return 200, json.dumps({"version": version}).encode(), url
        if "/match?" in url:
            return 400, b"{}", url
        if url.endswith("/push/cle"):
            return 200, json.dumps({"cle": cle}).encode(), url
        if url.endswith("/push/etat"):
            return 404, b"", url
        v = F.get(url.split("exemple.fr/")[1])
        return (404, b"", url) if v is None else (200, v, url)
    return fumee.verifier("https://exemple.fr", lire, T, "https://relais")

def verifie(c, quoi):
    if not c:
        sys.exit("ÉCHEC : " + quoi)

R, O, M = site()
verifie(not R and not O, "site sain : vert (%s %s)" % (R, O))
verifie(site(data_json=b"{")[0], "JSON invalide : rouge")
verifie(site(sw_js=None)[0], "adresse manquante : rouge")
R, O, _ = site(videos__recentes_json=json.dumps({"maj": "2026-12-28T10:00"}).encode())
verifie(not R and any("videos" in x for x in O), "donnée en retard : orange")
R, O, _ = site(relais="ancienne")
verifie(not R and any("recopier" in x for x in O), "relais ancien : orange")
R, O, _ = site(cle="autre")
verifie(not R and any("clé d'envoi a changé" in x for x in O), "clé d'envoi changée : orange")
verifie(fumee.verifier("https://exemple.fr", lambda u: (503, b"", u), T)[0], "site indisponible : rouge")
fumee.lire = lambda u: (200, b'{"commit": "abc"}', u)
verifie(fumee.attendre_publication("https://exemple.fr", "abc", 0) and not fumee.attendre_publication("https://exemple.fr", "def", 0), "version publiée reconnue")
print("test_fumee : 8 vérifications ok")
