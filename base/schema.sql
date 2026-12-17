-- NBA Mercato : schéma de base de données (v1, compatible Postgres / Supabase ; testé en SQLite)
-- Principe : on ne supprime plus rien. La « purge à 12 jours » devient un simple état (visible_jusqu) :
-- l'historique des articles, rumeurs et dossiers est conservé, le site public n'affiche que ce qui est visible.

CREATE TABLE equipes (
  nom        TEXT PRIMARY KEY,              -- « Boston Celtics »
  code       TEXT,                          -- BOS (code Basketball-Reference : BRK, CHO, PHO…)
  surnom     TEXT                           -- « Celtics »
);

CREATE TABLE joueurs (
  nom              TEXT PRIMARY KEY,        -- clé naturelle actuelle (un identifiant numérique viendra avec les comptes)
  equipe_actuelle  TEXT REFERENCES equipes(nom),
  equipe_maj       DATE,                    -- date du dernier match qui fonde cette équipe
  matchs_joues     INTEGER
);

CREATE TABLE photos_joueurs (               -- Wikimedia Commons uniquement, licences libres, attribution conservée
  joueur TEXT REFERENCES joueurs(nom), type TEXT CHECK (type IN ('action','portrait')),
  url TEXT, lien TEXT, auteur TEXT, licence TEXT, licence_url TEXT, titre TEXT, date_photo TEXT, verifiee DATE,
  PRIMARY KEY (joueur, type)
);

CREATE TABLE matchs (
  id          TEXT PRIMARY KEY,             -- « 2026-12-15|Cleveland Cavaliers » (date + équipe qui reçoit)
  date        DATE NOT NULL,                -- date américaine du match
  date_paris  DATE,
  heure_paris TEXT,
  ext         TEXT NOT NULL REFERENCES equipes(nom),
  dom         TEXT NOT NULL REFERENCES equipes(nom),
  s_ext       INTEGER, s_dom INTEGER,
  prolongation TEXT, note TEXT,
  box_url     TEXT,                         -- lien Basketball-Reference
  a_feuille   BOOLEAN DEFAULT FALSE
);
CREATE INDEX matchs_date ON matchs(date);

CREATE TABLE scores_periode (
  match_id TEXT REFERENCES matchs(id), equipe TEXT REFERENCES equipes(nom),
  periode  TEXT, pts INTEGER,
  PRIMARY KEY (match_id, equipe, periode)
);

CREATE TABLE lignes_box (                   -- une ligne par joueur et par match
  match_id TEXT REFERENCES matchs(id), joueur TEXT REFERENCES joueurs(nom), equipe TEXT REFERENCES equipes(nom),
  titulaire BOOLEAN, mp TEXT,
  pts INTEGER, trb INTEGER, ast INTEGER, stl INTEGER, blk INTEGER, tov INTEGER, pf INTEGER,
  fg INTEGER, fga INTEGER, fg3 INTEGER, fg3a INTEGER,
  PRIMARY KEY (match_id, joueur)
);
CREATE INDEX box_joueur ON lignes_box(joueur);

CREATE TABLE totaux_equipe (
  match_id TEXT REFERENCES matchs(id), equipe TEXT REFERENCES equipes(nom),
  pts INTEGER, trb INTEGER, ast INTEGER, stl INTEGER, blk INTEGER, tov INTEGER,
  fg INTEGER, fga INTEGER, fg3 INTEGER, fg3a INTEGER, ft INTEGER, fta INTEGER,
  PRIMARY KEY (match_id, equipe)
);

CREATE TABLE interet_match (                -- « intérêt du match » (Smart Replay)
  match_id TEXT PRIMARY KEY REFERENCES matchs(id),
  niveau INTEGER, note REAL, accroche TEXT, tags JSONB
);

CREATE TABLE diffuseurs (
  date DATE, equipe TEXT REFERENCES equipes(nom), diffuseur TEXT,
  PRIMARY KEY (date, equipe)
);

CREATE TABLE videos (
  youtube_id TEXT PRIMARY KEY, titre TEXT, chaine TEXT, match_texte TEXT, date DATE,
  match_id TEXT REFERENCES matchs(id),
  lecture BOOLEAN,                          -- résultat du contrôle oEmbed (NULL = non testé)
  archivee BOOLEAN DEFAULT FALSE
);

-- ===== Rédaction =====
CREATE TABLE articles (
  id TEXT PRIMARY KEY,                      -- « 2026-12-16-actu-expansion-las-vegas-seattle »
  titre TEXT NOT NULL, resume TEXT, date DATE NOT NULL, ajoute_le TEXT,
  genre TEXT, format TEXT, source TEXT, langue TEXT DEFAULT 'fr',
  url TEXT, une BOOLEAN DEFAULT FALSE,
  fiche  JSONB,                             -- « fiche » éditoriale (quoi / chiffres / contexte / analyse / suite)
  papier JSONB,                             -- format long (chapo, sections, encadré)
  statut TEXT DEFAULT 'publie',             -- brouillon | publie | archive
  visible_jusqu DATE                        -- remplace la purge : au-delà, archivé mais conservé
);
CREATE INDEX articles_date ON articles(date);

CREATE TABLE article_categories (article_id TEXT REFERENCES articles(id), categorie TEXT, PRIMARY KEY (article_id, categorie));
CREATE TABLE article_equipes    (article_id TEXT REFERENCES articles(id), equipe TEXT REFERENCES equipes(nom), PRIMARY KEY (article_id, equipe));
CREATE TABLE article_joueurs    (article_id TEXT REFERENCES articles(id), joueur TEXT REFERENCES joueurs(nom), PRIMARY KEY (article_id, joueur));
CREATE TABLE article_sources    (article_id TEXT REFERENCES articles(id), nom TEXT, url TEXT, ordre INTEGER);

CREATE TABLE dossiers (                     -- une histoire de rumeur suivie dans le temps
  id TEXT PRIMARY KEY,                      -- « clippers-brook-lopez »
  cree_le DATE
);
CREATE TABLE rumeurs (                      -- chaque mention d'un dossier dans un article = un point d'historique
  id TEXT PRIMARY KEY,                      -- « article_id#dossier#n » : stable d'une exécution à l'autre
  article_id TEXT NOT NULL REFERENCES articles(id),
  dossier_id TEXT NOT NULL REFERENCES dossiers(id),
  degre TEXT NOT NULL,                      -- pourrait | attendu | officiel…
  insider TEXT, media TEXT
);
CREATE TABLE rumeur_equipes (rumeur_id TEXT REFERENCES rumeurs(id), equipe TEXT REFERENCES equipes(nom), PRIMARY KEY (rumeur_id, equipe));
CREATE TABLE rumeur_joueurs (rumeur_id TEXT REFERENCES rumeurs(id), joueur TEXT REFERENCES joueurs(nom), PRIMARY KEY (rumeur_id, joueur));

-- ===== Comptes (étape 4, Supabase Auth fournit « auth.users ») =====
CREATE TABLE profils (
  id TEXT PRIMARY KEY,                      -- = auth.users.id
  cree_le TEXT, anti_spoil BOOLEAN DEFAULT FALSE
);
CREATE TABLE mon_nba (
  profil_id TEXT REFERENCES profils(id) ON DELETE CASCADE,   -- suppression du compte = suppression des données (RGPD)
  type TEXT CHECK (type IN ('equipe','joueur')), nom TEXT,
  PRIMARY KEY (profil_id, type, nom)
);

-- ===== Traçabilité =====
CREATE TABLE journal (                      -- qui a changé quoi et quand (rédacteur, bots, éditeur)
  id INTEGER PRIMARY KEY, quand TEXT, auteur TEXT, action TEXT, objet TEXT, detail TEXT
);
