/**
 * Push notifications on Android. After sign-in the app asks once for permission, then registers this device's
 * Expo push token with the website (POST /api/v1/push-tokens); the server sends through Expo, which delivers
 * via Firebase. Tapping a notification opens its screen. Signing out unregisters the device first.
 * Expo Go and the web preview skip all of this: pushes need a real build on a real device.
 */
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { router, usePathname } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect } from "react";
import { Platform } from "react-native";
import { isPushUrl, PUSH_CHANNEL } from "@tunemate/core/push";
import { api } from "@/api/client";

const TOKEN_KEY = "tm_push_token";
const supported = Platform.OS === "android" && Device.isDevice && Constants.executionEnvironment !== "storeClient";

// The screen in front, so a message for the chat you're reading doesn't also pop up as a banner.
let current = "";

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      const here = n.request.content.data?.url === current;
      return { shouldShowBanner: !here, shouldShowList: !here, shouldPlaySound: !here, shouldSetBadge: false };
    },
  });
}

/** Ask (once), then register this device for the signed-in member. Quietly does nothing if declined. */
export async function registerForPush(): Promise<void> {
  if (!supported) return;
  try {
    await Notifications.setNotificationChannelAsync(PUSH_CHANNEL.id, {
      name: PUSH_CHANNEL.name,
      importance: AndroidImportance.HIGH,
      lightColor: "#E5432D",
    });
    let { status, canAskAgain } = await Notifications.getPermissionsAsync();
    if (status !== "granted" && canAskAgain) ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== "granted") return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api("POST", "/push-tokens", { token, platform: "android" });
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch (e) {
    // No Firebase config in this build, no network, or the server said no: the app works without push.
    console.warn("[push] not registered:", e instanceof Error ? e.message : e);
  }
}

/** Before signing out: stop this device getting the member's notifications. */
export async function unregisterPush(): Promise<void> {
  if (!supported) return;
  const token = await SecureStore.getItemAsync(TOKEN_KEY).catch(() => null);
  if (!token) return;
  await api("DELETE", "/push-tokens", { token }).catch(() => null);
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => null);
}

/** Mounted inside the signed-in app: registers, tracks the screen in front, and opens tapped notifications. */
export function usePush() {
  const path = usePathname();
  useEffect(() => {
    current = path;
  }, [path]);

  useEffect(() => {
    if (!supported) return;
    void registerForPush();
    const open = (r: Notifications.NotificationResponse | null) => {
      const url = r?.notification.request.content.data?.url;
      if (isPushUrl(url)) router.push(url as Parameters<typeof router.push>[0]);
    };
    open(Notifications.getLastNotificationResponse()); // the tap that launched the app
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
}
