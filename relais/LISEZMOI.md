# Scores en direct : mise en service (une seule fois)

1. Compte gratuit sur cloudflare.com, puis « Workers » : créer un Worker (modèle « Hello World »).
2. Remplacer son code par le contenu de `worker.js`, puis « Deploy ».
3. Dans les réglages du Worker, ajouter un secret nommé `BALLDONTLIE_KEY` (clé gratuite du compte balldontlie.io).
4. Copier l'adresse du Worker (`https://….workers.dev`) dans `const RELAIS=""` à la fin de `index.html`
   (dépôt ET artifact : le rédacteur recopie la page de l'artifact dans le dépôt).

Le direct ne s'affiche que sur la version GitHub Pages ; la version claude.ai ne peut pas appeler le relais.
