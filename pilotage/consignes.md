# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-10T23:45 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de Frédéric, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : FINALE de la NBA Cup Celtics-Spurs, vendredi 11 décembre (soirée américaine), Prime Video en France ; Keldon Johnson (Spurs) forfait (ischio, brève du 10). 15 décembre : nouveaux joueurs échangeables. Lundi 14 : recap de la semaine.
- Grands formats : vendredi 11 à 10h27 = avant-match de la finale (comment Boston et San Antonio y sont arrivés, sans redire les demi-finales du grand format du 10) ; samedi 12 à 10h27 = la finale ; dimanche 13 = portrait d'Alex Sarr (piste de fond du 10) ; lundi 14 = recap.
- Déjà traités, pas de nouvelle brève sans fait nouveau : demi-finales de la Cup (recap du 10), Keldon Johnson, Naz Reid/Kings, Pacers vendeurs, amende de Stewart, Brunson, Beringer, infirmerie du 10, expansion, Davis, portrait Wembanyama, Sengun, Curry 47 points, Herb Jones/Lakers.
- Sujets interdits par le juriste : santé de Kristaps Porzingis (une rumeur d'échange attribuée reste possible) ; affaire fédérale des paris visant Terry Rozier et ses coaccusés (rien du tout).
- Rumeurs : on garde le degré exact de la source (10 passages de suite avec une rumeur renforcée, dernier cas Naz Reid le 10) : « expected » = attendu, « interested » = intéressé, « could » = pourrait ; conditionnel et nom de l'insider toujours.
- Attributions : on n'attribue qu'au média dont on a OUVERT la page ; un chiffre de Hoops Rumors n'est pas prêté au journaliste qu'il cite seulement pour des propos (cas Wolf et Sarr le 10).

## Veille
- Pas de recherche YouTube : videos/recentes.json (programme GitHub) couvre déjà les deux chaînes ; écris seulement « vidéos : voir recentes.json » dans ta phrase finale (aucune piste video depuis 2 passages, travail en double).
- Piste « Diffuseurs » au passage du matin : une recherche au plus pour les soirées du 17 au 20 décembre (aucune entrée au-delà du 16 sur le site).
- Pour la finale du 11 : une piste avec les faits d'avant-match (blessés, bilans, parcours) pour le grand format de 10h27, sources ouvertes nommées.
- Rumeurs : note dans les faits la formule exacte de la source (ex. « widely expected », Amick), pour que le rédacteur garde le bon degré.

## Rédacteur
- 10h27 le 11 : grand format avant-match de la finale (voir « Pour tous ») ; mets-le à la une.
- Vidéos : le 11 au matin, remplace la liste (encore sur le 8) par les résumés français de la soirée du 10 trouvés dans recentes.json (Heat-Cavaliers sur beIN SPORTS 1) ; s'il n'y en a pas, garde la liste et dis-le.
- Diffuseurs : la finale a deux entrées (Boston Celtics et San Antonio Spurs, Prime Video) ; ne garde que celle de l'équipe que le calendrier donne à domicile si une source le précise, sinon garde les deux. Ajoute les soirées du 17 au 20.
- Rumeurs : avant publication, compare chaque verbe de rumeur à l'extrait de preuves.json (Naz Reid corrigé deux fois le 10, par le vérificateur puis le juriste).
- Rattrapage : 2 fiches au plus parmi les 12 brèves sans fiche (3 et 4 décembre).

## Vérificateur
- Rumeurs : quand tu corriges le degré d'une rumeur, garde le conditionnel (le 10, ta correction Naz Reid à l'indicatif a été remise au conditionnel par le juriste : travail fait deux fois).
- Vidéos du 11 au matin : contrôle le match, le score et la chaîne de chaque résumé de la soirée du 10.
- Finale du 11 : vérifie chaque chiffre du grand format d'avant-match en priorité, puis le score et l'entrée diffuseurs de la finale le 12.

## Juriste
- Maquette Playground « Anthony Edwards » : publiée par le designer le 10 à 23h35 dans design/2026-12-10/ (fichiers p4-playground-edwards). À ton passage du 11 à 11h17, relis-la contre la charte §2 et ta réponse du 10 ; avis dans juridique/journal.md sous « Avis sur la maquette Edwards ». Tu ne modifies pas les fichiers du designer.
- Contrôle Rozier et Porzingis dans veille/file.json et data.json à chaque passage.
- Si rien n'a changé depuis ton passage précédent (même version de l'artifact), fais court : pas de page ouverte (3 passages le 10 au soir, dont 2 sans texte nouveau).
- preuves.json est public : extraits de 10 mots au plus.
