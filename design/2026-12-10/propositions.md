# Atelier design — 10 décembre 2026 (troisième passage)

Page de propositions : https://claude.ai/artifact/PjodvcsHjgcHfpyhPu9ibn

Point de départ : le site en ligne, « La nuit en un coup d'œil » (p2 du 5 décembre), avec les stories et l'onglet Équipe appliqués le 6 décembre.
Les maquettes intègrent le vrai contenu de data.json, photos/joueurs.json et videos/recentes.json (vidéos des deux chaînes autorisées, étiquetées par équipe). Aucun fichier stats/ n'est lu ni repris : classement, leaders, calendrier et feuilles de match (données Basketball-Reference) sont absents des maquettes.

## Audit (page en ligne, 390 px et 1280 px, clair et sombre)
Points forts : résultats et stories en haut, écussons maison, onglet Équipe clair, aucun débordement, aucune erreur de script.
1. Accueil long (5 050 px sur téléphone) et répétitif : deux entrées vers les stories (bandeau + bulles), le briefing redit la une (Keldon Johnson), trois infos dans deux étagères (Stewart, Caporn, Beringer).
2. Carrousel des grands formats : cartes étirées à la hauteur de la plus haute, jusqu'à 250 px de blanc.
3. Onglet Vidéos : 2 résumés montrés alors que videos/recentes.json en a 14 sur le basket NBA ; vignettes chargées depuis i.ytimg.com avant tout geste.
4. Ordinateur : barre d'onglets de téléphone en bas ; à 390 px, « Mis à jour le 10 décembre à 22h34 » sur trois lignes.
5. Noms d'équipes des cartes de score en cibles de 25 px ; chapô des fiches tout en gras.

## p1-accueil-resserre — Un accueil resserré (effort petit, recommandée en premier)
Une seule entrée stories (titre « La nuit en 30 s » + bouton « ▶ Lancer ») ; briefing sans ce que dit la une ; grands formats : un en grand, trois en liste compacte avec chiffre clé ; étagères sans doublon, 2 infos + « + N autres » ; « Mis à jour à 22h34 » ; onglets dans l'en-tête sur ordinateur ; noms d'équipes en cibles de 44 px ; chapô en demi-gras. Accueil 4 440 px au lieu de 5 050.
Reprend et resserre p1 du 6 décembre (jamais tranchée), adaptée aux stories.
Inspiration : critique de Sofascore iOS (Pratt, sept. 2026), identité ESPN 2026 (clarté et constance).
Maquette : 2026-12-10-p1-accueil-resserre.html

## p2-salle-projection — La salle de projection (effort moyen)
Onglet Vidéos en rubrique : Résumés, Moments, Émissions, filtre par équipe (écussons maison) ; vignettes maison aux couleurs des équipes, titre YouTube tel quel, rien chargé depuis YouTube avant le toucher (puis youtube-nocookie) ; chaîne, date et lien sous chaque vidéo ; rangée « À voir » sur l'accueil.
À prévoir : vérification oEmbed de la charte pour chaque vidéo de videos/recentes.json avant affichage ; vidéos sans équipe écartées.
Inspiration : appli FanSided refaite (nov. 2026), nouveautés de l'appli NBA 2026-27.
Maquette : 2026-12-10-p2-salle-projection.html

## p3-playground-joueur — Playground : la page joueur (effort gros ; demande de l'éditeur du 10 décembre)
Page par joueur, aux couleurs de l'équipe : en-tête avec écusson maison et photo de la photothèque créditée (Edwards : aucune photo libre vérifiée, la page le dit) ; « Où il en est » tiré d'une fiche datée ; chiffre clé ; « Ses vidéos » (vignettes maison, lecteur youtube-nocookie au toucher, sans autoplay, mention « Sélection par joueur établie par NBA Mercato d'après les titres ») ; « Ses infos » ; « Sa saison » (bloc séparé du programme stats, marqué comme ne venant pas de YouTube, vide dans la maquette) ; « À la télé » (programme des diffuseurs). Entrée par une rangée « Playground » sur l'accueil. Ouvrir maquette#joueur=Anthony%20Edwards ou #joueur=Victor%20Wembanyama.
Pour le juriste (avis demandé dans pilotage/consignes.md) : seules les chaînes Prime Video Sport France et NBA Extra - beIN SPORTS France y figurent ; aucune vidéo @NBA ni d'équipe n'est intégrée (aucune n'a passé la vérification oEmbed + lisible en France) ; pour Edwards, un simple lien vers https://www.youtube.com/@NBA/search ; aucune donnée de l'API YouTube (ni vues, ni catalogue) ; aucun logo ; photos de photos/joueurs.json seulement, avec crédit et lien.
Inspiration : Game Pulse de l'appli NBA (oct. 2026), hubs d'équipe de FanSided (nov. 2026).
Maquette : 2026-12-10-p3-playground-joueur.html

## Veille
- https://ixd.prattsi.org/2026/09/design-critique-sofascore-ios-app/
- https://www.sportsvideo.org/2026/11/17/fansided-launches-redesigned-app-with-live-scores-and-personalized-feeds/
- https://sportsvideo.org/2026/10/20/nba-app-adds-game-pulse-ai-based-chat-feature-to-keep-fans-tuned-in
- https://www.nba.com/news/nba-digital-experiences-2026-27
- https://espnpressroom.com/feature/espns-new-brand-identity-built-for-how-fans-live-sports/

Captures : 390×844, faites dans un environnement sans accès aux photos ni aux polices (cases photo vides ou initiales).

## p4-playground-edwards — NBA Playground : test Anthony Edwards (passage spécial du soir, demande de l'éditeur ; effort gros)
Maquette autonome construite d'après la maquette d'intention de l'éditeur et les règles du juriste (charte §2, « Réponse à l'éditeur (Playground, étape 0) » et « Complément du 10 décembre »). Bandeau « NBA Playground — Regarde · Découvre · Comprends · Suis les talents NBA » ; parcours Choisir → Regarder → Découvrir → Comprendre → Suivre (puces sur téléphone, rail à gauche sur ordinateur) ; filtres joueur, franchise et saison ; catégories Dunks, Contres, Passes, Rebonds, Interceptions, Clutch, Crossover, Tirs, présentées comme étiquettes de NBA Mercato ; « Surprends-moi » ; scène vidéo à vignette maison aux couleurs des Wolves ; fiche courte et « Ajouter à My Players » ; « Découvre d'autres joueurs » ; Player Fingerprint ; suivi (My Players avec date de découverte, dernières infos, prochain match télé). Stockage dans le navigateur seulement (try/catch), rien n'est envoyé.
Maquette : 2026-12-10-p4-playground-edwards.html · captures : -edwards.png (téléphone), -edwards-2.png (téléphone, sombre), -edwards-ordi.png (ordinateur).

### Vérifié
- Identité (né le 5 août 2001, 1,93 m, 102 kg, draft 2020 1er choix, Georgia) : https://global.espn.com/nba/player/bio/_/id/4594268/anthony-edwards (ouverte) ; date de naissance recoupée avec Spotrac.
- Arthroscopie du genou droit, jusqu'à deux mois, 33,3 pts, 4,8 rbds, 3,5 pds, 48,1 % au tir sur ses quatre premiers matchs : https://sports.yahoo.com/articles/huge-blow-timberwolves-anthony-edwards-235244973.html (27 octobre 2026, ouvert).
- Contrat 5 ans, 244,6 M$ (2024-25 à 2028-29), 48,9 M$ en 2026-27, signé le 8 juillet 2023, libre en 2029 : https://www.spotrac.com/nba/player/70643 (ouvert).
- Absent depuis le 26 octobre, 14-5 sans lui (3 décembre), 18-6 (6 décembre), match télé du 16 décembre sur beIN SPORTS 2 : contenus NBA Mercato déjà vérifiés (data.json).
- Aucun logo ; couleurs des Timberwolves et sigle MIN seulement.

### Non disponible
- Vidéo youtube.com/watch?v=nDkx_1nOVTE (« Anthony Edwards Top 10 Career Dunks », chaîne annoncée « NBA ») : oEmbed, page watch et lecteur refusés par l'outil de lecture de l'atelier ; non intégrée, vignette « En attente de vérification » et lien simple seulement. Aucune autre vidéo d'Edwards vérifiée.
- Photo Wikimedia Commons : pages « File: » non ouvertes (refus de l'outil), licence non lue, donc pas de photo.
- Zones de tir (« Non disponible : aucune source de données autorisée pour l'instant »), rang dans la ligue, forces et faiblesses, évolution (« Calcul à venir, source de stats en cours de validation »), joueurs semblables (cases d'exemple sans nom).

### À valider par le juriste
- Le nom « NBA Playground » (marque citée ; mention « Site non affilié à la NBA ni aux équipes » présente).
- L'usage de la fiche ESPN et de Spotrac pour quelques chiffres isolés, cités et liés.
- La vidéo proposée avant toute intégration : oEmbed (author_name exactement « NBA »), intégrable, lisible en France.
- My Players et la date de découverte dans le navigateur.

## p5-playground-v2 — NBA Playground v2 : le look de la maquette d'intention (11 décembre, demande de l'éditeur en direct ; effort gros)
l'éditeur : « Je veux que visuellement cette rubrique playground ressemble à ça, avec bien sûr la faisabilité juridique possible. » Maquette : 2026-12-10-p5-playground-v2.html (captures -v2.png téléphone, -v2-ordi.png, -v2-clair.png).
Reprend : menu latéral (Accueil, Mercato, Actualités, Playground, My Players, Surprends-moi), bandeau avec couronne et titre incliné, huit tuiles d'actions, filtres + « Surprends-moi », scène vidéo avec flèches, fiche joueur (badge DUNK, Ajouter à My Players, partage), panneau Player Fingerprint (identité, terrain des zones de tir, liens dépliables), « Découvre d'autres joueurs », parcours en 5 étapes.
Adaptations juridiques : pas de logo NBA ni de logos d'équipes (mot « NBA Mercato », écussons maison) ; photos seulement de la photothèque Commons avec crédit et lien (bandeau : Jokic, Wembanyama ; « Découvre » : Harper, Cunningham, Tatum, Sengun ; Edwards sans photo libre : couleurs des Wolves) ; terrain sans couleurs ni légende, « Non disponible » ; « similaires » remplacés par des joueurs dont NBA Mercato parle (nombre d'infos) ; âge 25 ans (5 août 2001), poste et numéro non vérifiés donc absents, durée de vidéo non inventée ; vidéo toujours non intégrée (en attente de vérification oEmbed). À valider par le juriste : photos dans le bandeau, nom « NBA Playground », chiffres ESPN/Spotrac.

## p6-playground-test — NBA Playground : banc d'essai vidéo (11 décembre, « je veux un test concret » ; effort moyen)
Même maquette que p5, avec un vrai test dans le navigateur du lecteur : au chargement, la page interroge l'oEmbed de YouTube pour nDkx_1nOVTE et n'accepte la vidéo que si author_name est dans la liste fermée (NBA, Prime Video Sport France, NBA Extra - beIN SPORTS France) ; titre YouTube affiché tel quel ; lecteur youtube-nocookie au clic, sans lecture automatique. Un champ permet de tester un autre lien YouTube (accepté ou refusé selon la chaîne, pour cette visite seulement). La lisibilité en France se juge au lecteur. À ouvrir depuis GitHub Pages (une page publiée sur claude.ai ne peut pas interroger YouTube). Aucune statistique YouTube lue ni affichée. À valider par le juriste.
Fichier : design/2026-12-10/2026-12-10-p6-playground-test.html

## p7 · NBA Playground simple (demande de l'éditeur : « simple et propre »)

Maquette : `2026-12-10-p7-playground-simple.html`. Un seul parcours : choisir un joueur (ou « Surprends-moi »), lire la vidéo (chargée au clic, sans lecture automatique), « Suivre ce joueur ». Deux onglets : Regarder / Mes joueurs (stockés dans le navigateur). Fiche courte (3 faits, dernière info NBA Mercato, volet contrat pour Edwards avec sources). Mentions et limites rangées dans « À propos de cette maquette ».

**Vérifié** : aucune erreur JS, pas de débordement à 390, 1280 px ; Mes joueurs et lecture (iframe youtube-nocookie) fonctionnent ; vidéos de Wembanyama issues de `videos/recentes.json` (chaînes autorisées).
**Non disponible** : vidéo d'Edwards (vérification oEmbed possible seulement depuis le site public), photo d'Edwards, zones de tir, rangs, catégories d'actions.
**À valider par le juriste** : nom « NBA Playground », chiffres isolés d'Edwards (ESPN, Yahoo Sports, Spotrac), photos Commons, date de découverte en navigateur.

## p8 · NBA Playground par actions + joueurs proches (retour de l'éditeur)

Maquette : `2026-12-10-p8-playground-actions.html`. Étape 1 : choisir une action (Dunks, Contres, Passes, Rebonds, Intercept., Clutch, Crossover, Tirs) ; étape 2 : joueurs ayant un clip dans cette action ; fiche avec « Joueurs proches » = autres joueurs de la même action. Classement par action établi par NBA Mercato d'après les titres (formule imposée par le juriste), sans statistique.

**Vérifié** : pas d'erreur JS, pas de débordement à 390 et 1280 px ; filtrage par action, lecture au clic, Mes joueurs.
**Non disponible** : similarité chiffrée de profil (aucune base de stats autorisée) ; seulement 3 clips rangés aujourd'hui (Dunks Giannis, Contres Wembanyama, Tirs Tatum) ; Edwards dans Dunks seulement si la vérification oEmbed en direct passe.
**À valider par le juriste** : liste fermée de clips choisis un à un (chaînes autorisées, vérification nocturne), nom « NBA Playground ».

## p9 · NBA Playground en fil de clips (retour de l'éditeur sur p8)

Maquette : `2026-12-10-p9-playground-fil.html`. Un clip par écran (défilement par accroche), pastilles d'action en haut, joueur + cœur sous le clip, fiche en panneau, « Dans le même style » = sélection éditoriale NBA Mercato rédigée par IA (avis, pas calcul), « Surprends-moi », Mes joueurs en navigateur.

**Vérifié** : pas d'erreur JS, pas de débordement à 390 et 1280 px ; filtre d'action, fiche, suivi, lecture au clic (iframe youtube-nocookie).
**Non disponible** : seulement 3 clips rangés par action ; photo et vidéo d'Edwards non vérifiables ici.
**À valider par le juriste** : « même style » comme avis éditorial IA, liste fermée de clips, nom « NBA Playground ».
