import { router } from "expo-router";
import { Pressable } from "react-native";
import { useMe } from "@/api/queries";
import { Avatar } from "./Avatar";

/** Top right on every tab: opens profile and settings. */
export function ProfileButton() {
  const me = useMe();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Profile and settings" hitSlop={10} onPress={() => router.push("/profile")} style={({ pressed }) => pressed && { opacity: 0.7 }}>
      <Avatar name={me.data?.display_name ?? ""} url={me.data?.avatar_url ?? null} seed={me.data?.id ?? ""} size={36} />
    </Pressable>
  );
}
