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

-- Un meilleur score par prénom et par téléphone (plusieurs invités peuvent jouer
-- sur le même téléphone). La contrainte "un seul score par téléphone" est retirée.
alter table public.scores drop constraint if exists scores_player_id_key;
create unique index if not exists scores_joueur_prenom_idx on public.scores (player_id, lower(name));

-- Sécurité : aucune politique publique. Seule la clé service_role (API) peut lire et écrire.
alter table public.scores enable row level security;

-- Droits explicites pour la clé secrète de l'API. Sur les projets Supabase récents, les
-- nouvelles tables ne sont plus forcément ouvertes à l'API : sans cette ligne, erreur 403.
grant usage on schema public to service_role;
grant select, insert, update on public.scores to service_role;
