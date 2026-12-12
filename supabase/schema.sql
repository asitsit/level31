-- LEVEL 31 : table des scores. À exécuter dans l'éditeur SQL de Supabase.

create table if not exists public.scores (
  id              uuid primary key default gen_random_uuid(),
  player_id       uuid not null,             -- identifiant aléatoire du téléphone
  name            text not null check (char_length(name) between 1 and 12),
  score           integer not null check (score >= 0),
  details         jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- Ajout par rapport au README : date du dernier envoi, même si le score
  -- n'a pas été amélioré. Sert à la limite de 1 envoi toutes les 5 secondes.
  last_submit_at  timestamptz not null default now()
);

-- Si la table existait déjà sans la colonne :
alter table public.scores add column if not exists last_submit_at timestamptz not null default now();

create index if not exists scores_score_idx on public.scores (score desc);

-- Chaque partie est une ligne du classement : pas de contrainte d'unicité par joueur.
alter table public.scores drop constraint if exists scores_player_id_key;
drop index if exists public.scores_joueur_prenom_idx;
create index if not exists scores_joueur_idx on public.scores (player_id, last_submit_at desc);

-- Sécurité : aucune politique publique. Seule la clé service_role (API) peut lire et écrire.
alter table public.scores enable row level security;

-- Droits explicites pour la clé secrète de l'API. Sur les projets Supabase récents, les
-- nouvelles tables ne sont plus forcément ouvertes à l'API : sans cette ligne, erreur 403.
grant usage on schema public to service_role;
grant select, insert, update on public.scores to service_role;

-- ---------------------------------------------------------------------------
-- Réponses à l'invitation ("Je viens" / "Je ne viens pas").
-- Une réponse par prénom et par téléphone ; la dernière réponse compte.

create table if not exists public.reponses (
  id          uuid primary key default gen_random_uuid(),
  player_id   uuid not null,                 -- identifiant aléatoire du téléphone
  name        text not null check (char_length(name) between 1 and 20),
  vient       boolean not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists reponses_joueur_prenom_idx on public.reponses (player_id, lower(name));

alter table public.reponses enable row level security;
grant select, insert, update on public.reponses to service_role;

-- ---------------------------------------------------------------------------
-- Classement du niveau Godzilla (mode infini), séparé du classement du concours.
-- Chaque partie est une ligne.

create table if not exists public.godzilla (
  id          uuid primary key default gen_random_uuid(),
  player_id   uuid not null,                 -- identifiant aléatoire du téléphone
  name        text not null check (char_length(name) between 1 and 12),
  score       integer not null check (score >= 0),
  distance    integer not null check (distance >= 0),   -- en mètres
  details     jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists godzilla_score_idx on public.godzilla (score desc);
create index if not exists godzilla_joueur_idx on public.godzilla (player_id, created_at desc);

alter table public.godzilla enable row level security;
grant select, insert on public.godzilla to service_role;
