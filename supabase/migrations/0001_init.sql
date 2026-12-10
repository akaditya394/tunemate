-- Tunemate schema: profiles, cached music data, taste profiles, matches, connections, chat, safety.
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles (never store email or precise location here)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'New listener' check (char_length(display_name) between 1 and 50),
  avatar_url text,
  bio text check (bio is null or char_length(bio) <= 280),
  city text check (city is null or char_length(city) <= 60),
  discoverable boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create a profile for every new auth user. Never derive the name from the email.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      'New listener'
    ), 50),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Cached platform data (shared across users; written only by the server)
-- ---------------------------------------------------------------------------
create table public.artists (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  external_id text not null,
  name text not null,
  name_key text not null,              -- normalized name, used to match artists across platforms
  genres text[] not null default '{}',
  image_url text,
  details_fetched_at timestamptz,      -- set once genres/image were looked up
  unique (platform, external_id)
);
create index artists_name_key_idx on public.artists (name_key);

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  external_id text not null,
  name text not null,
  album text,
  album_art_url text,
  duration_ms integer,
  release_year smallint,
  isrc text,
  url text,
  unique (platform, external_id)
);

create table public.track_artists (
  track_id uuid not null references public.tracks (id) on delete cascade,
  artist_id uuid not null references public.artists (id) on delete cascade,
  position smallint not null default 0,
  primary key (track_id, artist_id)
);
create index track_artists_artist_idx on public.track_artists (artist_id);

-- ---------------------------------------------------------------------------
-- Playlists
-- ---------------------------------------------------------------------------
create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('spotify', 'youtube', 'apple', 'demo')),
  external_id text not null,
  url text not null,
  title text not null,
  description text,
  cover_url text,
  owner_name text,
  track_count integer not null default 0,
  hidden boolean not null default false,
  fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, platform, external_id)
);
create index playlists_user_idx on public.playlists (user_id);

create table public.playlist_tracks (
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  position integer not null,
  primary key (playlist_id, position)
);
create index playlist_tracks_track_idx on public.playlist_tracks (track_id);

-- ---------------------------------------------------------------------------
-- Taste profiles and matches (computed by the server)
-- ---------------------------------------------------------------------------
create table public.taste_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  profile jsonb not null,          -- from all playlists, shown only to the owner
  public_profile jsonb not null,   -- from visible playlists only, used for matching
  updated_at timestamptz not null default now()
);

create table public.matches (
  user_id uuid not null references public.profiles (id) on delete cascade,
  other_id uuid not null references public.profiles (id) on delete cascade,
  score smallint not null check (score between 0 and 100),
  details jsonb not null,
  computed_at timestamptz not null default now(),
  primary key (user_id, other_id)
);
create index matches_user_score_idx on public.matches (user_id, score desc);

-- ---------------------------------------------------------------------------
-- Connections, chat, safety
-- ---------------------------------------------------------------------------
create table public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'blocked')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);
create unique index connections_pair_idx
  on public.connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connections (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  preview jsonb,                   -- rich preview for a shared song/playlist link
  created_at timestamptz not null default now()
);
create index messages_connection_idx on public.messages (connection_id, created_at);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  connection_id uuid references public.connections (id) on delete set null,
  reason text not null check (reason in ('spam', 'harassment', 'inappropriate', 'fake', 'other')),
  details text check (details is null or char_length(details) <= 1000),
  created_at timestamptz not null default now()
);

-- Spotify user tokens (server-only: RLS on, no policies)
create table public.spotify_tokens (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  scope text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so policies can consult other tables)
-- ---------------------------------------------------------------------------
create or replace function public.is_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.can_view_profile(viewer uuid, target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select viewer = target or (
    viewer is not null
    and not public.is_blocked(viewer, target)
    and (
      exists (select 1 from public.profiles p where p.id = target and p.discoverable)
      or exists (
        select 1 from public.connections c
        where c.status in ('pending', 'accepted')
          and ((c.requester_id = viewer and c.addressee_id = target)
            or (c.requester_id = target and c.addressee_id = viewer))
      )
    )
  );
$$;

create or replace function public.is_chat_member(conn uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.connections c
    where c.id = conn
      and c.status = 'accepted'
      and uid in (c.requester_id, c.addressee_id)
      and not public.is_blocked(c.requester_id, c.addressee_id)
  );
$$;

-- Only the addressee may accept/decline a pending request; either side may block.
create or replace function public.guard_connection_update()
returns trigger language plpgsql as $$
begin
  if auth.uid() is null then
    return new; -- service role / server
  end if;
  if new.requester_id <> old.requester_id or new.addressee_id <> old.addressee_id then
    raise exception 'connection participants cannot change';
  end if;
  if new.status = old.status then
    return new;
  end if;
  if new.status in ('accepted', 'declined') and not (old.status = 'pending' and auth.uid() = old.addressee_id) then
    raise exception 'only the recipient can respond to a pending request';
  end if;
  if new.status = 'pending' then
    raise exception 'cannot reset a connection to pending';
  end if;
  new.responded_at := now();
  return new;
end;
$$;

create trigger connections_guard
  before update on public.connections
  for each row execute function public.guard_connection_update();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.artists enable row level security;
alter table public.tracks enable row level security;
alter table public.track_artists enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.taste_profiles enable row level security;
alter table public.matches enable row level security;
alter table public.connections enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.spotify_tokens enable row level security;

create policy "profiles: view" on public.profiles for select to authenticated
  using (public.can_view_profile(auth.uid(), id));
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "artists: read" on public.artists for select to authenticated using (true);
create policy "tracks: read" on public.tracks for select to authenticated using (true);
create policy "track_artists: read" on public.track_artists for select to authenticated using (true);

create policy "playlists: view" on public.playlists for select to authenticated
  using (user_id = auth.uid() or (not hidden and public.can_view_profile(auth.uid(), user_id)));
create policy "playlists: update own" on public.playlists for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "playlists: delete own" on public.playlists for delete to authenticated
  using (user_id = auth.uid());
-- Inserts happen on the server after the playlist is fetched from the platform.

create policy "playlist_tracks: view" on public.playlist_tracks for select to authenticated
  using (exists (select 1 from public.playlists p where p.id = playlist_id));

create policy "taste_profiles: own" on public.taste_profiles for select to authenticated
  using (user_id = auth.uid());

create policy "matches: own" on public.matches for select to authenticated
  using (user_id = auth.uid());

create policy "connections: participants view" on public.connections for select to authenticated
  using (auth.uid() in (requester_id, addressee_id));
create policy "connections: request" on public.connections for insert to authenticated
  with check (
    requester_id = auth.uid()
    and status = 'pending'
    and public.can_view_profile(auth.uid(), addressee_id)
    and not public.is_blocked(requester_id, addressee_id)
  );
create policy "connections: participants update" on public.connections for update to authenticated
  using (auth.uid() in (requester_id, addressee_id))
  with check (auth.uid() in (requester_id, addressee_id));

create policy "messages: members read" on public.messages for select to authenticated
  using (public.is_chat_member(connection_id, auth.uid()));
create policy "messages: members send" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_chat_member(connection_id, auth.uid()));

create policy "blocks: own" on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "blocks: create" on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "blocks: remove" on public.blocks for delete to authenticated using (blocker_id = auth.uid());

create policy "reports: create" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Realtime for chat
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.connections;

-- ---------------------------------------------------------------------------
-- Avatar storage (public bucket, each user writes only inside their own folder)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "avatars: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
