# Propositions du chef de projet

Frédéric décide. Une entrée par proposition : problème, changement proposé, effet attendu, coût.

## 2026-12-06 · Logos des clubs (demande de Frédéric) · FAIT le 6 décembre (écussons maison, vrais logos refusés car illégaux)
- Problème : Frédéric veut les logos des clubs. Ce sont des œuvres protégées par le droit d'auteur et des marques déposées de la NBA (NBA Properties) ; la charte §2 les interdit. Le droit français n'a pas de « fair use » : citer une marque pour désigner un club est permis, reproduire son dessin ne l'est pas sans licence. La licence officielle n'est ni gratuite ni ouverte à un site personnel. Commons n'a que quelques logos anciens ou purement textuels marqués « domaine public » selon le droit américain, ce qui ne protège pas en France et ne règle pas la question de la marque.
- Changement proposé : des « écussons maison » : un badge par club dessiné par nous (sigle BOS, LAL… sur ses couleurs, sans reprendre aucune forme de logo), affiché sur les cartes de match, le classement, les pages équipe et les articles. Modification de index.html uniquement, faite une fois.
- Effet attendu : repères visuels par club comme dans une vraie appli de sport, sans risque juridique.
- Coût : une session de travail (environ 30 min) ; rien ensuite.

## 2026-12-06 · Photothèque élargie (demande de Frédéric : plus de photos) · FAIT le 6 décembre (effectifs Wikidata, 3 photos par joueur, salles)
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
- Réponse de Frédéric : « Je valide » (6 décembre 2026, 14h)

## P2 · 2026-12-06 · Retirer de data.json les anciens champs classement, leaders, scores et soir
- Constat : le juriste signale (journal du 6 décembre, 23h50) que data.json, public, contient encore les champs classement (maj 4 décembre) et leaders (maj 3 décembre) avec la mention « Basketball-Reference ». Ils datent de l'ancienne tâche « actus et fiches », écrite par une IA qui lisait ce site, ce que la charte §2 interdit. La page ne s'en sert plus (elle lit les fichiers stats/ produits par le programme sans IA), mais la consigne du rédacteur lui impose de les garder tels quels, et je n'ai pas le droit de les toucher.
- Changement proposé : supprimer une fois ces quatre champs anciens (scores, soir, classement, leaders) de data.json, en gardant le champ scores seulement si la page en a encore besoin pour compléter un score manquant (à vérifier), et modifier l'étape 12 du rédacteur (« garde tels quels scores, soir, classement et leaders » → ne plus les recréer).
- Effet attendu : plus aucune trace de contenu Sports Reference produit par une IA dans le site public ; data.json plus léger.
- Coût : une courte intervention (environ 10 min), aucun coût ensuite.
- Statut : acceptée, appliquée le 7 décembre vers 9h45 (tâche du rédacteur modifiée : étape 12 supprime soir, classement et leaders ; effet à sa publication de 12h41)
- Réponse de Frédéric : « Je valide pour P2 et P3 » (7 décembre 2026, vers 8h40)

## P3 · 2026-12-07 · Vidéos : un programme GitHub qui lit les flux des deux chaînes françaises
- Constat : depuis le 6 décembre, aucun agent n'a trouvé de résumé français par recherche web : 0 piste video sur les 6 derniers passages de la veille, 0 vidéo trouvée par le rédacteur, et mes propres recherches YouTube de ce matin (Rockets-Suns du 6, diffusé sur beIN SPORTS 2) ne renvoient que des vidéos anciennes ; les pages youtube.com sont souvent refusées à la lecture. Les seules vidéos publiées (2, le 6 décembre) venaient des liens donnés par Frédéric. Le site affiche 0 vidéo ce matin.
- Changement proposé : un petit programme sans IA sur GitHub (comme stats et photothèque), lancé vers 7h et 12h, qui lit le flux public des chaînes « Prime Video Sport France » et « NBA Extra - beIN SPORTS France » (flux RSS YouTube officiel) et écrit videos/recentes.json (id, titre, chaîne, date de publication). Le rédacteur y prend les résumés au lieu de chercher sur le web, et le juriste garde son contrôle par oEmbed.
- Effet attendu : résumés français fiables chaque matin pour les matchs diffusés en France (1 à 3 par soirée), sans identifiant inventé.
- Coût en utilisation : une session d'environ 20 min pour écrire le programme et ajuster l'étape 9 du rédacteur ; ensuite moins de jauge (moins de recherches YouTube pour la veille et le rédacteur).
- Statut : acceptée, appliquée le 7 décembre vers 9h45 (scripts/videos.py et .github/workflows/videos.yml, premier passage réussi : 30 vidéos ; étape 9 du rédacteur modifiée). Reste à faire par Frédéric : corriger dans la tâche du rédacteur des barres obliques en trop devant des guillemets (en attendant, consigne au rédacteur), et adapter le contrôle du « rapport du matin » (il vérifie encore classement.maj et leaders.maj)
- Réponse de Frédéric : « Je valide pour P2 et P3 » (7 décembre 2026, vers 8h40)
