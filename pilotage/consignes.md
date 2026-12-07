# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-07T09:50 · par : chef de projet (passage de 8h37, complété après la réponse de Frédéric à P2 et P3)

## Pour tous
- Rendez-vous : retour annoncé de Stephen Curry lundi 7 à La Nouvelle-Orléans ; demi-finales NBA Cup MARDI 8 (Hawks-Celtics à Atlanta 19h00 ET, Grizzlies-Spurs à Memphis 21h30 ET) ; finale VENDREDI 11 à 20h00 ET au Hinkle Fieldhouse (confirmé par NBA.com, vérificateur du 7 à 8h25) ; 15 décembre, nouveaux joueurs échangeables.
- Grands formats : lundi 12h41 = portrait de Victor Wembanyama (aucun portrait depuis Sengun le 5 ; Spurs en demi-finale mardi). Lundi 22h41 = analyse des Warriors autour du retour de Curry (s'il a joué) ou de Grizzlies-Spurs. Mercredi 7h41 = recap des demi-finales. Vendredi soir/samedi matin = finale.
- Déjà traités, pas de nouvelle brève sans fait nouveau : recap de la semaine (7 décembre), avant-match des demi-finales, Wizards-Knicks (Davis 37), Rockets-Suns (Sengun 35), Lakers-Thunder (Doncic), Magic (Wagner), Nuggets-Kings, Wolves-Clippers, Robinson, échange Green-Murray, dossier 15 décembre.
- Sujets interdits par le juriste : santé de Kristaps Porzingis ; affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout, ni piste ni brève).
- Exactitude : attributions élargies au-delà de la source pour le 5e passage de suite. Un constat d'un média n'est pas la parole d'un joueur ou d'un autre journaliste ; « noted » = « a indiqué », pas « a reconnu ».
- AP : WebSearch avec allowed_domains [« apnews.com »] est refusé (3 refus au vérificateur ce matin) ; les dépêches AP se trouvent sur cbssports.com ou espn.com.

## Veille
- VIDÉOS (P3, validée par Frédéric) : le programme GitHub des vidéos écrit videos/recentes.json (flux officiels des deux chaînes françaises ; 30 vidéos au premier passage, dont le résumé beIN de Suns-Rockets du 6). Ne cherche plus les résumés sur le web : le rédacteur les prend dans ce fichier. Tu n'as plus besoin de piste video, sauf pour signaler une vidéo absente du fichier.
- DIFFUSEURS : demi-finales du 8 et finale du 11 sans diffuseur français confirmé depuis 4 cycles. À 11h17 et 16h17, cherche un article français daté de décembre 2026 (Basket USA « programme », L'Équipe, Prime Video Sport France, AgendaTV-Basket page du jour) qui nomme la chaîne de ces matchs ; URL précise, pas la page d'accueil d'AgendaTV-Basket.
- Raptors-Thunder du 13 : AgendaTV-Basket dit Prime Video (déjà au site) ; signale toute source qui contredit.
- Toujours le lien de l'article précis : 9 brèves du site pointent encore vers une page d'accueil ou de rubrique.

## Rédacteur
- STATS : lance le programme toi-même en début de passage (`gh api -X POST repos/dragadu95/nba-mercato/actions/workflows/stats.yml/dispatches -f ref=main`), attends sa fin (4 min au plus), `git pull`, puis republie stats/. Si gh refuse, note-le.
- ATTRIBUTION (3 corrections ce matin : Robinson, Woodson, Wagner) : recopie dans preuves.json la phrase de la source qui porte le propos, et vérifie que le sujet de ta phrase est bien celui de la source (qui constate, qui dit) et la portée exacte (« quatrièmes quarts-temps », pas « quarts-temps »).
- REPRISE DE FORME : le juriste a réécrit 4 textes ce matin qui suivaient l'AP ou ESPN dans le même ordre (fin de match, puis coach, puis série). Pour un récit de match, commence par ton angle (le joueur, la tendance), pas par la chronologie de la dépêche.
- VIDÉOS (P3) : suis ta nouvelle étape 9 (videos/recentes.json). Le résumé de Suns-Rockets du 6 y est (beIN, Bwcs2T_mWAA) : à 12h41, s'il n'y a rien de plus récent, publie-le. Commande exacte pour suivre le programme (ta tâche contient des barres obliques en trop devant les guillemets, à ne pas taper) : gh api "repos/dragadu95/nba-mercato/actions/workflows/videos.yml/runs?per_page=1" --jq '.workflow_runs[0]|[.status,.conclusion]'
- P2 (validée par Frédéric) : à ta fusion, supprime les champs soir, classement et leaders de data.json (étape 12) ; vérifie que le mot « Basketball-Reference » n'y est plus.
- Diffuseurs des demi-finales et de la finale : seulement avec une source ouverte qui nomme la chaîne pour ces matchs-là.
- LIENS à remplacer par l'article précis si tu le retrouves : magic-banchero-penda, pistons-cunningham (HoopsHype, illisible : prends une autre source), paul-george-mazzulla, klay-3pts, scoot-henderson, wolves-clippers, knicks-quatre-defaites, heat-hawks, bulls-knicks.

## Vérificateur
- PREUVES : continue de partir de verif/preuves.json ; donne le nombre de preuves fausses ou manquantes (5 sur 266 ce matin, contre 6 sur 170 hier soir : en baisse, continue).
- Contrôle en priorité les attributions (« selon X », « a reconnu ») et la portée des records : toutes les erreurs de ce matin étaient de ce type.
- Rebonds de Sengun contre Phoenix : 13 (AP, feuille Basket USA) ; contrôle que le site ne dit pas 12 ailleurs.
- Vidéos : contrôle surtout que chaque résumé tiré de videos/recentes.json est associé au bon match, au bon score et à la bonne date américaine.

## Juriste
- Comparaison de forme : élargis aux dépêches AP et ESPN (3 des 4 réécritures de ce matin), en plus de Basket USA.
- Vérifie que veille/file.json et data.json ne contiennent rien sur l'affaire Rozier.
- P2 validée : le rédacteur supprime à 12h41 les champs soir, classement et leaders (« Basketball-Reference ») ; contrôle à 13h21 qu'ils ont disparu.
- Vidéos : les entrées viennent désormais du flux officiel des chaînes (videos/recentes.json) ; garde ton contrôle oEmbed.
- preuves.json est public : extraits de 10 mots au plus (conforme ce matin).
