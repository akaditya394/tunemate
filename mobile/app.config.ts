/// <reference types="node" />
import { existsSync } from "node:fs";
import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * APP_ENV picks the build flavour: development (dev client), preview (internal APK), production (Play Store AAB).
 * Each flavour has its own package id, so all three can sit on one phone side by side.
 * Only public values belong here or in EXPO_PUBLIC_* variables: the app never holds a secret.
 */
const APP_ENV = (process.env.APP_ENV ?? "development") as "development" | "preview" | "production";
const SUFFIX = { development: ".dev", preview: ".preview", production: "" }[APP_ENV];
/** The EAS project (expo.dev/@adityapocketedit/tunemate): builds and over-the-air updates. */
const EAS_PROJECT_ID = "c1bc8918-f7bc-4fb5-90fb-f214dae17588";
/**
 * Firebase's Android config (push delivery). Not in git: EAS builds get it from the GOOGLE_SERVICES_JSON file
 * variable; local builds read mobile/google-services.json if it's there. Without it the app builds without push.
 */
const GOOGLE_SERVICES = process.env.GOOGLE_SERVICES_JSON ?? (existsSync("./google-services.json") ? "./google-services.json" : undefined);
const NAME = { development: "TuneMate Dev", preview: "TuneMate Preview", production: "TuneMate" }[APP_ENV];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: NAME,
  owner: "adityapocketedit",
  slug: "tunemate",
  scheme: "tunemate",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  backgroundColor: "#000000",
  // OTA updates reach only builds whose native code matches (see docs/ANDROID_PLAN.md, "Over-the-air vs store releases").
  runtimeVersion: { policy: "fingerprint" },
  updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}`, checkAutomatically: "ON_LOAD", fallbackToCacheTimeout: 0 },
  android: {
    package: `com.tunemate.app${SUFFIX}`,
    adaptiveIcon: {
      backgroundColor: "#E5432D",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: true,
    ...(GOOGLE_SERVICES ? { googleServicesFile: GOOGLE_SERVICES } : {}),
  },
  ios: { bundleIdentifier: `com.tunemate.app${SUFFIX}`, supportsTablet: false },
  web: { favicon: "./assets/favicon.png", bundler: "metro" },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-web-browser",
    "expo-font",
    "expo-image",
    ["expo-notifications", { icon: "./assets/notification-icon.png", color: "#E5432D", defaultChannel: "social" }],
    ["expo-splash-screen", { image: "./assets/splash-icon.png", imageWidth: 160, resizeMode: "contain", backgroundColor: "#000000" }],
  ],
  experiments: { typedRoutes: true },
  extra: { appEnv: APP_ENV, eas: { projectId: EAS_PROJECT_ID } },
});
