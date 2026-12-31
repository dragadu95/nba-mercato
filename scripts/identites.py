"""Identité des joueurs : une personne = un seul nom, quelle que soit la source de la feuille de match.

Référence : les noms complets de BALLDONTLIE (chaque joueur y a un identifiant stable). Une autre source
(API-NBA) écrit parfois « A. Bailey », « Ron II Holland » ou « Y. Hansen » : le nom n'est rattaché à un
joueur de référence que si UN SEUL candidat de la même équipe convient. Sinon il est gardé tel quel et signalé.
Les surnoms sans règle possible sont dans la table NOM_ALIAS de js/noms.js (une seule table pour le site
et les scripts).
"""
import json
import os
import re
import unicodedata

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SUFFIXES = {"jr", "sr", "ii", "iii", "iv"}


def mots(n):
    n = unicodedata.normalize("NFD", n or "")
    n = "".join(c for c in n if not unicodedata.combining(c)).lower()
    n = re.sub(r"['’]", "", n)
    n = re.sub(r"[.,]", " ", n)
    m = [x for x in re.split(r"[^a-z0-9]+", n) if x and x not in SUFFIXES]
    while len(m) > 2 and len(m[0]) == 1 and len(m[1]) == 1:  # « V. J. » -> « vj »
        m[0:2] = [m[0] + m[1]]
    return m


def cle(n):
    return "".join(mots(n))


def alias():
    """La table des surnoms du site, lue dans js/noms.js."""
    with open(os.path.join(RACINE, "js", "noms.js"), encoding="utf-8") as f:
        bloc = re.search(r"const NOM_ALIAS=\{(.*?)\};", f.read(), re.S)
    return {cle(a): b for a, b in re.findall(r'"([^"]+)":"([^"]+)"', bloc.group(1) if bloc else "")}


def francais():
    """Les joueurs français, sous leur nom de référence : daily/francais.json, construit par scripts/daily.py.
    Fichier absent ou illisible : aucun drapeau, plutôt qu'un drapeau faux."""
    try:
        with open(os.path.join(RACINE, "daily", "francais.json"), encoding="utf-8") as f:
            noms = json.load(f)["joueurs"]
    except (OSError, ValueError, KeyError):
        return set()
    surnoms = alias()
    return {surnoms.get(cle(n), n) for n in noms}


class Referentiel:
    def __init__(self):
        self.alias = alias()
        self.noms = {}     # clé -> nom de référence
        self.equipes = {}  # équipe -> {nom de référence}
        self.inconnus = set()

    def ajouter(self, nom, equipe):
        nom = (nom or "").strip()
        if not mots(nom):
            return
        nom = self.noms.setdefault(cle(nom), self.alias.get(cle(nom), nom))
        self.equipes.setdefault(equipe, set()).add(nom)

    def _convient(self, a, b):
        """a (autre source) peut-il désigner b (référence) ? Même nom de famille et prénom compatible."""
        if len(a) < 2 or len(b) < 2:
            return False
        meme_prenom = lambda x, y: x.startswith(y) or y.startswith(x) if min(len(x), len(y)) > 2 else x[0] == y[0]
        if sorted(a) == sorted(b):  # mêmes mots, autre ordre (« Tristan Silva da »)
            return True
        if a[1:] == b[1:]:
            return meme_prenom(a[0], b[0])
        # ordre inversé (« Y. Hansen » pour « Hansen Yang »)
        return len(a) == len(b) == 2 and a[1] == b[0] and meme_prenom(a[0], b[1])

    def resoudre(self, nom, equipe):
        k = cle(nom)
        if k in self.alias:
            k = cle(self.alias[k])
        if k in self.noms:
            return self.noms[k]
        c = [r for r in self.equipes.get(equipe, ()) if self._convient(mots(nom), mots(r))]
        if len(c) == 1:
            return c[0]
        self.inconnus.add((nom, equipe, len(c)))
        return self.alias.get(cle(nom), nom)

    def appliquer(self, equipes):
        """Réécrit les noms d'une feuille (liste des deux équipes), sans jamais fusionner deux lignes."""
        for e in equipes or []:
            vus = {cle(j["joueur"]) for j in e["joueurs"]}
            for j in e["joueurs"]:
                n = self.resoudre(j["joueur"], e["equipe"])
                if cle(n) != cle(j["joueur"]) and cle(n) in vus:
                    self.inconnus.add((j["joueur"], e["equipe"], 2))  # déjà présent : on ne touche à rien
                    continue
                j["joueur"] = n
                vus.add(cle(n))
        return equipes


def depuis_feuilles(matchs, source="BALLDONTLIE"):
    R = Referentiel()
    for m in matchs:
        if m.get("source") == source:
            for e in m["equipes"]:
                for j in e["joueurs"]:
                    R.ajouter(j["joueur"], e["equipe"])
    return R
