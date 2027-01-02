#!/usr/bin/env python3
"""Construit _site/ à partir d'une liste d'autorisation : rien d'autre n'est publié."""
import datetime as dt, json, pathlib, shutil, subprocess, sys
R = pathlib.Path.cwd(); S = R / "_site"
AUTORISE = ["index.html", "404.html", "lecteur.html", "CNAME", ".nojekyll", "manifest.webmanifest", "sw.js", "robots.txt", "sitemap.xml",
            "icon-180.png", "icon-192.png", "icon-512.png", "icon-512-m.png", "og.png", "data.json", "data-accueil.json", "quarantaine.json",
            "radar-journal.json",
            "polices/*", "css/*.css", "js/*.js", "a/**/*", "article/**/*", "joueur/**/*", "equipe/**/*", "fil/**/*", "radar/**/*",
            "stats/*.json", "stats/index.html", "videos/*.json", "daily/*.json", "podcasts/*.json", "photos/*.json", "audio/*.json", "audio/*.mp3"]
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
    (S / "nuit.json").write_text(json.dumps({"jours": dict(list(nuits.items())[-3:])}), encoding="utf-8")
except (OSError, ValueError, KeyError, TypeError, AttributeError) as e:
    print("nuit.json non écrit :", e)
print(n, "fichiers publiés, version", commit[:8])
