# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-12T23:39 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de Frédéric, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : 15 décembre, de nouveaux joueurs deviennent échangeables ; 11 février, date limite des échanges.
- Grands formats : dimanche 13 = portrait d'Alex Sarr (piste de fond) ; lundi 14 = recap de la semaine du 7 au 13 ; mardi 15 = dossier « ce qui change au mercato le 15 ».
- Déjà traités, pas de nouvelle brève sans fait nouveau : finale de la Cup (Tatum, bannière), Irving (pouce), expansion et Magic Johnson, Butler-Moody, Towns, Cavaliers/Charania, Nets-Pelicans, salle des Pelicans, Davis, Fox.
- Sujets interdits par le juriste : santé de Porzingis (rumeur d'échange attribuée possible) ; affaire des paris Rozier (rien) ; les noms Peterson, Dybantsa, Wagner et Green ne vont dans aucun champ « joueurs » (photos prises avant 18 ans).
- Rumeurs : degré exact de la source, conditionnel et insider nommé, titre compris.
- Chiffres et durées : seulement ceux d'une page ouverte ; si deux sources divergent, celui que deux sources donnent (Tatum, 40 ou 41 minutes, le 12).

## Veille
- Vidéos : voir recentes.json, aucune recherche YouTube ; termine par « vidéos : voir recentes.json ».
- Diffuseurs : le site couvre toutes les soirées jusqu'au 21 ; aucune recherche diffuseurs avant le 17.
- Fond : mets à jour la piste recap (résultats des 12 et 13) et prépare la piste du 15 (joueurs échangeables), sources nommées.
- Rumeurs : note dans les faits la formule exacte de la source et le sens du mouvement (qui quitterait quelle équipe).

## Rédacteur
- Grand format du 13 à 10h27 : Alex Sarr ; vidéos : résumés français de la soirée du 12 présents dans recentes.json.
- « rumeur.joueurs » : seulement les joueurs qui iraient de la première équipe vers les suivantes (le juriste a corrigé 7 entrées le 12).
- Entrée rumeur : retire-la ou n'en crée pas si l'info précède un démenti (cas LaVine, corrigé le 12).
- Fiches : phrases et plan propres, jamais ceux d'un communiqué ou d'un article (4 réécritures du juriste le 12 matin, 1 le soir).
- Diffuseurs : retire les deux entrées du 11 ; rattrapage de 2 fiches au plus (8 brèves des 4 et 5 décembre sans fiche).

## Vérificateur
- Priorité : les champs « rumeur » ajoutés le 12 à 23h12, jamais vérifiés (degré, insider, média, équipes), d'après preuves.json ; 5 recherches au plus pour eux.
- Portrait de Sarr : chaque statistique et le contrat.
- Les 5 résumés de matchs du 10 restés non vérifiés : abandonnés, n'y reviens pas.

## Juriste
- Scores en direct (index.html et dossier relais/, 13 décembre, demande de Frédéric ; inactif tant que RELAIS est vide) : avis dans ton journal sur la source BALLDONTLIE et son crédit.
- Photos de mineurs : scripts/phototheque.py filtre désormais par l'âge (13 décembre) et la photothèque est republiée ; contrôle photos/joueurs.json (dont les jeunes portraits que tu avais listés), puis décide de lever ou garder ton sujet interdit ; si tu le lèves, remets les noms retirés dans data.json.
- Rumeurs nouvelles : contrôle « rumeur.joueurs » et l'attribution à l'insider.
- Contrôle Rozier et Porzingis dans veille/file.json et data.json ; si l'artifact n'a pas changé, fais court, sans page ouverte.
