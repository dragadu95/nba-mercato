# Radar des rumeurs : guide de construction pour l'éditeur (variante C retenue)

l'éditeur a choisi la variante C le 12 décembre 2026. Je ne modifie pas le site : voici tout ce qu'il faut pour le construire. Maquette de référence : `2026-12-12-p3-radar-lisible-et-liste.html` (HTML autonome : son CSS et son JS se copient presque tels quels). Module de données prêt à l'emploi : `radar-module.js`.

## 0. Prêt à appliquer : `radar-integration.patch`
Patch complet de `index.html` (écran Radar, bannière d'entrée sur l'accueil, CSS préfixé `rr-`, code dans le bloc principal du script). Testé sur une copie avec des rumeurs d'exemple (`radar-exemple-champ-rumeur.json`) : bannière visible, écran, filtres, fiche, aller-retour, 390 px clair et sombre, aucune erreur, aucune cible sous 44 px. Vérifié avec `git apply --check` : s'applique proprement sur l'index.html actuel (rien n'a été appliqué).
Pour l'appliquer (l'éditeur, ou l'agent qui tient index.html) : `git apply design/2026-12-12/radar-integration.patch`, puis relire le diff, tester, publier.
Sans champ `rumeur` dans data.json, la bannière reste cachée et l'écran affiche « Pas de rumeur classée pour le moment » : l'appliquer avant les données ne casse rien.
**Constat des tests : une brève peut contenir plusieurs rumeurs** (ex. la brève du 12 déc. annonce l'échange officiel et la rumeur Jones/Mathurin). Le patch accepte donc `rumeur` en objet OU en tableau ; le rédacteur doit pouvoir écrire un tableau.

## 1. Les données (à faire en premier)
Ajouter à la tâche du rédacteur (avec P6) un champ par brève de rumeur :

    "rumeur": { "degre": "pourrait|intéressé|attendu|officiel",
                "insider": "Shams Charania", "media": "ESPN",
                "equipes": ["Équipe d'origine", "équipe visée 1", "..."],
                "joueurs": ["Nom 1", "Nom 2"],
                "dossier": "davis-wizards" }

- `degre` : un des 4 mots exacts, relevé sur le verbe de la source (P6) : « could » = pourrait, « interested » = intéressé, « expected » = attendu, annonce de l'équipe = officiel.
- `equipes` : l'équipe d'origine en premier, puis les équipes visées. Noms complets comme dans `COL` (« New Orleans Pelicans »).
- `dossier` : identifiant court et stable, identique d'une brève à l'autre pour la même histoire (« davis-wizards »). C'est lui qui produit l'évolution du degré (« pourrait → attendu ») ; sans lui chaque brève reste une carte seule.
- Brève qui n'est pas une rumeur : pas de champ `rumeur`.
- Le reste vient déjà de data.json : `titre`, `resume`, `fiche.quoi/contexte/sources`, `url`, `source`, `date`, `ajouteLe` (heure de Paris).

## 2. Construire en deux temps
**Temps 1, la liste (petit)** : en-tête avec compte à rebours (11 février 2027, 15 décembre), phrase de transparence, « Ce qui a bougé », quatre boutons de degré, pastilles d'équipe, cartes groupées par degré ou par date.
**Temps 2, le radar (moyen à gros)** : bandes colorées, écussons, noms, flèches du chemin parcouru, carte du rond touché. Aucune donnée en plus.

## 3. Où le brancher dans index.html
- Ajouter un écran « Radar » (onglet ou entrée depuis la section mercato) ; la maquette n'a pas de barre d'onglets, celle du site reste.
- Réutiliser ce qui existe déjà dans index.html : `COL`, `AB`, `shortT`, `esc`, `ecu(t,size)` (écusson maison), les variables CSS (`--bg`, `--card`, `--ink`, `--mut`, `--line`, `--o`, `--otxt`, `--cond`).
- À ajouter : les 4 couleurs de jauge `--g1` à `--g4` (déclarées en tête de `radar.css` dans la maquette, avec leur version claire et sombre).
- Un tap sur une carte : utiliser la fiche existante `openRd(id)` de la brève, et y ajouter l'encadré « rumeur » (jauge, libellé, insider, évolution) comme dans la maquette (fonction `fiche`).
- Compte à rebours : calculé avec la date du jour à Paris (fonction `jours`), jamais écrit en dur.
- `construireRumeurs(articles, {max:12})` de `radar-module.js` transforme les brèves en liste prête pour l'écran et place les ronds (distance minimale entre ronds : 66 px sur 358 px de large, testée sur les 9 rumeurs de la maquette) ; au-delà de 12 rumeurs, garder les plus récentes sur le radar et toutes dans la liste.

## 4. Points d'attention (accessibilité et règles du site)
- Le degré ne repose jamais sur la couleur seule : jauge à 4 barres (pleines / pointillées), libellé en toutes lettres, « 3/4 », et la position dans la bande du radar.
- Cibles tactiles d'au moins 44 px (boutons de degré, noms de bande, ronds, cartes).
- Clair et sombre : toutes les couleurs passent par `light-dark()`, comme le site ; animation des rumeurs officielles coupée avec `prefers-reduced-motion`.
- Aucun logo ni photo ; écussons maison seulement ; aucune cote ni pari.
- Phrase de transparence toujours visible : « Des rumeurs, pas des faits. Chaque info est attribuée à son insider et jamais confirmée avant l'annonce officielle. Textes rédigés par Claude, une IA, à partir des sources citées. »
- Rumeurs : toujours au conditionnel, sauf degré « officiel » ; sujets interdits (juridique/blocage.json) exclus avant affichage.
- Cas vides : aucun résultat pour un filtre (message prévu dans la maquette) ; aucune rumeur du tout (afficher « Pas de rumeur en ce moment »).

## 5. Vérifications avant de publier
1. 390 px de large, clair et sombre : pas de défilement horizontal, aucune erreur de console.
2. Chaque degré se lit en niveaux de gris (jauge + mot).
3. Filtrer par degré puis par équipe : le radar estompe les ronds hors filtre, la liste se met à jour, le compteur aussi.
4. Une rumeur dont le degré change garde sa carte et affiche son évolution.
5. Aucun fait des cartes n'est plus ferme que la brève source (rejouer la règle P6).

## 6. À valider par le juriste
- Formulation de la phrase de transparence et affichage du nom des insiders (déjà attribués dans les brèves).
- Aucun autre point nouveau : pas de photo, pas de logo, pas de stat.
