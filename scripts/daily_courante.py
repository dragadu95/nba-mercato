#!/usr/bin/env python3
"""Saison en cours des joueurs de Découvrir, recalculée depuis les feuilles de match du site
(aucun appel externe) → stats/daily-courante.json. Les saisons terminées restent dans daily/saisons.json."""
import json, sys
from pathlib import Path
from daily_saisons import cle

R = Path(__file__).resolve().parent.parent

def main():
    fj, jj = R / "stats/feuilles.json", R / "daily/joueurs.json"
    if not jj.exists():
        return
    F = json.loads(fj.read_text(encoding="utf-8"))["matchs"]
    cumul, matchs = {}, {}
    for m in F.values():
        if m.get("note") == "NBA Cup":  # la finale de la Cup ne compte pas dans la saison régulière
            continue
        for e in m["equipes"]:
            matchs[e["equipe"]] = matchs.get(e["equipe"], 0) + 1
            for j in e["joueurs"]:
                mn, _, s = str(j.get("mp") or "0").partition(":")
                duree = int(mn or 0) + int(s or 0) / 60
                if not duree:
                    continue
                c = cumul.setdefault(cle(j["joueur"]), {"gp": 0, "min": 0})
                c["gp"] += 1
                c["min"] += duree
                # une donnée absente n'est pas un zéro : chaque statistique a son propre nombre de matchs
                for k in ("pts", "trb", "ast", "blk", "stl", "tov", "fg3a"):
                    if j.get(k) is not None:
                        c[k] = c.get(k, 0) + j[k]
                        c["n_" + k] = c.get("n_" + k, 0) + 1
                # les réussites et les tentatives ne s'additionnent que quand les deux sont connues
                for r, t in (("fg", "fga"), ("fg3", "fg3a"), ("ft", "fta")):
                    if j.get(r) is not None and j.get(t) is not None:
                        c["r_" + r] = c.get("r_" + r, 0) + j[r]
                        c["t_" + r] = c.get("t_" + r, 0) + j[t]
                if all(j.get(k) is not None for k in ("pts", "fga", "fta")):
                    c["ts_pts"] = c.get("ts_pts", 0) + j["pts"]
                    c["ts_tirs"] = c.get("ts_tirs", 0) + j["fga"] + .44 * j["fta"]
    if not cumul:
        sys.exit("aucune feuille : ancien fichier conservé")
    def m_(c, k):  # moyenne sur les seuls matchs renseignés ; au moins 6 sur 10, sinon rien
        n = c.get("n_" + k, 0)
        return c[k] / n if n and n >= .6 * c["gp"] else None
    moy = {n: {**{k: m_(c, v) for k, v in (("pts", "pts"), ("reb", "trb"), ("ast", "ast"), ("blk", "blk"), ("stl", "stl"))}, "gp": c["gp"]} for n, c in cumul.items()}
    seuil = max(matchs.values()) * .5  # classé à partir de la moitié des matchs
    def rang(n, k):
        if moy[n]["gp"] < seuil or moy[n][k] is None:
            return None
        return 1 + sum(1 for x in moy.values() if x["gp"] >= seuil and x[k] is not None and round(x[k], 1) > round(moy[n][k], 1))
    pct = lambda a, b: round(a / b, 3) if b else None
    out = {}
    for p in json.loads(jj.read_text(encoding="utf-8"))["joueurs"]:
        n = cle(p["nom"])
        c = cumul.get(n)
        if not c:
            continue
        g = c["gp"]
        par = lambda k: None if m_(c, k) is None else round(m_(c, k), 1)
        p_ = lambda r: pct(c.get("r_" + r, 0), c.get("t_" + r, 0))
        # même ordre que les champs de daily/saisons.json
        out[p["id"]] = [2026, g, round(c["min"] / g, 1), par("pts"), par("trb"), par("ast"), par("blk"), par("stl"), par("tov"),
                        p_("fg"), p_("fg3"), p_("ft"), par("fg3a"),
                        pct(c.get("ts_pts", 0), 2 * c.get("ts_tirs", 0)), None] + [rang(n, k) for k in ("pts", "reb", "ast", "blk", "stl")]
    fin = max(m["date"] for m in F.values())
    (R / "stats/daily-courante.json").write_text(json.dumps({"jusquau": fin, "joueurs": out}, separators=(",", ":")), encoding="utf-8")
    print("saison en cours :", len(out), "joueurs, matchs jusqu'au", fin)

if __name__ == "__main__":
    main()
