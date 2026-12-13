# Scores en direct : mise en service (une seule fois)

[![Déployer sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/dragadu95/nba-mercato/tree/main/relais)

1. Cliquer le bouton, se connecter à Cloudflare et à GitHub (comptes gratuits).
2. Coller la clé balldontlie.io dans le champ `BALLDONTLIE_KEY`, puis déployer.
3. Copier l'adresse obtenue (`https://….workers.dev`) dans `const RELAIS=""` de `index.html`
   (dépôt ET artifact).

Cloudflare copie ce dossier dans un nouveau dépôt de ton compte GitHub : c'est normal.
Le direct ne s'affiche que sur la version GitHub Pages ; la version claude.ai ne peut pas appeler le relais.
