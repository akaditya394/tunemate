-- Community: Mixtape Exchange, Song of the Day, Hot Takes, 5-Song Challenge, Icebreakers.
-- Additive only. Every song a member shares keeps a snapshot (title/artist/art/link), so a
-- song removed from the catalogue later still shows, just without its link to the track row.

-- ---------------------------------------------------------------------------
-- Admins (can create challenges and moderate reports). Only the server can grant it.
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists is_admin boolean not null default false;

create or replace function public.guard_profile_admin()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and new.is_admin is distinct from old.is_admin then
    raise exception 'is_admin can only be changed by the server';
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_guard_admin on public.profiles;
create trigger profiles_guard_admin before update on public.profiles
  for each row execute function public.guard_profile_admin();

create or replace function public.is_admin(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = uid), false);
$$;

-- The member's own library: every song in their imported playlists, optionally searched.
create or replace function public.my_library(q text default '', ids uuid[] default null, lim int default 40)
returns table (track_id uuid, title text, artist text, art_url text, url text)
language sql stable security invoker set search_path = public as $$
  select * from (
    select distinct on (t.id) t.id, t.name, coalesce(a.name, 'Unknown artist'), t.album_art_url, t.url
    from public.playlists p
    join public.playlist_tracks pt on pt.playlist_id = p.id
    join public.tracks t on t.id = pt.track_id
    left join lateral (
      select ar.name from public.track_artists ta join public.artists ar on ar.id = ta.artist_id
      where ta.track_id = t.id order by ta.position limit 1
    ) a on true
    where p.user_id = auth.uid()
      and (ids is null or t.id = any (ids))
      and (coalesce(q, '') = '' or t.name ilike '%' || q || '%' or a.name ilike '%' || q || '%')
    order by t.id
  ) x
  order by 2
  limit least(greatest(lim, 1), 100);
$$;

-- Matches or accepted connections, and nobody blocked.
create or replace function public.can_send_to(uid uuid, other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select uid <> other and not public.is_blocked(uid, other) and (
    exists (select 1 from public.matches m where m.user_id = uid and m.other_id = other)
    or exists (
      select 1 from public.connections c
      where c.status = 'accepted'
        and ((c.requester_id = uid and c.addressee_id = other) or (c.requester_id = other and c.addressee_id = uid))
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Mixtape Exchange
-- ---------------------------------------------------------------------------
create table if not exists public.mixtapes (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text check (description is null or char_length(description) <= 500),
  theme text not null check (theme in ('reminds_me_of_you', 'two_am', 'define_me', 'underrated', 'long_drive', 'life_movie')),
  created_at timestamptz not null default now()
);
create index if not exists mixtapes_creator_idx on public.mixtapes (creator_id, created_at desc);

create table if not exists public.mixtape_tracks (
  mixtape_id uuid not null references public.mixtapes (id) on delete cascade,
  position smallint not null check (position between 0 and 9),
  track_id uuid references public.tracks (id) on delete set null,
  title text not null check (char_length(title) between 1 and 300),
  artist text not null check (char_length(artist) <= 300),
  art_url text,
  url text,
  primary key (mixtape_id, position)
);

create table if not exists public.mixtape_recipients (
  mixtape_id uuid not null references public.mixtapes (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now(),
  seen_at timestamptz,
  saved boolean not null default false,
  response text check (response is null or char_length(response) between 1 and 1000),
  responded_at timestamptz,
  primary key (mixtape_id, recipient_id)
);
create index if not exists mixtape_recipients_recipient_idx on public.mixtape_recipients (recipient_id, sent_at desc);

create table if not exists public.mixtape_reactions (
  mixtape_id uuid not null,
  position smallint not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (emoji in ('🔥', '💜', '😭', '🕺', '🤯')),
  created_at timestamptz not null default now(),
  primary key (mixtape_id, position, user_id),
  foreign key (mixtape_id, position) references public.mixtape_tracks (mixtape_id, position) on delete cascade
);

create or replace function public.owns_mixtape(mid uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mixtapes m where m.id = mid and m.creator_id = uid);
$$;

-- Creator, a recipient, or anyone who can see the profile of a recipient who saved it.
create or replace function public.can_see_mixtape(mid uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mixtapes m where m.id = mid and m.creator_id = uid)
    or exists (
      select 1 from public.mixtape_recipients r join public.mixtapes m on m.id = r.mixtape_id
      where r.mixtape_id = mid and not public.is_blocked(uid, m.creator_id)
        and (r.recipient_id = uid or (r.saved and public.can_view_profile(uid, r.recipient_id)))
    );
$$;

-- Recipients may only change their own reply/saved/seen fields.
create or replace function public.guard_mixtape_recipient_update()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and (new.mixtape_id <> old.mixtape_id or new.recipient_id <> old.recipient_id or new.sent_at <> old.sent_at) then
    raise exception 'only reply, saved and seen can change';
  end if;
  return new;
end;
$$;
drop trigger if exists mixtape_recipients_guard on public.mixtape_recipients;
create trigger mixtape_recipients_guard before update on public.mixtape_recipients
  for each row execute function public.guard_mixtape_recipient_update();

-- ---------------------------------------------------------------------------
-- Song of the Day (one per member per UTC day)
-- ---------------------------------------------------------------------------
create table if not exists public.song_of_day (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default ((now() at time zone 'utc')::date),
  track_id uuid references public.tracks (id) on delete set null,
  title text not null check (char_length(title) between 1 and 300),
  artist text not null check (char_length(artist) <= 300),
  art_url text,
  url text,
  note text check (note is null or char_length(note) <= 280),
  created_at timestamptz not null default now(),
  unique (user_id, day)
);
create index if not exists song_of_day_day_idx on public.song_of_day (day desc, created_at desc);

create table if not exists public.sotd_reactions (
  post_id uuid not null references public.song_of_day (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (emoji in ('🔥', '💜', '😭', '🕺', '🤯')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- "Here's one back": a song recommended in reply (one per member per post).
create table if not exists public.sotd_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.song_of_day (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  track_id uuid references public.tracks (id) on delete set null,
  title text not null check (char_length(title) between 1 and 300),
  artist text not null check (char_length(artist) <= 300),
  art_url text,
  url text,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Musical Hot Takes
-- ---------------------------------------------------------------------------
create table if not exists public.hot_takes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 8 and 280),
  agree_count integer not null default 0,
  disagree_count integer not null default 0,
  comment_count integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists hot_takes_created_idx on public.hot_takes (created_at desc);

create table if not exists public.hot_take_votes (
  take_id uuid not null references public.hot_takes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  agree boolean not null,
  created_at timestamptz not null default now(),
  primary key (take_id, user_id)
);

create table if not exists public.hot_take_comments (
  id uuid primary key default gen_random_uuid(),
  take_id uuid not null references public.hot_takes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.hot_take_comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists hot_take_comments_take_idx on public.hot_take_comments (take_id, created_at);

-- Counters are kept by triggers so members can never write them directly.
create or replace function public.hot_take_reset_counts()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    new.agree_count := 0; new.disagree_count := 0; new.comment_count := 0; new.hidden := false;
  end if;
  return new;
end;
$$;
drop trigger if exists hot_takes_reset on public.hot_takes;
create trigger hot_takes_reset before insert on public.hot_takes
  for each row execute function public.hot_take_reset_counts();

create or replace function public.hot_take_vote_counts()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    update public.hot_takes
      set agree_count = agree_count - (case when old.agree then 1 else 0 end),
          disagree_count = disagree_count - (case when old.agree then 0 else 1 end)
      where id = old.take_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    update public.hot_takes
      set agree_count = agree_count + (case when new.agree then 1 else 0 end),
          disagree_count = disagree_count + (case when new.agree then 0 else 1 end)
      where id = new.take_id;
  end if;
  return null;
end;
$$;
drop trigger if exists hot_take_votes_count on public.hot_take_votes;
create trigger hot_take_votes_count after insert or update or delete on public.hot_take_votes
  for each row execute function public.hot_take_vote_counts();

create or replace function public.hot_take_comment_counts()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.hot_takes set comment_count = comment_count + 1 where id = new.take_id;
  else
    update public.hot_takes set comment_count = greatest(comment_count - 1, 0) where id = old.take_id;
  end if;
  return null;
end;
$$;
drop trigger if exists hot_take_comments_count on public.hot_take_comments;
create trigger hot_take_comments_count after insert or delete on public.hot_take_comments
  for each row execute function public.hot_take_comment_counts();

-- ---------------------------------------------------------------------------
-- 5-Song Challenge
-- ---------------------------------------------------------------------------
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 4 and 100),
  description text check (description is null or char_length(description) <= 400),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists challenges_window_idx on public.challenges (ends_at desc);

create table if not exists public.challenge_submissions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (challenge_id, user_id)
);

create table if not exists public.challenge_tracks (
  submission_id uuid not null references public.challenge_submissions (id) on delete cascade,
  position smallint not null check (position between 0 and 4),
  track_id uuid references public.tracks (id) on delete set null,
  title text not null check (char_length(title) between 1 and 300),
  artist text not null check (char_length(artist) <= 300),
  art_url text,
  url text,
  note text check (note is null or char_length(note) <= 140),
  primary key (submission_id, position)
);

create table if not exists public.submission_reactions (
  submission_id uuid not null references public.challenge_submissions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (emoji in ('🔥', '💜', '😭', '🕺', '🤯')),
  created_at timestamptz not null default now(),
  primary key (submission_id, user_id)
);

create table if not exists public.submission_comments (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.challenge_submissions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists submission_comments_sub_idx on public.submission_comments (submission_id, created_at);

-- ---------------------------------------------------------------------------
-- Reports on community content (read by admins only)
-- ---------------------------------------------------------------------------
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('hot_take', 'hot_take_comment', 'song_of_day', 'challenge_submission', 'submission_comment')),
  target_id uuid not null,
  reason text not null check (reason in ('spam', 'harassment', 'inappropriate', 'other')),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

-- ---------------------------------------------------------------------------
-- Icebreakers: which starters a member was shown for whom, to avoid repeats.
-- ---------------------------------------------------------------------------
create table if not exists public.icebreaker_history (
  user_id uuid not null references public.profiles (id) on delete cascade,
  other_id uuid not null references public.profiles (id) on delete cascade,
  question_key text not null,
  shown_at timestamptz not null default now(),
  primary key (user_id, other_id, question_key)
);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.mixtapes enable row level security;
alter table public.mixtape_tracks enable row level security;
alter table public.mixtape_recipients enable row level security;
alter table public.mixtape_reactions enable row level security;
alter table public.song_of_day enable row level security;
alter table public.sotd_reactions enable row level security;
alter table public.sotd_replies enable row level security;
alter table public.hot_takes enable row level security;
alter table public.hot_take_votes enable row level security;
alter table public.hot_take_comments enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_submissions enable row level security;
alter table public.challenge_tracks enable row level security;
alter table public.submission_reactions enable row level security;
alter table public.submission_comments enable row level security;
alter table public.content_reports enable row level security;
alter table public.icebreaker_history enable row level security;

-- Mixtapes
create policy "mixtapes: view" on public.mixtapes for select to authenticated using (public.can_see_mixtape(id, auth.uid()));
create policy "mixtapes: create" on public.mixtapes for insert to authenticated with check (creator_id = auth.uid());
create policy "mixtapes: delete own" on public.mixtapes for delete to authenticated using (creator_id = auth.uid());

create policy "mixtape_tracks: view" on public.mixtape_tracks for select to authenticated using (public.can_see_mixtape(mixtape_id, auth.uid()));
create policy "mixtape_tracks: add own" on public.mixtape_tracks for insert to authenticated with check (public.owns_mixtape(mixtape_id, auth.uid()));

create policy "mixtape_recipients: view" on public.mixtape_recipients for select to authenticated
  using (recipient_id = auth.uid() or public.owns_mixtape(mixtape_id, auth.uid()) or (saved and public.can_see_mixtape(mixtape_id, auth.uid())));
create policy "mixtape_recipients: send" on public.mixtape_recipients for insert to authenticated
  with check (public.owns_mixtape(mixtape_id, auth.uid()) and public.can_send_to(auth.uid(), recipient_id) and saved = false and response is null);
create policy "mixtape_recipients: recipient updates" on public.mixtape_recipients for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

create policy "mixtape_reactions: view" on public.mixtape_reactions for select to authenticated using (public.can_see_mixtape(mixtape_id, auth.uid()));
create policy "mixtape_reactions: add" on public.mixtape_reactions for insert to authenticated
  with check (user_id = auth.uid() and public.can_see_mixtape(mixtape_id, auth.uid()));
create policy "mixtape_reactions: change own" on public.mixtape_reactions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mixtape_reactions: remove own" on public.mixtape_reactions for delete to authenticated using (user_id = auth.uid());

-- Song of the Day
create policy "sotd: view" on public.song_of_day for select to authenticated using (not public.is_blocked(auth.uid(), user_id));
create policy "sotd: post today" on public.song_of_day for insert to authenticated
  with check (user_id = auth.uid() and day = (now() at time zone 'utc')::date);
create policy "sotd: delete own" on public.song_of_day for delete to authenticated using (user_id = auth.uid());

create policy "sotd_reactions: view" on public.sotd_reactions for select to authenticated using (true);
create policy "sotd_reactions: add" on public.sotd_reactions for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.song_of_day s where s.id = post_id));
create policy "sotd_reactions: change own" on public.sotd_reactions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "sotd_reactions: remove own" on public.sotd_reactions for delete to authenticated using (user_id = auth.uid());

create policy "sotd_replies: view" on public.sotd_replies for select to authenticated using (not public.is_blocked(auth.uid(), user_id));
create policy "sotd_replies: add" on public.sotd_replies for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.song_of_day s where s.id = post_id));
create policy "sotd_replies: delete own" on public.sotd_replies for delete to authenticated using (user_id = auth.uid());

-- Hot takes
create policy "hot_takes: view" on public.hot_takes for select to authenticated
  using ((not hidden or user_id = auth.uid() or public.is_admin(auth.uid())) and not public.is_blocked(auth.uid(), user_id));
create policy "hot_takes: post" on public.hot_takes for insert to authenticated with check (user_id = auth.uid());
create policy "hot_takes: delete own" on public.hot_takes for delete to authenticated using (user_id = auth.uid());

create policy "hot_take_votes: view" on public.hot_take_votes for select to authenticated using (true);
create policy "hot_take_votes: vote" on public.hot_take_votes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.hot_takes t where t.id = take_id));
create policy "hot_take_votes: change own" on public.hot_take_votes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "hot_take_votes: remove own" on public.hot_take_votes for delete to authenticated using (user_id = auth.uid());

create policy "hot_take_comments: view" on public.hot_take_comments for select to authenticated
  using ((not hidden or user_id = auth.uid() or public.is_admin(auth.uid())) and not public.is_blocked(auth.uid(), user_id));
create policy "hot_take_comments: post" on public.hot_take_comments for insert to authenticated
  with check (user_id = auth.uid() and hidden = false and exists (select 1 from public.hot_takes t where t.id = take_id));
create policy "hot_take_comments: delete own" on public.hot_take_comments for delete to authenticated using (user_id = auth.uid());

-- Challenges
create policy "challenges: view" on public.challenges for select to authenticated using (true);
create policy "challenges: admins create" on public.challenges for insert to authenticated with check (public.is_admin(auth.uid()));
create policy "challenges: admins edit" on public.challenges for update to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "challenges: admins delete" on public.challenges for delete to authenticated using (public.is_admin(auth.uid()));

create policy "submissions: view" on public.challenge_submissions for select to authenticated
  using ((not hidden or user_id = auth.uid() or public.is_admin(auth.uid())) and not public.is_blocked(auth.uid(), user_id));
create policy "submissions: enter open challenge" on public.challenge_submissions for insert to authenticated
  with check (
    user_id = auth.uid() and hidden = false
    and exists (select 1 from public.challenges c where c.id = challenge_id and now() between c.starts_at and c.ends_at)
  );
create policy "submissions: delete own" on public.challenge_submissions for delete to authenticated using (user_id = auth.uid());

create policy "challenge_tracks: view" on public.challenge_tracks for select to authenticated
  using (exists (select 1 from public.challenge_submissions s where s.id = submission_id));
create policy "challenge_tracks: add own" on public.challenge_tracks for insert to authenticated
  with check (exists (select 1 from public.challenge_submissions s where s.id = submission_id and s.user_id = auth.uid()));

create policy "submission_reactions: view" on public.submission_reactions for select to authenticated using (true);
create policy "submission_reactions: add" on public.submission_reactions for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.challenge_submissions s where s.id = submission_id));
create policy "submission_reactions: change own" on public.submission_reactions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "submission_reactions: remove own" on public.submission_reactions for delete to authenticated using (user_id = auth.uid());

create policy "submission_comments: view" on public.submission_comments for select to authenticated
  using ((not hidden or user_id = auth.uid() or public.is_admin(auth.uid())) and not public.is_blocked(auth.uid(), user_id));
create policy "submission_comments: post" on public.submission_comments for insert to authenticated
  with check (user_id = auth.uid() and hidden = false and exists (select 1 from public.challenge_submissions s where s.id = submission_id));
create policy "submission_comments: delete own" on public.submission_comments for delete to authenticated using (user_id = auth.uid());

-- Reports
create policy "content_reports: file" on public.content_reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open');
create policy "content_reports: admins read" on public.content_reports for select to authenticated using (public.is_admin(auth.uid()));

-- Icebreakers
create policy "icebreaker_history: own" on public.icebreaker_history for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- A starting rotation of weekly challenges (prompts, not member content).
-- ---------------------------------------------------------------------------
insert into public.challenges (title, description, starts_at, ends_at)
select v.title, v.description,
       date_trunc('week', now()) + (v.n || ' weeks')::interval,
       date_trunc('week', now()) + ((v.n + 1) || ' weeks')::interval
from (values
  (0, 'Five songs that make you nostalgic', 'The ones that send you straight back to a place, a person or a summer.'),
  (1, 'Five underrated songs everyone should hear', 'Deep cuts, B-sides and songs that deserved a bigger moment.'),
  (2, 'Five songs for a road trip', 'Windows down, no skips allowed.'),
  (3, 'Five songs that describe your personality', 'If someone only heard these five, what would they know about you?'),
  (4, 'Five songs you''d take to a deserted island', 'These are the only five you get. Choose wisely.'),
  (5, 'Five songs that remind you of childhood', 'Cartoon themes, car-stereo staples, your parents'' favourites.'),
  (6, 'Five songs with incredible opening sequences', 'The first ten seconds that make you turn it up.')
) as v (n, title, description)
where not exists (select 1 from public.challenges);
