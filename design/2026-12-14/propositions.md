# Passage du 14 décembre 2026 : re-challenge du parcours (accueil et barre du bas)

Demande de l'éditeur : optimiser le parcours utilisateur, surtout l'accueil et les rubriques du bas ; objectif : un mélange de « trouver l'info plus vite », « revenir chaque jour » et « comprendre la fiabilité ». Rien n'a été appliqué au site.

## Audit (site actuel, 390 px, vrai contenu)
- 7 onglets (le Radar a été ajouté) : ~55 px chacun, libellés 11 px.
- Accueil ≈ 5 000 px (6 écrans) ; mêmes infos répétées dans plusieurs rubriques.
- Premier écran : deux bandeaux, stories et Radar avant les résultats ; « À la une » coupée sous la barre.
- Aucune notion de « depuis ta dernière visite » ; Équipe = mur de 30 équipes ; Chercher = menu déroulant de 30 équipes, recherche vide sans suggestion.
- Onglet Stats non audité visuellement (règle Sports Reference : contenu de stats/ jamais lu ; copie du site faite sans le dossier stats/).

## P1 · Accueil en un écran utile (effort moyen) : `2026-12-14-p1-accueil-un-ecran-utile.html`
« N nouveautés depuis ta dernière visite », À la une, 2 raccourcis (La nuit 30 s, Radar), résultats en bandeau, UNE liste groupée par jour filtrée par pastilles collantes, sans doublon. ≈ 2 500 px au lieu de 5 000. Données : celles de data.json (`categories`, `ajouteLe`, `une`, `scores`) + dernière visite en localStorage.

## P2 · Navigation à 5 onglets (effort petit) : `2026-12-14-p2-navigation-cinq-onglets.html`
Accueil · Mercato · Vidéos · Mon équipe · Stats ; Radar dans Mercato ; Chercher en icône en haut avec suggestions (joueurs et équipes les plus cités, calculés dans la page) ; le choix des 30 équipes seulement à la première ouverture de Mon équipe. Aucune donnée nouvelle.

## P3 · Ma NBA (effort moyen à gros) : `2026-12-14-p3-ma-nba.html` (ajouter `#equipe=San%20Antonio%20Spurs` pour l'état « équipe choisie », `#onboarding` pour le premier écran)
Carte « Ta NBA en un tap » (6 équipes populaires, « Les 30 équipes », « Plus tard »), puis bloc « Ma NBA » aux couleurs de l'équipe (nouveautés, dernier match, vidéo), la ligue ensuite. Données : `equipes` des infos ; pour la vidéo de l'équipe, mieux vaut un champ `equipes` sur `videos` (comme dans videos/recentes.json) que le texte libre `match`.

## Vérifié / limites
- Vérifié : 390 × 844 clair et sombre, 1100 px ; aucune erreur JS, aucun débordement, aucune cible tactile sous 44 px ; recherche, filtres, choix d'équipe, ouverture d'une info fonctionnent.
- Limites : maquettes sur le contenu du jour ; « dernière visite » fictive (la veille au soir) tant que le navigateur n'en a pas enregistré une ; polices Google Fonts non chargeables dans mon environnement (polices de secours sur les captures) ; onglets Stats et fiche d'une info non redessinés.
- À valider par le juriste : rien de nouveau (pas de photo, pas de logo, pas de stat ; choix d'équipe gardé dans le navigateur).

**Recommandation : P1 + P2 ensemble d'abord (gain immédiat, aucune donnée nouvelle), puis P3 pour donner une raison de revenir chaque jour.**

## P4 · Variante légère demandée par l'éditeur : la recherche sur l'accueil (effort petit) : `2026-12-14-p4-recherche-sur-laccueil.html`
Le site actuel est conservé tel quel. L'onglet Chercher est retiré (7 → 6 onglets) et son champ devient une barre en haut de l'accueil, collée au défilement ; en tapant, les résultats remplacent l'accueil, la croix rétablit l'accueil ; le menu équipe n'apparaît qu'en cherchant. La fonction `search()` existante est réutilisée. Vérifié : 390 px clair et sombre, aucun débordement, aucune erreur, cibles ≥ 44 px (onglet Stats non affiché : règle Sports Reference).
