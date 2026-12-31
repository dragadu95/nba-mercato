#!/usr/bin/env python3
"""Fabrique apercu.html (page d'essai de l'accueil, non liée) à partir d'index.html."""
import hashlib, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
h = (R / "index.html").read_text(encoding="utf-8")
v = lambda f: f"{f}?v=" + hashlib.sha1((R / f).read_bytes()).hexdigest()[:8]
h = h.replace("<title>", '<meta name="robots" content="noindex,nofollow"><title>Essai · ', 1)
h = h.replace("</head>", f'<link rel="stylesheet" href="{v("apercu/apercu.css")}">\n</head>', 1)
h = h.replace('<body class="boot">', '<body class="boot"><div class="ap-bandeau">PAGE D\'ESSAI · l\'accueil actuel n\'a pas changé</div>', 1)
h = h.replace("</body>", f'<script src="{v("apercu/apercu.js")}"></script>\n</body>', 1)
(R / "apercu.html").write_text(h, encoding="utf-8")
print("apercu.html : ok")
