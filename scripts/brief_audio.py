#!/usr/bin/env python3
"""Texte du brief audio du matin, SANS SPOIL : aucun score, aucun résultat, aucune performance chiffrée du match.
Contenu : à la une (si elle ne révèle pas de résultat), mercato et blessures récents, match à revoir (indice d'intérêt, sans score).
Écrit audio/brief.txt ; le workflow audio.yml en fait un fichier MP3 avec une voix libre (Piper)."""
import json, pathlib, re, sys, datetime as dt, zoneinfo

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from prononciation import prononcer, inconnus

R = pathlib.Path(__file__).resolve().parent.parent
D = json.load(open(R / "data.json", encoding="utf-8"))
try:
    INT = json.load(open(R / "stats" / "interet.json", encoding="utf-8")).get("nuits", {})
except Exception:  # noqa: BLE001
    INT = {}
PARIS = zoneinfo.ZoneInfo("Europe/Paris")
now = dt.datetime.now(PARIS)
SPN = re.compile(r"\b\d{2,3}\s?[-–]\s?\d{2,3}\b")
SPW = re.compile(r"\b(bat|battent|battu|battus|gagne|gagnent|s'impose|s'imposent|l'emporte|l'emportent|domine|dominent|plie|plient|écrase|écrasent|élimine|éliminent|remporte|remportent|victoire|défaite|perd|perdent|chute|tombe|renverse|punit|craque|buzzer|prolongation|expulsés?)\b", re.I)
PTS = re.compile(r"\b\d+\s?(points|pts|rebonds|passes)\b", re.I)


def sans_spoil(t):
    return not (SPN.search(t) or SPW.search(t) or PTS.search(t))


def cats(o):
    c = o.get("categories") if isinstance(o.get("categories"), list) else [o.get("categorie", "")]
    return [str(x) for x in c]


def parle(t):
    """Écriture pensée pour l'oreille : pas de sigles écrits, pas de symboles."""
    t = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]", "", t)
    for a, b in ((" M$", " millions de dollars"), (" Md$", " milliards de dollars"), ("$", " dollars"), (" Jr.", " junior"), (" Jr", " junior"), (" III", " trois"), ("%", " pour cent"), ("&", " et "), (" vs ", " contre "), ("…", ".")):
        t = t.replace(a, b)
    return re.sub(r"\s+", " ", t).strip()


A = [o for o in D["articles"] if o.get("fiche") or o.get("resume")]
A.sort(key=lambda o: (str(o.get("date")), str(o.get("ajouteLe") or "")), reverse=True)
recent = [o for o in A if str(o.get("date")) >= (now.date() - dt.timedelta(days=2)).isoformat()]
blocs = []

une = next((o for o in recent if o.get("une")), None)
if une and sans_spoil(une["titre"] + " " + une.get("resume", "")):
    blocs.append(("À la une", [parle(une["titre"] + ". " + une.get("resume", ""))]))

hors = [o for o in recent if o is not une and ("mercato" in cats(o) or "blessures" in cats(o)) and sans_spoil(o["titre"] + " " + o.get("resume", ""))][:3]
if hors:
    blocs.append(("Côté mercato et blessures", [parle(o["titre"] + ". " + o.get("resume", "")) for o in hors]))

nuits = sorted(INT)
if nuits:
    N = INT[nuits[-1]]
    top = sorted(N, key=lambda x: (x["niveau"], x["note"]), reverse=True)[:1]
    LV = {5: "Un match incontournable", 4: "Un excellent match", 3: "Un bon match", 2: "Un match dont le résumé suffit", 1: "Un match qui peut attendre"}
    for x in top:
        acc = x.get("accroche", "").strip().rstrip(".")
        if sans_spoil(acc) and x["niveau"] >= 3:
            blocs.append(("Le match à revoir", [parle(f"{x['ext'].split()[-1]} contre {x['dom'].split()[-1]}. {LV[x['niveau']]} : {acc[:1].lower() + acc[1:]}.")]))

mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
jours = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
txt = [f"Le brief NBA Mercato du {jours[now.weekday()]} {now.day} {mois[now.month - 1]}. Sans aucun score : tu gardes la surprise."]
for titre, L in blocs:
    txt.append(f"{titre}.")
    txt += L
txt.append("C'est tout pour ce brief. Les détails sont sur NBA Mercato. À demain.")
out = R / "audio"
out.mkdir(exist_ok=True)
lu = prononcer("\n\n".join(txt))
(out / "brief.txt").write_text(lu + "\n", encoding="utf-8")        # texte lu par la voix (noms à l'américaine)
(out / "brief_ecrit.txt").write_text("\n\n".join(txt) + "\n", encoding="utf-8")  # texte d'origine
ino = inconnus("\n\n".join(txt))
if ino:
    print("À vérifier à l'oreille (absents du dictionnaire) :", ", ".join(ino))
(out / "brief.json").write_text(json.dumps({"date": now.date().isoformat(), "mots": len(" ".join(txt).split()), "blocs": [b[0] for b in blocs]}, ensure_ascii=False), encoding="utf-8")
print(f"brief.txt : {len(' '.join(txt).split())} mots, blocs : {[b[0] for b in blocs]}")
