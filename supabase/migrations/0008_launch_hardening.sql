-- Launch hardening. Additive and safe to re-run.
-- 1. Helper functions only answer about the signed-in member, so nobody can call them through the API to
--    learn who blocked whom, who can see whom, or who chats with whom. (0005 did this for the mixtape helpers.)
-- 2. Avatar uploads: images only, 2 MB at most.
-- 3. A rate-limit counter the server uses to slow down floods of messages, requests, reports and imports.
-- 4. Person reports get a status, so the moderation queue can review and close them.
-- 5. client_errors: crashes and failed requests reported by the website and the app.

-- ---------------------------------------------------------------------------
-- 1. Helpers
-- ---------------------------------------------------------------------------
-- Inside policies and other helpers auth.uid() is always one of the two people asked about. The server's
-- admin client has no auth.uid() (null) and may ask about anyone. Anonymous callers can't run them at all.
create or replace function public.is_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select (auth.uid() is null or auth.uid() in (a, b)) and exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.can_view_profile(viewer uuid, target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select (auth.uid() is null or viewer = auth.uid()) and (viewer = target or (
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
  ));
$$;

create or replace function public.is_chat_member(conn uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select (auth.uid() is null or uid = auth.uid()) and exists (
    select 1 from public.connections c
    where c.id = conn
      and c.status = 'accepted'
      and uid in (c.requester_id, c.addressee_id)
      and not public.is_blocked(c.requester_id, c.addressee_id)
  );
$$;

revoke execute on function public.is_blocked(uuid, uuid) from public, anon;
revoke execute on function public.can_view_profile(uuid, uuid) from public, anon;
revoke execute on function public.is_chat_member(uuid, uuid) from public, anon;
revoke execute on function public.can_send_to(uuid, uuid) from public, anon;
revoke execute on function public.can_see_mixtape(uuid, uuid) from public, anon;
revoke execute on function public.owns_mixtape(uuid, uuid) from public, anon;
revoke execute on function public.is_admin(uuid) from public, anon;
revoke execute on function public.is_corpse_player(uuid, uuid) from public, anon;
grant execute on function public.is_blocked(uuid, uuid) to authenticated, service_role;
grant execute on function public.can_view_profile(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_chat_member(uuid, uuid) to authenticated, service_role;
grant execute on function public.can_send_to(uuid, uuid) to authenticated, service_role;
grant execute on function public.can_see_mixtape(uuid, uuid) to authenticated, service_role;
grant execute on function public.owns_mixtape(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_admin(uuid) to authenticated, service_role;
grant execute on function public.is_corpse_player(uuid, uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Avatar uploads
-- ---------------------------------------------------------------------------
update storage.buckets
set file_size_limit = 2097152,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
where id = 'avatars';

-- ---------------------------------------------------------------------------
-- 3. Rate limits (server only)
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;

-- Counts one hit for `p_key` in the current fixed window and says whether it is still within `p_max`.
create or replace function public.rate_hit(p_key text, p_window_seconds int, p_max int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  n int;
begin
  insert into public.rate_limits (key, window_start) values (p_key, w)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into n;
  -- Old windows are only ever read in the window they belong to: sweep them now and then.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return n <= p_max;
end;
$$;
revoke execute on function public.rate_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_hit(text, int, int) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Person reports: open until an admin resolves or dismisses them
-- ---------------------------------------------------------------------------
alter table public.reports add column if not exists status text not null default 'open';
alter table public.reports add column if not exists resolved_at timestamptz;
alter table public.reports add column if not exists resolved_by uuid references public.profiles (id) on delete set null;
do $$ begin
  alter table public.reports add constraint reports_status_check check (status in ('open', 'resolved', 'dismissed'));
exception when duplicate_object then null; end $$;
create index if not exists reports_open_idx on public.reports (created_at desc) where status = 'open';

-- ---------------------------------------------------------------------------
-- 5. Error reports (written by the server; nobody can read them through the API)
-- ---------------------------------------------------------------------------
create table if not exists public.client_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('web', 'android', 'ios', 'server')),
  message text not null check (char_length(message) <= 1000),
  stack text check (stack is null or char_length(stack) <= 8000),
  where_ text check (where_ is null or char_length(where_) <= 300),
  app_version text check (app_version is null or char_length(app_version) <= 100)
);
create index if not exists client_errors_created_idx on public.client_errors (created_at desc);
alter table public.client_errors enable row level security;
