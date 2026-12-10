-- Dusty Bins, Exquisite Corpse and TuneMate Weekly.
-- Every write path for these tables goes through the server (service role) after validation,
-- so members get read policies only. Song data is stored as snapshots so it survives deletions.

-- ===========================================================================
-- Dusty Bins
-- ===========================================================================
-- One row per rare song (by canonical key), recomputed from visible playlists of discoverable
-- members. Holds song facts and counts only: never who owns it.
create table if not exists public.bin_tracks (
  track_key text primary key,
  track_id uuid references public.tracks (id) on delete set null,
  title text not null,
  artist text not null,
  artist_key text not null,
  art_url text,
  url text,
  release_year smallint,
  decade text,
  genre text,
  language text,
  owner_count smallint not null check (owner_count >= 1),
  artist_owner_count smallint not null check (artist_owner_count >= 1),
  category text not null check (category in ('hidden_gem', 'forgotten_classic', 'underground', 'deep_cut', 'rare_find')),
  reason text not null,
  score real not null,
  computed_at timestamptz not null default now()
);
create index if not exists bin_tracks_category_idx on public.bin_tracks (category, score desc);

-- Single row: when the bins were last rebuilt, and a lease so two rebuilds never overlap.
create table if not exists public.bin_runs (
  id smallint primary key default 1 check (id = 1),
  computed_at timestamptz,
  lease_until timestamptz,
  pool_users integer not null default 0,
  pool_tracks integer not null default 0
);
insert into public.bin_runs (id) values (1) on conflict do nothing;

-- What each member has seen and done in the bins. Saved songs keep a snapshot so they
-- stay in "My discoveries" even after the song stops being rare.
create table if not exists public.bin_history (
  user_id uuid not null references public.profiles (id) on delete cascade,
  track_key text not null,
  title text not null,
  artist text not null,
  art_url text,
  url text,
  shown_at timestamptz not null default now(),
  saved boolean not null default false,
  interesting boolean not null default false,
  skipped boolean not null default false,
  connect_requested boolean not null default false,
  acted_at timestamptz,
  primary key (user_id, track_key)
);
create index if not exists bin_history_acted_idx on public.bin_history (acted_at) where saved or interesting;

-- Claims a rebuild lease. Returns true if this caller should rebuild now.
create or replace function public.bin_claim_rebuild(max_age_minutes int)
returns boolean language plpgsql security definer set search_path = public as $$
declare got boolean;
begin
  update public.bin_runs
     set lease_until = now() + interval '2 minutes'
   where id = 1
     and (computed_at is null or computed_at < now() - make_interval(mins => max_age_minutes))
     and (lease_until is null or lease_until < now())
  returning true into got;
  return coalesce(got, false);
end;
$$;
revoke execute on function public.bin_claim_rebuild(int) from public, anon, authenticated;

-- ===========================================================================
-- Exquisite Corpse
-- ===========================================================================
create table if not exists public.corpse_games (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  theme text check (theme is null or char_length(theme) between 2 and 80),
  mode text not null check (mode in ('duo', 'friends', 'open')),
  status text not null default 'active' check (status in ('active', 'complete', 'cancelled', 'stalled')),
  target_length smallint not null default 10 check (target_length = 10),
  turn_hours smallint not null default 24 check (turn_hours in (6, 12, 24, 48, 72)),
  turns_taken smallint not null default 0 check (turns_taken between 0 and 10),
  current_user_id uuid references public.profiles (id) on delete set null,
  turn_deadline timestamptz,
  missed_in_row smallint not null default 0,
  last_missed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  ended_at timestamptz
);
create index if not exists corpse_games_status_idx on public.corpse_games (status, mode, created_at desc);
create index if not exists corpse_games_turn_idx on public.corpse_games (current_user_id) where status = 'active';

create table if not exists public.corpse_players (
  game_id uuid not null references public.corpse_games (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  seat smallint not null,
  joined_at timestamptz not null default now(),
  primary key (game_id, user_id),
  unique (game_id, seat)
);
create index if not exists corpse_players_user_idx on public.corpse_players (user_id);

create table if not exists public.corpse_turns (
  game_id uuid not null references public.corpse_games (id) on delete cascade,
  position smallint not null check (position between 0 and 9),
  user_id uuid references public.profiles (id) on delete set null,
  track_id uuid references public.tracks (id) on delete set null,
  title text not null check (char_length(title) between 1 and 300),
  artist text not null check (char_length(artist) <= 300),
  art_url text,
  url text,
  release_year smallint,
  genres text[] not null default '{}',
  artist_key text,
  connection text check (connection in ('artist', 'genre', 'decade')),
  explanation text check (explanation is null or char_length(explanation) between 3 and 160),
  created_at timestamptz not null default now(),
  primary key (game_id, position),
  -- Every song after the first must say how it connects.
  check (position = 0 or (connection is not null and explanation is not null))
);

create or replace function public.is_corpse_player(gid uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select uid = auth.uid() and exists (select 1 from public.corpse_players p where p.game_id = gid and p.user_id = uid);
$$;

-- Hands a stale turn on. Duo/friends: the next seat plays, and a game where everyone keeps
-- missing stalls. Open: a claimed turn is released for anyone to pick up.
create or replace function public.corpse_settle(gid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare g public.corpse_games; n int; next_uid uuid;
begin
  select * into g from public.corpse_games where id = gid for update;
  if g is null or g.status <> 'active' or g.turn_deadline is null or g.turn_deadline > now() then
    return;
  end if;
  if g.mode = 'open' then
    update public.corpse_games
       set current_user_id = null, turn_deadline = null, missed_in_row = missed_in_row + 1, last_missed_by = g.current_user_id
     where id = gid;
    return;
  end if;
  select count(*) into n from public.corpse_players where game_id = gid;
  if g.missed_in_row + 1 >= n * 2 then
    update public.corpse_games
       set status = 'stalled', ended_at = now(), current_user_id = null, turn_deadline = null,
           missed_in_row = missed_in_row + 1, last_missed_by = g.current_user_id
     where id = gid;
    return;
  end if;
  select p.user_id into next_uid from public.corpse_players p
   where p.game_id = gid
   order by (p.seat - coalesce((select seat from public.corpse_players where game_id = gid and user_id = g.current_user_id), -1) + n - 1) % n
   limit 1;
  update public.corpse_games
     set current_user_id = next_uid, turn_deadline = now() + make_interval(hours => g.turn_hours),
         missed_in_row = missed_in_row + 1, last_missed_by = g.current_user_id
   where id = gid;
end;
$$;
revoke execute on function public.corpse_settle(uuid) from public, anon, authenticated;

-- Open edition: take the next turn if nobody holds it, you didn't play the last song,
-- and you haven't played three songs in this game already.
create or replace function public.corpse_claim(gid uuid, uid uuid)
returns text language plpgsql security definer set search_path = public as $$
declare g public.corpse_games; last_uid uuid; mine int; seat_no int;
begin
  perform public.corpse_settle(gid);
  select * into g from public.corpse_games where id = gid for update;
  if g is null or g.mode <> 'open' or g.status <> 'active' then return 'closed'; end if;
  if g.current_user_id = uid then return 'ok'; end if;
  if g.current_user_id is not null then return 'taken'; end if;
  select user_id into last_uid from public.corpse_turns where game_id = gid order by position desc limit 1;
  if last_uid = uid then return 'just_played'; end if;
  select count(*) into mine from public.corpse_turns where game_id = gid and user_id = uid;
  if mine >= 3 then return 'limit'; end if;
  if not exists (select 1 from public.corpse_players where game_id = gid and user_id = uid) then
    select coalesce(max(seat), -1) + 1 into seat_no from public.corpse_players where game_id = gid;
    insert into public.corpse_players (game_id, user_id, seat) values (gid, uid, seat_no);
  end if;
  update public.corpse_games
     set current_user_id = uid, turn_deadline = now() + make_interval(hours => g.turn_hours)
   where id = gid;
  return 'ok';
end;
$$;
revoke execute on function public.corpse_claim(uuid, uuid) from public, anon, authenticated;

-- Records a turn atomically: only the current player, only the next position, never twice.
create or replace function public.corpse_play(
  gid uuid, uid uuid, pos int, p_track_id uuid, p_title text, p_artist text, p_art text, p_url text,
  p_year smallint, p_genres text[], p_artist_key text, p_connection text, p_explanation text
)
returns text language plpgsql security definer set search_path = public as $$
declare g public.corpse_games; n int; next_uid uuid;
begin
  perform public.corpse_settle(gid);
  select * into g from public.corpse_games where id = gid for update;
  if g is null or g.status <> 'active' then return 'closed'; end if;
  if g.current_user_id is distinct from uid then return 'not_your_turn'; end if;
  if g.turns_taken <> pos then return 'stale'; end if;
  insert into public.corpse_turns (game_id, position, user_id, track_id, title, artist, art_url, url, release_year, genres, artist_key, connection, explanation)
  values (gid, pos, uid, p_track_id, p_title, p_artist, p_art, p_url, p_year, coalesce(p_genres, '{}'), p_artist_key, p_connection, p_explanation);
  if pos + 1 >= g.target_length then
    update public.corpse_games
       set turns_taken = pos + 1, status = 'complete', completed_at = now(), ended_at = now(),
           current_user_id = null, turn_deadline = null, missed_in_row = 0, last_missed_by = null
     where id = gid;
    return 'complete';
  end if;
  if g.mode = 'open' then
    next_uid := null;
  else
    select count(*) into n from public.corpse_players where game_id = gid;
    select p.user_id into next_uid from public.corpse_players p
     where p.game_id = gid
     order by (p.seat - (select seat from public.corpse_players where game_id = gid and user_id = uid) + n - 1) % n
     limit 1;
  end if;
  update public.corpse_games
     set turns_taken = pos + 1, current_user_id = next_uid,
         turn_deadline = case when next_uid is null then null else now() + make_interval(hours => g.turn_hours) end,
         missed_in_row = 0, last_missed_by = null
   where id = gid;
  return 'ok';
end;
$$;
revoke execute on function public.corpse_play(uuid, uuid, int, uuid, text, text, text, text, smallint, text[], text, text, text) from public, anon, authenticated;

-- ===========================================================================
-- TuneMate Weekly
-- ===========================================================================
create table if not exists public.weekly_issues (
  id uuid primary key default gen_random_uuid(),
  issue_no integer unique,
  week_start date not null unique,
  week_end date not null,
  quiet boolean not null default false,
  stats jsonb not null default '{}',
  published_at timestamptz not null default now(),
  check (week_end > week_start)
);

create table if not exists public.weekly_features (
  issue_id uuid not null references public.weekly_issues (id) on delete cascade,
  section text not null check (section in ('song_of_week', 'divisive_take', 'underground', 'mixtapes', 'challenge', 'corpse', 'desk_pick')),
  rank smallint not null,
  target_type text not null,
  target_id text not null,
  author_id uuid references public.profiles (id) on delete set null,
  reason text,
  snapshot jsonb not null,
  primary key (issue_id, section, rank)
);

-- Publishes one week exactly once. Quiet weeks are recorded (so they aren't recomputed) but
-- get no issue number and aren't listed.
create or replace function public.weekly_publish(p_week_start date, p_week_end date, p_quiet boolean, p_stats jsonb, p_features jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare iid uuid; no int;
begin
  lock table public.weekly_issues in share row exclusive mode;
  select id into iid from public.weekly_issues where week_start = p_week_start;
  if iid is not null then return iid; end if;
  if not p_quiet then
    select coalesce(max(issue_no), 0) + 1 into no from public.weekly_issues;
  end if;
  insert into public.weekly_issues (issue_no, week_start, week_end, quiet, stats)
  values (no, p_week_start, p_week_end, p_quiet, coalesce(p_stats, '{}'))
  returning id into iid;
  insert into public.weekly_features (issue_id, section, rank, target_type, target_id, author_id, reason, snapshot)
  select iid, f->>'section', (f->>'rank')::smallint, f->>'target_type', f->>'target_id',
         nullif(f->>'author_id', '')::uuid, f->>'reason', coalesce(f->'snapshot', '{}')
    from jsonb_array_elements(coalesce(p_features, '[]')) f;
  return iid;
end;
$$;
revoke execute on function public.weekly_publish(date, date, boolean, jsonb, jsonb) from public, anon, authenticated;

-- ===========================================================================
-- Row level security (reads only; all writes go through the server)
-- ===========================================================================
alter table public.bin_tracks enable row level security;
alter table public.bin_runs enable row level security;
alter table public.bin_history enable row level security;
alter table public.corpse_games enable row level security;
alter table public.corpse_players enable row level security;
alter table public.corpse_turns enable row level security;
alter table public.weekly_issues enable row level security;
alter table public.weekly_features enable row level security;

drop policy if exists "bin_tracks: read" on public.bin_tracks;
create policy "bin_tracks: read" on public.bin_tracks for select to authenticated using (true);
drop policy if exists "bin_history: own" on public.bin_history;
create policy "bin_history: own" on public.bin_history for select to authenticated using (user_id = auth.uid());

-- Games: players see their games; anyone sees open-edition games (to join them).
drop policy if exists "corpse_games: view" on public.corpse_games;
create policy "corpse_games: view" on public.corpse_games for select to authenticated
  using (mode = 'open' or public.is_corpse_player(id, auth.uid()));
drop policy if exists "corpse_players: view" on public.corpse_players;
create policy "corpse_players: view" on public.corpse_players for select to authenticated
  using (exists (select 1 from public.corpse_games g where g.id = game_id and (g.mode = 'open' or public.is_corpse_player(g.id, auth.uid()))));
-- Songs stay secret until the reveal: before that you only ever read your own turns
-- (the previous song is handed to the current player by the server).
drop policy if exists "corpse_turns: view" on public.corpse_turns;
create policy "corpse_turns: view" on public.corpse_turns for select to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.corpse_games g
      where g.id = game_id and g.status = 'complete' and (g.mode = 'open' or public.is_corpse_player(g.id, auth.uid()))
    )
  );

drop policy if exists "weekly_issues: read" on public.weekly_issues;
create policy "weekly_issues: read" on public.weekly_issues for select to authenticated using (not quiet);
drop policy if exists "weekly_features: read" on public.weekly_features;
create policy "weekly_features: read" on public.weekly_features for select to authenticated
  using (exists (select 1 from public.weekly_issues i where i.id = issue_id and not i.quiet));
