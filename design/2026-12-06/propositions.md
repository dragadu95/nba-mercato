# Atelier design — 6 décembre 2026 (deuxième passage)

Page de propositions : https://claude.ai/artifact/PjodvcsHjgcHfpyhPu9ibn

Point de départ : le design en ligne, « La nuit en un coup d'œil » (p2 du 5 décembre, retenue et appliquée).
Les maquettes intègrent le vrai contenu de data.json et de photos/joueurs.json. Le classement, les leaders et les feuilles de match (données Basketball-Reference) n'y sont pas repris.

## Audit (page en ligne, 390 px et 1280 px, clair et sombre)
Points forts : résultats en haut, bandes sombres stables, contrastes de l'orange corrigés, aucun débordement, aucune erreur de script.
1. Le chiffre clé de la une (« 62,8 » / « M$ : … ») se coupe et chevauche le texte sur téléphone ; l'unité est séparée du nombre.
2. Accueil long (~4 250 px sur téléphone, six étagères) et répétitif : une même info revient dans deux étagères (Knicks : Blessures et Français ; Murray et Jokic : Mercato et Coulisses).
3. L'onglet Vidéos reste dans la barre et mène à une page vide quand il n'y a pas de vidéo (0 aujourd'hui) ; sur ordinateur, la barre d'onglets de téléphone reste en bas.
4. Aucune personnalisation : les résultats, matchs télé et infos de l'équipe qu'on suit sont noyés parmi 81 infos.
5. Grand format : chapô entièrement en gras, pas de sommaire pour aller aux 4 à 6 parties.

## p1-accueil-net — Un accueil plus net (effort petit, recommandée en premier)
Chiffre de la une sur sa ligne avec son unité (« 62,8 M$ ») ; chaque info une seule fois sur l'accueil avec « + N autres » ; onglet « Gardés » à la place de Vidéos tant qu'il n'y a pas de vidéo ; onglets dans l'en-tête sur ordinateur ; grand format avec chapô allégé et sommaire numéroté cliquable.
Inspiration : nouvel accueil de Sofascore (interface épurée), refonte de L'Équipe (un seul code pensé mobile).
Maquette : 2026-12-06-p1-accueil-net.html

## p2-mes-equipes — Mes équipes (effort moyen)
Choix de ses équipes (trente boutons aux couleurs des franchises, sans logo, choix gardé dans le navigateur), puis un bloc « Mes équipes » : résultat de la nuit, prochain match diffusé en France, deux dernières infos, lien vers la page équipe. Matchs de ses équipes en tête des résultats ; rubrique « ★ Mes équipes » dans Le fil.
Inspiration : Sofascore (favoris épinglés), The Athletic (suivre ses équipes, hub d'équipe), appli NBA 2026-27 (contenus selon les équipes suivies).
À prévoir : dans l'appli, le prochain match viendrait du calendrier (stats/), plus complet que le programme télé de data.json.
Maquette : 2026-12-06-p2-mes-equipes.html

## p3-nuit-30-secondes — La nuit en 30 secondes (effort gros)
Stories plein écran en haut de l'accueil : La nuit (scores en géant aux couleurs des équipes), L'essentiel (4 écrans), Mercato, Blessures, Français, Rookies, Grands formats ; bouton « Lire la fiche » sur chaque écran, portraits Wikimedia crédités, mention IA et source sur chaque écran ; toucher, clavier, pause, retour du téléphone, pas d'avance automatique si moins d'animations demandé. Les jours avec vidéos, le résumé YouTube (youtube-nocookie, chaînes autorisées) pourrait suivre le score.
Inspiration : fil vertical d'ouverture de l'appli ESPN, appli NBA 2026-27 (résumés courts, peu de gestes entre découverte et contenu).
Maquette : 2026-12-06-p3-nuit-30-secondes.html

## Veille
- https://www.sofascore.com/news/sofascores-new-home-screen-a-smarter-faster-way-to-follow-sports
- https://www.nba.com/news/nba-digital-experiences-2026-27
- https://www.tubefilter.com/2025/08/19/espn-app-tiktok-style-feed-sports-center/
- https://screensdesign.com/showcase/the-athletic-sports-news
- https://www.cbnews.fr/node/44006

## Retour de l'éditeur (6 décembre, dans la session)
« c'est génial la maquette 3 avec les stories, je valide complètement ! » ; intéressé par le suivi d'une équipe, sous forme d'une rubrique Équipe entre Le fil et Stats avec tous les articles, vidéos et le calendrier de l'équipe choisie.
Statuts : p3 retenue ; p2 idée reprise dans p4.

## p4-stories-equipe — Les stories + un onglet Équipe (effort moyen à gros)
Stories de p3 (avec un bouton « ▶ Le résumé » dans la story d'un match quand la vidéo existe) et un sixième onglet « Équipe » entre Le fil et Stats : choix de l'équipe la première fois (mémorisé dans le navigateur), puis page équipe avec raccourcis Infos / Vidéos / Matchs, bouton « La story <équipe> », vidéos de l'équipe, et ce qu'a déjà la page équipe (bilan, résultat de la nuit, leaders, calendrier, résultats et feuilles de match, toutes ses infos). « Changer d'équipe » toujours disponible.
Maquette : 2026-12-06-p4-stories-equipe.html (sans les données Basketball-Reference ; prochains matchs tirés du programme télé dans la maquette, du calendrier dans l'appli).

## Décision de l'éditeur (6 décembre)
« Je valide la présentation des stories de la proposition 3 pour la page d'accueil et la rubrique équipe de ta proposition 4 également. »
Statuts : p3 et p4 retenues et appliquées le 6 décembre, à la demande de l'éditeur (stories sur l'accueil, onglet Équipe).
