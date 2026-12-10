# TuneMate for Android

A native Expo app (not a WebView) over the same backend as the website: it reads and writes through the
website's `/api/v1` (authenticated with the member's Supabase token) and imports TuneMate's shared code
from `../packages/core` (contracts, wording, design tokens, logic). See `../docs/ANDROID_PLAN.md`.

## Run it

```sh
cp .env.example .env              # public values only
npm install
npx expo start                    # Expo Go / dev build on a phone
npx expo start --web              # quick look in a browser (needs the website on :3000, see .env.development.local)
```

`.env.development.local` (git-ignored) can point `EXPO_PUBLIC_API_URL` at `http://localhost:3000`; in
development the website lets the Expo web preview (port 8081) call `/api/v1`. Production sends no CORS headers.

## Build and update

| Profile | Output | Channel | Package |
|---|---|---|---|
| `development` | APK with the dev client | – | `com.tunemate.app.dev` |
| `preview` | APK for testers | `preview` | `com.tunemate.app.preview` |
| `production` | AAB for Play | `production` | `com.tunemate.app` |

```sh
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest update --channel preview --environment preview --message "…"
```

`runtimeVersion` uses the fingerprint policy, so an OTA update only reaches builds with matching native code.
Screens, styles, wording and shared core changes ship OTA; new native libraries, permissions, icons or an SDK
upgrade need a new build.

The public values (`EXPO_PUBLIC_*`) must also exist as EAS environment variables for cloud builds
(`npx eas-cli@latest env:create`). Google sign-in needs `tunemate://auth/callback` on Supabase's redirect allow list.
