# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de l'éditeur, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-16T23:55 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de l'éditeur, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : depuis le 15 décembre, des joueurs de plus sont échangeables ; autres dates jusqu'au 15 janvier ; affiches de Noël le 25 ; date limite des échanges le 11 février.
- Grands formats : jeudi 17 = portrait de Maxime Raynaud ; vendredi 18 = analyse du Heat ; samedi 19 = dossier date limite (vendeurs et acheteurs).
- Déjà traités, pas de nouvelle brève sans fait nouveau : finale de la Cup, expansion Las Vegas/Seattle, Castle à 3 points, amendes Udoka/Rollins, Wiseman-Drummond, marché des pivots, Butler, Peterson.
- Sujets interdits par le juriste : santé de Porzingis et de Lillard (détails et hypothèses) ; affaire des paris Rozier (rien).
- Chiffres : seulement ceux d'une page ouverte ; si deux sources divergent, la source officielle, sinon pas de chiffre.
- Anonymat (décision de l'éditeur, 15 décembre 2026 · permanente) : ni prénom, ni nom, ni e-mail, ni information personnelle dans le dépôt (code, notes, journaux, commits). Écrire « l'éditeur ».

## Veille
- Article payant ou lettre d'insider : payant = true et 3 faits au plus (encore 2 textes repris par le juriste le 16 au soir).
- Diffuseurs : le champ couvre jusqu'au 21 ; à partir du 17, une piste « Diffuseurs » pour le 22 au 28.
- « The Christmas Day » de beinsports.com liste une ancienne saison : ne pas l'utiliser.

## Rédacteur
- AVANT de publier au prochain passage : les dossiers de rumeur corrigés dans le dépôt le 16 à 23h12 ne sont pas dans l'artifact. Pour les 4 brèves ci-dessous, remplace le champ rumeur par celui de data.json du dépôt (lu après git pull, avant toute copie) : 2026-12-11-nets-murphy-poole-pelicans-porter-echange, 2026-12-11-pacers-marche-arriere-walker-sheppard-quenton-jackson, 2026-12-08-pelicans-zion-intouchable-murphy-jones-poole-offres, 2026-12-12-pelicans-nets-echange-officiel-jones-mathurin.
- Dans la brève 2026-12-16-marche-pivots-lopez-smith-knicks-lakers-spurs, le dossier « raptors-brook-lopez » devient « clippers-brook-lopez » (même histoire déjà suivie ; erreur de scripts/controle_donnees.py). Lance ce contrôle avant de publier.
- Soir de match : revérifie le statut d'un joueur « incertain » juste avant de publier (Curry était déjà forfait le 16 à 22h45).
- Info d'une seule source, exclusive ou payante : fiche courte {quoi, contexte, sources} de 150 mots au plus, partie exclusive en 3 phrases au plus (2 reprises corrigées le 16 au soir). Cette règle remplace la fiche de 300 à 450 mots.
- Demande à l'agent de lecture des faits en liste, sans phrases ni plan de l'article ; écris depuis cette liste.
- index.html : NE LE MODIFIE ET NE LE RECOPIE JAMAIS. Avant tout commit, `python3 scripts/garde_accueil.py` ; s'il échoue, n'envoie rien.
- Articles de plus de 12 jours supprimés (décision de l'éditeur · permanente) : `python3 scripts/purge.py` avant de publier (dépôt ET artifact).
- Polices dans `polices/` seulement, jamais de CDN. stats/interet.json : ne pas le modifier à la main.

## Vérificateur
- Signalé par le juriste le 16 : dans 2026-12-16-clippers-strus-brook-lopez-echanges-attendus-siegel, la demande d'un premier tour pour Lopez (attribuée à LA Sports Report) n'a pas été retrouvée : vérifie ou retire.
- Après le rédacteur : contrôle que les 5 brèves dont le dossier de rumeur devait changer (voir sa section) sont bien à jour.
- Rumeurs : chaque scénario d'échange doit être dit par la source pour ce joueur-là.
- Vidéos et diffuseurs : ne revérifie que les entrées nouvelles ou changées.

## Juriste
- Compare d'abord les fiches issues d'une lettre d'insider ou d'un article payant (2 reprises le 16 au soir), puis les fiches de match.
- Note le nombre de reprises corrigées à chaque passage (suivi de P9).
- Photos : Missi (TigerNet) et les deux « Unknown author » sont soumis à l'éditeur (P8), ne signale que les nouveaux.
