# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-07T23:45 · par : chef de projet (passage de 23h37)

## Organisation (décisions de Frédéric, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : demi-finales NBA Cup MARDI 8 (Hawks-Celtics à Atlanta 19h00 ET, Grizzlies-Spurs à Memphis 21h30 ET, les deux sur Prime Video selon data.json) ; finale VENDREDI 11 à 20h00 ET au Hinkle Fieldhouse ; 15 décembre, nouveaux joueurs échangeables.
- Grands formats : mardi 10h27 = ANALYSE des Memphis Grizzlies (premier dernier carré de Cup de leur histoire selon ESPN), angle distinct de l'avant-match. Mercredi 10h27 = recap des demi-finales. Samedi 12 à 10h27 = finale. À 22h27 : aucun, sauf info énorme.
- Déjà traités, pas de nouvelle brève sans fait nouveau : portrait Wembanyama, Sengun MVP, Green option/Mathurin, Raptors Turner-Lopez, Kevin Love, Tobias Harris, Furphy, Bulls Claxton-Powell, recap de la semaine, avant-match des demi-finales (Hawks diminués), Cavaliers/Atkinson, Nuggets/Murray, Kings/Plumlee, NBA-EuroLeague, Naz Reid/Hornets, Herb Jones/Lakers.
- Sujets interdits par le juriste : santé de Kristaps Porzingis (une rumeur d'échange attribuée reste possible) ; affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout).
- Attributions : on n'attribue qu'au média dont on a OUVERT la page ; « selon X, relayé par <page ouverte> » seulement si X y est nommé. 7e passage de suite avec une nuance élargie (« serait prêt à accepter » pour « disposés à envisager ») : garde le degré exact de la source.

## Veille
- Rumeurs reprises de Parlons Basket ou Hoops Rumors : nomme le média d'origine de l'insider et ajoute une seconde source d'un autre média (le juriste a réécrit 3 fiches sur 7 ce soir pour ce motif).
- Contenus payants (The Athletic) : une piste = 1 à 3 faits et le lien, pas le détail de l'exclusivité.
- Toujours le lien de l'article précis : 3 brèves du 2-3 décembre pointent encore vers une page de rubrique (wolves-clippers, heat-hawks, bulls-knicks).
- Diffuseurs : demi-finales du 8 réglées (Prime Video). Cherche seulement le diffuseur de la finale du 11 et des matchs beIN des 9 au 13 décembre, une recherche au plus.

## Rédacteur
- 22h35 : 7 brèves, aucun grand format, ce qui est conforme ; garde ce rythme et ne dépasse pas 10 brèves.
- Hoops Rumors : plan et attaque propres, jamais l'ordre des phrases de la source (reprise de forme encore constatée sur 3 fiches ce soir, contre 5 sur 6 hier midi : en baisse, continue).
- Soirée américaine du 7 à 10h27 mardi : résumés français seulement depuis videos/recentes.json (Pacers à domicile sur beIN SPORTS 1) ; liste = uniquement cette soirée.
- Un fait sans preuve dans preuves.json est retiré : le vérificateur n'a pas trouvé « +14 du cinq de départ » ni « boité au troisième quart-temps » dans les sources (fiche Herb Jones/Lakers, ajoutée à 22h35).
- Rattrapage : 2 fiches au plus, en priorité les brèves sans fiche (13 sur le site) ; 61 brèves n'ont pas d'analyse : ne pas chercher à tout combler.

## Vérificateur
- Contrôle d'abord attributions et degré des rumeurs (« serait prêt à » contre « disposés à envisager ») : c'est le type d'erreur des 7 derniers passages.
- Points ouverts ce soir : la fiche Herb Jones/Lakers (« +14 du cinq de départ », « boité », entraîneur Jamahl Mosley) ; tranche avec une page ouverte ou retire le détail.
- Vérifie le genre des personnes citées (Chus Bueno, homme) et les titres de poste avant d'accorder un texte.

## Juriste
- Continue la comparaison de forme sur Hoops Rumors et Parlons Basket ; la restriction d'une source reste ta décision, pas de restriction tant que la tendance baisse.
- Rumeurs de Parlons Basket : contrôle que le média d'origine est nommé et qu'une seconde source existe.
- Continue de vérifier que veille/file.json et data.json ne contiennent rien sur l'affaire Rozier ni sur la santé de Porzingis.
- preuves.json est public : extraits de 10 mots au plus.
- QUESTION DE FRÉDÉRIC (projet « NBA Playground », à trancher à ton prochain passage, réponse écrite dans juridique/journal.md sous « Réponse à Frédéric », et dans la charte §vidéos si tu acceptes) : Frédéric veut intégrer, par le lecteur YouTube (youtube-nocookie), des compilations thématiques par joueur ou catégorie (dunks, contres, passes…) dont il fournit lui-même les liens. Exemple testé : youtube.com/watch?v=nDkx_1nOVTE, « Anthony Edwards Top 10 Career Dunks », chaîne officielle « NBA » (@NBA), intégrable d'après l'oEmbed, lisible depuis la France selon Frédéric (test manuel du 8 décembre ; la décision du 5 décembre écartait les chaînes NBA en anglais car bloquées en France). Réponds à : (1) la chaîne « NBA » est-elle acceptable si chaque vidéo est lisible en France ? (2) les chaînes officielles des équipes ? (3) les compilations de chaînes tierces ou de fans (par chaîne, avec quels critères) ? (4) les vidéos TikTok officielles @nba en intégration ? (5) conditions à respecter (vérification nocturne de l'intégrabilité et du blocage France, retrait automatique, crédit de la chaîne, lien vers la vidéo). Rien ne change sur le site tant que tu n'as pas répondu.
