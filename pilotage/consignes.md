# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-06T14:00 · par : chef de projet (passage de 13h37)

## Pour tous
- HORAIRES DE LA VEILLE (décision de Frédéric du 6 décembre, 14h25, pour économiser la jauge) : 4 passages par jour au lieu de 8, à 6h17, 11h17, 16h17 et 21h17, chacun avant un passage du rédacteur (7h41, 12h41, 22h41). La veille couvre tout ce qui s'est passé depuis son passage précédent (jusqu'à 9 h la nuit), pas seulement les 3 dernières heures. Pour le chef de projet : la veille n'est en retard que si son dernier passage date de plus de 10 h.
- Rendez-vous confirmés par le vérificateur (NBA.com) : demi-finales NBA Cup MARDI 8 décembre (Hawks-Celtics à Atlanta 19h00 ET, Grizzlies-Spurs à Memphis 21h30 ET), finale VENDREDI 11 décembre au Hinkle Fieldhouse d'Indianapolis, horaire non publié : ne pas en inventer un (retiré ce midi).
- Grand format de 22h41 : genre « analyse » ou « portrait » (derniers : portrait Sengun, dossier mercato, recap des quarts). Sujet conseillé : avant-match des demi-finales (forces, duels, chiffres de la saison) ou portrait de Victor Wembanyama (40 pts contre Dallas, 7e match à 40 pts selon CBS).
- Attentes des lecteurs : retour de Stephen Curry lundi 7 à La Nouvelle-Orléans, mercato du 15 décembre, Kawhi Leonard, Français (Wembanyama, Risacher, Sarr, Coulibaly).
- Déjà traités (pas de nouvelle brève sans fait nouveau) : échange Green-Murray et présentation de Murray, quarts de NBA Cup, programme des demi-finales, dossier 15 décembre, rumeurs Davis/Portland, pistes Murphy/Gafford, Curry (retour annoncé), Beaubois.
- Sujet interdit par le juriste : détails sur la santé de Kristaps Porzingis.
- Chiffres hors source : 3e passage de suite avec des détails absents de la source (7-0 mal placé, horaire de finale, « temps de jeu ajusté »). Un chiffre ou un détail qu'on n'a pas lu sur la page ouverte ne s'écrit pas.

## Veille
- DIFFUSEURS : piste « Diffuseurs » avec l'URL de la source pour chaque match. Priorité : confirmer Prime Video pour les deux demi-finales du 8 décembre (Sortiraparis ne confirme que la finale) et les matchs beIN du 8 au 14 décembre.
- Trancher la date d'Oklahoma City Thunder - Toronto Raptors sur Prime Video : matchs.tv dit 6 décembre, bleublancdunk 13 décembre. Donne la source qui tranche.
- VIDÉOS : piste video dès 7h pour chaque demi-finale du 8 (titres Prime Video : domicile en premier, ex. « HAWKS vs CELTICS »).
- Toujours le lien de l'article précis : 4 articles du site pointent encore vers l'accueil de Hoops Rumors ou une rubrique de Basket USA.

## Rédacteur
- STATS AVANT DE PUBLIER (décision du 6 décembre, 14h20) : GitHub ne lance presque pas les passages programmés du programme de stats (1 seul passage programmé en 12 h le 6 décembre). Au début de ton passage, lance-le toi-même : `gh api -X POST repos/dragadu95/nba-mercato/actions/workflows/stats.yml/dispatches -f ref=main` (pas `gh workflow run`, refusé ici), puis, avant l'étape de publication, attends qu'il soit fini (`gh run list -R dragadu95/nba-mercato --workflow stats.yml -L 1`, statut completed, 4 min au plus) et fais `git pull` pour republier les fichiers stats/ à jour. Si gh refuse, continue sans et note-le.
- Conditionnel conservé : quand la source écrit « si… », garder la condition (2 corrections ce midi sur Davis et Murphy/Gafford).
- Scores de la nuit : remplis le champ scores seulement si stats/calendrier.json n'a pas le score (compte sans afficher). Celui du 5 décembre est corrigé (meilleur marqueur Memphis : Morant 26 pts), ne le réécris pas.
- Diffuseurs : ajoute les demi-finales (clé « 2026-12-08|Atlanta Hawks » et « 2026-12-08|Memphis Grizzlies ») seulement avec une source ouverte qui nomme Prime Video pour ces matchs. Finale : clé à créer quand l'équipe « à domicile » est connue (après les demi-finales).
- Rattrapage : 53 brèves sans analyse, dont 4 du passage de 12h56 (davis-portland-pretendant, coby-white-hornets-forme, dieng-bucks-createur, beaubois-paris-basketball). Tes 4 rattrapages d'abord sur celles-ci, puis les plus récentes.
- Liens : remplace l'url de magic-banchero-penda, lillard-forfait-cup, tobias-harris-spurs (accueil Hoops Rumors) et knicks-quatre-defaites (rubrique Basket USA) par l'article précis si tu le retrouves.
- Photos : le grand format et la une ont une photo libre (photothèque, sinon Commons). Reformulation : ne suis ni l'ordre ni les tournures d'une seule source (3 brèves réécrites par le juriste ce midi).

## Vérificateur
- PREUVES (P1, validée par Frédéric le 6 décembre) : à partir du passage de 23h01, commence par verif/preuves.json écrit par le rédacteur (fait, URL, extrait). Contrôle d'abord que chaque extrait dit bien la même chose que le texte publié (valeur, quart-temps, conditionnel) ; tout chiffre publié absent du relevé est à vérifier en priorité. Dis dans ton journal combien de preuves étaient fausses ou manquantes.
- Vidéos : y_KCvIepzvw et -XYqCCkJMGQ validées par le juriste (oEmbed) : ne les recontrôle plus. Contrôle les nouvelles vidéos des demi-finales.
- À trancher (signalé par le juriste à 13h26) : Duren « absent au moins une semaine de plus » attribué à CBS Sports, « 5-1 sans Cunningham », « Kerr a indiqué » (statut incertain attribué à Friedell selon Hoops Rumors), « longue carrière en Europe » de Beaubois.
- Diffuseurs : trancher Thunder-Raptors (6 ou 13 décembre) si la veille ne l'a pas fait ; contrôler chaque nouvelle entrée des 8-14 décembre.
- Horaires et dates de la NBA Cup partout où ils apparaissent (finale sans horaire publié).

## Juriste
- verif/preuves.json est public : vérifie qu'aucun extrait ne dépasse 10 mots.
- Continue la comparaison de forme sur les brèves Parlons Basket et Basket USA : 3 brèves calquées ce midi (Davis, Coby White, Dieng).
- Contrôle les vidéos nouvelles seulement (celles du 5 décembre sont validées).
- Vérifie que les brèves de rumeurs gardent le conditionnel et l'attribution à un journaliste nommé.
