# Push notifications: one-time setup

TuneMate sends pushes from the server through **Expo's push service**, which delivers to Android through
**Firebase Cloud Messaging (FCM)**. The app never holds a server key. What triggers a push (all from the shared
services, so it fires whether the action came from the app or the website):

| Event | Goes to | Opens |
|---|---|---|
| Connection request (incl. "Interested" on a discovery) | the person asked | their profile |
| Request accepted | the person who asked | the chat |
| Chat message (incl. icebreakers) | the other person | the chat (no banner if they're already reading it) |
| Mixtape sent | each recipient | the tape |

## 1. Firebase project (Firebase console, you)
1. https://console.firebase.google.com → **Add project** → name it `TuneMate` (Analytics not needed).
2. **Add app → Android**, once per flavour, same project:
   `com.tunemate.app` (production), `com.tunemate.app.preview`, `com.tunemate.app.dev`. Skip the SDK steps.
3. After adding the last one, download **google-services.json** (it covers all three) to `mobile/google-services.json`.
   It's git-ignored.
4. **Project settings → Service accounts → Generate new private key.** This JSON is a secret: keep it out of the
   repo and don't paste it anywhere but the next step.

## 2. Give them to EAS (terminal, you)
From `mobile/`:
- Server key (lets Expo deliver via FCM): `npx eas-cli credentials -p android` → pick a build profile →
  **Google Service Account** → **Manage your Google Service Account Key for Push Notifications (FCM V1)** → upload the
  private-key JSON. Then delete the downloaded key file.
- App config for builds (`env:create` is deprecated; newer eas-cli versions call it `env:set`): `npx eas-cli env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret --environment preview --environment production --environment development`

## 3. Database and website
- `npm run migrate` applies `supabase/migrations/0007_push_tokens.sql` (additive: a new `push_tokens` table).
- Deploy the website: it serves `/api/v1/push-tokens` and sends the pushes.

## 4. New app build
Notifications add native code, so this needs a new build (an over-the-air update can't add it):
`npx eas-cli build -p android --profile preview`. After installing it, sign in and allow notifications.
Builds made without `GOOGLE_SERVICES_JSON` still work; they just never register for push.
