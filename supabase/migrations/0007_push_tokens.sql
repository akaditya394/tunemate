-- Push notifications for the Android app. One row per device: the Expo push token it registered
-- and whose it is. The server reads tokens with the service role to send; members manage only
-- their own rows. Additive: no existing table changes.
create table if not exists public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('android', 'ios')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;
drop policy if exists "push_tokens: view own" on public.push_tokens;
create policy "push_tokens: view own" on public.push_tokens for select to authenticated using (user_id = auth.uid());
drop policy if exists "push_tokens: delete own" on public.push_tokens;
create policy "push_tokens: delete own" on public.push_tokens for delete to authenticated using (user_id = auth.uid());
-- Inserts and updates go through the server (it moves a token to whoever signs in on that device).
