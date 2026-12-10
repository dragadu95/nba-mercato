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

## p3-playground-joueur — Playground : la page joueur (effort gros ; demande de Frédéric du 10 décembre)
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
