import { Stack } from "expo-router";
import { usePush } from "@/lib/push";
import { useTheme } from "@/ui/theme";

export default function AppLayout() {
  const t = useTheme();
  usePush();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.c.paper }, animation: "slide_from_right" }}>
      <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
      <Stack.Screen name="profile" />
      <Stack.Screen name="member/[id]" />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="mixtapes/index" />
      <Stack.Screen name="mixtapes/[id]" />
      <Stack.Screen name="mixtapes/new" />
    </Stack>
  );
}
