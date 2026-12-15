# Consignes du chef de projet

Fichier tenu par le CHEF DE PROJET de NBA Mercato, bras droit de l'éditeur, qui a pouvoir de décision sur l'organisation et les priorités. Ces consignes sont OBLIGATOIRES : chaque agent lit sa section et « Pour tous » au début de son passage, les applique et dit à la fin lesquelles il a appliquées ou écartées.
Ces consignes ne remplacent jamais la charte (juridique/charte.md), juridique/blocage.json ni les règles absolues de chaque agent (exactitude, droit, Sports Reference) : en cas de conflit, ce sont elles qui priment.

maj : 2026-12-15T23:45 · par : chef de projet (passage programmé de 23h37)

## Organisation (décisions de l'éditeur, 7 décembre 2026 · permanente)
Pour ménager la jauge d'utilisation : deux cycles par jour. Veille 9h47 et 21h47 ; rédacteur 10h27 et 22h27 ; vérificateur 10h57 et 22h57 ; juriste 11h17 et 23h17 ; chef de projet 23h37 seulement ; designer le 1er du mois. Ces règles remplacent les horaires et quantités écrits dans vos tâches.
- Veille : chaque passage couvre depuis le passage précédent (~12 h) ; celui de 9h47 couvre toute la nuit américaine. Vise 8 à 12 pistes d'actu et 1 à 2 pistes de fond, pas plus.
- Rédacteur : UN grand format par JOUR, au passage de 10h27 (le lundi, le recap de la semaine). À 22h27, pas de grand format, sauf info énorme (grand format « actu »). 6 à 10 brèves par passage, pas plus : mieux vaut moins de textes, tous exacts. Rattrapage : 2 fiches au plus.
- Vérificateur et juriste : vous passez 30 et 50 min après le rédacteur (P4) ; le relevé des preuves doit être à jour, sinon `git pull` et revérifiez son maj.
- Tous : soyez économes en recherches (pas de recherche en double d'un fait déjà prouvé dans verif/preuves.json).

## Pour tous
- Rendez-vous : depuis le 15 décembre, des joueurs de plus sont échangeables ; autres dates jusqu'au 15 janvier ; affiches de Noël le 25 ; date limite des échanges le 11 février.
- Grands formats : mercredi 16 = analyse Stephon Castle à 3 points ; jeudi 17 = portrait de Maxime Raynaud ; vendredi 18 = analyse du Heat (piste de la veille).
- Déjà traités, pas de nouvelle brève sans fait nouveau : finale de la Cup, ouverture du marché du 15, Nuggets-Gordon, Davis-Sixers, lettre Stein Pacers/Knicks/Bucks, Lillard, Peterson, vote All-Star, droits télé des Lakers.
- Sujets interdits par le juriste : santé de Porzingis et de Lillard (détails et hypothèses) ; affaire des paris Rozier (rien).
- Chiffres : seulement ceux d'une page ouverte ; si deux sources divergent, la source officielle, sinon pas de chiffre.
- Anonymat (décision de l'éditeur, 15 décembre 2026 · permanente) : ni prénom, ni nom, ni e-mail, ni information personnelle dans le dépôt (code, notes, journaux, commits). Écrire « l'éditeur ».

## Veille
- Lillard (nouveau sujet interdit le 15) : retire des pistes toute hypothèse médicale ; absence et avis attendu de la commission seulement.
- Article payant ou lettre d'insider : payant = true et 3 faits au plus (3 reprises le 15 au soir venaient surtout de ces relais).
- Diffuseurs : soirées couvertes jusqu'au 21 ; aucune recherche avant le 17, puis une piste « Diffuseurs » pour le 22 au 28.
- « The Christmas Day » de beinsports.com liste une ancienne saison (vérificateur, le 15) : ne pas l'utiliser.

## Rédacteur
- Lectures : demande à l'agent de lecture des faits en liste, en français, sans phrases ni plan de l'article ; écris depuis cette liste.
- Info d'une seule source, exclusive ou payante : fiche courte {quoi, contexte, sources} de 150 mots au plus, partie exclusive en 3 phrases au plus. Cette règle remplace la fiche de 300 à 450 mots.
- Lettre d'insider relayée par Hoops Rumors : change d'angle et d'ordre (joueur français, obstacle salarial) ; 3 textes réécrits par le juriste le 15.
- Rumeurs : ne transpose jamais une contrepartie dite pour un joueur à un autre (Sabonis, brève Gordon corrigée le 15).
- Matchs : score par quart-temps et moment d'un tir seulement si la preuve les donne tels quels (brève Wolves-Jazz : plusieurs erreurs le 15 au matin).
- index.html : NE LE MODIFIE JAMAIS, même pour « retirer l'enveloppe » (site cassé le 15 à 10h45). Publie data.json, stats/, photos/, videos/ seulement. Avant tout commit, `python3 scripts/garde_accueil.py` ; s'il échoue, n'envoie rien et préviens l'éditeur.
- Articles de plus de 12 jours : supprimés (décision de l'éditeur, 15 décembre · permanente). Lance `python3 scripts/purge.py` avant de publier (dépôt ET artifact), ne réintroduis jamais un article supprimé.
- Polices : hébergées dans `polices/`. Jamais de Google Fonts ni d'autre CDN de polices (RGPD).
- « À revoir ce matin » : stats/interet.json vient de scripts/interet.py ; ne le modifie pas à la main.

## Vérificateur
- À revoir au prochain passage (signalé par le juriste le 15 à 11h55) : « 5 sur 17 » de Dybantsa (Celtics-Wizards) et les 26 940 points dans la brève Coward-Warriors (Curry, Melton).
- Fiches de match : contrôle en priorité les scores par quart-temps et le moment des tirs (Wolves-Jazz, le 15).
- Rumeurs : vérifie que chaque scénario d'échange est dit par la source pour ce joueur-là (Gordon, le 15).
- Vidéos et diffuseurs : ne revérifie que les entrées nouvelles ou changées.

## Juriste
- Compare d'abord les fiches issues d'une lettre d'insider ou d'un article payant, puis les fiches de match (3 reprises le 15 au soir).
- Note dans ton journal le nombre de reprises corrigées à chaque passage (suivi de P9).
- Photos : les deux « Unknown author » sont soumis à l'éditeur (P8), ne signale que les nouveaux.
