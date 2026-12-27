#!/usr/bin/env python3
"""Attribution des rumeurs du Radar : l'insider affiché doit être justifié par le texte de l'article.

Trois règles, sans IA ni appel externe :
1. un insider est nommé nulle part dans l'article → attribution non justifiée ;
2. le titre (ou, à défaut, la phrase qui parle de cette piste) porte le nom d'un autre journaliste,
   et la rumeur n'a pas de résumé propre nommant son insider → attribution douteuse ;
3. « attribution » : « incertaine » → la source est annoncée comme non précisée.
Une rumeur douteuse reste au Radar, affichée « Source non précisée » : on n'invente jamais."""
import json, re, unicodedata

SUFFIXES = {"jr", "sr", "ii", "iii", "iv"}
MEDIAS = ["The Athletic", "ESPN", "The Stein Line", "HoopsHype", "Sports Illustrated", "SNY", "ClutchPoints",
          "Heavy", "The Ringer", "Yahoo", "Sportsnet", "Times-Picayune", "New York Post", "The Oklahoman"]


def plat(t):
    return unicodedata.normalize("NFD", str(t or "")).encode("ascii", "ignore").decode().lower()


def famille(nom):
    m = [x for x in re.findall(r"[a-z]+", plat(nom)) if x not in SUFFIXES]
    return m[-1] if m else ""


def liste(r):
    return [] if not r else (r if isinstance(r, list) else [r])


def textes(a):
    f = a.get("fiche") or {}
    return [a.get("titre"), a.get("resume"), f.get("quoi"), f.get("contexte"), f.get("analyse"), f.get("suite"),
            json.dumps(a.get("papier") or "", ensure_ascii=False)] + [x.get("resume") for x in liste(a.get("rumeur"))]


def journalistes(articles):
    """Noms complets connus : les insiders déjà crédités, et ceux présentés avec leur média dans un texte."""
    J = {x.get("insider") for a in articles for x in liste(a.get("rumeur")) if x.get("insider")}
    medias = "|".join(map(re.escape, MEDIAS))
    motif = re.compile(r"\b([A-Z][\w'’.-]+ [A-Z][\w'’-]+)(?: \(|, qui suit [^.,]{0,40}? pour | de )(?:%s)\b" % medias)
    for a in articles:
        for t in textes(a):
            J.update(motif.findall(str(t or "")))
    return {j for j in J if j and len(j.split()) > 1 and famille(j)}


def nommes(texte, J, joueurs):
    """Journalistes nommés dans un texte (nom complet, ou nom de famille qu'aucun joueur cité ne porte)."""
    t, pris = plat(texte), {famille(j) for j in joueurs}
    return {famille(j) for j in J if re.search(r"\b%s\b" % re.escape(plat(j)), t)
            or (famille(j) not in pris and re.search(r"\b%s\b" % famille(j), t))}


def motif_doute(a, r, J):
    ins = str(r.get("insider") or "")
    if r.get("attribution") == "incertaine":
        return "attribution annoncée incertaine"
    if not ins:
        return "aucun insider"
    nom = famille(ins)
    if not re.search(r"\b%s\b" % nom, plat(" ".join(str(t or "") for t in textes(a)))):
        return "insider nommé nulle part dans l'article"
    if re.search(r"\b%s\b" % nom, plat(r.get("resume"))):
        return None
    joueurs = list(a.get("joueurs") or []) + list(r.get("joueurs") or [])
    # phrases des faits (« quoi ») qui parlent de cette piste : club visé, sinon joueur
    visees = (r.get("equipes") or [])[1:]
    noms = visees or r.get("joueurs") or r.get("equipes") or []
    cibles = [famille(x) for x in noms]
    if visees:  # un club est aussi désigné par sa ville : « Golden State », « Boston »
        cibles += [plat(x.rsplit(" ", 2 if x.endswith("Trail Blazers") else 1)[0]) for x in visees]
    f = a.get("fiche") or {}
    faits = [p for p in re.split(r"(?<=[.!?])\s+|\n", str(f.get("quoi") or a.get("resume") or ""))
             if any(re.search(r"\b%s\b" % c, plat(p)) for c in cibles if c)]
    if any(re.search(r"\b%s\b" % nom, plat(p)) for p in faits):
        return None
    tete = nommes(a.get("titre"), J, joueurs)
    if not tete:
        tete = next((n for n in (nommes(p, J, joueurs) for p in faits) if n), set())
    if tete and nom not in tete:
        return "l'article attribue l'information à un autre journaliste"
    return None


def douteuses(articles):
    """{identifiant d'article: {insider: motif}} pour les seules rumeurs à ne pas attribuer."""
    J, out = journalistes(articles), {}
    for a in articles:
        for r in liste(a.get("rumeur")):
            m = motif_doute(a, r, J)
            if m and a.get("id") and r.get("type") != "sanction":
                out.setdefault(a["id"], {})[str(r.get("insider") or "")] = m
    return out
