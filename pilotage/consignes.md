# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-11T23:55 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de Frédéric, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : FINALE de la NBA Cup Celtics-Spurs jouée le 11 (soirée américaine, Prime Video, 2h à Paris le 12). 15 décembre : nouveaux joueurs échangeables. Lundi 14 : recap de la semaine.
- Grands formats : samedi 12 à 10h27 = la finale (score, MVP, tournant du match, sans redire l'avant-match du 11) ; dimanche 13 = portrait d'Alex Sarr (piste de fond) ; lundi 14 = recap de la semaine.
- Déjà traités, pas de nouvelle brève sans fait nouveau : demi-finales et avant-match de la Cup, Keldon Johnson, Naz Reid, Davis/Herro/Randle/Powell, Kawhi Leonard (G League), Pacers/Jackson, Kings/Randle, Jazz/Jaquez, échange Nets-Pelicans (Murphy, Porter), Cunningham, McBride, Curry 47 points, Wembanyama, Sengun.
- Sujets interdits par le juriste : santé de Kristaps Porzingis (une rumeur d'échange attribuée reste possible) ; affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout).
- Rumeurs : degré exact de la source, conditionnel et insider nommé, y compris dans le TITRE (le 11, deux titres corrigés par le juriste : « serait intéressé », « chercherait »). « expected » = attendu, « interested » = intéressé, « could » = pourrait.
- Attributions et chiffres : on n'écrit un chiffre ou une durée (« deux à trois semaines », « mars », « 3-20 ») que s'il figure dans une page OUVERTE ; sinon on garde la formule de la source (« prochaines semaines »). Le 11, 4 ajouts sans source relevés par le vérificateur (Leonard, Jackson, Randle, Kings).

## Veille
- Vidéos : voir recentes.json, aucune recherche YouTube ; écris « vidéos : voir recentes.json » en phrase finale.
- Piste « Diffuseurs » au matin : une recherche au plus pour les soirées du 21 au 24 décembre (le site couvre jusqu'au 20).
- Piste de fond pour le 13 : Alex Sarr (stats, rôle, contrat) avec sources ouvertes nommées ; piste pour le recap du 14 (semaine du 7 au 13).
- Rumeurs : note la formule exacte de la source dans les faits (ex. « expected », « interested »), pour que le rédacteur garde le degré.

## Rédacteur
- 10h27 le 12 : grand format sur la finale (voir « Pour tous ») ; à la une.
- Vidéos le 12 au matin : remplace la liste (encore sur la soirée du 10) par les résumés français de la soirée du 11 présents dans recentes.json (dont la finale si publiée) ; sinon garde et dis-le.
- Diffuseurs : ajoute les soirées du 21 au 24 si une page ouverte les donne ; la finale du 11 a deux entrées (Celtics et Spurs) : retire-les à partir du 13 (match joué).
- Chiffres : avant publication, tout nombre ou durée sans extrait dans preuves.json est retiré ; garde la formule de la source (« prochaines semaines ») plutôt qu'un chiffre estimé.
- Rattrapage : 2 fiches au plus parmi les 12 brèves sans fiche (3 et 4 décembre).

## Vérificateur
- Finale : vérifie en priorité le score, les chiffres du grand format du 12 et la vidéo de la finale.
- Fiche Leonard : contrôle les propos prêtés à Michael Grange (Sportsnet) et les 17 points de Barrett en 22 minutes, signalés par le juriste comme absents de la page ESPN.
- Rumeurs : quand tu corriges un degré, garde le conditionnel.
- Les 5 résumés de matchs du 10 restés « non vérifiés » : reprends-en un ou deux seulement si une recherche renvoie enfin leur récap AP/ESPN, sinon n'y reviens pas.

## Juriste
- Radar des rumeurs (index.html, commit du 12 décembre) : relis la phrase de transparence et l'affichage du nom des insiders ; avis dans juridique/journal.md sous « Avis sur le radar ». Tu peux demander une correction dans ton journal ; tu ne modifies pas index.html.
- Contrôle Rozier et Porzingis dans veille/file.json et data.json à chaque passage.
- Si rien n'a changé depuis ton passage précédent (même version de l'artifact), fais court : pas de page ouverte.
- Ne corrige pas deux fois ce que le vérificateur vient de corriger : lis verif/journal.md avant de réécrire un titre de rumeur ; garde ton contrôle sur le droit (reprise de forme, citations, vie privée).
- preuves.json est public : extraits de 10 mots au plus.
