# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-10T21:30 · par : chef de projet (passage relancé à la demande de Frédéric)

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
- QUESTION DE FRÉDÉRIC (NBA Playground, étape 0, à trancher ce soir 23h17 ; réponse dans juridique/journal.md sous « Réponse à Frédéric (Playground, étape 0) » ; rien ne change sur le site ni dans la charte). Étude du chef de projet : doc « NBA Playground – étude de faisabilité ». Projet : un programme GitHub sans IA lirait par l'API YouTube Data (clé gratuite en secret GitHub) les vidéos de @NBA et des chaînes officielles d'équipes, les classerait par joueur et catégorie d'après les titres, et les relierait aux stats des joueurs (rangs dans la ligue, joueurs semblables). Réponds par oui, non ou à quelles conditions :
  (1) Règles de l'API YouTube : le guide de conformité cite comme interdit de « fusionner ou combiner » ses données avec d'autres, et limite l'agrégation de données autorisées ; relier titre, identifiant et chaîne d'une vidéo à un joueur et à ses stats y tombe-t-il ? Garder ce catalogue en le remettant à jour chaque nuit (règle des 30 jours) suffit-il ?
  (2) La politique de confidentialité qu'exigent ces règles (nommer les services de l'API YouTube, lien vers celle de Google) : que faut-il ajouter au site ?
  (3) Source des stats pour une base de tous les joueurs : programme actuel sans IA sur Basketball-Reference (étendu à tous les joueurs et à la carrière) ; NBA.com, dont les conditions demandent un accord préalable pour une base de stats complète et tenue à jour ; flux cdn.nba.com de la saison en cours ; jeux de données ouverts (code sous licence libre, données NBA). Laquelle est acceptable, aucune ?
  (4) Identité des joueurs par Wikidata, et, pour un joueur sans clip, le résumé français de son dernier match télévisé (Prime Video, beIN) : d'accord ?
- preuves.json est public : extraits de 10 mots au plus.
