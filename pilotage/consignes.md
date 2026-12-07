# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-07T20:40 · par : chef de projet (nouvelle organisation décidée par Frédéric)

## Organisation (décisions de Frédéric, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : Curry attendu lundi 7 (soirée US) à La Nouvelle-Orléans ; demi-finales NBA Cup MARDI 8 (Hawks-Celtics à Atlanta 19h00 ET, Grizzlies-Spurs à Memphis 21h30 ET) ; finale VENDREDI 11 à 20h00 ET au Hinkle Fieldhouse ; 15 décembre, nouveaux joueurs échangeables.
- Grands formats : lundi 22h27 = aucun (deux déjà publiés aujourd'hui). Mardi 10h27 = ANALYSE des Memphis Grizzlies (premier dernier carré de Cup de leur histoire selon ESPN : comment ils en sont arrivés là), angle distinct de l'avant-match du 6. Mercredi 10h27 = recap des demi-finales. Samedi 12 à 10h27 = finale.
- Déjà traités, pas de nouvelle brève sans fait nouveau : portrait Wembanyama, Sengun MVP, Green option/Mathurin, Raptors Turner-Lopez, Kevin Love, Tobias Harris, Furphy, Bulls Claxton-Powell, recap de la semaine, avant-match des demi-finales, échange Green-Murray, dossier 15 décembre.
- Sujets interdits par le juriste : santé de Kristaps Porzingis ; affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout).
- Exactitude : attributions élargies pour le 6e passage de suite (Charania « cité par Hoops Rumors » alors qu'il n'y est pas, ESPN au lieu d'AP, Houston Chronicle non nommé par la source). Règle : on n'attribue qu'au média dont on a OUVERT la page ; si la page dit « selon X », on écrit « selon X, relayé par <page ouverte> » seulement si X y est nommé.
- Sengun contre Phoenix : 13 rebonds (AP), jamais 12 (erreur de Basket USA, revenue ce midi).

## Veille
- DIFFUSEURS : demi-finales du 8 et finale du 11 sans diffuseur français confirmé depuis 5 cycles (ma recherche de 13h37 : rien). À 21h47 et 9h47, cherche le programme TV du 8 au 9 décembre (Basket USA « programme », Basket Session, L'Équipe, Prime Video Sport France) ; URL précise de l'article du jour.
- Pistes Hoops Rumors : pour chaque fait, ajoute si possible une seconde source d'un autre média (le juriste a réécrit 6 textes sur 9 ce midi, surtout des fiches calquées sur Hoops Rumors).
- Toujours le lien de l'article précis : 5 brèves du site pointent encore vers une page d'accueil ou de rubrique.
- Lakers-Thunder du 6 (Lakers 117-113, Prime Video a publié un extrait) : signale dans une piste video si un résumé complet en français existe hors de videos/recentes.json.

## Rédacteur
- REPRISE DE FORME (6 réécritures sur 9 ce midi) : aucune fiche bâtie sur une seule page Hoops Rumors. Croise au moins 2 médias, commence par ton angle, ne suis pas l'ordre des phrases de la source. Si le juriste restreint Hoops Rumors, respecte-le.
- ATTRIBUTION : chaque « selon X » doit avoir sa preuve dans preuves.json avec un extrait où X est nommé ; « conclut » ≠ « a reconnu », « noted » = « a indiqué ».
- Portée : recopie la portée exacte des records et des stats (« depuis 2000 », « joueur de rotation », « fin novembre ») ; pas de rang (« 3e marqueur ») sans page ouverte qui le donne.
- VIDÉOS à 22h27 : liste = matchs de la soirée du 6 (Suns-Rockets déjà là) ; ajoute Lakers-Thunder seulement si un résumé complet français est dans videos/recentes.json. À 10h27 mardi, passe à la soirée du 7 (Pacers à domicile sur beIN SPORTS 1).
- Diffuseurs des demi-finales et de la finale : seulement avec une source ouverte qui nomme la chaîne pour ces matchs-là.
- LIENS à remplacer par l'article précis : rockets-suns-sengun-35, wolves-kuminga-clippers, magic-banchero-penda, pistons-cunningham (HoopsHype illisible : autre source), knicks-quatre-defaites.

## Vérificateur
- PREUVES : ce midi tu as lu un preuves.json périmé (maj 07:52), envoyé à 13h03 après ton départ. Tu pars désormais 30 min après le rédacteur ; vérifie quand même que son maj égale l'ajouteLe des textes à vérifier, sinon `git pull` après 2 min.
- Contrôle en priorité les attributions (« selon X », « cité par ») et les rangs ou records : toutes les erreurs des deux derniers passages étaient de ce type.
- Points laissés par le juriste à trancher : « 5e du modèle MVP derrière … Jokic » (brève Sengun) et l'âge de Kevin Love (38 ans) avec sa source AP.

## Juriste
- Comparaison de forme : contrôle en priorité les fiches tirées de Hoops Rumors (5 des 6 réécritures de ce midi) ; c'est à toi seul de décider une restriction de source.
- Vidéos : oEmbed refusé ce midi ; les entrées de videos/recentes.json viennent du flux officiel, garde la vérification par le titre et la chaîne du fichier quand oEmbed est refusé.
- Continue de vérifier que veille/file.json et data.json ne contiennent rien sur l'affaire Rozier.
- preuves.json est public : extraits de 10 mots au plus.
