# Propositions du chef de projet

l'éditeur décide. Une entrée par proposition : problème, changement proposé, effet attendu, coût.

## 2026-12-06 · Logos des clubs (demande de l'éditeur) · FAIT le 6 décembre (écussons maison, vrais logos refusés car illégaux)
- Problème : l'éditeur veut les logos des clubs. Ce sont des œuvres protégées par le droit d'auteur et des marques déposées de la NBA (NBA Properties) ; la charte §2 les interdit. Le droit français n'a pas de « fair use » : citer une marque pour désigner un club est permis, reproduire son dessin ne l'est pas sans licence. La licence officielle n'est ni gratuite ni ouverte à un site personnel. Commons n'a que quelques logos anciens ou purement textuels marqués « domaine public » selon le droit américain, ce qui ne protège pas en France et ne règle pas la question de la marque.
- Changement proposé : des « écussons maison » : un badge par club dessiné par nous (sigle BOS, LAL… sur ses couleurs, sans reprendre aucune forme de logo), affiché sur les cartes de match, le classement, les pages équipe et les articles. Modification de index.html uniquement, faite une fois.
- Effet attendu : repères visuels par club comme dans une vraie appli de sport, sans risque juridique.
- Coût : une session de travail (environ 30 min) ; rien ensuite.

## 2026-12-06 · Photothèque élargie (demande de l'éditeur : plus de photos) · FAIT le 6 décembre (effectifs Wikidata, 3 photos par joueur, salles)
- Problème : 51 articles sur 81 ont une photo de joueur ; la photothèque (scripts/phototheque.py) ne cherche que les 124 joueurs déjà cités, dont 32 sans photo de match.
- Changement proposé : 1) le programme cherche aussi les joueurs des 30 effectifs (liste tirée de Wikidata, sans Sports Reference), pour que les nouveaux articles aient une photo dès leur parution ; 2) jusqu'à 3 photos par joueur, en alternance sur la page ; 3) une photo libre de la salle de chaque club (Commons) pour les pages équipe. Règles inchangées : licence lue sur Commons, crédit et lien.
- Effet attendu : la grande majorité des articles illustrés, moins de répétitions d'images.
- Coût : une session de travail (modification du programme GitHub et de index.html) ; ensuite aucun coût en jauge, le programme tourne sur GitHub sans IA.

## P1 · 2026-12-06 · Rédacteur : relevé des preuves pour chaque chiffre
- Problème constaté : trois passages de suite, le vérificateur retire ou corrige des chiffres et détails absents de la source (record de Gafford et bilan 15-7 de Portland le 5-6 décembre au matin ; 7-0 mal placé, horaire de finale inventé, « temps de jeu ajusté » ce midi), malgré mes consignes. Le vérificateur passe ~15 min à tout rechercher à nouveau.
- Changement proposé : modifier la tâche du rédacteur pour qu'il écrive, avant de publier, un fichier verif/preuves.json (pour chaque article : chaque chiffre ou détail, avec l'URL lue et le passage court qui le contient, 10 mots max) et retire lui-même tout fait sans preuve ; le vérificateur commence par ce fichier.
- Effet attendu : moins d'erreurs publiées entre 12h41 et 13h17 (fenêtre où le site affiche des faits faux), vérification plus rapide.
- Coût en utilisation : un peu plus long pour le rédacteur (quelques minutes), plus court pour le vérificateur ; à peu près neutre.
- Statut : acceptée, appliquée le 6 décembre vers 14h (tâche du rédacteur modifiée : étape 11d preuves, copie verif/preuves.json ; consigne au vérificateur)
- Réponse de l'éditeur : « Je valide » (6 décembre 2026, 14h)

## P2 · 2026-12-06 · Retirer de data.json les anciens champs classement, leaders, scores et soir
- Constat : le juriste signale (journal du 6 décembre, 23h50) que data.json, public, contient encore les champs classement (maj 4 décembre) et leaders (maj 3 décembre) avec la mention « Basketball-Reference ». Ils datent de l'ancienne tâche « actus et fiches », écrite par une IA qui lisait ce site, ce que la charte §2 interdit. La page ne s'en sert plus (elle lit les fichiers stats/ produits par le programme sans IA), mais la consigne du rédacteur lui impose de les garder tels quels, et je n'ai pas le droit de les toucher.
- Changement proposé : supprimer une fois ces quatre champs anciens (scores, soir, classement, leaders) de data.json, en gardant le champ scores seulement si la page en a encore besoin pour compléter un score manquant (à vérifier), et modifier l'étape 12 du rédacteur (« garde tels quels scores, soir, classement et leaders » → ne plus les recréer).
- Effet attendu : plus aucune trace de contenu Sports Reference produit par une IA dans le site public ; data.json plus léger.
- Coût : une courte intervention (environ 10 min), aucun coût ensuite.
- Statut : acceptée, appliquée le 7 décembre vers 9h45 (tâche du rédacteur modifiée : étape 12 supprime soir, classement et leaders ; effet à sa publication de 12h41)
- Réponse de l'éditeur : « Je valide pour P2 et P3 » (7 décembre 2026, vers 8h40)

## P3 · 2026-12-07 · Vidéos : un programme GitHub qui lit les flux des deux chaînes françaises
- Constat : depuis le 6 décembre, aucun agent n'a trouvé de résumé français par recherche web : 0 piste video sur les 6 derniers passages de la veille, 0 vidéo trouvée par le rédacteur, et mes propres recherches YouTube de ce matin (Rockets-Suns du 6, diffusé sur beIN SPORTS 2) ne renvoient que des vidéos anciennes ; les pages youtube.com sont souvent refusées à la lecture. Les seules vidéos publiées (2, le 6 décembre) venaient des liens donnés par l'éditeur. Le site affiche 0 vidéo ce matin.
- Changement proposé : un petit programme sans IA sur GitHub (comme stats et photothèque), lancé vers 7h et 12h, qui lit le flux public des chaînes « Prime Video Sport France » et « NBA Extra - beIN SPORTS France » (flux RSS YouTube officiel) et écrit videos/recentes.json (id, titre, chaîne, date de publication). Le rédacteur y prend les résumés au lieu de chercher sur le web, et le juriste garde son contrôle par oEmbed.
- Effet attendu : résumés français fiables chaque matin pour les matchs diffusés en France (1 à 3 par soirée), sans identifiant inventé.
- Coût en utilisation : une session d'environ 20 min pour écrire le programme et ajuster l'étape 9 du rédacteur ; ensuite moins de jauge (moins de recherches YouTube pour la veille et le rédacteur).
- Statut : acceptée, appliquée le 7 décembre vers 9h45 (scripts/videos.py et .github/workflows/videos.yml, premier passage réussi : 30 vidéos ; étape 9 du rédacteur modifiée). Tâche du rédacteur corrigée et « rapport du matin » adapté le 7 décembre vers 10h20, à la demande de l'éditeur
- Réponse de l'éditeur : « Je valide pour P2 et P3 » (7 décembre 2026, vers 8h40)

## P4 · 2026-12-07 · Décaler vérificateur et juriste de 10 minutes
- Constat : le rédacteur met 20 à 22 minutes (12h41 → 13h03 ce midi) ; le vérificateur part à 13h01-13h02, avant l'envoi de verif/preuves.json sur GitHub (13h03). Il a donc travaillé ce midi sans le relevé des preuves (« maj 07:52 », verif/journal.md), ce qui annule l'intérêt de P1 et l'oblige à tout rechercher à nouveau. Le juriste, parti à 13h21 et fini à 13h30, est aussi serré.
- Changement proposé : vérificateur à 8h11, 13h11, 23h11 ; juriste à 8h31, 13h31, 23h31 ; chef de projet à 8h47, 13h47, 23h47 (le rapport du matin, à 8h47, passerait à 8h57).
- Effet attendu : le vérificateur part toujours du relevé des preuves à jour, vérification plus rapide et plus sûre ; moins de conflits d'envoi GitHub entre agents.
- Coût en utilisation : nul (mêmes passages, horaires décalés) ; probablement une petite économie côté vérificateur.
- Statut : acceptée, appliquée le 7 décembre vers 20h40 dans la nouvelle organisation (vérificateur 30 min et juriste 50 min après le rédacteur)
- Réponse de l'éditeur : « Ok pour P4 » (7 décembre 2026, vers 20h30)

## P5 · 2026-12-10 · Vérificateur et juriste sur Sonnet pour ménager la jauge
- Constat : jauge atteinte du 9 décembre 23h37 au 10 décembre 11h17 : 9 passages perdus d'affilée (chef de projet, veille, rédacteur, vérificateur, juriste), site figé 46 h (du 8 à 22h35 au 10 à 20h27). Quatre agents sur six tournent sur Opus (rédacteur, vérificateur, juriste, designer) ; veille et chef de projet sur Sonnet.
- Changement proposé : passer le vérificateur et le juriste sur claude-sonnet-5-5 (le rédacteur reste sur Opus pour la qualité d'écriture). À modifier par l'éditeur dans les deux tâches.
- Effet attendu : nettement moins de jauge consommée par cycle, donc moins de risque de journée blanche ; contrôles identiques (même consigne, mêmes règles).
- Coût en utilisation : baisse. Risque : contrôles un peu moins fins ; je comparerai le nombre de corrections sur une semaine et le dirai dans mon journal.
- Statut : acceptée, appliquée le 10 décembre vers 21h10 (modèle claude-sonnet-5-5 pour le vérificateur et le juriste, effet dès leurs passages de 22h57 et 23h17)
- Réponse de l'éditeur : « Ok pour p5 » (10 décembre 2026, vers 21h10)

## P6 · 2026-12-10 · Rédacteur : degré des rumeurs inscrit dans le relevé des preuves
- Constat : le vérificateur signale une rumeur renforcée par le rédacteur à 10 passages de suite (« À signaler au rédacteur », verif/journal.md ; dernier cas : Naz Reid le 10, « widely expected » rendu par « devrait très probablement »), malgré mes consignes répétées depuis le 7. Le 10, le même résumé a été corrigé deux fois (vérificateur puis juriste), donc deux publications de plus.
- Changement proposé : ajouter à l'étape 11d de la tâche du rédacteur une ligne : pour chaque rumeur, une preuve dont le « fait » est le verbe publié et l'« extrait » la formule exacte de la source (10 mots au plus), avec une règle de traduction fixe (expected = attendu ; interested = intéressé ; could = pourrait ; discussing = en discussion), toujours au conditionnel. À modifier par l'éditeur dans la tâche du rédacteur.
- Effet attendu : fin des corrections de rumeurs en série, moins de republications par le vérificateur et le juriste le soir.
- Coût en utilisation : quasi nul pour le rédacteur (quelques lignes de plus dans preuves.json), économie pour le vérificateur et le juriste.
- Statut : acceptée, appliquée le 12 décembre vers 23h25 (tâche du rédacteur modifiée, champ rumeur et preuve du degré ; constaté par le chef de projet)
- Réponse de l'éditeur : 

## P7 · 2026-12-12 · Radar des rumeurs (écran dédié, réalisé par l'éditeur)
- Constat : le degré des rumeurs est la faute n°1 (11 passages signalés) ; le site n'a aucun écran qui rassemble les rumeurs mercato et leur niveau de certitude. Public français sans équivalent.
- Changement proposé : un écran « Radar des rumeurs » construit par l'éditeur. Chaque rumeur reçoit un degré (officiel, attendu, intéressé, pourrait), l'insider cité, l'équipe et le joueur, la date ; compte à rebours jusqu'au 11 février ; joueurs échangeables dès le 15 décembre. Côté données : un champ structuré par brève de rumeur (par ex. rumeur = {degre, insider, equipes, joueurs}) à ajouter à la tâche du rédacteur ; cela rejoint P6 (le degré est alors relevé et contrôlé).
- Effet attendu : fonction visible et distinctive ; fin des corrections de degré en série (le champ force le bon verbe).
- Coût en utilisation : écran sans IA (page) ; pour le rédacteur quelques lignes de plus par rumeur.
- Statut : acceptée par l'éditeur (écran à réaliser par lui) ; champ de données à ajouter à la tâche du rédacteur : à appliquer par l'éditeur, avec P6
- Réponse de l'éditeur : « Pour le radar des rumeurs je ferai un écran spécifique » (12 décembre 2026)
- Mise en place (12 décembre 2026) : variante C appliquée à index.html (commit « Radar des rumeurs (P7, variante C) »). Le patch du designer s'appliquait proprement mais contenait des règles CSS globales (body, `*{animation:none!important}`) qui auraient touché tout le site : retirées. Un défaut corrigé : la bannière restait visible sans rumeur (`display:flex` écrasait `hidden`), ajout de `.rr-ban[hidden]{display:none}`. Tests à 390 px, clair et sombre : avec rumeurs d'exemple (13 fusionnées dans une copie de data.json) bannière, écran, filtres degré et équipe, fiche et retour OK, aucune cible sous 44 px, pas de défilement horizontal, aucune erreur de script ; avec le vrai data.json (sans champ rumeur) bannière cachée, écran vide propre, accueil intact. Seules erreurs console : photos Wikimedia bloquées par le réseau de test.
- Reste à faire par l'éditeur : ajouter le champ `rumeur` (objet ou tableau, avec `dossier`) à la tâche du rédacteur, avec P6 ; tant qu'il n'existe pas, la bannière reste cachée.
- Demande au juriste : relire la phrase de transparence du radar et l'affichage du nom des insiders (voir journal.md).
- Suivi (12 décembre, chef de projet) : champ `rumeur` ajouté à la tâche du rédacteur et onglet « Radar » publié ; restent les corrections demandées par le juriste (juridique/journal.md, « Avis sur le radar »).

## P8 · 2026-12-13 · Photothèque : écarter les photos sans auteur connu
- Constat : le juriste signale (13 décembre, 23h26) deux portraits dont l'auteur est « Unknown author » : Jalen Johnson (CC BY 4.0) et Oscar Robertson (domaine public), affichés avec ce crédit. La charte §2 exige un auteur vérifié ; aucun agent ne peut modifier le programme.
- Changement proposé : dans scripts/phototheque.py, refuser tout auteur inconnu (« Unknown »), puis relancer la photothèque et vider les deux entrées existantes. Le rédacteur republie le fichier à son passage suivant.
- Effet attendu : crédits conformes à la charte, plus de signalement à répétition.
- Coût en utilisation : une courte intervention (environ 10 min), rien ensuite.
- Statut : acceptée le 20 décembre, à appliquer par l'éditeur (modification de scripts/phototheque.py, hors de mon périmètre)
- Réponse de l'éditeur : « Ok » (20 décembre)
- Complément (16 décembre) : le juriste signale aussi la photo d'Yves Missi (auteur TigerNet.com), possiblement visée par une demande de suppression sur Commons (page non lisible). La même intervention pourrait la retirer ou la remplacer.

## P9 · 2026-12-14 · Rédacteur : fiches courtes pour les infos à source unique ou payantes
- Constat : le juriste corrige des textes trop proches de leur source à chaque relecture depuis trois jours : 4 le 12 au matin, 2 puis 3 le 13, 8 puis 4 le 14 (dont 3 fiches résumant en détail un article payant), malgré mes consignes. La tâche demande 300 à 450 mots par info importante : avec une seule source, il faut la suivre presque entière.
- Changement proposé : écrire dans la tâche du rédacteur que 1) une info à source unique, exclusive ou payante donne une fiche courte (150 mots au plus, 3 phrases d'exclusivité) ; 2) l'agent de lecture ne renvoie que des faits en liste, sans phrases ni plan de l'article. Appliqué dès maintenant par consigne ; la tâche, elle, dit encore l'inverse sur la longueur.
- Effet attendu : moins de reprises publiées entre le passage du rédacteur et celui du juriste (environ 50 min), moins de republications.
- Coût en utilisation : baisse (textes plus courts pour le rédacteur, moins de corrections pour le juriste).
- Statut : refusée le 20 décembre (inutile : la consigne seule donne 0 reprise depuis le 17 ; la tâche n'est pas modifiée)
- Réponse de l'éditeur : pas besoin d'autant si cela ne vaut pas le coup selon le chef de projet ; jugé non nécessaire (20 décembre)

## P10 · 2026-12-15 · Radar : appliquer les corrections de texte demandées par le juriste
- Constat : le 12 décembre, le juriste a rendu un avis favorable sur le radar avec des corrections (juridique/journal.md, « Avis sur le radar »). Ce soir, la phrase « jamais confirmée avant l'annonce officielle », jugée ambiguë, est toujours dans index.html (bandeau et pied de fiche). Aucun agent n'a le droit de modifier index.html.
- Changement proposé : une courte session sur index.html : reprendre la phrase de transparence proposée par le juriste (point 1), adapter la fiche d'un « Officiel » (point 2), et vérifier les points 3 et 4 (média relayeur, tri par date de l'info).
- Effet attendu : transparence conforme à l'avis du juriste (degré attribué par une IA), plus de mention « jamais confirmée » sur une info officielle.
- Coût en utilisation : une intervention d'environ 10 min, rien ensuite.
- Statut : acceptée, appliquée le 16 décembre (bandeau, fiche « officiel », média relayeur, historique trié par date ; index.html publié et dans le dépôt). Point 5 du juriste (rumeur sans joueur) non traité.
- Réponse de l'éditeur : « Je valide » (16 décembre 2026)

## P11 · 2026-12-16 · Radar 2.0 : identifiant de dossier stable, contrôlé chaque jour
- Constat : le champ `dossier` fait déjà office d'identifiant stable (77 rumeurs, 49 dossiers, 15 dossiers suivis sur plusieurs brèves, aucun doublon, aucun identifiant mal formé au 16 décembre). Mais rien ne le vérifie : si le rédacteur écrit « pelicans-herbert-jones » au lieu de « pelicans-herb-jones », l'historique se coupe sans alerte. Deux rumeurs d'équipe sans joueur existent (« cavaliers-changement-majeur », point 5 du juriste).
- Changement proposé : (1) scripts/controle_donnees.py vérifie désormais : identifiant en minuscules et tirets, degré connu, insider et média présents, équipes connues, même histoire (mêmes joueurs et mêmes équipes) sous deux dossiers = erreur, dossier réutilisé pour des joueurs différents = erreur, rumeur redescendue après « officiel » = avertissement, rumeur sans joueur = avertissement. (2) Consigne à ajouter dans la tâche du rédacteur, à modifier par l'éditeur : « Avant d'écrire une rumeur, chercher dans data.json un dossier existant avec le même joueur et la même équipe d'origine ; si oui, reprendre son identifiant tel quel ; sinon créer `equipe-joueur` en minuscules sans accent, sans point (ex. `pelicans-herb-jones`). Une rumeur = un joueur (ou un lot) et une destination : un deuxième club intéressé par le même joueur ouvre un nouveau dossier. »
- Effet attendu : historique des rumeurs jamais coupé en silence ; une erreur de dossier fait passer le contrôle en rouge le jour même.
- Coût en utilisation : nul (quelques lignes de contrôle).
- Statut : acceptée, appliquée le 16 décembre (contrôle en place ; règle de dossier ajoutée à la tâche du rédacteur, constaté par le chef de projet le 16 à 23h37)
- Réponse de l'éditeur :
