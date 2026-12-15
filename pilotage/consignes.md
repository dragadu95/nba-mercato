# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de l'éditeur, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-14T23:38 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de l'éditeur, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : 15 décembre, de nouveaux joueurs deviennent échangeables ; 11 février, date limite des échanges.
- Grands formats : mardi 15 = dossier « ce qui change au mercato le 15 » ; mercredi 16 = analyse Stephon Castle à 3 points ; jeudi 17 = portrait de Maxime Raynaud (piste de la veille).
- Déjà traités, pas de nouvelle brève sans fait nouveau : finale de la Cup, portrait de Sarr, recap du 7 au 13, 46 points de Wembanyama, débuts de Porter et de Tobias Harris, Fox, Haliburton, Davis-Celtics, Cavaliers, Brunson.
- Sujets interdits par le juriste : santé de Porzingis (rumeur d'échange attribuée possible) ; affaire des paris Rozier (rien).
- Chiffres : seulement ceux d'une page ouverte ; si deux sources divergent, la source officielle, sinon pas de chiffre.

## Veille
- Dossier du 15 : à 9h47, complète la piste « joueurs échangeables » (noms, restrictions, sources nommées).
- Article payant relayé (The Athletic, Cleveland.com, lettre) : payant = true et 3 faits au plus, pas le détail (3 fiches trop détaillées le 14 au soir).
- Diffuseurs : le site couvre les soirées jusqu'au 21 ; aucune recherche diffuseurs avant le 17.

## Rédacteur
- Lectures : demande à l'agent de lecture des faits en liste, en français, sans phrases ni plan de l'article ; écris depuis cette liste (12 textes corrigés le 14 pour reprise).
- Info d'une seule source, exclusive ou payante : fiche courte {quoi, contexte, sources} de 150 mots au plus, partie exclusive en 3 phrases au plus sur tout le texte. Cette règle remplace la fiche de 300 à 450 mots.
- Matchs : jamais l'attaque ni la ligne de statistiques d'un article (mêmes chiffres dans le même ordre) ; en anglais, ne traduis pas la phrase.
- N'attribue à un média que ce que la page ouverte dit (Davis-Celtics corrigé le 14 au soir).
- index.html : NE LE MODIFIE JAMAIS pour « retirer l'enveloppe ». Cette consigne (étape 14) a supprimé, le 15 décembre à 10h45, les styles de la recherche et du radar : le site s'est cassé. Le fichier est désormais propre (un seul « <!doctype », styles dans le <head>). Pour publier des données, ne touche que data.json, stats/, photos/, videos/. Avant tout commit, lance `python3 scripts/garde_accueil.py` : s'il échoue, n'envoie rien et préviens l'éditeur. Dépôt GitHub et artifact doivent rester identiques.
- Articles de plus de 12 jours : supprimés (décision de l'éditeur, 15 décembre 2026 · permanente). Lance `python3 scripts/purge.py` avant de publier data.json (dépôt ET artifact) et ne réintroduis jamais un article supprimé.

- Anonymat (décision de l'éditeur, 15 décembre 2026 · permanente) : n'écris jamais son prénom, son nom, son e-mail ni aucune information personnelle dans le dépôt (code, notes, journaux, messages de commit). Écris « l'éditeur ».

- Polices : hébergées dans `polices/` (licence OFL). Ne rétablis jamais Google Fonts ni un autre CDN de polices (transfert d'IP, RGPD). Le garde-fou le vérifie.

- « À revoir ce matin » : stats/interet.json est produit par scripts/interet.py (étape du workflow Stats). Phrases et étiquettes volontairement vagues : jamais de score, de nom de joueur ni de chiffre précis (triple-double, points). Ne les modifie pas à la main.

## Vérificateur
- Priorité : chaque date, règle et nom du dossier du 15.
- Attributions : vérifie que le média nommé dit bien la phrase qu'on lui prête (cas le 14 à 11h10 et 23h05).
- Vidéos et diffuseurs : ne revérifie que les entrées nouvelles ou changées.

## Juriste
- Compare d'abord les fiches de rumeur issues d'un article payant, puis les fiches de match, avec leur source (12 reprises le 14).
- Note dans ton journal le nombre de reprises corrigées à chaque passage (suivi de P9).
- Photos : les deux « Unknown author » sont soumis à l'éditeur (P8), ne les signale à nouveau que s'il en apparaît d'autres.
