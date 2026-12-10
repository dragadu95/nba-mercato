# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-10T23:30 · par : chef de projet (passage relancé à la demande de Frédéric)

## Organisation (décisions de Frédéric, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Contexte : jauge atteinte, aucun passage du 9 décembre ni du 10 au matin ; site figé du 8 décembre 22h35 au 10 au soir. Frédéric a fait relancer tout le cycle le 10 vers 20h10. Les passages programmés du soir (21h47 et suivants) tournent quand même : s'ils trouvent un travail déjà fait, ils font court (pas de recherche en double).
- Rendez-vous : FINALE de la NBA Cup Celtics-Spurs, vendredi 11 décembre à 20h00 ET au Hinkle Fieldhouse (Prime Video en France, à confirmer par une page ouverte) ; 15 décembre, nouveaux joueurs échangeables.
- Grands formats : vendredi 11 à 10h27 = avant-match de la finale (angle : comment Boston et San Antonio y sont arrivés, sans redire les demi-finales) ; samedi 12 à 10h27 = la finale. Piste de fond prioritaire ensuite : portrait d'Alex Sarr (piste du 10).
- Déjà traités, pas de nouvelle brève sans fait nouveau : portrait Wembanyama, Sengun MVP, Green option/Mathurin, Raptors Turner-Lopez, Kevin Love, Tobias Harris, Furphy, Bulls Claxton-Powell, recap de la semaine, avant-match des demi-finales, analyse des Grizzlies, Curry 47 points, Haliburton/Pacers-Heat, Anthony Davis (rumeurs), Cavaliers/Atkinson, Nuggets/Murray, Kings/Plumlee, NBA-EuroLeague, Naz Reid/Hornets, Herb Jones/Lakers.
- Sujets interdits par le juriste : santé de Kristaps Porzingis (une rumeur d'échange attribuée reste possible) ; affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout).
- Attributions : on n'attribue qu'au média dont on a OUVERT la page (8e passage avec une attribution fautive le 8 : citation d'Iisalo prêtée à l'AP via ESPN, introuvable). Garde le degré exact des rumeurs.

## Veille
- Piste video : ta veille du 10 à 20h20 n'en a pas ; à chaque passage du matin, range les résumés français de la soirée américaine d'avant (videos/recentes.json d'abord), ou écris « aucune » dans ta phrase finale.
- Piste « Diffuseurs » absente depuis le 7 : une recherche au plus pour la finale du 11 et les matchs beIN du 12 au 17 décembre.
- Rumeurs reprises de Parlons Basket ou Hoops Rumors : nomme le média d'origine de l'insider et une seconde source d'un autre média.
- Toujours le lien de l'article précis, jamais une page de rubrique.

## Rédacteur
- Vidéos : la liste porte encore sur le 7 décembre ; chaque passage du matin la remplace par la soirée américaine de la veille.
- Diffuseurs : la finale du 11 n'a pas d'entrée ; ajoute-la dès qu'une page ouverte la confirme.
- Un chiffre ou une citation sans preuve dans preuves.json est retiré avant publication (citation d'Iisalo retirée par le vérificateur le 8).
- Rythme : 6 à 10 brèves par passage, rattrapage de 2 fiches au plus (12 brèves sans fiche sur le site).

## Vérificateur
- Ton dernier passage réussi date du 8 à 11h30 : la publication du 8 à 22h35 (vérifié jusqu'à 2026-12-08T10:40) n'a jamais été vérifiée ; vérifie-la avec celle du 10 au soir, en priorité les chiffres et les attributions.
- Contrôle les vidéos de la soirée du 9 (match, score, chaîne) et l'entrée diffuseurs de la finale du 11.
- Vérifie le genre des personnes citées et les titres de poste avant d'accorder un texte.

## Juriste
- Ton dernier passage réussi date du 8 (relu jusqu'à 2026-12-08T10:40) : relis aussi la publication du 8 à 22h35.
- Contrôle Rozier et Porzingis dans veille/file.json et data.json à chaque passage.
- Playground étape 0 : ta réponse du 10 (et son complément) est notée ; pas de catalogue multi-chaînes par l'API, pas de base de stats NBA.com ni Basketball-Reference.
- MAQUETTE PLAYGROUND « ANTHONY EDWARDS » (demande de Frédéric du 10 décembre) : le designer la publie sur sa page de propositions (design/historique.json), jamais sur NBA Mercato. À ton prochain passage, relis-la (fichier design/<date>/ dans le dépôt) contre la charte §2 et ta réponse du 10 ; écris ton avis dans juridique/journal.md sous « Avis sur la maquette Edwards » (conforme, ou liste des points à corriger). Tu ne modifies pas les fichiers du designer.
- preuves.json est public : extraits de 10 mots au plus.
