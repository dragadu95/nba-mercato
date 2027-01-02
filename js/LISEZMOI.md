# Le code du site

Chaque fichier a une seule responsabilité. Ils sont chargés par `index.html` dans cet ordre et partagent le même espace de noms.

Après toute modification : `python3 scripts/versions.py`, puis `python3 -I scripts/test_parcours.py`.

Règles : une rubrique n'est appelée par le socle qu'à travers `sur(...)` ; rien ne se lance avant `demarrage.js` ; ce qui sert à plusieurs rubriques va dans le socle.

| Fichier | Contenu |
|---|---|
| `socle.js` | Constantes et petits outils partagés par tout le site |
| `safe-zone.js` | Safe Zone : ce qui est masqué, et jusqu'à quand |
| `communs.js` | Règles communes : heure, état d'un match, score révélé, favoris, articles lus |
| `favoris.js` | Favoris (gardés sur l'appareil), partagés par toutes les rubriques |
| `reco.js` | Recommandations de My Catch Up : importance d'une info (seul critère de l'essentiel), barème, habitudes, raisons |
| `progres.js` | My Progress : ce que le lecteur a déjà consulté, commun à toutes les rubriques |
| `photos.js` | Photos, couleurs des équipes, écussons |
| `joueurs.js` | Joueurs : noms, recherche, statistiques d'une fiche |
| `cartes.js` | Cartes d'article et regroupement par événement |
| `nuit.js` | Résultats de la nuit et liste « À revoir ce matin » |
| `programme.js` | Programme du soir (cartes reprises dans l’avant-match de `match.js`) |
| `accueil.js` | Accueil et vidéos |
| `a-revoir.js` | À revoir |
| `showtime.js` | NBA Showtime : sélection et carte vidéo (`stZone` place un emplacement dans une page) |
| `fil.js` | Le fil |
| `stats.js` | Stats : classement, leaders, progression |
| `watch.js` | NBA Watch |
| `equipe.js` | Page équipe |
| `stories.js` | Stories |
| `mon-nba.js` | Mon NBA : onglets Pour moi, Favoris, Mon fil, Médias, Mon espace (les articles non lus sont tenus par `favoris.js`) |
| `audio.js` | Écoute des stories |
| `navigation.js` | Onglet Équipe et navigation |
| `lecteur.js` | Lecteur d'article |
| `donnees-stats.js` | Calendrier, classement, feuilles : chargement et fraîcheur |
| `match.js` | Feuille de match |
| `donnees.js` | Chargement des articles et contrôles |
| `liens.js` | Liens partageables, partage et clavier |
| `chargement.js` | Chargement en deux temps |
| `direct.js` | Scores en direct |
| `radar.js` | Radar des rumeurs |
| `modules.js` | My Catch Up : calcul et affichage des modules (Ripple, Pulse, Spotlight, My MVP, My Starting Five…) |
| `debat.js` | My Catch Up : NBA Debate, questions en gabarits et arguments calculés (moins de deux faits par camp : pas de débat) |
| `catch-up.js` | My Catch Up : le conducteur (chapitres par format, `CH`), les écrans, l'état de couverture (et la mesure d'audience sans cookie). Dans la console, `cuConducteur(15,"nuit")` liste les cartes choisies, leur chapitre, leur durée et la raison du choix |
| `recherche.js` | Recherche de l'accueil |
| `demarrage.js` | Démarrage : chargé en dernier, une fois toutes les rubriques en place |

Styles : `css/base.css`, `css/accueil.css`, `css/stats-equipes.css`, `css/lecteur-match.css`, `css/stories-equipes.css`, `css/radar.css`, `css/mon-nba.css`, `css/a-revoir.css`, `css/finitions.css`.

- `pwa.js` : invitation à installer (2e jour de visite, 60 jours de silence après refus), bandeau hors connexion, avis de nouvelle version (rechargement seulement sur un geste).
