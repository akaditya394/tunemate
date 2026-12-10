# TuneMate for Android: architecture and migration plan

Status: proposal, written after auditing the repository on 10 December 2026. Nothing below is built yet.

---

## 1. Existing architecture (what the audit found)

| Area | Today |
|---|---|
| Framework | Next.js 15.5 App Router, React 19, TypeScript. One package at the repo root, ~14,300 lines in `src/`. |
| Rendering | Almost every screen is a **server component** that queries Supabase during render. Interactivity lives in small client components. |
| Mutations | **Server actions** (`src/app/actions/*.ts`, 9 files, ~45 actions). React Native cannot call server actions. |
| Backend | Supabase: Postgres, Auth, 83 row-level-security policies across 6 migrations. No separate API server. |
| Privileged work | 5 action files and most community pages use the **service-role client** (`createAdminClient`) for cross-user work: matching, Dusty Bins, Weekly, Corpse turns, author lookups, moderation. This key can never ship in an app. |
| Auth | Supabase Auth: Google OAuth and email + password, cookie sessions via `@supabase/ssr` and `middleware.ts`. |
| Music accounts | Spotify and YouTube OAuth handled by Next route handlers (`/api/spotify/*`, `/api/music/youtube/*`); tokens encrypted at rest with `TOKEN_ENCRYPTION_KEY`. |
| Realtime | None; chat refreshes by polling (`router.refresh`). |
| Styling | Tailwind 3 plus CSS variables in `globals.css` (day paper / night #000 palettes, glass tiers), fonts via `next/font` (Anton, IBM Plex Sans, IBM Plex Mono, Newsreader, Caveat). |
| Tests | Vitest, 65 tests, all on pure logic (scoring, normalisation, links, colour, classification). |
| Deploy | Vercel CLI from this folder (`.vercel` link). |
| Source control | **No git repository, and git is not installed.** |
| Local Android toolchain | No Java, no Android SDK, no `adb`. Node 26. |

### What is already platform-independent (shareable as is)

Pure TypeScript with no Next/DOM/server imports, about 2,300 lines:

`taste/profile.ts`, `taste/scoring.ts`, `music/normalize.ts`, `music/links.ts`, `music/types.ts`, `music/http.ts`, `music/providers/apple.ts`, `bins/classify.ts`, `art/color.ts`, `icebreakers.ts`, `connections.ts`, `format.ts`, `validate.ts`, `community/shared.ts`, `corpse/shared.ts`, `weekly/shared.ts`. Every existing test covers this layer.

### What is server-only and must stay on the server

`matching.ts`, `discovery.ts`, `bins/server.ts`, `weekly/server.ts`, `corpse/server.ts`, `community/server.ts`, `music/ingest.ts`, `music/accounts.ts`, Spotify/YouTube providers and OAuth, `crypto.ts`, everything using the service-role key.

### The core limitation

The web app's business logic is split between **render-time data loading in pages** and **server actions**. Neither is reachable from a native app. Full code sharing therefore needs one change to the web app: move that logic into plain server functions and expose them over HTTP. Done carefully, the web pages keep working unchanged on top of the same functions.

---

## 2. Target architecture

```
                 ┌────────────── packages/core (pure TS) ──────────────┐
                 │ types, API contracts (zod-free schemas), validation, │
                 │ scoring, formatting, links, copy, design tokens      │
                 └───────────────┬───────────────────────┬──────────────┘
                                 │                       │
        ┌────────── web (Next.js, repo root) ──────┐  ┌──── mobile (Expo) ─────────┐
        │ pages + server actions                   │  │ Expo Router screens        │
        │        │                                 │  │ TanStack Query hooks       │
        │        ▼                                 │  │        │                   │
        │ src/server/services/*  ◄── /api/v1/* ◄───┼──┼── typed API client         │
        │ (one implementation of each feature)     │  │ (Bearer = Supabase JWT)    │
        └────────────────┬─────────────────────────┘  └────────┬───────────────────┘
                         │                                     │ direct, RLS-protected
                         ▼                                     ▼ reads + Realtime
                    Supabase (single database, auth, RLS, storage)
```

Rules:

1. **One implementation per feature.** Each feature's read model and mutations live in `src/server/services/<feature>.ts` as plain functions `(ctx, input) => result`. Server actions become two-line wrappers; `/api/v1/<feature>` routes are two-line wrappers too.
2. **The app never holds a secret.** It ships only the Supabase URL and anon key (public by design, protected by RLS). Anything needing the service role or encryption keys goes through `/api/v1`, authenticated with the user's Supabase access token.
3. **Simple RLS-safe reads go direct** (own profile, own playlists, chat messages) so they work with Realtime and cache well offline; cross-user reads go through the API.
4. **Contracts are typed once.** Request/response types for every `/api/v1` route live in `packages/core/api`, imported by both the route handlers and the mobile client, so a breaking change fails type-checking on both sides.

---

## 3. Folder structure (least disruptive)

The web app stays at the repo root: no move, no Vercel reconfiguration.

```
tunemate/
├─ src/                         web app (unchanged location)
│  ├─ app/
│  │  ├─ actions/               thin wrappers → services
│  │  └─ api/v1/                NEW: JSON endpoints → services
│  └─ server/services/          NEW: feature logic extracted from pages/actions
├─ packages/
│  └─ core/                     NEW: shared pure TypeScript
│     ├─ api/                   request/response contracts
│     ├─ domain/                scoring, profile, normalize, links, classify…
│     ├─ tokens/                colours (day/night), type, spacing, radii, glass tiers
│     └─ util/                  format, validate, colour
├─ mobile/                      NEW: Expo app (own package.json, own node_modules)
│  ├─ app/                      Expo Router routes (tabs: People, Community, Crate, Taste, Chats)
│  ├─ src/api/                  typed client for /api/v1 + Supabase client (SecureStore session)
│  ├─ src/ui/                   native design system built from core tokens
│  ├─ src/features/             screens' hooks and components per feature
│  ├─ app.config.ts             env-specific config, deep links, runtime version
│  └─ eas.json                  build profiles + update channels
├─ supabase/migrations/         + additive migrations (push tokens, client error log)
└─ .github/workflows/           web CI, core tests, EAS build/update (needs git + GitHub)
```

Why `mobile/` is **not** an npm workspace: Expo pins exact React / React Native versions that differ from the web app's React 19.3. Sharing one `node_modules` would force both apps onto the same React and break one of them. Instead `packages/core` has **zero runtime dependencies**, and each app compiles it from source (web: tsconfig path + `transpilePackages`; mobile: Metro `watchFolders` + path alias). This gives single-source code without dependency conflicts.

---

## 4. Code reuse and migration strategy

| Layer | Shared? | How |
|---|---|---|
| Domain logic (scoring, DNA, normalisation, links, bins classification, icebreakers, formatting, validation) | **Yes, 100%** | Move to `packages/core`; web imports re-point; existing tests move with it. |
| API contracts and data models | **Yes** | `packages/core/api`. |
| Server business logic (matching, discovery, bins, weekly, corpse, community, moderation, ingest) | **Yes, single server copy** | Extract into `src/server/services`; web and mobile both call it. |
| Design tokens | **Yes** | `packages/core/tokens` becomes the source; a Tailwind plugin writes the CSS variables (replacing the hand-written blocks in `globals.css`), and the mobile theme reads the same object. |
| UI components | **No, by design** | Web uses DOM + Tailwind; Android gets native components that follow the same tokens and behaviour. Forcing one codebase (react-native-web) would mean rebuilding the web app, which the brief rules out. |
| Copy and constants (labels, categories, limits) | **Yes** | Already mostly in `*/shared.ts`; move to core. |

Migration order keeps the website deployable at every step: extract → re-point imports → run tests and build → deploy, one feature at a time.

---

## 5. Dependencies

**Web: none new.** (`/api/v1` uses what's installed; validation stays hand-written like `validate.ts`.)

**Mobile (Expo SDK, versions pinned by `npx expo install`):**
`expo`, `expo-router`, `react-native`, `@supabase/supabase-js` (already used on web), `@tanstack/react-query`, `zustand`, `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens`, `expo-secure-store`, `expo-notifications`, `expo-device`, `expo-updates`, `expo-linking`, `expo-web-browser`, `expo-blur` (frosted glass), `expo-haptics`, `expo-image` (artwork caching), `expo-font` + the five font families as bundled files, `@react-native-community/netinfo` (offline awareness), `react-native-svg` (score rings, radar/donut charts).
Dev: `jest-expo`, `@testing-library/react-native`.

Deliberately left out: Redux, Axios, NativeWind, Sentry SDK (see error monitoring below), any WebView library.

---

## 6. Roadmap

| Phase | Work | Ships to users? |
|---|---|---|
| **0. Prerequisites** | git repo + GitHub, Expo account, Firebase project for push (all free tiers). | – |
| **1. Shared core** | Create `packages/core`, move pure modules + tests, tokens → Tailwind plugin. Website must be pixel-identical. | Web (no visible change) |
| **2. Service layer + API** | Extract services and `/api/v1` with Bearer auth, feature by feature: profile & playlists → DNA → matches & discovery → connections & chat → community (mixtapes, SOTD, takes, challenges, bins, corpse, weekly) → moderation. | Web (no visible change) |
| **3. Android foundation** | Expo app, Router tabs + stacks, Android back handling, auth (email/password + Google via PKCE deep link), SecureStore session, theme, glass components, fonts, error and loading states. | Internal APK |
| **4. Features** | Priority order: onboarding & playlist import (links) → Taste/DNA → People (matches, discoveries, twin, profiles) → Connections & chat (Supabase Realtime) → Mixtapes → Song of the Day, Takes, Challenges → Dusty Bins → Exquisite Corpse → Weekly → Spotify/YouTube account connect (browser hand-off) → moderation. | Internal APKs per feature |
| **5. Automation** | GitHub Actions: type-check + tests for core/web/mobile on every push; Vercel deploy on main; EAS Update to `preview` on main and to `production` on release tags; EAS Build for APK (`preview`) and AAB (`production`). | – |
| **6. QA and release** | Real-device testing, performance, data consistency against the web, Play Console internal testing track. | Play Store (internal) |

### Over-the-air vs store releases

* `runtimeVersion: { policy: "fingerprint" }`: Expo hashes the native project, so an OTA update is only ever delivered to binaries it is compatible with.
* **OTA (EAS Update):** JS/TS changes, screens, styling, token changes, copy, shared logic, API-client changes.
* **New build required:** adding/removing native packages, permissions, notification setup, app icon/splash, Expo SDK upgrades, anything changing the fingerprint.
* Channels: `development` (dev builds), `preview` (internal APKs), `production` (Play Store AAB).
* A web change reaches the app automatically only when it lives in `packages/core` or behind `/api/v1` (server-side changes apply instantly, without any update). UI changes made in web components still need the matching native screen updated; that is the honest limit of a non-WebView app.

### Other setup

* **Environments:** `app.config.ts` reads `APP_ENV` (development / preview / production) for API base URL and Supabase project; only public values.
* **Push:** additive migration `push_tokens`; the server sends via Expo's push service (free, no key in the app) when a connection request, message, mixtape or Corpse turn arrives.
* **Error monitoring without a paid service:** an additive `client_errors` table written through `/api/v1/errors` (rate-limited), plus EAS's own crash and update reporting. Sentry's free tier is an alternative if you prefer a hosted dashboard.
* **Builds:** no local Android SDK is needed; EAS cloud builds produce APK and AAB. Installing Android Studio is optional, for emulators.

---

## 7. Changes required in the web application

1. Extract `src/server/services/*` from pages and actions (behaviour unchanged).
2. Add `/api/v1/*` route handlers authenticated by `Authorization: Bearer <supabase access token>`, with the same RLS-scoped client the pages use, rate limits matching the current actions, and CORS closed (native apps don't need it).
3. Move pure modules into `packages/core` and re-point imports.
4. Generate the theme CSS variables from shared tokens instead of hand-written blocks.
5. Additive migrations: `push_tokens`, `client_errors`. No existing table changes.
6. Supabase dashboard: add redirect URL `tunemate://auth/callback` for mobile Google sign-in.
7. Spotify/YouTube connect: accept a short-lived signed hand-off so the app can open the existing web OAuth flow in a browser tab and return via deep link.

Estimated effort: phases 1–3 are several focused sessions; phase 4 is the bulk (each community feature is a session or two). It is a multi-week build, delivered incrementally with the website deployable throughout.

---

## Progress log

**10 December 2026**
- Git initialised locally (`main`); `.env*` secrets ignored.
- Phase 1 done: `packages/core` holds the shared domain logic, utilities, API contracts (`api/v1.ts`), input rules (`api/rules.ts`) and design tokens (`tokens/`). The website's palette and glass CSS variables are generated from the tokens (computed styles verified identical). A boundary test keeps core free of web/Node imports.
- Phase 2 started: `src/server/services/{profile,playlists,taste}.ts` hold the logic; server actions and pages call them; `/api/v1/me`, `/api/v1/playlists`, `/api/v1/playlists/:id`, `/api/v1/playlists/:id/refresh` and `/api/v1/taste` expose them with Bearer auth. Verified end to end with temporary test accounts (including another account's playlist being untouchable).
- Next: services + endpoints for matches/discovery, profiles, connections and chat; then the Expo app (needs an Expo account).
- Phase 2, second batch: `src/server/services/{people,social,icebreakers}.ts` now hold matches/discovery, member profiles, connections, chat, icebreakers and block/unblock/report. The matches, member, chats and chat pages and their server actions call them; `/api/v1/people`, `/discoveries/:id`, `/members/:id`, `/members/:id/icebreakers`, `/connections`, `/connections/:id/respond`, `/chats/:id`, `/chats/:id/messages`, `/blocks`, `/blocks/:id` and `/reports` expose them. Contracts in `packages/core/src/api/people.ts`; shared profile views in `taste/summary.ts`. Verified with 38 end-to-end checks on two temporary accounts (including block/unblock and RLS denials) and in the browser. New chat messages reach the app through Supabase Realtime, as on the web.
- Next: community features (mixtapes, song of the day, hot takes, challenges, dusty bins, exquisite corpse, weekly), then the Expo app.
- Phase 2, third batch (community): all community write logic moved from server actions into `src/server/services/{community,corpse,bins,music}.ts` (actions are now one-line wrappers); every community page reads through `src/server/services/{feeds,mixtapes,bin-reads,corpse-reads,weekly,moderation}.ts`. 35 new endpoints under `/api/v1/community/*` plus `/api/v1/library` (song picker). Contracts and shared logic (popular-take ranking, challenge stats, day parsing, author fallback) in `packages/core/src/api/community.ts`. Verified with 54 end-to-end checks on two temporary accounts (public posting tested only on rejection paths so nothing test-made reached real members' feeds) and every community page in the browser. Not exercised: the moderation queue as an admin.
- Not yet on the API: YouTube account linking (switched off on the web too; needs an in-app browser OAuth flow when it's turned on).
- Next: Phase 3, the Expo app in `mobile/` (needs the user's Expo account for EAS).
- Phase 3 (Android foundation): Expo SDK 58 app in `mobile/` (Expo Router, TanStack Query, Zustand, Reanimated, SecureStore). Compiles `packages/core` from source through a tsconfig path and a Metro watch folder. Email/password and Google (PKCE, `tunemate://auth/callback`) sign-in; the session lives in the Android Keystore, split into chunks under SecureStore's size limit, and refreshes only in the foreground. Theme built from the shared tokens (night by default, day, or the phone's setting), the five web fonts, frosted glass tiers, a floating glass tab bar, and shared loading, error, empty and crash states. Five tabs read live data from `/api/v1`: People, Community, Crate, Taste and Chats, plus profile and sign-out. EAS profiles: development and preview APKs, production AAB, fingerprint runtime versions, `preview`/`production` update channels; TuneMate icons. The community hub's tile wording and the sign-in error wording moved into core so the website and the app share them. Verified in the Expo web preview with a temporary account (sign-in link, all tabs, theme, sign-out), plus a Hermes Android bundle and expo-doctor (20/20). Not yet run on a real Android device or emulator; Android backdrop blur under the tab bar is drawn as the bar tier's tinted fill until that can be checked on a device.
- Next: EAS project link and first preview APK (needs `eas login` on this computer), then Phase 4 screens (member profiles, chat with Realtime, mixtapes and the community corners, playlist import).
- EAS linked (project `@adityapocketedit/tunemate`, ID in `mobile/app.config.ts`); public `EXPO_PUBLIC_*` values stored as EAS environment variables for development, preview and production; Android signing key generated and held by EAS. First preview APK built successfully in the cloud (versionCode 1, channel `preview`).
- Phase 4, first batch: Crate (add playlists by link with per-link results and the transfer tip; show/hide, refresh, remove), member profiles (score and what you share, DNA, today's song, mixtape shelf, crate), connecting (Connect / Accept / Request sent / Message), today's discoveries (Interested / Skip), requests in Chats (Accept / Decline), chat (latest messages, live delivery over Supabase Realtime, song link preview cards, icebreakers), and the safety sheet (block, report) on profiles and chats. `scoreLabel` moved to core; the website's safety menu now uses core's report reasons. Verified in the Expo web preview with two temporary accounts acting only on each other: request → accept → messages both ways (one arriving live with its preview card) → icebreaker → block (profile then 404s); playlist hide and an invalid import; report form opened but not sent. Screen-reader names added to every button, row and radio the check found unnamed.
- Next in Phase 4: mixtapes, then Song of the Day, Hot Takes and Challenges, Dusty Bins, Exquisite Corpse, Weekly; profile editing; push notifications.
- First over-the-air update published to the preview channel (group 07c509bb-6969-4fae-a95e-6d939b2bba36, runtime ccda2753…, matching the preview APK). An earlier attempt the same minute (group 16dee800…) went out without APP_ENV and so under a different runtime (ccf4a371…) that no installed build uses; it is harmless. Publish with `node mobile/scripts/update.js preview "what changed"` (from the repo root; it sets APP_ENV so the fingerprint matches the build). Not as an npm script: package.json scripts count toward the fingerprint.
- Phase 4, mixtapes: the exchange in the app — mailbox and sent tapes (from the hub tile), the tape page (J-card, liner note, sides A/B, per-song reactions; recipients keep it on their shelf and write back; makers see who played and kept it, read replies, and delete), and the builder (theme, title, liner note, 5–10 songs searched from your own library and ordered, up to 10 recipients; "Make them a tape" on profiles preselects them). Member shelves open their tapes. New shared pieces: `Bits` (Back, Art, SongRow, theme inks from core's MIXTAPE_THEMES), `Reactions` (reused later by Song of the Day and challenges). Verified with two temporary accounts acting only on each other, both directions: create → B opens (played), reacts, saves, replies → A sees all of it; B's tape to A → A saves and replies in the app; delete with confirmation → tape 404s with a back link. Fixed along the way: pages with no header lost their back link; three lint errors (one older). The runtime fingerprint matches the preview APK (ccda2753…), so it can ship over the air; the update scripts briefly added to package.json had changed it and were removed.
- Mixtapes published to the preview channel over the air (group 0bebcbfe-504c-4151-bd4a-b4c87a7ef6b7, runtime ccda2753…).
- Push notifications (code; not live yet): migration `0007_push_tokens`; core `push.ts` (wording, links, token check; tested); server `src/server/push.ts` sends through Expo's push service after the response (never fails the action; forgets uninstalled devices) on connection requests, accepts, chat messages and mixtapes; `/api/v1/push-tokens` (POST register, DELETE on sign-out). App: asks for permission after sign-in, registers, opens the tapped screen, no banner for the chat you're reading, unregisters on sign-out; white record notification icon. Needs the one-time Firebase/EAS steps in `docs/PUSH_SETUP.md`, the migration, a web deploy and a new build (native change: the fingerprint moves, so OTA can't carry it). Not sent for Exquisite Corpse turns yet (no Corpse screen in the app).
- Push setup (2026-12-10): Firebase project `tunemate-e8f7d` with all three Android apps; `GOOGLE_SERVICES_JSON` EAS file variable (preview, production, development); FCM V1 key uploaded by the owner via `eas credentials`. Website deployed to production with `/api/v1/push-tokens` and push sending. Preview build 44afa81d-71c2-48a7-a83e-f5dbad55ccc7 started (new runtime ed4dbf47…: notifications are native). Migration 0007 not applied yet: `SUPABASE_DB_URL` is no longer in `.env.local`; until it runs, registration fails quietly and nothing is sent.
- Migration 0007_push_tokens applied (via the session pooler URL). Live check against production with two temporary accounts: a malformed token is refused (400); a well-formed fake token registers; a connection request triggers a send through Expo, which reports the device as unknown, and the server deletes the row — so the whole send path runs in production. Accounts deleted, 0 left. A real delivery still needs the new preview build on a phone.
