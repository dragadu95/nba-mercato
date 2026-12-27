#!/usr/bin/env python3
"""Indisponibilités : liste officielle BALLDONTLIE (/v1/player_injuries, offre All-Star déjà souscrite).

Écrit stats/blessures.json : statut tel que donné par la source, date de retour SEULEMENT si la source en
donne une, et historique des changements de chaque joueur. Le texte de la source (en anglais) n'est pas
repris. En cas de panne ou de réponse douteuse, le fichier précédent reste en place (avec sa date).
"""
import datetime as dt
import json
import os
import sys
import time
from zoneinfo import ZoneInfo

import identites
import saison

FICHIER = os.path.join(identites.RACINE, "stats", "blessures.json")
MOIS = dict(zip("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), range(1, 13)))


def etat(statut):
    """« confirmé » seulement quand la source dit que le joueur est absent ; tout le reste est incertain."""
    s = str(statut or "").strip().lower()
    return "absent" if s.startswith("out") else "incertain"


def retour(texte, jour):
    """Date annoncée par la source : « 2027-01-07 » ou « Jan 17 » (prochaine occurrence). Illisible ou absente : rien.
    Le 1er juillet est la date par défaut d'une saison terminée, pas une annonce de retour : rien non plus."""
    p = str(texte or "").split()
    try:
        if len(p) == 1:
            d = dt.date.fromisoformat(p[0][:10])
        elif len(p) == 2 and p[0][:3] in MOIS and p[1].isdigit():
            d = dt.date(jour.year, MOIS[p[0][:3]], int(p[1]))
            if (jour - d).days > 60:
                d = d.replace(year=jour.year + 1)
        else:
            return ""
    except ValueError:
        return ""
    return "" if (d.month, d.day) == (7, 1) else d.isoformat()


def construire(lignes, equipes, ancien, maintenant, ref=None):
    """lignes : réponse de la source ; equipes : id -> nom ; ancien : fichier précédent."""
    jour = maintenant.date()
    avant = ancien.get("joueurs", {})
    joueurs = {}
    for l in lignes:
        p = l.get("player") or {}
        nom = " ".join(x for x in (p.get("first_name"), p.get("last_name")) if x).strip()
        eq = equipes.get(p.get("team_id"))
        # « Available » : le joueur est disponible, il n'a pas sa place dans la liste des indisponibles
        if not nom or not eq or str(l.get("status") or "").strip().lower() == "available":
            continue
        if ref:
            nom = ref.resoudre(nom, eq)
        x = {"equipe": eq, "etat": etat(l.get("status")), "statut": str(l.get("status") or ""), "retour": retour(l.get("return_date"), jour)}
        h = list(avant.get(nom, {}).get("historique", []))
        dernier = h[-1] if h else {}
        if (dernier.get("statut"), dernier.get("retour")) != (x["statut"], x["retour"]):
            h.append({"vu": jour.isoformat(), "statut": x["statut"], "retour": x["retour"]})
        x["historique"] = h[-12:]
        x["depuis"] = x["historique"][-1]["vu"]
        joueurs[nom] = x
    # un joueur sorti de la liste : on le note, sans dire qu'il a rejoué
    sortis = {}
    for nom, x in dict(ancien.get("sortis", {}), **{n: v for n, v in avant.items() if n not in joueurs}).items():
        if nom in joueurs:
            continue
        le = x.get("sorti") or jour.isoformat()
        if (jour - dt.date.fromisoformat(le)).days <= 14:
            sortis[nom] = dict(x, sorti=le)
    return {"maj": maintenant.strftime("%Y-%m-%dT%H:%M"), "source": "BALLDONTLIE", "joueurs": joueurs, "sortis": sortis}


def main():
    cle = os.environ.get("BALLDONTLIE_KEY")
    if not cle:
        sys.exit("secret BALLDONTLIE_KEY absent : rien n'est écrit")
    try:
        with open(FICHIER, encoding="utf-8") as f:
            ancien = json.load(f)
    except Exception:
        ancien = {}
    try:
        equipes = {t["id"]: saison.nom(t["full_name"]) for t in saison.appel_bdl(cle, "teams", {})["data"]}
        lignes, curseur = [], None
        for _ in range(12):
            p = {"per_page": 100}
            if curseur:
                p["cursor"] = curseur
            d = saison.appel_bdl(cle, "player_injuries", p)
            lignes += d["data"]
            curseur = (d.get("meta") or {}).get("next_cursor")
            if not curseur:
                break
            time.sleep(1.5)
        else:
            sys.exit("liste incomplète : rien n'est écrit")
    except SystemExit:
        raise
    except Exception as e:
        sys.exit("source indisponible (%s) : le fichier précédent reste en place" % type(e).__name__)
    if not lignes and ancien.get("joueurs"):
        sys.exit("liste vide alors qu'elle ne l'était pas : rien n'est écrit")
    try:
        with open(os.path.join(identites.RACINE, "stats", "feuilles.json"), encoding="utf-8") as f:
            ref = identites.depuis_feuilles(json.load(f)["matchs"].values())
    except Exception:
        ref = None
    brutes = [str(l["return_date"]) for l in lignes if l.get("return_date")]
    print("BILAN retours : %d dates fournies par la source, exemples %s" % (len(brutes), brutes[:3]))
    res = construire(lignes, equipes, ancien, dt.datetime.now(ZoneInfo("Europe/Paris")), ref)
    with open(FICHIER, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print("BILAN blessures : %d joueurs signalés, %d sortis de la liste" % (len(res["joueurs"]), len(res["sortis"])))


if __name__ == "__main__":
    main()
