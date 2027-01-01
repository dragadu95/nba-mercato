"""Quotas des sources : un seul endroit pour le rythme des appels et les reprises (sans dépendance).

Le rythme suit le quota annoncé par la source (en-tête x-ratelimit-limit) et laisse une place au direct,
qui utilise la même clé. En cas d'échec : Retry-After s'il est fourni, sinon attente doublée avec aléa.
"""
import random
import time
import urllib.error

ESSAIS = 4
ATTENTE_MAX = 180


def pas(limite, defaut=4.0, reserve=1):
    """Secondes entre deux appels pour un quota annoncé « limite » par minute, « reserve » appels laissés libres."""
    try:
        n = int(limite)
    except (TypeError, ValueError):
        return defaut
    return max(defaut, 60.0 / max(1, n - reserve)) if n > 0 else defaut


def attente(essai, code=None, entetes=None, alea=random.random):
    """Secondes avant de réessayer (essai = 0 pour le premier échec). None : inutile de réessayer."""
    if code is not None and 400 <= code < 500 and code != 429:
        return None  # clé refusée, demande fausse : insister ne change rien
    e = entetes or {}
    try:
        dit = float(e.get("Retry-After"))
        if dit >= 0:
            return min(ATTENTE_MAX, dit) + alea()
    except (TypeError, ValueError):
        pass
    base = 30 if code == 429 else 5
    return min(ATTENTE_MAX, base * 2 ** essai) * (1 + 0.25 * alea())


class Rythme:
    """Une instance par fournisseur : espace les appels, apprend le quota, reprend proprement, compte."""

    def __init__(self, nom, defaut=4.0, dormir=time.sleep, horloge=time.monotonic):
        self.nom, self.defaut, self.pas = nom, defaut, defaut
        self.dormir, self.horloge, self.dernier = dormir, horloge, None
        self.appels = self.echecs = self.refus_429 = 0

    def lire(self, ouvrir):
        """ouvrir() -> (données, en-têtes). Relance au plus ESSAIS - 1 fois."""
        for essai in range(ESSAIS):
            if self.dernier is not None:
                self.dormir(max(0.0, self.dernier + self.pas - self.horloge()))
            self.dernier = self.horloge()
            self.appels += 1
            try:
                donnees, entetes = ouvrir()
                self.pas = pas((entetes or {}).get("x-ratelimit-limit"), self.pas)
                return donnees
            except Exception as e:
                self.echecs += 1
                code = e.code if isinstance(e, urllib.error.HTTPError) else None
                h = getattr(e, "headers", None) or {}
                limite = h.get("x-ratelimit-limit")
                self.pas = pas(limite, self.pas)
                self.refus_429 += code == 429
                delai = attente(essai, code, h)
                print("BILAN appel %s : échec %d (%s %s, quota/min %s)" % (self.nom, essai + 1, type(e).__name__, code or "", limite), flush=True)
                if delai is None or essai == ESSAIS - 1:
                    raise
                self.dormir(delai)

    def bilan(self):
        return "BILAN quotas %s : %d appels, %d échecs dont %d refus 429, un appel toutes les %.0f s" % (
            self.nom, self.appels, self.echecs, self.refus_429, self.pas)
