# Passage du 1er janvier 2027 : lire la nuit sans rien gâcher

Page : https://claude.ai/artifact/PjodvcsHjgcHfpyhPu9ibn · Rien n'est appliqué au site.

## Audit (accueil validé le 31 décembre, 390 px et 1280 px)
- La Safe Zone cache l'article entier dès qu'une phrase cite un résultat : le grand format du jour (portrait de Stephon Castle) devient « Portrait · Spurs : des résultats sont cités (titre masqué) », et Le fil aligne des cartes « un article sur ce match (titre masqué) » identiques.
- Pas de thème clair : base.css force `color-scheme:dark` alors que les couleurs claires (light-dark) existent déjà.
- 14 grands formats sans vitrine ni lecteur dédié (carrousel à ~1 000 px sur l'accueil).
- Accessibilité : 7 onglets de 51 px, libellés à 10 px ; lien « YouTube ↗ » de 17 px de haut ; sur ordinateur, une colonne étirée à 1 070 px.
- Points forts : accueil My Catch Up + stories + matchs, identité condensée et orange, transparence IA visible, aucune erreur dans la console.

## P1 · Safe Zone phrase par phrase : `2027-01-01-p1-safe-zone-phrase.html` (effort petit à moyen, recommandée en premier)
Titre gardé s'il ne dit rien du résultat, sinon titre de remplacement (« Spurs – Hornets : le match raconté sans le score ») ; une phrase sans spoiler tirée de la fiche et les joueurs à suivre sur chaque carte ; dans la lecture, seules les phrases sensibles sont floutées (toucher pour lire, « Tout afficher »). Niveaux Désactivée / Sans score / Immersion (+ stats). Bouton « Voir comme aujourd'hui » pour comparer. Touche js/safe-zone.js (szText à la phrase) et le rendu des cartes. Inspiration : Hide Scores de l'appli NBA, masquage par équipe de YouTube TV.

## P2 · Mode jour et confort de lecture : `2027-01-01-p2-mode-jour.html` (effort petit)
Thème Auto / Clair / Sombre dans un panneau « Affichage », option « Grand texte », rien sous 11,5 px, cibles de 44 px, contour orange au clavier. Côté code : `color-scheme:light dark` dans base.css et une dizaine de fonds écrits en dur à passer en variables. Inspiration : appli L'Équipe, STRV (clarté avant densité).

## P3 · Le Mag : `2027-01-01-p3-le-mag.html` (effort gros)
Vue « Le Mag » : dernier grand format en couverture, étagère « Cette semaine », archives numérotées filtrables par genre. Lecteur magazine : grande photo créditée, signature IA et nombre de sources, chapô, sommaire collant, intertitres numérotés, progression, A− / A+, encadré en chiffres mis en scène, sources, « À lire ensuite » ; sommaire à gauche sur ordinateur. Inspiration : The Athletic (STRV), nouvelle formule de L'Équipe magazine, en-têtes éditoriaux d'ESPN.

Vérifié : captures 390×844 (×2) en clair et sombre, aucune erreur JS, aucun débordement, aucun texte sous 11 px. Contenu réel de data.json (1er janvier 8h04) et photothèque photos/joueurs.json avec crédits ; aucune donnée stats/ (règle Sports Reference). Sur les captures, l'environnement bloquait Wikimedia : les cases photo montrent les couleurs d'équipe.
