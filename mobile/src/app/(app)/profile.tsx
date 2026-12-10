/** Profile and settings: who you're signed in as, the look, and sign out (GET /api/v1/me). */
import { router } from "expo-router";
import * as Updates from "expo-updates";
import Constants from "expo-constants";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useMe } from "@/api/queries";
import { supabase } from "@/lib/supabase";
import { unregisterPush } from "@/lib/push";
import { useSettings, type ThemeMode } from "@/state/settings";
import { Avatar } from "@/ui/Avatar";
import { Button } from "@/ui/Button";
import { DeleteAccount } from "@/ui/DeleteAccount";
import { DiscoverableSwitch, ProfileEditor } from "@/ui/ProfileEditor";
import { PolicyLinks } from "@/ui/PolicyLinks";
import { Glass, surface } from "@/ui/Glass";
import { SectionLabel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: "night", label: "Night" },
  { id: "day", label: "Day" },
  { id: "system", label: "Phone setting" },
];

export default function Profile() {
  const t = useTheme();
  const q = useMe();
  const { theme, setTheme } = useSettings();
  const [leaving, setLeaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const me = q.data;

  return (
    <Screen
      kicker="Profile & privacy"
      title={["Your", "card"]}
      right={
        <Text variant="label" tone="ink" accessibilityRole="button" onPress={() => router.back()} suppressHighlighting>
          ← Back
        </Text>
      }
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <Glass tier="float" style={styles.card}>
          {editing ? (
            <ProfileEditor me={me!} onDone={() => setEditing(false)} />
          ) : (
            <>
              <View style={styles.row}>
                <Avatar name={me!.display_name} url={me!.avatar_url} seed={me!.id} size={64} />
                <View style={styles.flex}>
                  <Text variant="headline" size={30} numberOfLines={2}>
                    {me!.display_name}
                  </Text>
                  <Text variant="small" tone="muted">
                    {[me!.city, me!.age ? String(me!.age) : null].filter(Boolean).join(" · ") || me!.email}
                  </Text>
                </View>
              </View>
              {me!.bio ? <Text variant="standfirst">{me!.bio}</Text> : null}
              <Button kind="ghost" label="Edit profile" onPress={() => setEditing(true)} />
              <DiscoverableSwitch me={me!} />
            </>
          )}
        </Glass>
      )}

      <SectionLabel>Look</SectionLabel>
      <View style={styles.segment} accessibilityRole="radiogroup">
        {THEMES.map((o) => {
          const on = theme === o.id;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityLabel={o.label}
              accessibilityState={{ checked: on }}
              onPress={() => setTheme(o.id)}
              style={[styles.option, surface("raised", t), { borderRadius: t.radii.control }, on && { backgroundColor: t.c.red, borderColor: t.c.red }]}
            >
              <Text variant="button" tone={on ? "cream" : "ink"}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Button
        kind="ghost"
        label="Sign out"
        loading={leaving}
        loadingLabel="Signing out…"
        onPress={async () => {
          setLeaving(true);
          // Only this phone: the website stays signed in. Stop its notifications first, while still signed in.
          await unregisterPush();
          await supabase.auth.signOut({ scope: "local" });
        }}
      />

      <DeleteAccount />
      <PolicyLinks />

      <Text variant="label" size={9} tone="faint" style={styles.version}>
        TuneMate {Constants.expoConfig?.version} · {Updates.channel || "dev"} · {Updates.updateId ? Updates.updateId.slice(0, 8) : "embedded"}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { padding: 18, gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  segment: { flexDirection: "row", gap: 8 },
  option: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  version: { textAlign: "center" },
});
