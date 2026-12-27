#!/usr/bin/env python3
"""Photos d'article : la règle Python (pages statiques) et la règle JavaScript (site) donnent le même sujet.
python3 -I scripts/test_sujets.py"""
import json, pathlib, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
from sujets import sujets, partagees, meme

P, G, B, T, W = "Darryn Peterson", "Josh Green", "Jalen Brunson", "Karl-Anthony Towns", "Victor Wembanyama"
CAS = [
    ("Jazz : Darryn Peterson absent une semaine de plus", [P, G], [P]),
    ("Sans Brunson, les Knicks s'imposent grâce à Towns", [B, T], [T]),
    ("Sans Brunson, les Knicks s'imposent", [B, T], [T]),
    ("Les Spurs enchaînent une sixième victoire", [W, G], [W]),
    ("Wembanyama et Towns se répondent", [T, W], [T, W]),
    ("Knicks : Brunson forfait", [B, T], [B]),
]
js = (R / "js/photos.js").read_text(encoding="utf-8")
corps = js[js.index("function sujets(o){"):js.index("function phPool(o){")]
prog = corps + "\nconsole.log(JSON.stringify(%s.map(o=>sujets(o))))" % json.dumps([{"titre": t, "joueurs": j} for t, j, _ in CAS])
J = json.loads(subprocess.run(["node", "-e", prog], capture_output=True, text=True, check=True).stdout)
echecs = []
for (t, j, attendu), sjs in zip(CAS, J):
    spy = sujets({"titre": t, "joueurs": j})
    if spy != attendu or sjs != attendu:
        echecs.append(f"{t} : attendu {attendu}, python {spy}, js {sjs}")
A = json.loads((R / "data.json").read_text(encoding="utf-8"))["articles"]
prog = corps + "\nconst A=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(JSON.stringify(A.map(o=>sujets(o))))"
J = json.loads(subprocess.run(["node", "-e", prog], input=json.dumps(A), capture_output=True, text=True, check=True).stdout)
echecs += [f"écart sur {a['id']} : python {sujets(a)}, js {s}" for a, s in zip(A, J) if sujets(a) != s]
PT = json.loads((R / "photos/joueurs.json").read_text(encoding="utf-8"))["joueurs"]
ecartees = partagees(PT)
a, b = js.index("let PHM="), js.index("function photosOf(n){")
prog = "const PT=JSON.parse(require('fs').readFileSync(0,'utf8'));" + js[a:b] + "console.log(JSON.stringify([...phPartagees()]))"
J = json.loads(subprocess.run(["node", "-e", prog], input=json.dumps(PT), capture_output=True, text=True, check=True).stdout)
if set(J) != ecartees:
    echecs.append(f"photos partagées : écart python / js ({len(ecartees)} contre {len(J)})")
if not meme("Cam Johnson", "Cameron Johnson") or meme("Ausar Thompson", "Amen Thompson") or meme("Jalen Green", "Josh Green"):
    echecs.append("comparaison de noms : mauvais résultat")
print(f"Photos à plusieurs joueurs écartées : {len(ecartees)}")
for e in echecs:
    print("ÉCHEC", e)
print(f"Sujets des photos : {len(CAS)} cas et {len(A)} articles comparés, {len(echecs)} écart(s)")
sys.exit(1 if echecs else 0)
