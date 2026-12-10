# TuneMate launch audit — Stage A issue register

Audited 2026-12-10, before any fixes. Recommendation at this stage: **NO-GO**. Three critical gaps (no account deletion, no legal pages, no password reset) each block a public launch and a Google Play listing on their own.

Severity: Critical · High · Medium · Low · Enhancement. Status: PASS · PARTIAL · FAIL · BLOCKED · N/A.

## What was checked, and how

| Check | Result | Evidence |
| --- | --- | --- |
| Website typecheck | PASS | `tsc --noEmit`, 0 errors |
| Website lint | FAIL | No ESLint config; `next.config.ts` sets `ignoreDuringBuilds`; `next lint` only prompts to set one up |
| Unit tests | PASS | Vitest: 18 files, 96 tests passed |
| Website production build | PASS | `next build` succeeds; shared JS 103 kB, middleware 96.5 kB |
| Website dependency audit | PARTIAL | 1 high, 1 moderate, both in the PostCSS copy bundled inside Next.js (see M8) |
| App typecheck / lint / doctor | PASS | `tsc` 0 errors, `expo lint` clean, expo-doctor 20/20 |
| App dependency audit | PARTIAL | 6 moderate, all in build tooling (`minimatch` under `@expo/fingerprint`), not in the shipped app. npm's only "fix" is downgrading Expo to 52: not taken |
| Database policies (RLS) | PARTIAL | Every table has RLS on. Chats, mixtapes, admin and blocks are guarded. Gaps: M1, M2 |
| Live site probe | PARTIAL | HTTPS + HSTS on. robots, sitemap, privacy, terms and unknown pages all redirect to /login; favicon 404 |
| Landing page at 375 px | PASS (layout) | No sideways scroll; some tap targets under 24 px (L2) |
| Production push path | PASS | Verified live earlier today with temporary accounts, since deleted |
| Android tab bar | PASS | Fixed today, confirmed on your phone |

**Not yet tested in Stage A** (planned for Stage C):
- A full click-through of every screen with temporary accounts.
- Firefox and Safari (only the Chromium-based built-in browser is available here).
- Several Android devices or versions, and TalkBack.
- Lighthouse and Core Web Vitals.
- The full 15-step user journey.

None of these are marked PASS.

## Critical

| ID | Issue | Status | Where | Notes |
| --- | --- | --- | --- | --- |
| C1 | **No way to delete an account**, on the website or in the app | FAIL | No code path exists (grep: no `deleteUser` / delete-account) | Google Play requires in-app *and* web account deletion for apps with sign-up; GDPR too. The database already cascades a user's data from `auth.users` (every user FK is `on delete cascade` or `set null`), so a server endpoint plus avatar-file removal is enough |
| C2 | **No Privacy Policy, Terms of Service or Community Guidelines** | FAIL | `/privacy`, `/terms` redirect to /login | Play Console requires a privacy-policy URL. Google sign-in branding verification needs both. An app with user content needs terms that ban abuse. I can draft them, but they need **your review (and ideally a lawyer's)**; I won't present them as legally approved |
| C3 | **No password reset**, so anyone who forgets their password is locked out | FAIL | `src/app/login/AuthForm.tsx`, `mobile/src/app/login.tsx`: email + password, no "Forgot password" | The callback already accepts `type=recovery`; it needs the request form and a set-new-password page |

## High

| ID | Issue | Status | Where | Notes |
| --- | --- | --- | --- | --- |
| H1 | **No rate limiting** anywhere: messages, connection requests, reports, playlist imports, mixtapes, posts | FAIL | `src/server/api.ts`, server actions | One script could spam members, or use up the shared daily YouTube quota so imports break for everyone. Supabase limits only its own sign-in endpoints |
| H2 | **Reports against a person** (harassment in chat, fake profile) go into `reports`, which no admin screen shows | PARTIAL | Moderation queue reads only `content_reports` (`src/server/services/moderation.ts`) | Play's user-content policy expects reports to be acted on. Blocking works; reporting a person currently goes nowhere visible |
| H3 | **No error monitoring**, on web or app | FAIL | The planned `client_errors` table was never built; nothing reports crashes | You wouldn't learn about a crash on someone's phone unless they told you |
| H4 | **Sign-up confirmation emails** go through Supabase's built-in sender, which allows only a few emails per hour | BLOCKED | Supabase dashboard → Auth → SMTP (needs checking) | A launch-day rush would stop getting confirmation emails. Needs a custom SMTP provider: your account, your choice |
| H5 | **Backups not verified** | BLOCKED | Supabase plan and backup settings | Free projects get no downloadable backups or point-in-time recovery. Needs a decision: Pro plan, or a scheduled `pg_dump` you keep |
| H6 | **Android app is behind the website**: 6 of 7 Community corners show content but don't open (Song of the Day, Hot Takes, Challenges, Dusty Bins, Exquisite Corpse, Weekly). No profile editing, no "discoverable" privacy switch, no account deletion | PARTIAL | `mobile/src/app/(app)/(tabs)/community.tsx` (`OPENS` has only mixtapes); `profile.tsx` | Tiles that look tappable but do nothing read as broken. Either build the screens or link them to the website. Privacy controls and deletion are required in the app |

## Medium

| ID | Issue | Status | Where | Notes |
| --- | --- | --- | --- | --- |
| M1 | Helper functions `is_blocked`, `can_view_profile`, `is_chat_member` can be called directly through the API for *any* two people, revealing who blocked whom and who is connected | FAIL | `supabase/migrations/0001_init.sql` | 0005 fixed this for the mixtape helpers by checking `uid = auth.uid()`; these three need the same fix, or `revoke execute` from the API roles |
| M2 | The public `avatars` storage bucket has no file-size or file-type limit | FAIL | `0001_init.sql` bucket insert | Anyone signed in can host any file (HTML, video) on your storage. Fix: limit size (e.g. 2 MB) and allow only image types |
| M3 | Missing security headers: no clickjacking protection (`X-Frame-Options` / `frame-ancestors`), no `X-Content-Type-Options`, no `Referrer-Policy` | FAIL | `next.config.ts` | HSTS is present |
| M4 | robots.txt and sitemap redirect to /login; no social-share previews (Open Graph/Twitter); no favicon (404) | FAIL | `src/middleware.ts` `PUBLIC_PATHS`; `src/app/layout.tsx` metadata | Shared links show bare text; crawlers get the login page |
| M5 | Logged-out visitors to an unknown URL are sent to /login, not a 404 | PARTIAL | `src/middleware.ts` | `src/app/not-found.tsx` exists but is only reached when signed in |
| M6 | No in-app notification settings: push can only be turned off in Android settings | PARTIAL | `mobile/src/lib/push.ts` | Acceptable for launch; a per-type switch is an enhancement |
| M7 | No CI: tests, typecheck and builds run only when I run them | FAIL | no `.github/` | A GitHub Actions workflow running typecheck, tests and build on push |
| M8 | The PostCSS copy bundled inside Next.js has known advisories (1 high) | PARTIAL | `node_modules/next/node_modules/postcss` | It only processes your own CSS at build time, so real-world risk is low. The fix is Next 16, a major upgrade: not for launch week. Recheck for a 15.x patch |
| M9 | Website has no linter at all | FAIL | `next.config.ts` | The app has ESLint; the website should get the same before launch |
| M10 | Production Android build never made or tested; Play listing not prepared; Supabase redirect `tunemate://auth/callback` still to add (Google sign-in in the app) | BLOCKED | EAS production profile; Supabase dashboard | Needs your accounts and approval |

## Low

| ID | Issue | Status | Where |
| --- | --- | --- | --- |
| L1 | Brand spelled two ways: "Tunemate" (11 places in the website) and "TuneMate" (7) | FAIL | `src/**/*.tsx` |
| L2 | Small tap targets on the landing page: "Log in" 16 px tall, footer links 17 px (aim for 24 px or more) | FAIL | `src/app/page.tsx` |
| L3 | Footer links to your personal Instagram and LinkedIn but has no Contact/Support, Privacy or Terms link | PARTIAL | `src/app/page.tsx` |
| L4 | Stray files outside the project: `promptAndPlay/app.json` and `promptAndPlay/package-lock.json` (the second makes Next guess the wrong workspace root, with a build warning) | FAIL | parent folder |
| L5 | `docs/PUSH_SETUP.md` uses the deprecated `eas env:create` | FAIL | docs |
| L6 | App links open only via `tunemate://`; shared https links open the website, not the app | N/A for launch | `mobile/app.config.ts` |
| L7 | One test prints debug output (`console.log` in `seed-sanity.test.ts`) | FAIL | `packages/core/src/taste/` |

## Things that already pass

- Chats, mixtapes, admin pages and blocks are guarded in the database, not just hidden in the UI.
- `is_admin` can only be set by the server.
- Connection status changes are enforced by a trigger.
- Auth redirects accept only same-site paths (`src/lib/redirect.ts`).
- No secrets are in the repo or its history. The app ships only `EXPO_PUBLIC_*` values.
- The app signs out cleanly when a session expires, retries on network blips but not on 4xx, pauses when offline, refreshes on focus, and has a crash screen with a retry.
- Deleting a user removes all their data (cascades checked across all 7 migrations).

## Proposed fix order (Stage B)

1. **C1 account deletion**: web + app, server endpoint using the admin client, removes avatar files, confirmation step.
2. **C3 password reset**: web + app.
3. **C2 legal pages**: Privacy, Terms, Community Guidelines, drafted for your review, linked from the footer, login and the app.
4. **M1 + M2** database fixes, as one new migration (needs your OK to apply).
5. **H1** rate limits on the write endpoints.
6. **H2** person reports in the moderation queue.
7. **H3** error reporting (the `client_errors` table, as decided).
8. **H6** app parity: discoverable switch and profile editing; Community corners either built or opening the website.
9. **M3–M5, M7, M9, L1–L3, L5, L7**: headers, SEO files, 404, CI, website lint, polish.
10. Stage C: full regression with temporary accounts on web and app.

Needs you (can't be done from here): H4 SMTP provider, H5 backup plan, M10 Play Console and production build, the Supabase redirect URL, and legal review of C2.

## Stage B status (11 December 2026)

Committed locally, **not yet live**: migration 0008, the website deploy and the app update each wait for the owner's approval.

| ID | Status now | What changed | Evidence |
| --- | --- | --- | --- |
| C1 | FIXED (local) | `src/server/services/account.ts`, DELETE `/api/v1/me`, profile-page section, app sheet (`mobile/src/ui/DeleteAccount.tsx`) | Temp accounts: API refuses without the typed word (400); website and app deletes removed the auth user, profile, push tokens and avatar files; the old session then got 401 |
| C2 | DRAFTED | `/privacy`, `/terms`, `/guidelines`, linked from footers, sign-up (18+ line) and the app | Rendered at 375 px. **Needs your legal review**, and `NEXT_PUBLIC_SUPPORT_EMAIL` set in Vercel |
| C3 | FIXED (local) | "Forgot it?" mode on /login, `/reset-password`, app link to it | Recovery link → new-password page → mismatch caught → saved → signed in with the new password; expired link explains itself. The email itself wasn't sent in testing (avoids Supabase's email quota) |
| H1 | FIXED (needs 0008) | `src/server/rate-limit.ts` in every write service | Fails open until 0008 is applied; to be exercised after |
| H2 | FIXED (needs 0008) | Reported people in `/community/admin` with resolve/dismiss | To be exercised after 0008 |
| H3 | FIXED (needs 0008) | `client_errors`; website error pages; app crash screen + global handler; /api/v1 500s | To be exercised after 0008 |
| H6 | FIXED (local) | App: edit profile, Discoverable switch, Community corners open their website page | Temp account in the app preview: age 17 refused with the server's message, valid save stored, switch stored `discoverable=false` |
| M1, M2 | FIXED (needs 0008) | Helper functions answer only about the caller; avatar bucket limited to 2 MB images | All existing policy calls checked to pass the caller |
| M3–M5 | FIXED (local) | Security headers, robots, sitemap, favicon, share card, real 404s | Local: robots/sitemap 200, unknown URL 404, /matches → /login, headers present, share card checked |
| M7, M9 | FIXED (local) | `.github/workflows/ci.yml`; website ESLint (0 errors, 24 warnings) | Same steps run locally: typecheck, lint, 96 tests, build all pass. CI itself runs once pushed |
| L1, L2, L3, L5 | FIXED | One spelling (TuneMate); larger footer tap targets; policy links in footers; push doc note | |
| New | FIXED | No website error page existed; app sheets were see-through at night (same cause as the tab bar) | Checked in the app preview |

Still open: H4 email sender, H5 backups, M6 notification settings, M8 PostCSS inside Next, M10 Play/production build, L4 stray parent files, L6 app links. Stage C regression follows deployment.

### Deployed (11 December 2026)

- Migration 0008 applied to production. Checked with temporary accounts on the same database:
  - Anonymous callers can't run the helper functions (42501), and members only get answers about themselves.
  - Viewing a profile, connecting, accepting, messaging and blocking still work.
  - The 31st connection attempt in an hour is refused.
  - An HTML avatar and a 2.2 MB image are refused.
  - A person report reaches the admin queue; non-admins get 404/400; the admin resolves it.
  - Error reports are stored signed in and signed out; a bad platform gets 400.
- The website is deployed to tunemate-ochre.vercel.app. Live checks:
  - Every page answers 200, robots.txt and the sitemap respond, an unknown URL is a 404, and /matches sends signed-out visitors to /login.
  - The security headers are present.
  - Account deletion works end to end on production.
  - A production error report is stored.
- App update group `6d6d5f6d` published to the preview channel (runtime `ed4dbf47`). Not yet checked on a phone.
- All test data removed: 0 test users, 0 error rows.

## Stage C — verification and regression (11 December 2026)

All tests used temporary `@test.tunemate.test` accounts. One test account was hidden from matching, so no real member saw it; the others had no tracks, so they were never matched. Afterwards: 0 test accounts and 0 test error rows, test rate-limit rows removed, and the 8 real accounts untouched.

**API journey against production** (sign-up to account deletion, steps 4–15 of the brief): all passed.
- The profile saves; an empty name is refused.
- Import refuses a non-link and an Apple Music link with an explanation. A YouTube Music playlist imported in 7.9 s with 23 tracks; importing it again added no duplicate row.
- Taste is the same on every reload.
- A hidden account sees the "hidden" state.
- Connecting twice leaves one request, and you can't accept your own. Outsiders can't read a chat (404).
- Empty and 2,001-character messages are refused. Messages arrive in order, and a song link becomes a preview.
- Mixtapes: fewer than 5 songs is refused, and so is a stranger as recipient. The recipient can open, react, save and reply. An outsider can't open or delete the tape.
- A hidden playlist disappears from the profile.
- Report and block work: a blocked person gets 404 and can't connect.
- Deleting an account removes its chats, tapes, playlists, taste, connections and reports.

**Found and fixed**
| # | Issue | Fix | Verified |
|---|---|---|---|
| S1 | Deleting a mixtape, post, reply, comment, entry or playlist that was already gone, or not yours, said "ok" | Count deleted rows; answer "already gone, or it isn't yours" (404 for playlists); a repeat playlist removal on the website still counts as done | Typecheck, lint; commit 7603aec |
| S2 | New mixtape, new chain and today's song forms scrolled sideways on a 375 px phone, and the mixtape builder's song list ran off the right edge on desktop | Fieldsets `min-width: 0`; grids default to a shrinkable column; custom two-column layouts use `minmax(0, …)` | Every member page checked at 375 px and 1280 px: nothing wider than the screen; two-column layouts intact |
| S3 | Small tap targets: Dusty Bins tabs (17 px) and Skip (15 px), back links, Icebreakers toggle | Larger tap area, same look | Measured ≥ 24 px |
| S4 | After a failed send, the "Still needs…" message froze and stayed after everything was added (app mixtape builder, website mixtape and chain forms) | The live hint turns red and keeps counting | App: 5 → 2 songs → gone, then the tape sent; website: 5 → 4 |
| S5 | Rate-limit message promised "a minute" for hour-long limits | Wording | Commit 65d54cf |
| S6 | CI's app typecheck couldn't find Supabase types | `mobile/tsconfig.json` path | CI green on GitHub |

**Also checked**
- Every website page loads signed in. Unknown or other people's pages show the 404 page with `noindex`.
  - They answer HTTP 200, because the page streams before deciding. This is standard Next.js behaviour and is acceptable.
- App screens (People, Crate, Taste, Chats, chat, member, Community, mixtape builder and tape, Profile) load real data and fit a phone screen.
- In the app, a song link sent in chat turns into a playable card.
- With the network down, the app shows "No signal" with Try again, and Try again recovers once the network is back.
- Hostile text stays text on the website and in the app: HTML in a name and a script in a message ran nothing. A `javascript:` photo address is refused. Chat links open in a new tab with `noopener`.
- Final run:
  - Website: typecheck ok; lint 0 errors / 24 warnings; 96/96 tests; production build ok.
  - App: typecheck and lint ok.
  - The app fingerprint is still `ed4dbf47`, so today's app fixes can go out as an over-the-air update.

**Not tested** (no device or tool here, so these are not claimed): a real Android phone for today's update, TalkBack, other browsers (Firefox, Safari), Lighthouse scores, real email delivery.

## Stage D — recommendation

**NO-GO for a public launch today. The software is ready; the blockers are outside the code:**
1. **Legal review** of Privacy, Terms and Guidelines (drafts, not legal advice). Also set `NEXT_PUBLIC_SUPPORT_EMAIL` in Vercel.
2. **H4 email sender.** Supabase's built-in one sends only a few emails an hour, so sign-ups and resets will fail under any real load. It needs your own SMTP.
3. **H5 backups.** There is no restorable backup today. Choose Supabase Pro (PITR) or scheduled exports, and test one restore.
4. **M10 Play Store.** Production build, store listing, data-safety form. Add `tunemate://auth/callback` to Supabase's redirect URLs.
5. **Ship today's Stage C fixes** (S1–S4): a website deploy and an app update. Both are waiting for your approval.

Once those five are done, I'd expect a GO, after one pass of the journey on a real phone. Still open but not blocking: M6 (notification settings), M8 (PostCSS inside Next.js, build-time only), L4 (stray files outside the project), and 24 lint warnings.
