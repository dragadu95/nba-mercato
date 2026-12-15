# Passage du 15 décembre 2026 : le briefing dans les stories

Idée de l'éditeur. Rien n'est appliqué au site.

## P5 · `2026-12-15-p5-briefing-dans-les-stories.html` (effort très petit)
Les quatre phrases du briefing (`retenir` dans data.json) sont déjà la story « L'essentiel » ; l'accueil les répète entre « À la une » et les grands formats. Proposition : supprimer ce bloc dans `home()` (la ligne qui construit `<section class="brief">`), mettre « L'essentiel » en première story (une ligne dans `buildStories`) et renommer le bouton « L'essentiel en 30 secondes ». Accueil : 5 003 → 4 562 px à 390 px.
À peser : le texte n'est plus visible sans ouvrir la story ; compromis possible : un lien « L'essentiel du jour » sous « À la une ».
Vérifié : 390 px sombre, aucune erreur JS, la story s'ouvre sur « L'essentiel 1/4 ». Stats non affiché (règle Sports Reference).

## P7 · Radar plus stylé sur l'accueil + badge dans la barre du bas : `2026-12-15-p7-radar-style-accueil.html` (effort petit)
Bandeau de 125 px : mini-radar animé (immobile si « réduire les animations »), « 58 jours », quatre degrés avec jauge de 1 à 4 barres et nombre. Onglet Radar : badge = rumeurs attendues ou officielles. Construit sur la version « recherche en haut, briefing retiré ». Données : champs `rumeur` existants. Vérifié : 390 px clair/sombre, aucun débordement ni erreur.

## P8 · « En direct » et « La nuit en résultats » fusionnés : `2026-12-15-p8-direct-et-resultats-fusionnes.html` + `direct-et-resultats-fusionnes.patch` (non appliqué)
Une seule rangée : quand le relais renvoie un match en cours, ses cartes passent en tête (cadre orange, « En cours · 3e quart-temps »), avec une pastille « ● En direct » à côté du titre ; quand tout est fini, plus rien de la pastille ni du bloc direct : la rangée reste comme avant, alimentée par data.json. La mention BALLDONTLIE n'apparaît que s'il y a du live. Bloc de 455 px → 289 px avec du live. Les matchs du direct dans la maquette sont FICTIFS (relais simulé). Vérifié : 390 px, aucune erreur, pas de débordement ; `git apply --check` OK. Le relais ne répond que sur github.io (inchangé).
