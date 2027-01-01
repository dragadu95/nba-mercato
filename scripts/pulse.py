"""NBA Pulse : tendances calculées depuis les feuilles de match, par des règles fixes. Aucune IA, aucun appel externe.

Lit stats/feuilles.json (et daily/joueurs.json pour l'âge et la draft), écrit stats/pulse.json.
Fenêtres : « récent » = 5 derniers matchs joués, « avant » = les 5 précédents, « saison » = tout ce qui précède le récent.
Un signal n'est publié que si l'échantillon suffit et si le joueur a joué avec régularité : un retour de blessure n'est pas une tendance.
"""
import json
import os
import statistics
import sys
from datetime import date

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RECENT, AVANT = 5, 5
MIN_MATCHS = 10          # matchs joués avant qu'un joueur puisse avoir une tendance
MAX_MANQUES = 2          # matchs de son équipe manqués sur la période comparée


def minutes(v):
    try:
        m, _, s = str(v).partition(":")
        return int(m) + int(s or 0) / 60
    except ValueError:
        return 0.0


def moy(L, k):
    V = [g[k] for g in L if g.get(k) is not None]
    return sum(V) / len(V) if V else None


def un(v):
    return None if v is None else round(v + 0.0, 1)


def ts(L):
    """Adresse réelle (true shooting), seulement sur les matchs dont les trois valeurs sont connues."""
    V = [g for g in L if None not in (g.get("pts"), g.get("fga"), g.get("fta"))]
    d = 2 * sum(g["fga"] + 0.44 * g["fta"] for g in V)
    return sum(g["pts"] for g in V) / d if d else None


def indexer(matchs):
    joueurs, equipes = {}, {}
    for m in sorted(matchs.values(), key=lambda m: m.get("date", "")):
        if m.get("sExt") is None or m.get("sDom") is None or not m.get("date"):
            continue
        for nom, pour, contre, adv in ((m["ext"], m["sExt"], m["sDom"], m["dom"]), (m["dom"], m["sDom"], m["sExt"], m["ext"])):
            equipes.setdefault(nom, []).append({"d": m["date"], "pour": pour, "contre": contre, "adv": adv})
        for e in m.get("equipes", []):
            for j in e.get("joueurs", []):
                mn = 0 if j.get("absent") else minutes(j.get("mp"))
                if mn <= 0 or not j.get("joueur"):
                    continue
                g = {k: j.get(k) for k in ("pts", "trb", "ast", "stl", "blk", "fga", "fta")}
                g.update(d=m["date"], min=mn, eq=e.get("equipe"))
                joueurs.setdefault(j["joueur"], []).append(g)
    return joueurs, equipes


def regulier(L, calendrier):
    """Vrai si le joueur a joué l'un des deux derniers matchs de son équipe et en a manqué au plus deux sur la période."""
    eq = L[-1]["eq"]
    jours = [g["d"] for g in calendrier.get(eq, [])]
    joues = {g["d"] for g in L if g["eq"] == eq}
    fenetre = L[-(RECENT + AVANT):]
    if not jours or not joues & set(jours[-2:]):
        return False
    if any(g["eq"] != eq for g in fenetre):
        return False  # changement d'équipe sur la période : deux rôles ne se comparent pas
    return sum(1 for d in jours if d >= fenetre[0]["d"] and d not in joues) <= MAX_MANQUES


def periode(L):
    return {"du": L[0]["d"], "au": L[-1]["d"], "n": len(L)}


def signaux_joueur(nom, L, calendrier, seuil36, jeune):
    if len(L) < MIN_MATCHS or not regulier(L, calendrier):
        return []
    R, P, S = L[-RECENT:], L[-(RECENT + AVANT):-RECENT], L[:-RECENT]
    r, p, s = moy(R, "pts"), moy(P, "pts"), moy(S, "pts")
    rm, pm, sm = moy(R, "min"), moy(P, "min"), moy(S, "min")
    if None in (r, p, s) or len(P) < AVANT:
        return []
    base = {"joueur": nom, "equipe": L[-1]["eq"], "jeune": jeune, "recent": periode(R), "saison": len(S)}
    lignes = [["Points", un(r), un(p), un(s)], ["Minutes", un(rm), un(pm), un(sm)],
              ["Rebonds", un(moy(R, "trb")), un(moy(P, "trb")), un(moy(S, "trb"))], ["Passes", un(moy(R, "ast")), un(moy(P, "ast")), un(moy(S, "ast"))]]
    out = []

    def sig(type_, texte, force, chiffres=lignes):
        out.append(dict(base, type=type_, texte=texte, force=round(force, 2), chiffres=chiffres))

    med = statistics.median([g["pts"] for g in R if g.get("pts") is not None])
    ecart = r - s
    seuil = max(4.0, 0.25 * s)
    dix = f"{r:.1f} points sur les 5 derniers matchs, contre {s:.1f} auparavant cette saison".replace(".", ",")
    if s < 8 and (sm or 0) < 20 and rm >= 22 and r >= 12 and med >= 10:
        sig("revelation", "Nouveau rôle et nouvelle production : " + dix + ".", 3 + ecart / 4)
    elif ecart >= seuil and r - p >= 2 and med >= s + 2:
        sig("progression", "En nette hausse : " + dix + ".", ecart / seuil + 1)
    elif s >= 10 and -ecart >= seuil and p - r >= 2 and med <= s - 2:
        sig("baisse", "En retrait : " + dix + ".", -ecart / seuil + 1)
    if sm is not None and abs(rm - sm) >= 6:
        sens = 1 if rm > sm else -1
        if sum(1 for g in R if (g["min"] - sm) * sens > 0) >= 4:
            sig("role", ("Temps de jeu en hausse" if sens > 0 else "Temps de jeu en baisse") +
                f" : {rm:.0f} minutes sur les 5 derniers matchs, {sm:.0f} auparavant.", abs(rm - sm) / 6)
    tous_min = moy(L, "min")
    prod = moy(L, "pts"), moy(L, "trb"), moy(L, "ast")
    adresse = ts(L)
    if seuil36 and None not in prod and 12 <= tous_min < 26 and adresse and adresse >= 0.57:
        v = sum(prod) * 36 / tous_min
        if v >= seuil36:
            sig("souscote", (f"Beaucoup de production en peu de temps : {v:.1f} points, rebonds et passes cumulés pour 36 minutes, "
                             f"avec {adresse * 100:.0f} % d'adresse réelle.").replace(".", ",", 1), v / seuil36,
                [["Points", un(r), un(p), un(s)], ["Minutes", un(rm), un(pm), un(sm)]])
    for seuil_pts, mini in ((30, 3), (20, 5)):
        n = 0
        for g in reversed(L):
            if (g.get("pts") or 0) < seuil_pts:
                break
            n += 1
        if n >= mini:
            sig("serie", f"{n} matchs de suite à {seuil_pts} points ou plus.", n / mini + seuil_pts / 30)
            break
    n = 0
    for g in reversed(L):
        if sum(1 for k in ("pts", "trb", "ast", "stl", "blk") if (g.get(k) or 0) >= 10) < 2:
            break
        n += 1
    if n >= 4:
        sig("serie", f"{n} double-doubles de suite.", n / 4 + 0.5)
    dernier, avant = L[-1], [g["pts"] for g in L[:-1] if g.get("pts") is not None]
    if dernier.get("pts") is not None and len(avant) >= MIN_MATCHS:
        m, e = statistics.mean(avant), statistics.pstdev(avant)
        if dernier["pts"] >= m + 10 and dernier["pts"] >= m + 2 * e:
            sig("inhabituel", f"Un seul match, mais très au-dessus de ses habitudes : {dernier['pts']} points, pour {m:.1f} en moyenne avant.".replace(".", ",", 1),
                (dernier["pts"] - m) / 10)
    return out


def signaux_equipe(nom, L):
    if len(L) < 15:
        return []
    R, S = L[-10:], L[:-10]
    v = sum(g["pour"] > g["contre"] for g in R)
    out = []
    base = {"equipe": nom, "recent": {"du": R[0]["d"], "au": R[-1]["d"], "n": 10}, "saison": len(S)}
    P = S[-10:]
    m = lambda A, k: sum(g[k] for g in A) / len(A)
    lignes = [["Points marqués", un(m(R, "pour")), un(m(P, "pour")), un(m(S, "pour"))],
              ["Points encaissés", un(m(R, "contre")), un(m(P, "contre")), un(m(S, "contre"))],
              ["Victoires", v, sum(g["pour"] > g["contre"] for g in P), None]]

    def sig(type_, texte, force):
        out.append(dict(base, type=type_, texte=texte, force=round(force, 2), chiffres=lignes))

    if v >= 8:
        sig("forme", f"En forme : {v} victoires sur les 10 derniers matchs.", v / 8 + 0.2)
    elif v <= 2:
        sig("difficulte", f"En difficulté : {10 - v} défaites sur les 10 derniers matchs.", (10 - v) / 8 + 0.2)
    if len(S) >= 10:
        for cle, hausse, baisse, bon in (("pour", "attaque_hausse", "attaque_baisse", 1), ("contre", "defense_baisse", "defense_hausse", -1)):
            d = m(R, cle) - m(S, cle)
            if abs(d) >= 6:
                quoi = "marque" if cle == "pour" else "encaisse"
                sig(hausse if d > 0 else baisse,
                    f"L'équipe {quoi} {m(R, cle):.1f} points sur les 10 derniers matchs, contre {m(S, cle):.1f} auparavant.".replace(".", ",", 2), abs(d) / 6)
    return out


def calculer(matchs, fiches=(), annee=None):
    joueurs, equipes = indexer(matchs)
    derniere = max((g["d"] for L in equipes.values() for g in L), default="")
    annee = annee or (int(derniere[:4]) - (int(derniere[5:7] or 1) < 7) if derniere else date.today().year)
    jeunes = set()
    for f in fiches:
        d, n = f.get("draft") or {}, f.get("naissance") or ""
        if d.get("annee") == annee or (n[:4].isdigit() and int(n[:4]) >= annee - 22):
            jeunes.add(f.get("nom"))
    taux = sorted(sum((moy(L, k) or 0) for k in ("pts", "trb", "ast")) * 36 / moy(L, "min")
                  for L in joueurs.values() if len(L) >= MIN_MATCHS and moy(L, "min") >= 12)
    seuil36 = taux[int(len(taux) * 0.8)] if len(taux) >= 20 else None
    J = [s for nom, L in joueurs.items() for s in signaux_joueur(nom, L, equipes, seuil36, nom in jeunes)]
    E = [s for nom, L in equipes.items() for s in signaux_equipe(nom, L)]
    ordre = lambda s: (-s["force"], s.get("joueur") or s["equipe"], s["type"])
    return {"au": derniere, "joueurs": sorted(J, key=ordre), "equipes": sorted(E, key=ordre)}


def main():
    def lire(chemin):
        with open(os.path.join(RACINE, chemin), encoding="utf-8") as f:
            return json.load(f)
    matchs = lire("stats/feuilles.json").get("matchs") or {}
    if not matchs:
        sys.exit("aucune feuille : le fichier en place est gardé")
    try:
        fiches = lire("daily/joueurs.json").get("joueurs", [])
    except (OSError, ValueError, AttributeError):
        fiches = []
    r = calculer(matchs, fiches)
    with open(os.path.join(RACINE, "stats/pulse.json"), "w", encoding="utf-8") as f:
        json.dump(r, f, ensure_ascii=False, separators=(",", ":"))
    print("NBA Pulse : %d signaux de joueurs, %d d'équipes, au %s" % (len(r["joueurs"]), len(r["equipes"]), r["au"]))


if __name__ == "__main__":
    main()
