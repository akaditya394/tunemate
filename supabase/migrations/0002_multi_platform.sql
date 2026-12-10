-- Multi-platform music, Musical DNA and Daily Discovery.
-- Additive only: no existing column or table is changed or dropped.

-- ---------------------------------------------------------------------------
-- Unified music model
-- ---------------------------------------------------------------------------
-- Platform-independent key (normalised title + primary artist), so the same song
-- imported from Apple Music and YouTube Music is recognised as one song.
alter table public.tracks add column if not exists canonical_key text;
create index if not exists tracks_canonical_key_idx on public.tracks (canonical_key);

-- Visibility (hidden) and analysis are separate choices now.
alter table public.playlists add column if not exists include_in_analysis boolean not null default true;
-- How the playlist arrived: pasted link, or picked from a connected account.
alter table public.playlists add column if not exists source text not null default 'link';
alter table public.playlists drop constraint if exists playlists_source_check;
alter table public.playlists add constraint playlists_source_check check (source in ('link', 'account'));

-- ---------------------------------------------------------------------------
-- Connected music accounts (server-only). Tokens are AES-256-GCM encrypted by the
-- app before they reach the database; RLS is on with no policies, so no client can
-- read this table at all.
-- ---------------------------------------------------------------------------
create table if not exists public.music_accounts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('youtube', 'apple', 'spotify')),
  token_ciphertext text not null,
  expires_at timestamptz,
  scope text,
  account_label text,
  status text not null default 'connected' check (status in ('connected', 'expired')),
  connected_at timestamptz not null default now(),
  last_synced_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, platform)
);
alter table public.music_accounts enable row level security;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists age smallint;
alter table public.profiles drop constraint if exists profiles_age_check;
alter table public.profiles add constraint profiles_age_check check (age is null or age between 18 and 100);

-- ---------------------------------------------------------------------------
-- Today's Discoveries: who was shown to whom, and what they did, so the same
-- people aren't recommended over and over. Written by the server only.
-- ---------------------------------------------------------------------------
create table if not exists public.discovery_picks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  other_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  status text not null default 'shown' check (status in ('shown', 'interested', 'skipped')),
  shown_at timestamptz not null default now(),
  acted_at timestamptz,
  primary key (user_id, other_id),
  check (user_id <> other_id)
);
create index if not exists discovery_picks_user_day_idx on public.discovery_picks (user_id, day);
alter table public.discovery_picks enable row level security;
drop policy if exists "discovery_picks: own" on public.discovery_picks;
create policy "discovery_picks: own" on public.discovery_picks for select to authenticated
  using (user_id = auth.uid());
