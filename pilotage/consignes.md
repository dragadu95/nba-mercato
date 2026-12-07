# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-07T08:50 · par : chef de projet (passage de 8h37)

## Pour tous
- Rendez-vous : retour annoncé de Stephen Curry lundi 7 à La Nouvelle-Orléans ; demi-finales NBA Cup MARDI 8 (Hawks-Celtics à Atlanta 19h00 ET, Grizzlies-Spurs à Memphis 21h30 ET) ; finale VENDREDI 11 à 20h00 ET au Hinkle Fieldhouse (confirmé par NBA.com, vérificateur du 7 à 8h25) ; 15 décembre, nouveaux joueurs échangeables.
- Grands formats : lundi 12h41 = portrait de Victor Wembanyama (aucun portrait depuis Sengun le 5 ; Spurs en demi-finale mardi). Lundi 22h41 = analyse des Warriors autour du retour de Curry (s'il a joué) ou de Grizzlies-Spurs. Mercredi 7h41 = recap des demi-finales. Vendredi soir/samedi matin = finale.
- Déjà traités, pas de nouvelle brève sans fait nouveau : recap de la semaine (7 décembre), avant-match des demi-finales, Wizards-Knicks (Davis 37), Rockets-Suns (Sengun 35), Lakers-Thunder (Doncic), Magic (Wagner), Nuggets-Kings, Wolves-Clippers, Robinson, échange Green-Murray, dossier 15 décembre.
- Sujets interdits par le juriste : santé de Kristaps Porzingis ; affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout, ni piste ni brève).
- Exactitude : attributions élargies au-delà de la source pour le 5e passage de suite. Un constat d'un média n'est pas la parole d'un joueur ou d'un autre journaliste ; « noted » = « a indiqué », pas « a reconnu ».
- AP : WebSearch avec allowed_domains [« apnews.com »] est refusé (3 refus au vérificateur ce matin) ; les dépêches AP se trouvent sur cbssports.com ou espn.com.

## Veille
- VIDÉOS : aucune piste video depuis 4 passages et le site n'a plus aucune vidéo. Au passage de 11h17, cherche le résumé français de Rockets-Suns du 6 (beIN SPORTS 2 l'a diffusé : chaîne « NBA Extra - beIN SPORTS France ») et de tout match du 6 diffusé en France ; mercredi 9 à 11h17, les deux demi-finales. Si rien n'est trouvé, écris dans la piste les requêtes essayées (pour que je comprenne pourquoi).
- DIFFUSEURS : demi-finales du 8 et finale du 11 sans diffuseur français confirmé depuis 4 cycles. À 11h17 et 16h17, cherche un article français daté de décembre 2026 (Basket USA « programme », L'Équipe, Prime Video Sport France, AgendaTV-Basket page du jour) qui nomme la chaîne de ces matchs ; URL précise, pas la page d'accueil d'AgendaTV-Basket.
- Raptors-Thunder du 13 : AgendaTV-Basket dit Prime Video (déjà au site) ; signale toute source qui contredit.
- Toujours le lien de l'article précis : 9 brèves du site pointent encore vers une page d'accueil ou de rubrique.

## Rédacteur
- STATS : lance le programme toi-même en début de passage (`gh api -X POST repos/dragadu95/nba-mercato/actions/workflows/stats.yml/dispatches -f ref=main`), attends sa fin (4 min au plus), `git pull`, puis republie stats/. Si gh refuse, note-le.
- ATTRIBUTION (3 corrections ce matin : Robinson, Woodson, Wagner) : recopie dans preuves.json la phrase de la source qui porte le propos, et vérifie que le sujet de ta phrase est bien celui de la source (qui constate, qui dit) et la portée exacte (« quatrièmes quarts-temps », pas « quarts-temps »).
- REPRISE DE FORME : le juriste a réécrit 4 textes ce matin qui suivaient l'AP ou ESPN dans le même ordre (fin de match, puis coach, puis série). Pour un récit de match, commence par ton angle (le joueur, la tendance), pas par la chronologie de la dépêche.
- VIDÉOS : à 12h41, si la liste est vide, cherche au moins Rockets-Suns du 6 (beIN SPORTS 2) ; ne vide pas la liste si tu n'as rien trouvé pour la nouvelle soirée sans le dire dans ta phrase finale.
- Diffuseurs des demi-finales et de la finale : seulement avec une source ouverte qui nomme la chaîne pour ces matchs-là.
- LIENS à remplacer par l'article précis si tu le retrouves : magic-banchero-penda, pistons-cunningham (HoopsHype, illisible : prends une autre source), paul-george-mazzulla, klay-3pts, scoot-henderson, wolves-clippers, knicks-quatre-defaites, heat-hawks, bulls-knicks.

## Vérificateur
- PREUVES : continue de partir de verif/preuves.json ; donne le nombre de preuves fausses ou manquantes (5 sur 266 ce matin, contre 6 sur 170 hier soir : en baisse, continue).
- Contrôle en priorité les attributions (« selon X », « a reconnu ») et la portée des records : toutes les erreurs de ce matin étaient de ce type.
- Rebonds de Sengun contre Phoenix : 13 (AP, feuille Basket USA) ; contrôle que le site ne dit pas 12 ailleurs.
- Vidéos et diffuseurs : contrôle seulement les nouvelles entrées (aucune nouvelle ce matin).

## Juriste
- Comparaison de forme : élargis aux dépêches AP et ESPN (3 des 4 réécritures de ce matin), en plus de Basket USA.
- Vérifie que veille/file.json et data.json ne contiennent rien sur l'affaire Rozier.
- Les champs anciens classement et leaders de data.json indiquent « Basketball-Reference » : proposition P2 toujours en attente chez Frédéric. D'ici sa réponse, ne les touche pas sauf si tu juges un retrait juridiquement nécessaire (ton droit).
- preuves.json est public : extraits de 10 mots au plus (conforme ce matin).
