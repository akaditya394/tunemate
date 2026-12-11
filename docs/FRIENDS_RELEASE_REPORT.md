# TuneMate: final functionality & UI check (friends release)

Date: 2026-12-11. Website checked on a local dev server against the production database, using temporary
`@test.tunemate.test` accounts (all since deleted). The Android app was checked through its web preview
(Expo, 375 px phone width), **not on a physical phone**.

## 1. Issues discovered

| # | Where | Issue |
|---|-------|-------|
| 1 | Web, Crate | Every new user saw a "YouTube Music · not switched on yet" panel they could do nothing with. |
| 2 | Web, Crate | A failed "Add playlists" (bad link, Spotify link) cleared the pasted links. |
| 3 | Web, Profile | A failed save cleared the typed bio and city. |
| 4 | Web, playlist page | "Refresh" gave no feedback on success; in production its errors would show only a generic message. |
| 5 | Web + app, login | Wrong password showed the raw "Invalid login credentials"; other auth errors were raw too. |
| 6 | Web, chat | The Report/Block dialog rendered *behind* the chat bubbles. |
| 7 | App, chat | Links inside messages were plain text and couldn't be tapped. |
| 8 | App, profile | Button said "Sign out" while the login screen and website say "Log in / Log out". |
| 9 | Data | Some duets are stored as one artist, e.g. "Asha Bhosle, Mohammed Rafi" (18 of 1,349 artist rows; some are real names such as "Tyler, The Creator"). Not fixed, see §5. |
| 10 | Web | After your session expires in another tab, sending a chat message says "check your connection" rather than "please log in again". Not fixed, see §5. |

## 2. Issues fixed (commits `45961f3`, `fa7e8cc`, not yet pushed or deployed)

1. YouTube account panel shown only when account sign-in is switched on or an account is linked.
2. Crate link box keeps its contents unless every link was added.
3. Profile bio/city keep what was typed when a save fails.
4. Playlist refresh/hide return real error messages and refresh confirms "Tracks refreshed…".
5. Plain-language login/sign-up errors (wrong password, account exists, weak password, bad email, rate limit,
   network) shared by web and app (`packages/core/src/auth/errors.ts`).
6. Report/Block dialog drawn on top of the page; Escape closes the menu or dialog.
7. App chat: links in messages are tappable (same rule as the website: http/https only).
8. App: "Log out" wording.

## 3. Features tested and results

| Step | Web | App (web preview) |
|------|-----|-------------------|
| Open / landing | Pass: clear pitch, "Start your crate" goes to sign-up | Pass: login fits 320 px and 375 px |
| Sign up | Pass: validation blocks empty form and short password; lands in Crate | Not re-tested (same backend) |
| Log in, wrong then right password | Pass (after fix #5) | Pass (after fix #5); reaches app in about 1 s |
| Onboarding / empty states | Pass: every empty page explains the next step | Pass |
| Import playlist | Pass: real public YouTube Music playlist, 23 tracks in about 10 s; double-click made one playlist, not two | Crate shows it, marked "Hidden from others" |
| Musical DNA | Pass: full page, no console errors (see duet issue #9) | Pass |
| Explore people / privacy | Pass: hidden user sees "You're off the radio" + settings link | Pass |
| Matching / requests | Pass: request badge appears; double-click Accept made one connection | n/a |
| Chat | Pass: icebreakers; sends once; live incoming message without refresh; song link becomes a playable card | Pass: history, card, tappable links |
| Report / block / unblock | Pass: report sent; block moves you to People and closes the chat; unblock from Profile | Menu present |
| Mixtapes | Pass: double-click Send made one mixtape | n/a |
| Community pages | Pass: takes, bins, corpse, challenges, today, weekly render with clear empty states | Pass |
| Edit profile / theme | Pass: saved; Day/Night both fine, contrast passes AA | Pass: Day and Night on every screen |
| Log out and back in | Pass: protected pages send you to login | Pass |
| Delete account | Pass: needs typing DELETE; all rows removed; login page confirms | n/a |
| Missing / wrong pages | Pass: styled 404 for unknown chat, playlist, member, address | n/a |
| Security (read-only probe with a normal user's token) | Pass: no other user's messages, connections, reports, blocks, hidden playlists, private taste or emails readable | n/a |
| Secret key in public files | Pass: not present in the built website | n/a |
| Automated | web tsc, eslint (0 warnings), vitest 96/96, production build: all pass. App tsc, expo lint: pass. App fingerprint unchanged (`ed4dbf47`). | |

**Not tested:** a physical Android phone; Google sign-in end to end; password-reset email delivery;
push notifications; throttled slow network; very large playlists (hundreds of tracks).

## 4. UI/UX improvements

Fixes 1–8 above, plus earlier this session: sin1 region (pages about 0.25–0.5 s instead of 1.4–2 s),
instant chat sending on web and app, app tab prefetch, People "On your desk" strip, privacy shortcut.

## 5. Remaining known issues

| Severity | Issue | Note |
|----------|-------|------|
| High | Password-reset email depends on Supabase's built-in mailer (very low hourly limit, may land in spam) | Set up your own SMTP before sharing widely. Sign-up is unaffected (no confirmation email needed). |
| High | No verified database backups | Check what your Supabase plan provides; take a manual dump before any data repair. |
| Medium | Duets stored as one artist ("Asha Bhosle, Mohammed Rafi") | Slightly skews DNA top artists and matching. Fix needs parser change + ingest link replacement + a one-time data repair (with backup and your approval). |
| Medium | YouTube *account* sign-in not configured | Panel now hidden; importing by link works. |
| Low | Expired session shows "check your connection" when sending a message | Reload sends you to login; nothing is lost. |
| Low | After re-login you land on People, not the page you were on | |
| Low | Mixtape song picker shifts while you add songs | Fast clicking can pick the wrong row. |
| Low | Any signed-in user can read who is an admin | No data exposure beyond the flag. |
| Low | "Why?" text on the yellow help panel is low contrast | |
| Low | Stray `package-lock.json` / `app.json` in the folder above the project | Causes a build warning only. |

## 6. Manual actions / external configuration

1. Approve deploying the website fixes and publishing the app update (OTA, no reinstall needed).
2. Push the two commits to GitHub.
3. Custom SMTP in Supabase for password-reset emails.
4. Confirm backups on your Supabase plan.
5. Set `NEXT_PUBLIC_SUPPORT_EMAIL`; get the privacy/terms drafts reviewed before any public launch.
6. Try the app once on a real Android phone (the preview build) before sending it to friends.

## 7. Readiness

**READY TO SHARE** with friends and early users, once the fixes are deployed and the app update is
published. Every core flow worked end to end with real data and no mock content, and the remaining issues
don't block a first-time user. The biggest practical risk is password reset (#5, High): tell friends to
pick a password they'll remember, or set up SMTP first.

**Not ready for a public launch:** SMTP, backups, legal review, support email and a Play Store release are
still outstanding.
