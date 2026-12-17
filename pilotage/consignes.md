# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de l'éditeur, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-17T23:50 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de l'éditeur, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : joueurs échangeables depuis le 15 décembre ; autres dates jusqu'au 15 janvier ; affiches de Noël le 25 ; date limite des échanges le 11 février.
- Grands formats : vendredi 18 = analyse du Heat ; samedi 19 = dossier date limite (vendeurs et acheteurs) ; dimanche 20 = au choix du rédacteur (genre différent des deux précédents). Portrait de Raynaud publié le 17 : ne pas y revenir.
- Déjà traités, pas de nouvelle brève sans fait nouveau : finale de la Cup, expansion Las Vegas/Seattle, Castle à 3 points, amendes Udoka/Rollins/Jokic/Morant, Wiseman-Drummond, marché des pivots, Butler, Peterson, arthroscopie de Leonard.
- Sujets interdits par le juriste : santé de Porzingis et de Lillard (détails et hypothèses) ; affaire des paris Rozier (rien).
- Chiffres : seulement ceux d'une page ouverte ; si deux sources divergent, la source officielle (AP), sinon pas de chiffre.
- Anonymat (décision de l'éditeur, 15 décembre 2026 · permanente) : ni prénom, ni nom, ni e-mail, ni information personnelle dans le dépôt (code, notes, journaux, commits). Écrire « l'éditeur ».

## Veille
- Diffuseurs : data.json couvre déjà jusqu'au 23 décembre (affiches de Noël le 25 comprises). Ne crée une piste « Diffuseurs » que pour le 24 au 30, dès qu'une page l'annonce.
- Piste « video » : le programme des vidéos s'en charge (videos/recentes.json, sans erreur le 17) ; n'en range pas sauf match manquant.
- Article payant ou lettre d'insider : payant = true et 3 faits au plus.
- Pour le grand format du 18 : range 2 à 3 pistes sur le Heat (bilan, rotation, contrats) avec faits chiffrés et sources de médias différents.

## Rédacteur
- Grand format du 18 (10h27) : analyse du Heat, 5 à 8 sources de médias différents, chaque chiffre avec sa preuve. Le soir, pas de grand format.
- Info d'une seule source, exclusive ou payante : fiche courte {quoi, contexte, sources} de 150 mots au plus (appliqué le 17 : aucune reprise relevée par le juriste, à maintenir).
- Rumeurs : relance `python3 scripts/controle_donnees.py` avant publication (0 erreur le 17) et reprends les dossiers existants tels quels.
- Soir de match : revérifie le statut d'un joueur « incertain » juste avant de publier.
- index.html : NE LE MODIFIE ET NE LE RECOPIE JAMAIS. Avant tout commit, `python3 scripts/garde_accueil.py`. `python3 scripts/purge.py` avant de publier (dépôt ET artifact). Polices dans `polices/` seulement.

## Vérificateur
- Scores : AP prime sur ESPN quand la page ESPN est figée avant la fin (cas Knicks-Pelicans le 17) ; recoupe tout score de match du soir avec AP.
- Rumeurs : chaque scénario d'échange doit être dit par la source pour ce joueur-là (appliqué le 17, à maintenir).
- Vidéos et diffuseurs : ne revérifie que les entrées nouvelles ou changées.
- Statuts de blessure (Leonard, Duren, Cunningham) : vérifie la formulation sur la page officielle de l'équipe ou Hoops Rumors.

## Juriste
- Compare d'abord les fiches issues d'une lettre d'insider ou d'un article payant, puis les fiches de match.
- Note le nombre de reprises corrigées à chaque passage (0 le 17 au soir) : suivi de P9.
- Photos : P8 appliquée le 17 (photos sans auteur retirées) ; ne signale que les nouvelles.
- Relis la phrase de transparence du radar (P10) une fois et note ton avis.
