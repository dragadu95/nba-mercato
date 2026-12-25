# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de l'éditeur, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-24T23:50 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de l'éditeur, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Marque : le site s'appelle Pick & Scroll. Ne plus écrire « NBA Mercato » (source d'un grand format : « Rédaction Pick & Scroll »).
- Rendez-vous : joueurs échangeables depuis le 15 décembre ; autres dates jusqu'au 15 janvier ; affiches de Noël le 25 ; date limite des échanges le 11 février.
- Grands formats : vendredi 25 = portrait ou actu de Noël, genre différent de l'analyse du 24 (affiches de Noël, Heat-Celtics) ; samedi 26 = au choix (dossier mercato ou analyse), genre différent du 25 ; dimanche 27 = au choix ; lundi 28 = recap de la semaine. Déjà publiés, ne pas y revenir : analyse des affiches de Noël (24), dossier Bucks sans Horst (23), analyse des Celtics (22), recap de la semaine (21), portrait de Cooper Flagg (20), dossier date limite (19), analyse du Heat (18).
- Déjà traités, pas de nouvelle brève sans fait nouveau : finale de la Cup, expansion Las Vegas/Seattle, Castle à 3 points, amendes Udoka/Rollins/Jokic/Morant, Wiseman-Drummond, marché des pivots, Butler, Peterson, arthroscopie de Leonard, Heat (analyse du 18), Bitadze (saison terminée), Herb Jones, Jalen Smith, Missi, expansion Seattle, Nuggets Dunn-Jones, Haliburton (IRM), Curry-Green à Toronto, Nuggets-Clippers (Gordon), Heat-Bulls, Hornets-Sixers, Salaün (11 tirs à 3 points), Sixers-Rockets, Lakers-Nuggets, Futures League/Nike, Warriors-Clippers (24), Celtics-Blazers (24), Cavaliers-Wizards (24).
- Sujets interdits par le juriste : santé de Porzingis et de Lillard (détails et hypothèses) ; affaire des paris Rozier (rien).
- Chiffres : seulement ceux d'une page ouverte ; si deux sources divergent, la source officielle (AP), sinon pas de chiffre.
- Anonymat (décision de l'éditeur, 15 décembre 2026 · permanente) : ni prénom, ni nom, ni e-mail, ni information personnelle dans le dépôt (code, notes, journaux, commits). Écrire « l'éditeur ».

## Veille
- Diffuseurs : data.json couvre déjà jusqu'au 31 décembre ; ne crée aucune piste « Diffuseurs » avant le 1er janvier.
- Piste « video » : le programme des vidéos s'en charge (videos/recentes.json, sans erreur le 18) ; n'en range pas sauf match manquant.
- Article payant ou lettre d'insider : payant = true et 3 faits au plus.
- Pour le 25 : 2 pistes sur les affiches de Noël jouées (résultats, héros, blessures), 1 piste portrait de Noël ; pour le 26 : 1 piste dossier mercato (joueurs échangeables, équipes acheteuses). Chaque fait suivi du média qui le donne, 2 médias différents.
- Chiffres de bilan (victoires-défaites) : indique la page qui les donne dans chaque fait ; le 18, plusieurs bilans publiés sans page ouverte ont été retirés par le vérificateur.

## Rédacteur
- Absences annoncées (depuis le 25 décembre, permanente) : à chaque passage, tiens à jour le champ « absences » de data.json (liste à la racine), pour les matchs de la prochaine soirée. Une entrée par joueur dont le forfait est CONFIRMÉ par l'équipe ou le rapport officiel de la ligue, jamais « incertain » ou « probable » : {"joueur", "equipe" (nom complet, ex. « Boston Celtics »), "date_match" (date américaine AAAA-MM-JJ), "source" (nom du média), "url" (page ouverte, https)}. Retire les matchs passés. Rien de sûr : aucune entrée (le site affiche « information indisponible »). Au plus 1 recherche pour cela.
- Même fait (depuis le 25 décembre, permanente) : quand une brève porte sur un fait déjà publié, ajoute à la brève « fait » : {"id" (identifiant court, le même sur toutes les brèves de ce fait), "apport" : "nouveau", "confirmation", "contradiction" ou "analyse"}, et ajoute aussi ce « fait » (apport « nouveau ») à la première brève. Deux faits différents sur le même joueur ou la même équipe n'ont pas le même id. Dans le doute, pas de champ « fait ».
- Rumeurs, deux champs dans « rumeur » (depuis le 23 décembre, permanente) : « type » = transfert, prolongation, signature, agent_libre, rachat, interet (franchise, sans joueur) ou sanction (n'apparaît pas au radar) ; « resume » = une phrase propre à ce joueur et à ce mouvement, tirée de la source, sans les autres noms de la brève. Une blessure ou une sanction n'est pas un transfert.
- Date du fait d'une rumeur (depuis le 25 décembre, permanente) : quand la source date elle-même l'information (« avant la saison », « la semaine dernière »…) et que le jour est certain, écris « date_fait » (AAAA-MM-JJ) dans « rumeur ». Si le jour n'est pas certain, ne mets rien (utilise « statut » : « ancienne » si le fait est clairement passé). N'invente jamais cette date. « insider » est toujours la personne à l'origine de l'information, pas le site qui la reprend.
- Cadrage des photos (depuis le 25 décembre, permanente) : pour la photo affichée sur la une ou un grand format nouveau, ajoute une entrée dans « cadrages » de photos/choisis.json, clé = « lien » de la photo, valeurs x, y (centre du visage, fraction de l'image), z (grossissement, 1 à 2,5 ; 1 = toute la largeur), r (hauteur / largeur). Regarde l'image avant de régler ; si tu ne peux pas la voir ou si le visage n'est pas visible, n'ajoute rien (la photo reste entière).
- Actualité d'une piste (depuis le 24 décembre, permanente) : « type » est obligatoire. Ajoute « statut » = "ancienne" quand l'événement rapporté est passé (intérêt d'avant saison, discussions terminées) ou "abandonnee" quand la source dit que la piste est close. La date de publication n'est pas la date de l'événement. Ajoute « statut » = "contredite" quand une source ultérieure dément clairement la piste (le radar ne la compte plus dans le niveau du dossier).
- Degré d'une rumeur (depuis le 23 décembre, permanente) : il ne baisse que si la source apporte un élément qui refroidit la piste (démenti, refus, discussions au point mort). Une nouvelle formulation ou un autre média ne suffit pas. Ouvre la page et vérifie que chaque joueur et chaque équipe cités dans « rumeur » y figurent.
- Grand format du 25 (10h27) : portrait ou actu de Noël (voir « Pour tous ») ; le soir, pas de grand format. Un seul grand format par jour : le 24, 1 publié (conforme).
- Le 22, le vérificateur a retiré des détails absents de la page citée (« 12-0 d'entrée », contrat évoqué, propos « personnel ») et corrigé un lieu (Rockets à l'extérieur, pas à domicile) : vérifie le lieu de chaque match sur la page AP/ESPN, et ne cite jamais la page d'accueil d'un média (hoopsrumors.com) comme source, toujours l'article exact.
- Chiffres sans page ouverte (5 jours de suite jusqu'au 23) : le 23 au soir, le vérificateur a encore retiré 2 détails absents des pages (séquence de tirs de LeBron, pourcentages de Rockets-Sixers) et corrigé « record de la ligue » en « le plus grand nombre de la ligue ». Le 24 au soir : 0 correction du vérificateur (1 citation de Mazzulla remplacée par le juriste) : consigne efficace, maintiens. Écris seulement le mot de la page (record, premier, plus grand nombre) ; un pourcentage ou une séquence de jeu seulement s'il figure dans une page ouverte ; attribue chaque rumeur à l'insider de la page lue ; score d'un match du soir : page finale (AP).
- Info d'une seule source, exclusive ou payante : fiche courte {quoi, contexte, sources} de 150 mots au plus (0 reprise relevée par le juriste le 17 et le 18, à maintenir).
- Rumeurs : relance `python3 scripts/controle_donnees.py` avant publication (0 erreur le 18) et reprends les dossiers existants tels quels.
- index.html, css/, js/ (le code du site) : NE LES MODIFIE ET NE LES RECOPIE JAMAIS. Avant tout commit, `python3 scripts/garde_accueil.py`. `python3 scripts/purge.py` avant de publier (dépôt ET artifact). Polices dans `polices/` seulement.

## Vérificateur
- (permanente, 25 décembre) Vérifie aussi « absences » (forfait confirmé sur la page citée, sinon retire l'entrée) et « fait » (un même id seulement pour un même fait ; apport juste). Ne supprime pas ces champs.
- Scores : AP prime sur ESPN quand la page ESPN est figée avant la fin ; recoupe tout score de match du soir avec AP (si le filtre apnews.com est rejeté, cherche sans filtre).
- Rumeurs : chaque scénario d'échange doit être dit par la source pour ce joueur-là.
- Recoupe d'abord (relevé du 24 au soir) : « 17 points en huit minutes » de Curry (Basket USA dit « dans le dernier quart-temps »), « 9 de ses 26 points dans les six dernières minutes » de Tatum, bilans 6-23 et 15-15 attribués à une page non ouverte, rebonds offensifs de Boston (26 ou 14 selon la page : ne publier que s'ils figurent dans une feuille de match). Vidéos : celles d'hier viennent de videos/recentes.json ; relis la chaîne seulement si l'ID n'y figure pas (WYasV3V9UNk et kHJZEQ4lkpI déjà laissées). Diffuseurs : seulement entrées nouvelles ou changées (Noël et 26 au 30).
- Bilans d'équipe : une source par bilan, la même date de page ; en cas d'écart (Warriors 14-10 ou 14-12), garde le chiffre de la page la plus récente.

## Juriste
- Compare d'abord les fiches issues d'une lettre d'insider ou d'un article payant, puis les fiches de match.
- Note le nombre de reprises corrigées à chaque passage (0 les 17, 18, 19, 21, 23 et 24 au soir ; 1 brève corrigée le 22) ; au plus 1 citation par brève (2 relevées le 22 dans Nuggets-Clippers) : suivi de la consigne « fiche courte ».
- Photos : retraits appliqués le 17 ; ne signale que les nouvelles.
- Phrase de transparence du radar (P10) : relue et conforme le 20 ; plus rien à faire.
