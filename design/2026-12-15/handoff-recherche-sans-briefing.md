# Hand-off : recherche en haut de l'accueil, briefing retiré

Demande de l'éditeur : enlever le briefing (déjà dans la story « L'essentiel »), ajouter la barre de recherche en haut, c'est tout. Rien n'est appliqué par moi (le designer propose, ne modifie pas le site).

Fichier : `accueil-recherche-sans-briefing.patch` (diff de `index.html`, ~90 lignes). `git apply --check` OK sur le dépôt ; appliqué sur une copie : 6 onglets, plus de bloc briefing, recherche « wemb » → 33 résultats, croix → accueil rétabli, aucune erreur JS, aucun débordement à 390 px, accueil 4 461 px.

Contenu : bloc `.brief` supprimé de `home()` (et la constante `b` devenue inutile) ; onglet « Chercher » et vue Chercher retirés ; champ + menu équipe + résultats déplacés en haut de la vue Accueil ; ~15 lignes de script et de style. `search()` est réutilisée telle quelle. Aucune donnée nouvelle.

Pour l'appliquer : `git apply design/2026-12-15/accueil-recherche-sans-briefing.patch`, puis relire `index.html` en local.
