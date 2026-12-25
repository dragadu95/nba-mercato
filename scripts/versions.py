#!/usr/bin/env python3
"""Met dans index.html l'empreinte de chaque fichier css/ et js/ (?v=…) : un navigateur ne mélange jamais
une ancienne et une nouvelle version. À lancer après toute modification ; --verifier contrôle sans écrire."""
import hashlib, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
page = (R / "index.html").read_text(encoding="utf-8")
REF = re.compile(r'((?:href|src)=")((?:css|js)/[\w-]+\.(?:css|js))(?:\?v=\w+)?(")')
refs = [m.group(2) for m in REF.finditer(page)]
erreurs = [f"fichier appelé mais absent : {f}" for f in refs if not (R / f).is_file()]
presents = sorted(p.relative_to(R).as_posix() for d in ("css", "js") for p in (R / d).glob("*." + d))
erreurs += [f"fichier présent mais jamais appelé : {f}" for f in presents if f not in refs]
if erreurs:
    sys.exit("\n".join(erreurs))
neuve = REF.sub(lambda m: m.group(1) + m.group(2) + "?v=" + hashlib.sha1((R / m.group(2)).read_bytes()).hexdigest()[:8] + m.group(3), page)
if "--verifier" in sys.argv:
    if neuve != page:
        sys.exit("versions à mettre à jour : python3 scripts/versions.py")
else:
    (R / "index.html").write_text(neuve, encoding="utf-8")
print("versions : ok")
