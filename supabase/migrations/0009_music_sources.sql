-- Song lists members type themselves, and the bookkeeping behind YouTube's 30-day storage rule.
-- Additive only: no row is changed or removed by this file.

-- 'manual' = a list of songs typed into TuneMate (details come from open data, not from a platform API).
alter table public.playlists drop constraint if exists playlists_platform_check;
alter table public.playlists add constraint playlists_platform_check
  check (platform in ('spotify', 'youtube', 'apple', 'demo', 'manual'));

-- When each cached song/artist was last read from its source.
alter table public.tracks add column if not exists fetched_at timestamptz not null default now();
alter table public.artists add column if not exists fetched_at timestamptz not null default now();

-- Deletes cached songs and artists no playlist uses any more. The one-day grace keeps a running import safe
-- (it saves songs just before it links them). Posts and mixtapes keep their own copy; their track_id becomes null.
create or replace function public.purge_unused_music()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed integer;
begin
  delete from public.tracks t
  where t.fetched_at < now() - interval '1 day'
    and not exists (select 1 from public.playlist_tracks pt where pt.track_id = t.id);
  get diagnostics removed = row_count;
  delete from public.artists a
  where a.fetched_at < now() - interval '1 day'
    and not exists (select 1 from public.track_artists ta where ta.artist_id = a.id);
  return removed;
end;
$$;
revoke all on function public.purge_unused_music() from public, anon, authenticated;
grant execute on function public.purge_unused_music() to service_role;
