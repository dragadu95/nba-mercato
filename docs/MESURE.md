# Mesure anonyme

Umami, sans cookie (tableau de bord : cloud.umami.is, section « Events »). Rien si le navigateur demande à ne pas être suivi. Seuls des noms d'actions partent, préfixés `cu/` : aucun identifiant, aucun contenu consulté, aucun nom de favori.

| Question | Événements |
|---|---|
| Les gens reviennent-ils ? | `visite-nouvelle` (1re visite), `site-j1`, `site-j7`, `site-j30` |
| À quelle fréquence ? | `jours-sur-7-2` … `jours-sur-7-7` (jours de visite sur 7) |
| Qu'est-ce qui fait revenir ? | `revient-apres-catchup`, `-radar`, `-dossier-suivi`, `-mon-nba`, `-article`, `-video`, `-story`, `-a-revoir`, `-podcast` |
| Progression dans My Catch Up | `demarre` → `moitie` → `termine` → `essentiel` ou `complet` ; `abandon-<type>` |
| Installation | `pwa-invite-oui`, `pwa-invite-non`, `pwa-installee` (Android et ordinateur seulement), `pwa-ouverte` |
| Alertes | `alertes-activees`, `alertes-choix-<genre>`, `alertes-refusees`, `alertes-coupees`, `alerte-ouverte` |

## Lire « qu'est-ce qui fait revenir »
Pour chaque rubrique : `revient-apres-X` divisé par le nombre d'usages de X (`radar-vu`, `mon-nba-vu`, `article-lu`, `video-lue`, `story-vue`, `a-revoir-vu`, `demarre`, `onair-ecoute`, `radar-suivre`).
Les usages comptent chaque ouverture et le retour une seule fois par jour : comparer les rubriques entre elles et d'une semaine à l'autre, pas en valeur absolue. Un retour après usage n'est pas une preuve que la rubrique en est la cause.

## Limites
Les compteurs commencent à la mise en ligne (janvier 2027). Un navigateur vidé ou un second appareil compte comme un nouveau visiteur. L'installation sur iPhone ne se voit qu'à l'ouverture depuis l'écran d'accueil (`pwa-ouverte`). Les envois d'alertes (réussis, refusés) se lisent sur le relais : `/push/etat`.
