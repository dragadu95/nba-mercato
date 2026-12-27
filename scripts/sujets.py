"""Qui peut illustrer un article : même règle que sujets() dans js/photos.js (testée en parallèle)."""
import re, unicodedata


def _n(t):
    t = unicodedata.normalize("NFD", str(t or ""))
    t = "".join(c for c in t if not "\u0300" <= c <= "\u036f").lower()
    return " " + re.sub(r"[^a-z0-9]+", " ", t).strip() + " "


def sujets(a):
    J, T = a.get("joueurs") or [], _n(a.get("titre"))
    court = lambda j: re.sub(r" (jr|sr|ii|iii|iv) $", " ", _n(j))

    def pos(j):
        c = court(j)
        if c in T:
            return T.index(c)
        d = c.strip().split(" ")[-1]
        if any(x != j and court(x).endswith(" " + d + " ") for x in J):
            return -1
        return T.find(" " + d + " ")

    ecarte = lambda i: re.search(r" (sans|ni|prive de|privee de|prives de)$", T[:i])
    absent = lambda i: re.search(r"^ (?:[a-z]+ ){0,3}?(toujours absente? |absente? |forfait )", T[i:])
    N = sorted([(pos(j), j) for j in J if pos(j) >= 0], key=lambda x: x[0])
    V = [x for x in N if not ecarte(x[0])]
    L = [j for _, j in ([x for x in V if not absent(x[0])] or V)]
    if L:
        return [J[0]] + [x for x in L if x != J[0]] if J[0] in L else L
    nommes = {j for _, j in N}
    return [x for x in J if x not in nommes][:1]


def _mots(n):
    return [w for w in _n(n).split() if w not in ("jr", "sr", "ii", "iii", "iv")]


def meme(a, b):
    x, y = _mots(a), _mots(b)
    return sorted(x) == sorted(y) or (x[-1] == y[-1] and (x[0].startswith(y[0]) or y[0].startswith(x[0])))


def partagees(PT):
    """Photos où figure un autre joueur (même règle que phPartagees() dans js/photos.js)."""
    par, s = {}, set()
    noms = [(n, " " + " ".join(_mots(n)) + " ") for n in PT]
    for n, f in PT.items():
        for x in [f.get("portrait"), None if f.get("aucune") else f] + (f.get("autres") or []):
            if not x or not x.get("lien"):
                continue
            lien = x["lien"]
            if lien in par and not meme(par[lien], n):
                s.add(lien)
            else:
                par[lien] = n
            t = " " + " ".join(_mots(re.sub(r"(?i)^File:|\.(jpe?g|png)$", "", str(x.get("titre") or "")))) + " "
            if any(c in t and not meme(m, n) for m, c in noms):
                s.add(lien)
    return s
