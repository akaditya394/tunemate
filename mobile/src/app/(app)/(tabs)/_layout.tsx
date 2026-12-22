import { Tabs } from "expo-router";
import { TabBar } from "@/ui/TabBar";
import { useTheme } from "@/ui/theme";

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      // Android back walks back through the tabs you visited before leaving the app.
      backBehavior="history"
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.c.paper } }}
    >
      <Tabs.Screen name="index" options={{ title: "People" }} />
      <Tabs.Screen name="community" options={{ title: "Discover" }} />
      <Tabs.Screen name="crate" options={{ title: "Playlists" }} />
      <Tabs.Screen name="taste" options={{ title: "Taste" }} />
      <Tabs.Screen name="chats" options={{ title: "Chats" }} />
    </Tabs>
  );
}
