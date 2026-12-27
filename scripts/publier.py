#!/usr/bin/env python3
"""Construit _site/ à partir d'une liste d'autorisation : rien d'autre n'est publié."""
import pathlib, shutil, sys
R = pathlib.Path.cwd(); S = R / "_site"
AUTORISE = ["index.html", "404.html", "CNAME", ".nojekyll", "manifest.webmanifest", "sw.js", "robots.txt", "sitemap.xml",
            "icon-180.png", "icon-192.png", "icon-512.png", "icon-512-m.png", "og.png", "data.json", "data-accueil.json", "quarantaine.json",
            "polices/*", "css/*.css", "js/*.js", "a/**/*", "article/**/*", "joueur/**/*", "equipe/**/*", "fil/**/*", "radar/**/*",
            "stats/*.json", "stats/index.html", "videos/*.json", "photos/*.json", "audio/*.json", "audio/*.mp3",
            # aperçu temporaire de la refonte Mon NBA (à retirer après décision)
            "apercu-mon-nba.html", "apercu/*"]
shutil.rmtree(S, ignore_errors=True)
n = 0
for motif in AUTORISE:
    fichiers = [p for p in R.glob(motif) if p.is_file() and not p.is_symlink()]
    for p in fichiers:
        d = S / p.relative_to(R); d.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(p, d); n += 1
if not (S / "index.html").exists() or not (S / "data.json").exists():
    sys.exit("publication annulée : fichiers essentiels absents")
print(n, "fichiers publiés")
