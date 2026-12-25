# Revenir à la dernière version qui marchait

Le site est publié depuis la branche `main` : revenir en arrière, c'est remettre un ancien fichier dans un nouveau commit.
L'historique n'est jamais réécrit.

1. Repérer le dernier commit sain : GitHub → dossier `js` ou `css` (ou `index.html`) → **History**.
2. Annuler le commit fautif : `git revert <commit>` puis `git push` (ou le bouton **Revert** d'une demande de fusion).
3. Si plusieurs fichiers sont touchés : `git checkout <commit-sain> -- index.html css js sw.js 404.html scripts` puis commit et push.
4. Vérifier : onglet **Actions** au vert, puis le site après 10 minutes (durée du cache de GitHub Pages).

Ne pas remettre d'anciens `data.json`, `stats/` ou `videos/` : ce sont des données du jour, les robots les reconstruisent.

Sauvegarde avant le plan de correction du 25 décembre 2026 : branche `sauvegarde-avant-p0`.

## Vérifier avant de publier

`python3 scripts/test_parcours.py` (données fictives, aucune statistique lue) et `node scripts/test_safezone.js`.
Les articles écartés par le contrôle automatique sont listés dans `quarantaine.json` avec la règle en cause.
