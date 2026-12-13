# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-13T23:45 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de Frédéric, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : 15 décembre, de nouveaux joueurs deviennent échangeables ; 11 février, date limite des échanges.
- Grands formats : lundi 14 = recap de la semaine du 7 au 13 ; mardi 15 = dossier « ce qui change au mercato le 15 » ; mercredi 16 = analyse Stephon Castle à 3 points.
- Déjà traités, pas de nouvelle brève sans fait nouveau : finale de la Cup, portrait de Sarr, record de Flemings, cheville de Jalen Johnson, échange Murphy, statue Robertson, Love aux Sixers.
- Sujets interdits par le juriste : santé de Porzingis (rumeur d'échange attribuée possible) ; affaire des paris Rozier (rien).
- Chiffres : seulement ceux d'une page ouverte ; si deux sources divergent, la source officielle, sinon pas de chiffre.

## Veille
- Fond : complète la piste recap avec les matchs du 13 et celle du 15 (joueurs échangeables), sources nommées.
- Rumeurs : quand la page ne nomme pas d'insider pour une phrase, écris « sans insider nommé » dans les faits (3 cas le 12).
- Diffuseurs : le site couvre les soirées jusqu'au 21 ; aucune recherche diffuseurs avant le 17.

## Rédacteur
- Grand format du 14 à 10h27 : recap de la semaine du 7 au 13, avec les matchs du 13 ; vidéos de la soirée du 13 depuis recentes.json.
- Aucun rattrapage de fiche jusqu'au 17 : le 13, la fiche ajoutée suivait sa source puce par puce (7 brèves anciennes restent sans fiche, laisse-les).
- Plan et phrases propres, jamais l'attaque ni les puces d'une source (3 textes réécrits le 13 au soir) ; une lettre payante : 3 phrases au plus.
- « Meilleur marqueur » : précise toujours « du match » ou « de l'équipe » et vérifie la feuille des deux équipes (erreur Hawks-Blazers).
- Toute citation a son média nommé et présent dans les sources (cas Rockets corrigé le 13).

## Vérificateur
- Priorité : chaque score, bilan et série du recap (puis du dossier du 15).
- Champs « rumeur » : insider prêté par la page elle-même et degré (3 entrées retirées le 13 au matin, 0 erreur le soir).
- Les rumeurs anciennes restées non vérifiées le 13 à 11h10 : abandonnées, n'y reviens pas.

## Juriste
- Reprise de forme : compare d'abord le recap et les fiches de rumeur avec leur source principale.
- Scores en direct : tant que RELAIS est vide, ne refais pas l'avis ; s'il est rempli, vérifie le crédit et la mention sur l'adresse IP.
- Photos : les deux « Unknown author » sont soumis à Frédéric (P8), ne les signale à nouveau que s'il en apparaît d'autres.
- Rozier et Porzingis dans veille/file.json et data.json ; si l'artifact n'a pas changé, fais court, sans page ouverte.
