-- Genres per track (from the song/video itself) instead of only per artist.
-- YouTube topic categories piled onto an artist across every video were too noisy
-- (an artist ended up tagged with every genre any of their videos ever had).
alter table public.tracks add column if not exists genres text[] not null default '{}';
