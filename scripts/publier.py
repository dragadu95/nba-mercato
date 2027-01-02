#!/usr/bin/env python3
"""Construit _site/ à partir d'une liste d'autorisation : rien d'autre n'est publié."""
import datetime as dt, json, pathlib, re, shutil, subprocess, sys
from zoneinfo import ZoneInfo
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import matin


def etat_nuit(jours, edition, maintenant):
    """La règle unique de « ta nuit est prête », reprise par l'accueil (My Catch Up) et par les alertes :
    la rédaction du matin est passée ET chaque match maintenu a son résultat. Avant 10 h 30 on attend les deux."""
    d = (maintenant.date() - dt.timedelta(days=1)).isoformat()
    L = [x for x in jours.get(d, []) if matin.score(x) or not matin.ECARTE.search(x.get("note") or "")]
    finis = sum(bool(matin.score(x)) for x in L)
    a_jour = not edition or edition >= maintenant.date().isoformat()
    return {"d": d, "total": len(L), "resultats": finis, "edition": a_jour, "prete": a_jour and finis == len(L)}


def titres_surs(titres):
    """Vrai pour chaque titre sans résultat, selon la Safe Zone du site. Au moindre doute (node absent, erreur) : faux."""
    try:
        r = subprocess.run(["node", str(pathlib.Path(__file__).resolve().parent / "titres_surs.js")], input=json.dumps(titres), capture_output=True, text=True, timeout=30, check=True)
        ok = json.loads(r.stdout)
        return ok if len(ok) == len(titres) else [False] * len(titres)
    except (OSError, ValueError, subprocess.SubprocessError) as e:
        print("titres non vérifiés, aucun n'est transmis :", e)
        return [False] * len(titres)

R = pathlib.Path.cwd(); S = R / "_site"
AUTORISE = ["index.html", "404.html", "lecteur.html", "CNAME", ".nojekyll", "manifest.webmanifest", "sw.js", "robots.txt", "sitemap.xml",
            "icon-180.png", "icon-192.png", "icon-badge.png", "icon-512.png", "icon-512-m.png", "og.png", "data.json", "data-accueil.json", "quarantaine.json",
            "radar-journal.json",
            "polices/*", "css/*.css", "js/*.js", "a/**/*", "article/**/*", "joueur/**/*", "equipe/**/*", "fil/**/*", "radar/**/*",
            "stats/*.json", "stats/index.html", "videos/*.json", "daily/*.json", "podcasts/*.json", "photos/*.json", "audio/*.json", "audio/*.mp3"]

def main():
    shutil.rmtree(S, ignore_errors=True)
    n = 0
    for motif in AUTORISE:
        fichiers = [p for p in R.glob(motif) if p.is_file() and not p.is_symlink()]
        for p in fichiers:
            d = S / p.relative_to(R); d.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(p, d); n += 1
    if not (S / "index.html").exists() or not (S / "data.json").exists():
        sys.exit("publication annulée : fichiers essentiels absents")
    # identifiant de la publication : le contrôle d'après mise en ligne vérifie que c'est bien elle qui est servie
    commit = subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
    (S / "version.json").write_text(json.dumps({"commit": commit, "le": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")}), encoding="utf-8")
    # pour les alertes du matin : par soirée, [matchs au programme, matchs terminés]. Lu par le relais.
    try:
        jours = json.loads((S / "stats/calendrier.json").read_text(encoding="utf-8"))["jours"]
        fin = dt.date.today().isoformat()
        nuits = {d: [len(L), sum(x.get("sExt") is not None for x in L)] for d, L in sorted(jours.items()) if d <= fin}
        # et les derniers articles : le titre n'est transmis que s'il ne peut pas dévoiler un résultat
        articles = []
        try:
            retires = json.loads((S / "quarantaine.json").read_text(encoding="utf-8")).get("articles", {}) if (S / "quarantaine.json").exists() else {}
            recent = (dt.date.today() - dt.timedelta(days=2)).isoformat()
            liste = json.loads((S / "data.json").read_text(encoding="utf-8")).get("articles", [])
            for a in sorted(liste, key=lambda a: str(a.get("ajouteLe", "")), reverse=True):
                if a.get("id") in retires or str(a.get("ajouteLe", ""))[:10] < recent:
                    continue
                cats = set(a.get("categories") or [])
                sur = bool(cats) and cats <= {"mercato", "blessures", "coulisses"} and not re.search(r"\d{2,3}\s*[-–à]\s*\d{2,3}", a.get("titre", ""))
                articles.append({"id": a["id"], "titre": a.get("titre", "") if sur else "", "equipes": a.get("equipes") or [], "joueurs": a.get("joueurs") or []})
            articles = articles[:30]
            for x, ok in zip(articles, titres_surs([x["titre"] for x in articles])):
                x["titre"] = x["titre"][:120] if ok else ""
        except (OSError, ValueError, KeyError, TypeError, AttributeError) as e:
            print("articles non transmis :", e)
        # édition du matin : complète quand la relecture juridique (dernière étape de la rédaction) a daté sa note du matin
        edition = ""
        try:
            notes = (R / "juridique/journal.md").read_text(encoding="utf-8")
            edition = max((j for j, h in re.findall(r"^## (\d{4}-\d\d-\d\d) (\d\d):\d\d", notes, re.M) if 5 <= int(h) < 12), default="")
        except OSError as e:
            print("édition du matin inconnue :", e)
        # tant qu'elle manque (10 h 30 au plus tard), la nuit passée n'est pas annoncée comme finie : l'alerte attend
        paris = dt.datetime.now(ZoneInfo("Europe/Paris"))
        etat = etat_nuit(jours, edition, paris)
        # « jours » reste pour le relais pas encore recopié : tant que rien n'est prêt, la nuit n'y est pas annoncée comme finie
        if not etat["prete"] and paris.strftime("%H:%M") < "10:30" and etat["d"] in nuits:
            nuits[etat["d"]] = [nuits[etat["d"]][0], 0]
        (S / "nuit.json").write_text(json.dumps({"edition": edition, "nuit": etat, "jours": dict(list(nuits.items())[-3:]), "articles": articles[:30]}, ensure_ascii=False), encoding="utf-8")
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as e:
        print("nuit.json non écrit :", e)
    print(n, "fichiers publiés, version", commit[:8])


if __name__ == "__main__":
    main()
