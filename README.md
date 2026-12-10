# Tunemate 🎧

Find people whose music taste matches yours. Share playlist links, see them rendered with the
official player, get a Wrapped-style taste profile, browse **Your People** ranked by similarity,
connect, and chat in real time with rich song-link previews.

**Stack:** Next.js 15 (App Router) · React 19 · Tailwind CSS · Supabase (Postgres, Auth, Realtime, Storage) ·
Spotify Web API · YouTube Data API v3

---

## Quick start

```bash
cd tunemate
npm install
cp .env.example .env.local      # then fill in the values (see below)
npm run migrate                 # applies supabase/migrations/*.sql (needs SUPABASE_DB_URL)
npm run dev -- -H 127.0.0.1
```

Open **http://127.0.0.1:3000** (not `localhost`; see the Spotify note below). Dev-server quirk: when you're signed
out, `next dev` rewrites middleware redirects to `localhost`, so open `http://127.0.0.1:3000/login` directly.
Production isn't affected.

There's no demo data: sign up, add a playlist, and get a friend to do the same to see matches.
`npm run remove-demo` deletes any leftover `@demo.tunemate.test` accounts from older versions and recomputes matches.

---

## API keys & configuration

| Variable | Where to get it | Used for |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | Browser + server auth (RLS applies) |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page (**keep secret**) | Server-only: playlist ingestion, matching, admin scripts |
| `NEXT_PUBLIC_SITE_URL` | `http://127.0.0.1:3000` locally | OAuth redirect targets |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) → Create app (Web API) | Reading playlists & artist genres |
| `SPOTIFY_REDIRECT_URI` | Add `http://127.0.0.1:3000/api/spotify/callback` to the app's Redirect URIs | "Connect Spotify" flow |
| `YOUTUBE_API_KEY` | Google Cloud Console → enable **YouTube Data API v3** → Credentials → API key | Reading YouTube / YouTube Music playlists |

Any platform without keys is simply unavailable; the rest of the app still works.

### Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the schema: set `SUPABASE_DB_URL` (Supabase → **Connect** → *Session pooler* URI, with your DB password) and run
   `npm run migrate`. Alternatively, paste [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) into **SQL Editor → Run**.
   This creates the tables, RLS policies, the realtime publication for chat, and the public `avatars` storage bucket.
3. **Authentication → URL Configuration:** Site URL `http://127.0.0.1:3000`, and add
   `http://127.0.0.1:3000/auth/callback` to Redirect URLs.
4. **Google sign-in** (optional): Authentication → Providers → Google. Add your Google OAuth client ID/secret, and in
   Google Cloud add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI.
   To let existing members connect Google from their profile, also turn on **Authentication → Sign In / Providers →
   Allow manual linking**. Then set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` (and redeploy) so "Continue with Google"
   and the profile's "Sign-in methods" section appear.
5. Email confirmation is on by default in Supabase. Leave it on for production, or turn it off under
   Authentication → Providers → Email for faster local testing.

---

## Music platforms: what the APIs allow today

The music layer only uses track, artist and genre data. It never calls audio-features,
audio-analysis, recommendations or related-artists, which Spotify closed to new apps in **Nov 2024**.

### Spotify (Feb 2026 Development Mode changes)

Spotify's [February 2026 migration guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide)
changed several things for apps in **Development Mode**:

- **Playlist tracks are only returned for playlists the signed-in user owns or collaborates on.** For other playlists
  you get metadata only. A Client Credentials (app-only) token therefore can't read arbitrary public playlists.
- `/playlists/{id}/tracks` became `/playlists/{id}/items` (and `track` became `item` in responses).
- Batch `GET /artists` was removed; artist `popularity`/`followers` were removed. Artist `genres` is still returned (marked deprecated).
- Dev Mode apps need a Premium account owner and are limited to 5 users. **Extended Quota Mode apps are not affected.**

How Tunemate handles this ([`src/lib/music/providers/spotify.ts`](src/lib/music/providers/spotify.ts)):

1. If the user has linked Spotify, use their token; otherwise use a Client Credentials token (this works fully for Extended Quota apps).
2. Read `items`/`item` and fall back to the legacy `tracks`/`track` keys.
3. If Spotify withholds the items, the UI shows **Connect Spotify** (Authorization Code flow, read-only scopes
   `playlist-read-private playlist-read-collaborative`). Tokens are stored server-side in `spotify_tokens` (RLS, no client access) and refreshed automatically.
4. Artist genres/images are fetched one by one (max 5 concurrent, max 200 per import) and **cached in the DB**, so each artist is looked up once.
5. Popularity is gone, so mainstream down-weighting comes entirely from Tunemate's own user base (IDF, below).

> Spotify requires loopback **IP** redirect URIs (`127.0.0.1`) for http. Cookies are per host, so always open the app on `127.0.0.1`.

### YouTube / YouTube Music

Uses an API key only (`playlists`, `playlistItems`, `videos`). A 500-track playlist costs about 21 quota units
(the daily default is 10,000). YouTube has no artist or genre objects, so the provider derives them
([`youtube.ts`](src/lib/music/providers/youtube.ts)):

- **Artist:** the `Song · Artist` credit line in auto-generated "– Topic" descriptions, else `Artist - Title`, else the channel name.
- **Release year:** `Released on: YYYY-MM-DD` in Topic descriptions. Upload dates are never used.
- **Genres:** music topic categories from `topicDetails` (e.g. `Hip_hop_music` → `hip hop`).

Auto-generated mixes (`RD…`) and private lists can't be read through the API and are rejected with a clear message.

### Apple Music (not supported)

Apple Music playlist imports were dropped (they need a paid Apple Developer membership). Apple Music links are still
recognised so people get a clear "move it to YouTube Music" message with steps. Every platform implements one interface,
`MusicProvider` in [`src/lib/music/types.ts`](src/lib/music/types.ts), so adding a platform later needs no changes to ingestion or matching.

### Caching

Fetched playlists are stored in `playlists` / `playlist_tracks`, and shared metadata in `tracks`, `artists` and `track_artists`.
Pages read only from the DB. Platform APIs are called only when a playlist is added or the owner presses **Refresh tracks**.
Imports are capped at 500 tracks per playlist.

---

## How the match score works

All tuning lives in [`src/lib/taste/scoring.ts`](src/lib/taste/scoring.ts). Taste profiles are built in
[`src/lib/taste/profile.ts`](src/lib/taste/profile.ts).

### 1. Taste profile (per user)

Built from all of a user's playlists. A **public** copy is also built from visible playlists only, and only that copy is used for matching.

- **Artists:** occurrences across playlists. Featured artists count 0.5, and a song on 3 playlists counts 3×.
  Artists are keyed by a normalized name, so "Beyoncé" on Spotify and "Beyonce - Topic" on YouTube are the same artist.
- **Tracks:** keyed by ISRC when available, else normalized title + main artist ("(Remastered 2011)", "feat. X" etc. stripped).
- **Genres:** each track adds 1 unit split across its artists' genre tags.
- **Decades:** from release years.
- **Vibe:** audio features aren't available, so the "vibe" (🌙 Late-Night Drifter, ⚡ High-Voltage, …) is derived from genre keywords, plus tags like *Eclectic* (genre entropy) or *1990s loyalist*.

### 2. Mainstream down-weighting (IDF)

For every artist, track and genre, `df` = how many discoverable users have it, and `N` = number of discoverable users:

```
idf(x) = ln((N + 1) / (df(x) + 1)) + 1
```

An artist everyone has (the global top 50) gets `idf ≈ 1`. One that only you two share gets a weight several times
higher. So two people who only share chart hits don't look like twins, and a shared niche artist matters a lot.

### 3. Four signals, each 0–1

| Signal | Weight | Formula |
| --- | --- | --- |
| **Artists** (strongest) | 0.45 | Weighted Jaccard on artist *shares*, weighted by IDF: `Σ min(a,b)·idf / Σ max(a,b)·idf` |
| **Exact tracks** | 0.20 | IDF-weighted overlap coefficient: `Σ_shared idf / min(Σ_A idf, Σ_B idf)` |
| **Genres** | 0.25 | Weighted Jaccard on genre shares, weighted by genre IDF (so "pop" counts less than "shoegaze") |
| **Eras** | 0.10 | Histogram intersection of decade shares: `Σ min(a,b)` |

Shares, not raw counts, are compared, so someone with 2,000 tracks can still match someone with 40.
If either user lacks a signal (e.g. a YouTube-only user with no genre tags), that signal is dropped and the weights are re-normalized.

### 4. Final score

```
raw   = Σ weight·signal / Σ weight            (0..1)
score = round(100 · raw ^ 0.55)               (0..100%)
```

The `0.55` calibration exponent (`CALIBRATION_EXPONENT`) spreads scores so they read naturally: raw 0.25 → 47%, 0.5 → 68%, identical → 100%.

### 5. Explanations and shared items

Shared artists, tracks and genres are sorted **niche-first** (min share × IDF). The one-liner picks the strongest
shared decade (≥15% of both libraries), genre and artist:
*"You both love 2010s filmi and Arijit Singh"*, falling back gracefully when some are missing.
Artists and genres that at least half of all users have (`MAINSTREAM_SHARE`, applied once there are 5+ users) are left
out of the explanation, so a pair that only shares chart hits reads *"Mostly the big hits in common, like Dua Lipa. Swap some deep cuts!"*.

### When matches are recomputed

`recomputeForUser` ([`src/lib/matching.ts`](src/lib/matching.ts)) rebuilds the user's taste profile and their
match rows against every discoverable user whenever they **add, remove, hide/unhide or refresh a playlist**, or
**change discoverability**. Blocking deletes the pair's match rows right away.
Because IDF depends on the whole user base, run `npm run recompute` periodically (e.g. a nightly cron) to refresh every pair.

### Tests

```bash
npm test
```

- `scoring.test.ts`: primitives, symmetry, niche-over-mainstream, missing-signal handling, explanation text.
- `seed-sanity.test.ts`: runs the real scorer over sample listeners in `scripts/seed-data.ts` (a test fixture, never written to the DB) and prints the score matrix
  (e.g. Priya → Aarav, Maya ↔ Leo, Zara ↔ Marcus on top; Sofía vs Elena low despite shared global hits).

---

## Privacy & safety

- **Discoverability:** a profile toggle. Undiscoverable users don't appear in anyone's matches and don't see a match list.
  People they're already connected with can still chat.
- **Hidden playlists:** hidden from other users (RLS) and excluded from the public taste profile used for matching.
- **Mutual consent:** messages can only be read or written when the connection is `accepted` and neither side has blocked the other.
  This is enforced in Postgres RLS (`is_chat_member`), not just the UI. A trigger ensures only the recipient can accept or decline.
- **Block & report:** the ⋯ menu on every profile and chat. Blocking hides both profiles from each other, closes the chat
  and removes the match. Reports go to a `reports` table that no client can read. Review them from the Supabase dashboard.
- **No email or exact location:** email lives only in `auth.users`. `profiles` has no email column, new profiles never
  derive a name from the email, and the only location field is a free-text city.
- **Server secrets:** the service-role key and Spotify tokens are used only in server code. Chat link previews fetch only
  fixed oEmbed endpoints for recognized music hosts, so no arbitrary URLs are fetched (no SSRF).
- Ids are UUID-validated before they're used in queries.

---

## Project structure

```
supabase/migrations/0001_init.sql   schema, RLS, triggers, realtime, storage
scripts/seed-data.ts                sample listeners for the scoring tests
scripts/recompute.ts                full match rebuild
scripts/remove-demo.ts              deletes legacy demo accounts
src/middleware.ts                   session refresh + route protection
src/lib/music/                      provider interface, Spotify/YouTube, ingestion, link previews
src/lib/taste/                      taste profile + scoring (pure, unit-tested)
src/lib/matching.ts                 rebuild profiles & matches in the DB
src/lib/spotify/tokens.ts           client-credentials + user OAuth tokens
src/app/actions/                    server actions (playlists, social/chat/safety, profile)
src/app/(app)/                      signed-in screens: matches, playlists, taste, connections, chat, u/[id], profile
src/components/                     UI building blocks (ScoreRing stamp, RecordSleeve, PageHeader, SafetyMenu…)
```

### Design

A printed music-zine look: warm paper with grain, soot-black ink rules and three riso inks (tomato red, cobalt,
highlighter yellow), defined in `tailwind.config.ts` and `src/app/globals.css`. Type: Anton for poster headlines,
Newsreader italic for blurbs, IBM Plex Sans/Mono for UI and tracklists, Caveat for the occasional margin note
(all via `next/font`). Matches are gig tickets with a stamped score, playlists are record sleeves, and the taste
page reads like liner notes.

## Known limitations / next steps

- Match recomputation runs inline in the request. It's fine for thousands of users; beyond that, move it to a queue or
  Supabase Edge Function and use a vector/ANN prefilter.
- A declined request can't be re-sent. The requester keeps seeing "Request sent", so a decline is never revealed.
- Dev-mode Spotify apps are capped at 5 users. Apply for Extended Quota before a public launch.
- Windows note: if Application Control blocks rollup's native binary when running tests, the `overrides` entry in
  `package.json` already swaps in `@rollup/wasm-node`.
