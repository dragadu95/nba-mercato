# Mission spéciale du 12 décembre 2026 : Radar des rumeurs (P7)

Écran à construire par Frédéric. Je propose, je n'applique rien : ni index.html ni data.json n'ont été touchés. Données de la maquette : 9 vraies rumeurs de data.json, classées par moi dans les 4 degrés d'après leur texte, sans changer un fait (`2026-12-12-rumeurs-donnees-maquette.json`). Aucun logo ni photo, pas de cote ni de pari. Textes : « Rumeur attribuée, jamais confirmée avant l'annonce officielle ; texte rédigé par Claude, une IA ».

## Variante A : liste de cartes (effort petit)
`2026-12-12-p1-radar-liste-de-cartes.html`. Compte à rebours (11 février 2027, et 15 décembre), phrase de transparence, légende des 4 degrés, filtres degré et équipe (écussons maison), une carte par rumeur (joueurs, origine → équipes visées, insider et média, « il y a X h », jauge à 4 barres + libellé + n/4, évolution « 8 déc · pourrait → 12 déc · attendu »), fiche de la brève au tap.
- **Pour le lecteur** : voit d'un coup d'œil le degré (forme + chiffre + mot, pas seulement la couleur), qui parle, et comment une rumeur a évolué.
- **Champs** : `rumeur.degre`, `rumeur.insider` (+ média), `rumeur.equipes` (origine en premier, puis visées ; ou `rumeur.origine` séparé), `rumeur.joueurs` ; déjà présents : `id`, `titre`, `resume`, `fiche.quoi/contexte/sources`, `url`, `source`, `date`, `ajouteLe` (heure de Paris) ; pour l'évolution : `rumeur.dossier` (identifiant commun aux brèves de la même rumeur).

## Variante B : radar circulaire (effort gros)
`2026-12-12-p2-radar-circulaire.html`. Même écran, avec en plus un radar : 4 cercles (pourrait au bord, officiel au centre), un rond aux couleurs de l'équipe par rumeur, ronds en pointillés pour les degrés précédents ; le rond touché affiche sa carte.
- **Pour le lecteur** : vue d'ensemble immédiate, la position porte le degré ; la liste reste dessous.
- **Champs** : les mêmes que A, aucun de plus ; prévoir un plafond (≈ 12 rumeurs récentes) pour éviter les chevauchements.

## Vérifié / limites
- Vérifié : 390 × 844 clair et sombre, 1100 px, aucune erreur JS, aucun débordement horizontal ; cibles tactiles ≥ 44 px ; polices Google Fonts seulement (non chargeables dans mon environnement : captures avec polices de secours).
- Classement des degrés : mon interprétation des textes (ex. « accord trouvé, pas encore annoncé » = attendu ; « écoutent les offres » = pourrait) ; à confirmer par le rédacteur et le vérificateur (P6).
- Le champ `rumeur.dossier` n'existe pas dans la demande initiale : sans lui, l'évolution d'un degré ne peut pas être calculée.
- À valider par le juriste : formulation de la phrase de transparence, et le fait de nommer les insiders (attribution déjà faite dans les brèves).

**Recommandation : construire d'abord la variante A (petite, applicable tout de suite), puis ajouter le radar de la variante B quand le champ rumeur est bien rempli.**
