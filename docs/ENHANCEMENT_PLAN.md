# Tunemate enhancement: audit and plan

_Written December 2026, before the multi-platform and Musical DNA work._

## 1. Current architecture

| Layer | What it is |
| --- | --- |
| Frontend | Next.js 15 App Router, React 19 server components + server actions, Tailwind 3. "Printed music zine" design system (`globals.css`, `tailwind.config.ts`). |
| Auth | Supabase Auth (email + password; Google sign-in wired but switched off by env). `middleware.ts` guards every page except `/`, `/login`, `/auth/*`. |
| Data | Supabase Postgres with row-level security on every table. Realtime on `messages` and `connections`. Storage bucket `avatars`. |
| Music ingestion | `lib/music/providers/*` turn a playlist link into a `NormalizedPlaylist`; `lib/music/ingest.ts` upserts artists, tracks, track↔artist links, the playlist and its ordered track list. Pages never call platform APIs on load. |
| Taste engine | `lib/taste/profile.ts` (pure) builds a `TasteProfile` JSON from tracks. Two copies per user: `profile` (all playlists, owner only) and `public_profile` (visible playlists, used for matching). |
| Matching | `lib/taste/scoring.ts` (pure): IDF-weighted similarity over artists, tracks, genres and decades. `lib/matching.ts` precomputes both directions into `matches` whenever a user changes playlists or settings. |
| Social | `connections` (pending / accepted / declined / blocked, guarded by a trigger), `messages` (realtime, link previews), `blocks`, `reports`. |
| Hosting | Vercel (`tunemate-ochre.vercel.app`), env vars for Supabase and YouTube keys. |

## 2. Existing functionality to preserve

- Sign up, log in, log out, expired-link handling.
- Playlist import by link (YouTube / YouTube Music; Spotify dormant until keys exist), refresh, hide, remove; up to 25 playlists.
- Taste page (vibe, top artists, genres, eras).
- Ranked matches with explanations that favour shared niche taste over shared hits.
- Connect → accept → realtime chat with playable song/playlist cards.
- Report, block, unblock (with chat restore), discoverability switch, avatar upload.
- All RLS guarantees verified in the December test pass.

## 3. Problems found in the audit

1. **Cross-platform tracks would never match.** `trackKey()` uses the ISRC when present and title+artist otherwise. Apple Music supplies ISRCs; YouTube never does. The same song imported from both would get different keys.
2. **Genres aren't comparable across platforms.** YouTube gives coarse topic categories ("rock"); Apple gives fine genres ("Alternative", "Hip-Hop/Rap", "Bollywood"). Comparing raw strings undercounts overlap.
3. **Apple Music is a placeholder** that throws "coming soon".
4. **YouTube is link-only.** Users can't connect an account, see their own playlists or import private ones.
5. **"Hidden" mixes two ideas.** Hiding a playlist removes it from others' view *and* from matching. There is no way to keep a playlist visible but out of the analysis (or the reverse).
6. **No Musical DNA metrics** (languages, diversity, exploration, nostalgia, mainstream vs niche) and no shareable card.
7. **Profiles lack** age, favourite tracks and recently added playlists.
8. **Scores go stale.** IDF weights are only refreshed when someone edits playlists.

## 4. Database changes (migration `0002_multi_platform.sql`)

- `tracks.canonical_key`: platform-independent key (normalised title + primary artist), indexed. Used for cross-platform matching and duplicate detection.
- `playlists.include_in_analysis` (default true): separate from `hidden` (visibility).
- `playlists.source` (`link` | `account`): how it was imported.
- `music_accounts`: one row per (user, platform) holding **AES-256-GCM encrypted** OAuth / Music User Tokens, account label, status (`connected` | `expired`) and timestamps. RLS on with **no policies**, so only the server can read it.
- `profiles.age`: optional, 18–100, self-reported.
- `discovery_picks`: who was shown to whom in Today's Discoveries, and whether they were skipped or liked, so profiles aren't repeated.
- `platform` stays a short text code (`youtube`, `apple`, `spotify`), so adding a platform later needs no schema change.

## 5. Unified music model

The existing `NormalizedTrack` / `NormalizedArtist` / `NormalizedPlaylist` shapes are the unified model. Every provider returns them; nothing downstream knows which platform data came from. Changes:

- **Canonical track key** = `normalise(title) | normalise(primary artist)`. Title normalisation removes featuring credits, "Remastered 2011", "Deluxe", "Radio Edit", "(From "Film")", "Official Video", explicit tags and bracketed years. Artist normalisation removes accents, a leading "The", "- Topic", "VEVO", and maps "&" to "and". The ISRC stays as stored metadata and a secondary signal; it is never the only key.
- **Canonical artists** by normalised name (artists from any platform with the same normalised name are one artist in a taste profile).
- **Genre families**: each platform genre maps to a family (rock, pop, hip hop, electronic, r&b & soul, indie & alternative, jazz, classical, folk & acoustic, country, metal, latin, indian, k-pop & asian pop, reggae & afro, blues). Similarity uses families; explanations use the finer genre.
- **Duplicate tracks** collapse by canonical key inside a profile, so the same song in three playlists is one song that "appears in 3 playlists", not three songs.

## 6. Apple Music approach (official APIs only) — DROPPED 9 Dec 2026, see Status

- **Developer token**: ES256 JWT signed on the server with the MusicKit private key (`.p8`). Valid ≤ 12 hours, bound to our origin. The private key never leaves the server. MusicKit JS requires the signed token in the browser; that is Apple's design.
- **User authorisation**: MusicKit JS v3 `authorize()` in the browser returns a **Music User Token**. We send it once to the server, store it encrypted, and never return it to the client.
- **Playlists**: `GET /v1/me/library/playlists` (paginated) lists the user's library playlists for selection.
- **Tracks**: `GET /v1/me/library/playlists/{id}/tracks?include=catalog` returns library songs with their catalog counterparts. The catalog song supplies ISRC, `genreNames`, release date, album, duration and artwork. Artists come from `include=artists` on catalog songs (no guessing by splitting names).
- **Shared links**: public `music.apple.com/…/playlist/…` links use `GET /v1/catalog/{storefront}/playlists/{id}?include=tracks` with the developer token.
- **Not used**: listening history, play counts and heavy rotation. They exist in parts of the API but the brief asks us to analyse library data only, and we label everything as "in your playlists", never "what you listen to".
- **Failures**: 401/403 on a library call marks the account `expired` and shows "Reconnect Apple Music". 429 backs off and tells the user.
- **Needs from you**: Apple Developer Program membership, a MusicKit identifier and private key, Team ID and Key ID.

## 7. YouTube Music approach

- There is **no public YouTube Music API**. YouTube Music playlists are YouTube playlists, so the YouTube Data API v3 is the supported route.
- **Link import** (exists, API key): public and unlisted playlists. Improved metadata parsing kept.
- **Account connect** (new): Google OAuth 2.0 with only the `youtube.readonly` scope, offline access, a state cookie for CSRF protection. `playlists.list?mine=true` lists the user's own playlists, including private ones; imports then use the user's token.
- **Limits**: `youtube.readonly` is a sensitive scope. Until Google verifies the app, the consent screen warns users and only about 100 users can connect. Link import has no such cap.
- **Needs from you**: an OAuth client (Web application) in the existing Google Cloud project, with the consent screen set up.

## 8. Musical intelligence

**Musical DNA** (from imported playlists only, labelled as such):

- Favourite artists, genres, decades; "most common across your playlists" tracks (playlist appearances, not plays).
- **Languages**: best guess from the script of track titles (Devanagari, Gurmukhi, Hangul, Kana, Arabic, Cyrillic, Tamil, Telugu…) and genre hints (Bollywood → Hindi, K-pop → Korean, reggaeton → Spanish). Shown as "likely languages".
- **Diversity** (0–100): spread across genre families and artists.
- **Exploration** (0–100): long tail of artists you have one or two songs by, plus breadth of eras.
- **Nostalgia** (0–100): share of tracks released 15+ years ago, by release year (not when you listened).
- **Mainstream vs niche**: how many other Tunemate listeners share your artists. Shown once enough listeners exist to make it meaningful; before that it says so.
- **Personality**: The Nostalgic Soul, The Underground Explorer, The Genre Hopper, The Indie Romantic, The Melancholic Listener, The Experimentalist, plus fallbacks, picked from the scores above with a one-line reason.
- **Share card**: a 1080×1350 PNG generated on the server from the public profile.

**Compatibility v2** (0–100, platform-independent):

| Signal | Weight | Method |
| --- | --- | --- |
| Shared artists | 0.32 | IDF-weighted Jaccard |
| Shared tracks | 0.15 | IDF-weighted overlap on canonical keys |
| Genre families | 0.20 | IDF-weighted Jaccard |
| Eras | 0.10 | histogram intersection |
| Languages | 0.10 | histogram intersection |
| Listening style | 0.13 | closeness of diversity, exploration and nostalgia |

IDF makes shared niche artists count more. It doesn't reward obscurity by itself: niche artists you *don't* share also weigh more in the denominator. Output includes a breakdown (shared artist/track counts, shared genres and era, similar exploration patterns) as bullet reasons.

## 9. Discovery and social

- **Musical Twin**: the highest match with a score ≥ 60 and at least 2 shared artists. Otherwise an honest "no twin yet".
- **Today's Discoveries**: 3–5 people per day from real matches, skipping people you're connected to, skipped in the last 30 days, or shown in the last 7 days. Interested / Skip / View profile.
- **Mutual matching**: "Interested" sends a connection request; if they already showed interest, it becomes mutual and the chat unlocks. Chat stays locked until both sides say yes (enforced by RLS).
- **Profiles**: photo, name, optional age and city, bio, DNA, personality, favourite artists/genres/tracks, recently added playlists.

## 10. Implementation sequence

1. Migration 0002 + canonical keys + genre families (with unit tests for cross-platform matching and duplicates).
2. Encrypted token store, Apple Music provider (link + account), YouTube account connect, platform cards, playlist picker, include-in-analysis toggle, refresh all.
3. Musical DNA + personality + share card; compatibility v2 with breakdown.
4. Musical Twin, Today's Discoveries, richer profiles, interest → mutual match.
5. Engagement features (Blind Music Match, collaborative playlists, Song of the Day, listening rooms).
6. Experimental features (confessions, timeline, guessing game).
7. Testing throughout; deploy after each phase.

---

## Status (9 Dec 2026)

**Shipped and live**
- Canonical cross-platform track keys (title + main artist, version tags stripped); backfilled for all existing tracks.
- Genres stored per song (not smeared across artists); genre families shared by Apple Music and YouTube; romanised Hindi/Punjabi detection.
- "Count in my DNA" per playlist (separate from "Hide from others").
- YouTube Music platform card: connect, reconnect, disconnect, choose playlists, import more, refresh all, last-synced. Shows a plain "not switched on yet" state until its keys exist.
- Apple Music integration **dropped** at the owner's request: no MusicKit, no developer token, no Apple card. Apple Music links get a "move it to YouTube Music" message with steps.
- YouTube account sign-in (youtube.readonly, offline refresh, revoke on disconnect); private playlists import with the user's token.
- Tokens encrypted at rest (AES-256-GCM, `TOKEN_ENCRYPTION_KEY`, set locally and on Vercel).
- Musical DNA section, personality, shareable PNG card (`/api/dna/card`, visible playlists only).
- Compatibility v2 with "Why N%" breakdown on match cards and profiles.
- Musical Twin, Today's Discoveries (interest / skip / view profile, no repeats), mutual interest opens chat.
- Richer profiles: optional age, personality, favourite artists/genres/songs, DNA numbers, newest playlist flagged.

**Waiting on credentials (code is done)**
- YouTube sign-in: Google OAuth client + consent screen, then `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`.

**Not built yet**
- Should have: Blind Music Match, Collaborative Playlists, Song of the Day, Listening Rooms.
- Could have: Anonymous Song Confessions, Music Timeline, Guess My Music Taste.
- Niche score shows "unlocks when more listeners join" until there are 8+ listeners.
