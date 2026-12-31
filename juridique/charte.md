# Charte juridique de NBA Mercato

Règles que suivent les trois agents (veille, rédacteur, juriste) pour tout ce qui est repris, écrit et publié sur l'appli NBA Mercato et sa copie publique GitHub Pages. Site non commercial tenu par un particulier, rédigé par une IA (Claude) à partir de sources de presse. En cas de doute sur un contenu : on ne publie pas, ou on retire.

## 1. Droit d'auteur et droit voisin de la presse

Textes : Code de la propriété intellectuelle, art. L122-4 (reproduction interdite sans autorisation), L122-5 3° a (analyses et courtes citations), L211-3-1 et L218-2 (droit voisin des éditeurs de presse : seuls l'hyperlien, les mots isolés et les très courts extraits sont libres).

- On reprend des FAITS (scores, stats, montants, dates, qui a dit quoi), jamais une FORME : pas de phrase copiée, pas de traduction d'article, pas de paraphrase phrase à phrase, pas de reprise du plan, de l'attaque ou des intertitres d'un article.
- Chaque texte croise plusieurs sources et suit son propre plan.
- Citations : 10 mots au plus, entre guillemets, avec l'auteur et le média nommés ; justifiées par l'information (elles apportent quelque chose que la paraphrase perdrait). Au plus 1 par brève, 2 par grand format, de sources différentes. Une citation d'un joueur ou coach reprise d'un média nomme aussi ce média.
- Un résumé ne doit jamais dispenser de lire l'article d'origine quand l'info est l'exclusivité d'un média : on donne l'essentiel en 1 à 3 phrases et on renvoie vers le lien.
- Les liens (hyperliens) vers les articles sont libres et toujours fournis.
- Pas de contenu payant reproduit ou résumé en détail (The Athletic, L'Équipe abonnés…) : seulement ce qui est public (titre, chapô), attribué.

## 2. Images, vidéos, marques

- Aucune photo, illustration, infographie ou capture reprise d'un site de presse ou d'un média. Aucun logo NBA ou de franchise comme sujet.
- Écussons des équipes (décision de l'éditeur du 6 décembre 2026) : seulement les « écussons maison » dessinés par le site (bouclier générique, couleurs du club, sigle de 3 lettres), qui ne reprennent aucune forme, aucun dessin ni aucune police d'un logo officiel. Les vrais logos restent interdits.
- Photos autorisées (décision de l'éditeur du 5 décembre 2026), seulement dans le champ photo d'un article ou la liste photos de data.json, toujours affichées avec leur crédit et un lien vers leur page d'origine :
  - Photos de joueurs ou d'équipes : uniquement depuis Wikimedia Commons, sous licence CC0, domaine public, CC BY ou CC BY-SA, prises lors d'un match ou d'un événement public (jamais la vie privée, jamais un mineur). L'auteur et la licence doivent avoir été lus sur la page du fichier ; crédit « Photo : <auteur>, <licence>, via Wikimedia Commons ». Photo non modifiée (simple recadrage d'affichage). Si l'auteur ou la licence ne peuvent pas être vérifiés, pas de photo.
  - Photos des salles des équipes (décision de l'éditeur du 6 décembre 2026) : image principale de la fiche Wikidata de la salle, hébergée sur Wikimedia Commons, mêmes licences et même crédit que ci-dessus ; vérification automatique par le programme de la photothèque.
  - Photos génériques de basket (terrain, ballon, panier, salle vide) : depuis Unsplash sous la licence Unsplash (usage libre ; seule interdiction : compiler les photos pour reproduire un service concurrent), jamais « Unsplash+ », sans personne reconnaissable ni logo visible comme sujet ; crédit « Photo : <photographe> / Unsplash ».
- Vidéos : uniquement des intégrations YouTube (lecteur officiel youtube-nocookie) de chaînes officielles, dans une liste fermée écrite dans scripts/videos.py et js/a-revoir.js (décision de l'éditeur du 30 décembre 2026, qui remplace celle du 5 décembre). Par ordre de priorité :
  1. « Prime Video Sport France » (UCAbK-X3uoh2v9ytK4K0J3_Q) et 2. « NBA Extra - beIN SPORTS France » (UCcMGbm0EYWh1SZZ8MsM75tw), diffuseurs français : oEmbed obligatoire (la vidéo existe, est intégrable, author_name exact), API YouTube en plus quand la clé existe ;
  3. « beIN SPORTS France » (UCfj4kQ6_mYO5r4hzX5KloVw), 4. « NBA Europe » (UCbOixsLe8WLQXiIHTUTMAeQ) et 5. « NBA » (UCWJ2lWNubArHWmf3FIHbfcQ), badges de vérification YouTube constatés le 30 décembre 2026 : oEmbed ET API YouTube Data obligatoires (identifiant de la chaîne, vidéo publique, intégrable, non « conçue pour les enfants », lisible en France, durée réelle). Sans clé d'API, ces trois chaînes ne sont pas utilisées.
  - Chaque vidéo de beIN SPORTS France et NBA Europe est le résumé d'un match précis du calendrier (deux équipes et date concordantes). Au moindre doute, la vidéo est exclue.
  - NBA Showtime (décision de l'éditeur du 30 décembre 2026) : de la chaîne « NBA » et de Prime Video Sport France sont aussi admis les tops, dunks, actions, performances, interviews, débats, émissions et reportages, reconnus d'après le titre. Un joueur n'est associé que s'il est nommé en toutes lettres (ou par un surnom sans ambiguïté). Une archive est signalée comme telle.
  - « NBA Extra - beIN SPORTS France » et « beIN SPORTS France » bloquent la lecture hors de YouTube (constaté le 30 décembre 2026) : le site ne propose qu'un lien, jamais de lecteur.
  - Contrôle à chaque passage du programme, retrait automatique dès qu'une vidéo échoue, conservation 8 jours pour les résumés de match et 30 jours pour les autres vidéos NBA Showtime. Jamais de vidéo téléchargée, découpée ou réhébergée, jamais de restriction géographique contournée. Chaîne et lien youtube.com/watch affichés avec chaque résumé ; le titre YouTube n'est pas repris (spoiler).
  - API YouTube : ses règles (III.E.2) interdisent d'agréger les données de l'API de propriétaires différents. Le catalogue vient donc des flux RSS publics, et l'API ne sert qu'à accepter ou refuser une vidéo déjà trouvée ; seuls ce résultat et la durée sont gardés, 30 jours au plus et recontrôlés chaque jour. Aucune statistique (vues, likes). Ces règles ne disent rien d'un tel usage de simple contrôle : point à faire confirmer par YouTube, à arrêter si YouTube s'y oppose.
  - Franchises (décision de l'éditeur du 30 décembre 2026) : New York Knicks (UC0hb8f0OXHEzDrJDUq-YVVw), Phoenix Suns (UCLxlWVVHz2a8SdCfxzVXzQw), Milwaukee Bucks (UCRZDEVva3Z8h_Q0VetTgDUA), Atlanta Hawks (UCpfcwELvR1wtcRJ0UxNXHYw), Portland Trail Blazers (UCXk66yyzXo7-2M1BMqLhltQ), lien du site officiel et badge constatés ce jour. Seulement les vidéos NBA Showtime qui nomment un joueur, sans hommage ni anniversaire, jamais comme résumé de match ; contrôle par l'API obligatoire.
  - Même décision, même jour, mêmes conditions : Indiana Pacers (UCUQDCnAwU-35cOo8WCzg6zA), Washington Wizards (UChvzoBPvORuNGtHTMzjUsIQ), Memphis Grizzlies (UCCK5EpWKYrAmILfaZThCV-Q), LA Clippers (UCoK6pw3iIVF9WAWnQd3hj-g), Brooklyn Nets (UCTenKHt0h3VjdMvRWP6Lbvw), Charlotte Hornets (UCPhFI5lIFnSggz7HgY9UuuQ), Chicago Bulls (UCvZi1jVVZ2yq0k5kkjzmuGw).
  - Même décision, même jour, mêmes conditions : Cleveland Cavaliers (UCOdS-I1sYkKWhtTjMUWP_TA), Golden State Warriors (UCeYc_OjHs3QNxIjti2whKzg), New Orleans Pelicans (UCHvG7tf62PwI04ZRfoptRSw), Philadelphia 76ers (UC5qJUyng_ezl0TVjVJFqtfQ), Oklahoma City Thunder (UCpXdQhy6kb5CTD8hKlmOL3w), Utah Jazz (UCv9iSdeI9IzWfV8yTDsMYWA), Minnesota Timberwolves (UCXWDN5NKVFgnPt25CMh98Cg), Denver Nuggets (UCl8hzdP5wVlhuzNG3WCJa1w), Orlando Magic (UCxHFH-yfbhUrsWY4prPx3oQ), San Antonio Spurs (UCEZHE-0CoHqeL1LGFa2EmQw), Toronto Raptors (UCYBFE432C2AmNRDGEXE4uVg), Boston Celtics (UCMfT9dr6xC_RIWoA9hI0meQ), Los Angeles Lakers (UC8CSt-oVqy8pUAoKSApTxQw), Dallas Mavericks (UCZywaCS_y9YOSSAC9z3dIeg), Houston Rockets (UCVD7l69MVGFq_wzQvbk9HbQ), Miami HEAT (UC8bZbiKoPNRi3taABIaFeBw), Sacramento Kings (UCSgFigczGdNMilV1K23JgUQ).
  - Detroit Pistons : non utilisée. Revérifié le 31 décembre 2026 : nba.com/pistons renvoie vers @PistonsTV, mais aucun badge de vérification n’est constaté sur la chaîne.
  - Pouvoir techniquement intégrer une vidéo n'est pas une autorisation juridique générale : à la première demande d'un ayant droit, la vidéo ou la chaîne est retirée.
- Compilations thématiques fournies par l'éditeur (projet « NBA Playground », décision de l'éditeur du 8 décembre 2026, après avis du juriste) : sont aussi admises les vidéos des chaînes YouTube officielles « NBA » (@NBA) et des équipes de la NBA, uniquement si (a) la chaîne figure dans une liste fermée écrite dans le projet, dont le caractère officiel a été vérifié (badge YouTube et lien depuis le site officiel de l'équipe ou de la NBA) ; (b) l'oEmbed confirme que la vidéo existe, est intégrable et que author_name est exact ; (c) la vidéo est lisible en France (API YouTube, contentDetails.regionRestriction : « FR » absent de blocked, présent dans allowed si cette liste existe) : une vidéo bloquée en France n'est jamais intégrée ni contournée ; (d) lecteur youtube-nocookie seul, vidéo non modifiée, sous chaque vidéo le nom de la chaîne et un lien vers sa page youtube.com/watch ; (e) vérification automatique chaque nuit et retrait automatique de toute vidéo qui échoue ; (f) rien qui touche à un sujet interdit, à la vie privée, à un mineur, à une affaire judiciaire ou à un opérateur de paris. Refusés : les chaînes de fans ou tierces (images de matchs sans licence connue), l'intégration directe de TikTok (traceurs sans consentement ; un simple lien reste libre).
- Les noms NBA et des franchises sont des marques citées pour désigner l'actualité, sans laisser croire à un lien : le site n'est ni affilié ni approuvé par la NBA ou les équipes.
- Sports Reference (Basketball-Reference, Stathead et leurs autres sites) : leurs conditions d'utilisation interdisent l'usage de leur contenu par une intelligence artificielle. Aucun agent IA n'ouvre ces sites, ne les cite comme source d'un texte ni ne lit les fichiers stats/ du dépôt. Ces fichiers (scores, calendrier, feuilles de match, classement, leaders) sont produits uniquement par le programme sans IA scripts/stats.py (GitHub Actions, quelques pages espacées de 4 s, source créditée sur la page) et affichés tels quels par la page. Règle approuvée par l'éditeur le 6 décembre 2026.

## 3. Diffamation, injure, présomption d'innocence

Textes : loi du 29 juillet 1881 (art. 29 diffamation et injure), Code civil art. 9-1 (présomption d'innocence).

- Toute info vient d'une source identifiée et fiable ; un fait grave est confirmé par au moins deux sources sérieuses ou une source officielle.
- Rumeurs de transfert : toujours attribuées et au conditionnel (« selon Shams Charania d'ESPN, X pourrait… »), jamais présentées comme faites.
- Affaires judiciaires, enquêtes, sanctions : on rapporte seulement ce qui est officiel (ligue, justice, club) ou rapporté par des médias sérieux, avec les termes exacts (« mis en cause », « accusé de », « visé par une enquête »), jamais « coupable » avant un jugement définitif ; on mentionne la réponse de la personne si elle existe.
- L'analyse juge des performances sportives et des choix de jeu, jamais la personne : pas d'insulte, de moquerie sur le physique, l'origine, la vie privée.

## 4. Vie privée et données personnelles

Textes : Code civil art. 9, RGPD.

- Rien sur la famille, la vie sentimentale, le domicile, les finances privées (hors contrats sportifs publics), sauf si l'intéressé l'a rendu public lui-même et que c'est utile à l'info sportive.
- Santé : uniquement les blessures et indisponibilités communiquées officiellement ou rapportées par des médias sérieux, au vocabulaire sportif ; rien sur la santé mentale ou les maladies non annoncées par l'intéressé.
- Mineurs (prospects de lycée, enfants de joueurs) : seulement l'info sportive publique, aucun détail personnel.
- Le site ne collecte aucune donnée : les favoris restent dans le navigateur du lecteur.

## 5. Paris sportifs

- Aucune cote, aucun pronostic de pari, aucun lien ou mention promotionnelle d'opérateur de paris.

## 5 bis. Podcasts (NBA On Air)

- Liste fermée de podcasts dans scripts/podcasts.py ; en ajouter un demande de vérifier d'abord que son lecteur officiel fonctionne.
- L'écoute passe uniquement par le lecteur officiel Apple Podcasts, chargé au toucher, publicités comprises. Jamais de fichier audio téléchargé, découpé, transformé ni hébergé ici.
- Les informations sur les épisodes viennent de l'API publique d'Apple. Le texte de présentation du producteur n'est ni gardé ni publié, et chaque carte porte le lien vers Apple Podcasts.
- Un flux RSS public ou un lecteur intégrable ne vaut pas autorisation générale. En cas de doute, ou si le producteur le demande, l'épisode est retiré ou réduit à un simple lien.
- Un épisode au langage cru n'est pas lu par le lecteur intégré d'Apple sans compte connecté : il est présenté comme une écoute hors du site, avec son lien.
- Le site ne dit d'un épisode que ce que son titre et ses sujets reconnus établissent : ni résumé inventé, ni horodatage.

## 6. Transparence

- Les textes sont signés comme rédigés par Claude, une IA, à partir de sources citées (obligation de transparence du règlement européen sur l'IA pour les textes générés par IA publiés pour informer le public).
- Chaque texte liste ses sources avec leurs liens.
- Les erreurs factuelles sont corrigées dès qu'elles sont repérées ; une correction importante est signalée dans le texte (« Correction : … »).

## 7. Retrait et contact

- Toute demande de retrait (ayant droit, personne citée) arrive par les issues du dépôt GitHub (https://github.com/dragadu95/nba-mercato/issues) ou par l'éditeur : le contenu visé est retiré au passage suivant du juriste, puis l'éditeur décide.

## 8. Pouvoir de blocage du juriste

Le juriste a le dernier mot : la règle est d'être 100 % dans les clous, et en cas de doute on bloque. Ses décisions sont dans juridique/blocage.json, que la veille et le rédacteur lisent au début de chaque passage et respectent sans discussion :
- veille.bloque = true : la veille s'arrête sans rien collecter ni écrire.
- publication.bloque = true : le rédacteur s'arrête sans rien publier, ni sur l'appli ni sur GitHub.
- sources_interdites : médias ou sites (nom ou domaine, avec la raison) qu'aucun agent ne doit plus utiliser, ni comme source ni comme lien.
- sujets_interdits : sujets (personne, affaire, thème, avec la raison) sur lesquels aucun agent ne range ni n'écrit plus rien.
Seuls le juriste et l'éditeur modifient ce fichier. Le juriste lève un blocage seulement quand la cause a disparu, et l'explique dans le journal ; l'éditeur peut lever n'importe quel blocage lui-même.

## 9. Rôle de chaque agent

- Veille : ne range que des faits et des liens, avec ses propres mots ; aucune phrase d'article recopiée dans veille/file.json (le dépôt est public) ; écarte les sources douteuses et les infos qui touchent à la vie privée.
- Rédacteur : applique la charte en écrivant et fait l'auto-contrôle avant de publier.
- Juriste : relit tout ce qui a été publié depuis son dernier passage, corrige ou retire, et tient le journal juridique/journal.md.
