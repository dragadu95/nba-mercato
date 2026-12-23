#!/usr/bin/env python3
"""Garde-fou : ni clé secrète ni coordonnée personnelle dans les fichiers suivis et le dernier commit.

N'affiche jamais la valeur trouvée : seulement le type et le fichier (ce journal est public).
TERMES_PRIVES (secret GitHub facultatif, un terme par ligne) : mots à ne jamais publier.
"""
import os
import re
import subprocess
import sys


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, check=True).stdout.decode("utf-8", "replace")


MOTIFS = {
    "clé Google": r"AIza[0-9A-Za-z_\-]{35}",
    "jeton GitHub": r"gh[pousr]_[A-Za-z0-9]{36}|github_pat_\w{60,}",
    "clé d'API IA": r"sk-(ant-)?[A-Za-z0-9_\-]{32,}",
    "clé AWS": r"AKIA[0-9A-Z]{16}",
    "clé privée": r"-----BEGIN [A-Z ]*PRIVATE KEY",
    "clé écrite en dur": r"(?i)(api[_-]?key|token|secret|balldontlie_key|api_sports_key)[\w]*[\"']?\s*[:=]\s*[\"'][A-Za-z0-9\-_]{24,}[\"']",
    "e-mail personnel": r"[A-Za-z0-9._%+\-]+@(gmail|outlook|hotmail|yahoo|orange|free|wanadoo|sfr|laposte|icloud|live|protonmail|proton)\.[a-z]{2,4}",
    "téléphone": r"(?<![\d.])(\+33[ .]?|0)[67]([ .]\d\d){4}(?![\d.])",
}
MOTIFS = {k: re.compile(v) for k, v in MOTIFS.items()}
termes = [t.strip() for t in os.environ.get("TERMES_PRIVES", "").splitlines() if len(t.strip()) >= 3]
if termes:
    MOTIFS["terme privé"] = re.compile(r"(?<![\w])(" + "|".join(map(re.escape, termes)) + r")(?![\w])", re.I)

alertes = []
for chemin in git("ls-files").splitlines():
    if chemin.endswith((".png", ".jpg", ".woff", ".mp3")):
        continue
    with open(chemin, encoding="utf-8", errors="replace") as f:
        contenu = f.read()
    alertes += [f"{nom} : {chemin}" for nom, r in MOTIFS.items() if r.search(contenu)]
dernier = git("log", "-1", "--format=%ae%n%ce%n%B")
alertes += [f"{nom} : dernier commit (auteur ou message)" for nom, r in MOTIFS.items() if r.search(dernier)]
if alertes:
    print("GARDE SECRETS : à retirer\n- " + "\n- ".join(alertes))
    sys.exit(1)
print("garde secrets : ok")
