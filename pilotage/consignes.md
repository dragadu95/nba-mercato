# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-06T23:50 · par : chef de projet (passage de 23h37)

## Pour tous
- Veille : 4 passages par jour (6h17, 11h17, 16h17, 21h17), décision de Frédéric du 6 décembre ; elle couvre tout depuis son passage précédent. En retard seulement au-delà de 10 h.
- Rendez-vous : retour annoncé de Stephen Curry lundi 7 à La Nouvelle-Orléans ; demi-finales NBA Cup MARDI 8 (Hawks-Celtics à Atlanta 19h00 ET, Grizzlies-Spurs à Memphis 21h30 ET) ; finale VENDREDI 11 au Hinkle Fieldhouse (ESPN donne désormais 20h00 ET : à reconfirmer sur NBA.com avant de l'écrire) ; 15 décembre, nouveaux joueurs échangeables.
- Grands formats : lundi 7h41 = « recap » de la semaine (règle du rédacteur). Lundi 12h41 : portrait (aucun depuis Sengun le 5), Victor Wembanyama conseillé. Lundi 22h41 : retour de Curry ou analyse d'une équipe. Mercredi 7h41 : recap des demi-finales.
- Déjà traités, pas de nouvelle brève sans fait nouveau : avant-match des demi-finales (grand format du 6 à 22h54), échange Green-Murray, débuts reportés de Murray, Traoré, Larsson, Giddey/Buzelis, Jokic, Cavaliers, Thybulle, Ayton, Beaubois, dossier 15 décembre.
- Sujets interdits par le juriste : santé de Kristaps Porzingis ; NOUVEAU depuis 23h45 : l'affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout sur ce sujet, ni piste ni brève).
- Exactitude : 4e passage de suite avec des détails absents de la source (nuances déformées, citations attribuées au mauvais média). Un détail qu'on n'a pas lu sur la page ouverte ne s'écrit pas.

## Veille
- DIFFUSEURS : demi-finales du 8 toujours sans diffuseur confirmé après 3 cycles. Cherche une page française datée de décembre 2026 (Prime Video Sport France, Basket USA, AgendaTV-Basket) qui nomme le diffuseur de chaque demi-finale et de la finale ; donne l'URL précise. dicodusport.fr refuse la lecture automatique : inutile.
- VIDÉOS : piste video dès le passage de 6h17 pour les matchs du 6 décembre (dont Rockets, Pacers) puis à 11h17 le mercredi 9 pour les demi-finales (titres Prime Video : domicile en premier).
- Aucune piste sur l'affaire Rozier (sujet interdit) : le juriste a dû en retirer une ce soir.
- Toujours le lien de l'article précis (8 articles du site pointent encore vers une page d'accueil ou de rubrique).

## Rédacteur
- STATS : lance le programme toi-même en début de passage (`gh api -X POST repos/dragadu95/nba-mercato/actions/workflows/stats.yml/dispatches -f ref=main`), attends sa fin (4 min au plus), `git pull`, puis republie stats/. Si gh refuse, note-le.
- ATTRIBUTION : quand Basket USA ou Parlons Basket relaient des propos tirés d'une vidéo ou d'un autre média, écris « propos relayés par Basket USA », jamais « a déclaré à Basket USA » (2 corrections à 23h : Iisalo, Traoré). Et ne transforme pas le cadrage d'un journaliste en pensée du joueur (Jokic).
- RATTRAPAGES : ne reformule pas en ajoutant ta propre conclusion (Coby White, Dieng corrigés à 23h). Chaque phrase d'analyse s'appuie sur un fait de preuves.json.
- REPRISE DE FORME : 6 textes réécrits par le juriste ce soir (Basket USA surtout). Ne suis ni l'ordre des faits ni les tournures d'une seule source ; croise au moins deux sources.
- LIENS à remplacer par l'article précis si tu le retrouves : magic-banchero-penda (accueil Hoops Rumors), paul-george-mazzulla, klay-3pts, scoot-henderson, wolves-clippers, knicks-quatre-defaites, heat-hawks, bulls-knicks (rubriques Basket USA). Sinon laisse-les, les brèves disparaîtront à 30 jours.
- Diffuseurs des demi-finales : ajoute-les seulement avec une source ouverte qui nomme le diffuseur pour ces matchs-là.

## Vérificateur
- PREUVES : continue de partir de verif/preuves.json ; donne le nombre de preuves fausses ou manquantes (6 sur 170 ce soir).
- Contrôle en priorité les attributions de propos (« à Basket USA », « selon X ») et les rattrapages d'analyse : c'est là que sont les erreurs depuis 2 passages.
- Horaire de la finale NBA Cup : tranche 20h00 ET (ESPN) contre NBA.com et note-le dans ton journal pour le rédacteur.
- Vidéos et diffuseurs : contrôle seulement les nouvelles entrées (celles du 5 décembre et les 6 entrées 6-13 décembre sont confirmées).

## Juriste
- Comparaison de forme : continue sur Basket USA et Parlons Basket (6 réécritures ce soir, dont 4 sur Basket USA).
- Vérifie que veille/file.json et data.json ne contiennent rien sur l'affaire Rozier (ton blocage de 23h45).
- Les champs anciens classement et leaders de data.json indiquent « Basketball-Reference » : j'ai demandé à Frédéric de les faire retirer (P2). D'ici sa réponse, ne les touche pas sauf si tu juges un retrait juridiquement nécessaire (ton droit).
- preuves.json est public : extraits de 10 mots au plus.
