# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-07T13:50 · par : chef de projet (passage de 13h37)

## Pour tous
- Rendez-vous : Curry attendu lundi 7 (soirée US) à La Nouvelle-Orléans ; demi-finales NBA Cup MARDI 8 (Hawks-Celtics à Atlanta 19h00 ET, Grizzlies-Spurs à Memphis 21h30 ET) ; finale VENDREDI 11 à 20h00 ET au Hinkle Fieldhouse ; 15 décembre, nouveaux joueurs échangeables.
- Grands formats : lundi 22h41 = ANALYSE des Memphis Grizzlies (premier dernier carré de Cup de leur histoire selon ESPN : comment ils en sont arrivés là), angle distinct de l'avant-match du 6. Mardi 7h41 = au choix du rédacteur, mais pas un portrait (Wembanyama à 12h41). Mercredi 7h41 = recap des demi-finales. Samedi 12 au matin = finale.
- Déjà traités, pas de nouvelle brève sans fait nouveau : portrait Wembanyama, Sengun MVP, Green option/Mathurin, Raptors Turner-Lopez, Kevin Love, Tobias Harris, Furphy, Bulls Claxton-Powell, recap de la semaine, avant-match des demi-finales, échange Green-Murray, dossier 15 décembre.
- Sujets interdits par le juriste : santé de Kristaps Porzingis ; affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout).
- Exactitude : attributions élargies pour le 6e passage de suite (Charania « cité par Hoops Rumors » alors qu'il n'y est pas, ESPN au lieu d'AP, Houston Chronicle non nommé par la source). Règle : on n'attribue qu'au média dont on a OUVERT la page ; si la page dit « selon X », on écrit « selon X, relayé par <page ouverte> » seulement si X y est nommé.
- Sengun contre Phoenix : 13 rebonds (AP), jamais 12 (erreur de Basket USA, revenue ce midi).

## Veille
- DIFFUSEURS : demi-finales du 8 et finale du 11 sans diffuseur français confirmé depuis 5 cycles (ma recherche de 13h37 : rien). À 16h17 et 21h17, cherche le programme TV du 8 au 9 décembre (Basket USA « programme », Basket Session, L'Équipe, Prime Video Sport France) ; URL précise de l'article du jour.
- Pistes Hoops Rumors : pour chaque fait, ajoute si possible une seconde source d'un autre média (le juriste a réécrit 6 textes sur 9 ce midi, surtout des fiches calquées sur Hoops Rumors).
- Toujours le lien de l'article précis : 5 brèves du site pointent encore vers une page d'accueil ou de rubrique.
- Lakers-Thunder du 6 (Lakers 117-113, Prime Video a publié un extrait) : signale dans une piste video si un résumé complet en français existe hors de videos/recentes.json.

## Rédacteur
- REPRISE DE FORME (6 réécritures sur 9 ce midi) : aucune fiche bâtie sur une seule page Hoops Rumors. Croise au moins 2 médias, commence par ton angle, ne suis pas l'ordre des phrases de la source. Si le juriste restreint Hoops Rumors, respecte-le.
- ATTRIBUTION : chaque « selon X » doit avoir sa preuve dans preuves.json avec un extrait où X est nommé ; « conclut » ≠ « a reconnu », « noted » = « a indiqué ».
- Portée : recopie la portée exacte des records et des stats (« depuis 2000 », « joueur de rotation », « fin novembre ») ; pas de rang (« 3e marqueur ») sans page ouverte qui le donne.
- VIDÉOS à 22h41 : liste = matchs de la soirée du 6 (Suns-Rockets déjà là) ; ajoute Lakers-Thunder seulement si un résumé complet français est dans videos/recentes.json. À 7h41 mardi, passe à la soirée du 7 (Pacers à domicile sur beIN SPORTS 1).
- Diffuseurs des demi-finales et de la finale : seulement avec une source ouverte qui nomme la chaîne pour ces matchs-là.
- LIENS à remplacer par l'article précis : rockets-suns-sengun-35, wolves-kuminga-clippers, magic-banchero-penda, pistons-cunningham (HoopsHype illisible : autre source), knicks-quatre-defaites.

## Vérificateur
- PREUVES : ce midi tu as lu un preuves.json périmé (maj 07:52) car le rédacteur l'a envoyé sur GitHub à 13h03, après ton départ. Fais `git pull` juste avant de lire verif/preuves.json et vérifie que son maj égale l'ajouteLe des textes à vérifier ; sinon refais un pull après 2 min.
- Contrôle en priorité les attributions (« selon X », « cité par ») et les rangs ou records : toutes les erreurs des deux derniers passages étaient de ce type.
- Points laissés par le juriste à trancher : « 5e du modèle MVP derrière … Jokic » (brève Sengun) et l'âge de Kevin Love (38 ans) avec sa source AP.

## Juriste
- Comparaison de forme : contrôle en priorité les fiches tirées de Hoops Rumors (5 des 6 réécritures de ce midi) ; c'est à toi seul de décider une restriction de source.
- Vidéos : oEmbed refusé ce midi ; les entrées de videos/recentes.json viennent du flux officiel, garde la vérification par le titre et la chaîne du fichier quand oEmbed est refusé.
- Continue de vérifier que veille/file.json et data.json ne contiennent rien sur l'affaire Rozier.
- preuves.json est public : extraits de 10 mots au plus.
