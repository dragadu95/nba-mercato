#!/usr/bin/env python3
"""Quotas et reprises : 429, 5xx, délai dépassé, réponse illisible, source absente. Aucun appel réseau."""
import io, json, socket, sys, urllib.error
from contextlib import redirect_stdout
import quotas

ok = 0
def verifie(cond, quoi):
    global ok
    if not cond:
        sys.exit("ÉCHEC : " + quoi)
    ok += 1

def http(code, **h):
    return urllib.error.HTTPError("u", code, "x", {k.replace("_", "-"): v for k, v in h.items()}, None)

def jouer(suite, defaut=4.0):
    t, attentes = [0.0], []
    def dormir(s): attentes.append(s); t[0] += s
    r = quotas.Rythme("essai", defaut, dormir=dormir, horloge=lambda: t[0])
    it = iter(suite)
    def ouvrir():
        x = next(it)
        if isinstance(x, Exception):
            raise x
        return x
    with redirect_stdout(io.StringIO()):
        try:
            return r, r.lire(ouvrir), None, attentes, ouvrir
        except Exception as e:
            return r, None, e, attentes, ouvrir

verifie(quotas.pas("5") == 15.0, "5/min : un appel toutes les 15 s, une place laissée au direct")
verifie(quotas.pas("60") == 4.0 and quotas.pas(None) == 4.0 and quotas.pas("abc") == 4.0, "quota large ou inconnu : rythme par défaut")
verifie(quotas.attente(0, 429, {"Retry-After": "12"}, alea=lambda: 0) == 12, "Retry-After respecté")
verifie(quotas.attente(0, 429, {}, alea=lambda: 0) == 30 and quotas.attente(1, 429, {}, alea=lambda: 0) == 60, "attente doublée")
verifie(quotas.attente(9, 503, {}, alea=lambda: 1) <= quotas.ATTENTE_MAX * 1.25, "attente plafonnée")
verifie(quotas.attente(0, 401) is None and quotas.attente(0, 404) is None, "erreur définitive : pas de reprise")
r, d, e, a, _ = jouer([http(429, Retry_After="7", x_ratelimit_limit="5"), ({"a": 1}, {"x-ratelimit-limit": "5"})])
verifie(d == {"a": 1} and e is None and r.refus_429 == 1 and r.pas == 15.0 and 7 <= a[0] < 8, "429 puis succès")
for faute in (http(500), http(503), socket.timeout(), json.JSONDecodeError("x", "y", 0), urllib.error.URLError("hors ligne")):
    r, d, e, a, _ = jouer([faute] * quotas.ESSAIS)
    verifie(e is faute and r.appels == quotas.ESSAIS, "reprises limitées : %s" % type(faute).__name__)
r, d, e, a, _ = jouer([http(401)])
verifie(r.appels == 1 and e is not None, "401 : un seul appel")
print("test_quotas :", ok, "vérifications ok")
