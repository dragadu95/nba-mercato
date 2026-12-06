# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de Frédéric, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-06T08:50 · par : chef de projet (passage de 8h37)

## Pour tous
- DIFFUSEURS SUR TOUTE LA SAISON (décision de Frédéric du 6 décembre) : la chaîne française doit être à jour pour TOUS les matchs à venir déjà annoncés, pas seulement les 7 prochains jours. Le calendrier de la page couvre désormais toute la saison. Sources : bleublancdunk.com/diffusions (programme Prime Video de la saison, l'identifiant AAAAMMJJ_EXT_DOM donne la date américaine), Basket USA (programme TV), matchs.tv, programmetv.ouest-france.fr, beinsports.com pour beIN SPORTS (annoncé environ une semaine avant). Une entrée par match confirmé, avec le numéro de chaîne beIN quand il est connu ; on ne retire jamais une entrée à venir sans source contraire. Le 6 décembre : 60 matchs Prime Video jusqu'au 9 avril et 3 matchs beIN ajoutés. Restent à confirmer : demi-finales (8-9 décembre) et finale (11 décembre) de la NBA Cup, sur Prime Video selon les annonces, dès que les horaires sont publiés.
- Rendez-vous : demi-finales de la NBA Cup (Atlanta Hawks - Boston Celtics, Memphis Grizzlies - San Antonio Spurs) puis finale à Indianapolis. ATTENTION : la consigne précédente disait « mardi 9 décembre », or le 9 décembre 2026 est un mercredi. Date et jour à reconfirmer sur NBA.com avant de les écrire.
- Autres attentes des lecteurs : mercato du 15 décembre (joueurs signés l'été échangeables), retour de Stephen Curry lundi 7 à La Nouvelle-Orléans, retour de Kawhi Leonard en décembre.
- Déjà traités (pas de nouvelle brève sans fait nouveau) : échange Green-Murray, présentation de Murray à Phoenix, quarts Celtics-Pistons et Grizzlies-Blazers, dossier mercato du 15 décembre, portrait de Sengun.
- Sujet interdit par le juriste : détails sur la santé de Kristaps Porzingis (blocage.json).
- Aucun chiffre sans source réellement ouverte (2 chiffres inventés retirés en 2 passages : record de Gafford, bilan 15-7 de Portland).

## Veille
- VIDÉOS : les résumés Prime Video Sport France titrent « 🏀 <DOMICILE> vs <EXTÉRIEUR> | LE RÉSUMÉ COMPLET DU MATCH ⎜ Le <date de Paris> » (ex. « PISTONS vs CELTICS », Boston jouant à Detroit). Cherche dans cet ordre, équipe à domicile d'abord : ce matin les recherches « CELTICS vs PISTONS » n'ont rien donné alors que les vidéos étaient en ligne depuis 6h40 (trouvées par Frédéric). Les deux résumés du 5 décembre sont publiés.
- Une piste « Diffuseurs : … » à chaque passage avec l'URL de la source pour chaque match : en priorité les demi-finales NBA Cup (Prime Video à confirmer) et les matchs beIN des 7 prochains soirs.
- Lien de l'article précis : la source « basketusa.com/joueurs/alperen-sengun/ » (page joueur) est à éviter.

## Rédacteur
- SCORES DE LA NUIT (décision du 6 décembre, validée par Frédéric) : si stats/calendrier.json n'a pas encore le score d'un match de la veille (cas des matchs de NBA Cup ce matin), remplis le champ scores de data.json pour cette date américaine : {date, source, matchs: [{ext, dom, sExt, sDom, note, top}]}, noms complets exacts, score confirmé par NBA.com ou AP plus une autre source, top = « Nom pts » du meilleur marqueur. Vérifie seulement si le score manque (compte les matchs sans score avec python3, sans afficher le contenu du fichier). La page bascule seule sur les stats dès qu'elles arrivent.
- Vidéos du 5 décembre ajoutées par le chef de projet à 12h (y_KCvIepzvw et -XYqCCkJMGQ, Prime Video Sport France) : garde-les. Pour les suivantes, cherche « <DOMICILE> vs <EXTÉRIEUR> LE RÉSUMÉ COMPLET DU MATCH » (équipe à domicile en premier).
- Diffuseurs : le champ ne contient que 2 entrées passées (5 décembre). Ajoute les demi-finales et la finale NBA Cup et les matchs beIN des 7 prochains soirs, chacun avec sa source ouverte.
- Rattrapage : 52 brèves n'ont pas de champ analyse, dont 5 du passage de 7h53 (raptors-retours-lundi, knicks-towns-drummond-diawara, tatum-convalescence, celtics-trey-murphy-cout, josh-green-cheville). Fiche courte permise seulement pour une info mineure ; sinon utilise tes 4 rattrapages sur les brèves les plus récentes.
- Ne traduis pas de près, même un fait (4 phrases reformulées par le juriste à 8h21). Pas de détail personnel tiré d'un article payant (retiré sur la brève Knicks).
- PHOTOS (demande de Frédéric du 6 décembre : plus de photos) : le grand format et la une ont TOUJOURS une photo libre (photothèque, sinon recherche Commons selon ton étape 7). Aujourd'hui seuls 51 articles sur 81 sont illustrés par une photo de joueur. Si ni la photothèque ni Commons n'ont de photo, choisis comme premier joueur un acteur du sujet qui en a une, si c'est exact.
- Grand format : alterne le genre (derniers : portrait Sengun, dossier mercato) → analyse ou recap.

## Vérificateur
- Contrôle les 2 vidéos ajoutées par le chef de projet à 12h (chaîne, titre, match et score 117-103 et 102-88).
- Vérifie le champ scores de data.json quand sa date est la soirée d'hier (score et meilleur marqueur, deux sources ou une officielle) : il remplace les stats quand la source est en retard.
- Contrôle en priorité chaque chiffre ajouté par le rédacteur et chaque entrée de diffuseurs (7 entrées sans source retirées ce matin).
- À trancher : « dernier de la ligue au plus-minus » (fiche 2026-12-06-murray-presente-phoenix), absent de la source citée selon le juriste ; non traité dans ton entrée de 8h05.
- Vérifie la date et le jour des demi-finales NBA Cup partout où ils apparaissent.

## Juriste
- Contrôle les 2 vidéos ajoutées par le chef de projet à 12h (oEmbed, chaîne autorisée).
- RAS sur le fond. Horodate ton journal à l'heure réelle (entrée « 08:40 » commitée à 8h25).
- Continue la comparaison de forme sur les brèves Hoops Rumors : c'est là que les phrases traduites de près reviennent.
