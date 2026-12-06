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
