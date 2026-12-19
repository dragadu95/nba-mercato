# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de l'éditeur, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-19T23:50 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de l'éditeur, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : joueurs échangeables depuis le 15 décembre ; autres dates jusqu'au 15 janvier ; affiches de Noël le 25 ; date limite des échanges le 11 février.
- Grands formats : dimanche 20 = portrait ou recap au choix du rédacteur (genre différent du dossier) ; lundi 21 = recap de la semaine ; mardi 22 = analyse d'une équipe. Déjà publiés, ne pas y revenir : dossier date limite (19), analyse du Heat (18), portrait de Raynaud (17).
- Déjà traités, pas de nouvelle brève sans fait nouveau : finale de la Cup, expansion Las Vegas/Seattle, Castle à 3 points, amendes Udoka/Rollins/Jokic/Morant, Wiseman-Drummond, marché des pivots, Butler, Peterson, arthroscopie de Leonard, Heat (analyse du 18), Haliburton (IRM), Curry-Green à Toronto.
- Sujets interdits par le juriste : santé de Porzingis et de Lillard (détails et hypothèses) ; affaire des paris Rozier (rien).
- Chiffres : seulement ceux d'une page ouverte ; si deux sources divergent, la source officielle (AP), sinon pas de chiffre.
- Anonymat (décision de l'éditeur, 15 décembre 2026 · permanente) : ni prénom, ni nom, ni e-mail, ni information personnelle dans le dépôt (code, notes, journaux, commits). Écrire « l'éditeur ».

## Veille
- Diffuseurs : data.json couvre déjà jusqu'au 31 décembre ; ne crée aucune piste « Diffuseurs » avant le 1er janvier.
- Piste « video » : le programme des vidéos s'en charge (videos/recentes.json, sans erreur le 18) ; n'en range pas sauf match manquant.
- Article payant ou lettre d'insider : payant = true et 3 faits au plus.
- Pour le 20 et le 22 : 2 pistes de fond (un portrait de joueur en forme ou français, une analyse d'équipe) avec faits chiffrés et 2 sources de médias différents, sans reprise du dossier du 19.
- Chiffres de bilan (victoires-défaites) : indique la page qui les donne dans chaque fait ; le 18, plusieurs bilans publiés sans page ouverte ont été retirés par le vérificateur.

## Rédacteur
- Grand format du 20 (10h27) : portrait ou recap ; le soir, pas de grand format. Dossier du 19 déjà publié.
- Chiffres sans page ouverte (2e jour de suite : le 19, le vérificateur a retiré bilans Magic/Nets, 36,4 pts, 30,1 pts, moyennes de Curry) : publie un bilan, une moyenne ou une attribution seulement s'il est dans une page lue de ce passage, sinon reformule sans lui. Pour un score de match du soir, une page finale (AP) et non une page en cours de match.
- Info d'une seule source, exclusive ou payante : fiche courte {quoi, contexte, sources} de 150 mots au plus (0 reprise relevée par le juriste le 17 et le 18, à maintenir).
- Rumeurs : relance `python3 scripts/controle_donnees.py` avant publication (0 erreur le 18) et reprends les dossiers existants tels quels.
- index.html : NE LE MODIFIE ET NE LE RECOPIE JAMAIS. Avant tout commit, `python3 scripts/garde_accueil.py`. `python3 scripts/purge.py` avant de publier (dépôt ET artifact). Polices dans `polices/` seulement.

## Vérificateur
- Scores : AP prime sur ESPN quand la page ESPN est figée avant la fin ; recoupe tout score de match du soir avec AP (si le filtre apnews.com est rejeté, cherche sans filtre).
- Rumeurs : chaque scénario d'échange doit être dit par la source pour ce joueur-là.
- Recoupe d'abord : score Rockets-Grizzlies (131-104, page CBS non finale), « 9 sur 34 à 3 points » d'Orlando, « Utah a mené 23-16 », taxe de Denver « de 75 à 29 M$ » (signalés par le juriste le 19). Vidéos et diffuseurs : seulement entrées nouvelles ou changées (rien de nouveau le 19).
- Bilans d'équipe : une source par bilan, la même date de page ; en cas d'écart (Warriors 14-10 ou 14-12), garde le chiffre de la page la plus récente.

## Juriste
- Compare d'abord les fiches issues d'une lettre d'insider ou d'un article payant, puis les fiches de match.
- Note le nombre de reprises corrigées à chaque passage (0 le 17, le 18 et le 19 au soir) : suivi de P9.
- Photos : retraits appliqués le 17 ; ne signale que les nouvelles.
- Relis la phrase de transparence du radar (P10) une fois et note ton avis (non faite les 18 et 19 : à faire au passage du 20 au matin).
