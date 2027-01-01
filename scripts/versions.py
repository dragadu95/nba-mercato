#!/usr/bin/env python3
"""Met dans index.html l'empreinte de chaque fichier css/ et js/ (?v=…) : un navigateur ne mélange jamais
une ancienne et une nouvelle version. À lancer après toute modification ; --verifier contrôle sans écrire."""
import hashlib, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
# relais : sa version est l'empreinte de son code (ligne VERSION mise à part) ; le contrôle en ligne la compare
W = R / "relais/worker.js"
code = W.read_text(encoding="utf-8")
LIGNE = re.compile(r'^const VERSION = "[^"]*";$', re.M)
if not LIGNE.search(code):
    sys.exit("relais/worker.js : ligne « const VERSION » absente")
code_neuf = LIGNE.sub('const VERSION = "%s";' % hashlib.sha1(LIGNE.sub("", code).encode()).hexdigest()[:8], code)
page = (R / "index.html").read_text(encoding="utf-8")
REF = re.compile(r'((?:href|src)=")((?:css|js)/[\w-]+\.(?:css|js))(?:\?v=\w+)?(")')
refs = [m.group(2) for m in REF.finditer(page)]
erreurs = [f"fichier appelé mais absent : {f}" for f in refs if not (R / f).is_file()]
presents = sorted(p.relative_to(R).as_posix() for d in ("css", "js") for p in (R / d).glob("*." + d))
erreurs += [f"fichier présent mais jamais appelé : {f}" for f in presents if f not in refs]
if erreurs:
    sys.exit("\n".join(erreurs))
# préchargement : sans lui, le navigateur télécharge les scripts de fin de page presque un par un (environ 3 fois plus lent).
# La liste suit les balises <script> : rien à tenir à la main.
PRE = re.compile(r"<!--prechargement-->.*?<!--/prechargement-->", re.S)
scripts = re.findall(r'<script src="(js/[^"]+)"></script>', page)
bloc = "<!--prechargement-->" + "".join(f'<link rel="preload" href="{u}" as="script">' for u in scripts) + "<!--/prechargement-->"
if PRE.search(page):
    page_pre = PRE.sub(lambda m: bloc, page)
else:
    sys.exit("index.html : repère <!--prechargement--> absent")
neuve = REF.sub(lambda m: m.group(1) + m.group(2) + "?v=" + hashlib.sha1((R / m.group(2)).read_bytes()).hexdigest()[:8] + m.group(3), page_pre)
if "--verifier" in sys.argv:
    if neuve != page or code_neuf != code:
        sys.exit("versions à mettre à jour : python3 scripts/versions.py")
else:
    (R / "index.html").write_text(neuve, encoding="utf-8")
    W.write_text(code_neuf, encoding="utf-8")
print("versions : ok")
