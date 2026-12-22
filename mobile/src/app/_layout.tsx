import { SchibstedGrotesk_400Regular, SchibstedGrotesk_500Medium, SchibstedGrotesk_600SemiBold, SchibstedGrotesk_700Bold, SchibstedGrotesk_800ExtraBold } from "@expo-google-fonts/schibsted-grotesk";
import NetInfo from "@react-native-community/netinfo";
import { focusManager, onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { AppState, Platform, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ApiError } from "@/api/client";
import { installGlobalErrorReporting, reportError } from "@/lib/report";
import { startAuth, useAuth } from "@/state/auth";
import { Button } from "@/ui/Button";
import { Text } from "@/ui/Text";
import { MAST, useTheme } from "@/ui/theme";
import anybody from "@/fonts/Anybody-Narrow.ttf";

SplashScreen.preventAutoHideAsync();

// Queries pause while offline and refetch when the app comes back to the foreground.
installGlobalErrorReporting();
onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((s) => setOnline(s.isConnected !== false)));
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (s) => focusManager.setFocused(s === "active"));
}

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // A 4xx won't fix itself on retry; network blips and 5xx get two more tries.
        retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500),
      },
    },
  });
}

export default function RootLayout() {
  const [queryClient] = useState(makeClient);
  const { ready, session } = useAuth();
  const t = useTheme();
  const [fontsLoaded, fontError] = useFonts({ SchibstedGrotesk_400Regular, SchibstedGrotesk_500Medium, SchibstedGrotesk_600SemiBold, SchibstedGrotesk_700Bold, SchibstedGrotesk_800ExtraBold, [MAST]: anybody });

  // Signing out wipes every cached answer, so the next member never sees the last one's data.
  useEffect(() => startAuth(() => queryClient.clear()), [queryClient]);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.c.paper);
  }, [t.c.paper]);

  const loaded = (fontsLoaded || !!fontError) && ready;
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;

  const signedIn = !!session;
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style={t.night ? "light" : "dark"} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.c.paper }, animation: "fade_from_bottom", animationDuration: 180 }}>
            <Stack.Protected guard={signedIn}>
              <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Protected guard={!signedIn}>
              <Stack.Screen name="login" />
            </Stack.Protected>
            <Stack.Screen name="auth/callback" />
          </Stack>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Last line of defence: a crash in any screen lands here instead of closing the app. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const t = useTheme();
  useEffect(() => {
    void reportError(error, "screen");
  }, [error]);
  return (
    <View style={[styles.fill, styles.center, { backgroundColor: t.c.paper }]}>
      <Text variant="display" size={52}>
        That broke
      </Text>
      <Text size={17} tone="soft" style={styles.gap}>
        Something broke on this screen. Your data is safe.
      </Text>
      <Button label="Try again" onPress={retry} style={[styles.gap, styles.start]} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { justifyContent: "center", padding: 24 },
  gap: { marginTop: 14 },
  start: { alignSelf: "flex-start" },
});
