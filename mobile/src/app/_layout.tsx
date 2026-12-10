import { Anton_400Regular } from "@expo-google-fonts/anton";
import { Caveat_500Medium, Caveat_700Bold } from "@expo-google-fonts/caveat";
import { IBMPlexMono_400Regular, IBMPlexMono_500Medium, IBMPlexMono_600SemiBold } from "@expo-google-fonts/ibm-plex-mono";
import { IBMPlexSans_400Regular, IBMPlexSans_500Medium, IBMPlexSans_600SemiBold, IBMPlexSans_700Bold } from "@expo-google-fonts/ibm-plex-sans";
import { Newsreader_400Regular_Italic } from "@expo-google-fonts/newsreader";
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
import { useTheme } from "@/ui/theme";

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
  const [fontsLoaded, fontError] = useFonts({
    Anton_400Regular,
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
    Newsreader_400Regular_Italic,
    Caveat_500Medium,
    Caveat_700Bold,
  });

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
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.c.paper }, animation: "fade_from_bottom" }}>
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
      <Text variant="kicker">Error</Text>
      <Text variant="headline" size={40} style={styles.gap}>
        The record skipped
      </Text>
      <Text variant="standfirst" style={styles.gap}>
        Something broke on this screen. Your data is safe.
      </Text>
      <Button label="Drop the needle back" onPress={retry} style={styles.gap} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { justifyContent: "center", padding: 24 },
  gap: { marginTop: 14 },
});
