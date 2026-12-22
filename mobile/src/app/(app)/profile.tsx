/** Profile and settings: who you're signed in as, the look, and sign out (GET /api/v1/me). */
import * as Updates from "expo-updates";
import Constants from "expo-constants";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { pairOf } from "@tunemate/core/tokens/tiles";
import { useMe, usePeople } from "@/api/queries";
import { supabase } from "@/lib/supabase";
import { unregisterPush } from "@/lib/push";
import { useSettings, type ThemeMode } from "@/state/settings";
import { Avatar } from "@/ui/Avatar";
import { Button, Chip } from "@/ui/Button";
import { DeleteAccount } from "@/ui/DeleteAccount";
import { DiscoverableSwitch, ProfileEditor } from "@/ui/ProfileEditor";
import { PolicyLinks } from "@/ui/PolicyLinks";
import { Head, Panel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: "night", label: "Dark" },
  { id: "day", label: "Light" },
  { id: "system", label: "Same as phone" },
];

export default function Profile() {
  const q = useMe();
  const { theme, setTheme } = useSettings();
  const [leaving, setLeaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const me = q.data;
  const art = usePeople().data?.art ?? [];

  return (
    <Screen
      title="You"
      pair={me && pairOf(me.id)}
      seed={me?.id}
      art={art.slice(0, 2).map((a) => a.url)}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <Panel>
          {editing ? (
            <ProfileEditor me={me!} onDone={() => setEditing(false)} />
          ) : (
            <>
              <View style={styles.row}>
                <Avatar name={me!.display_name} url={me!.avatar_url} seed={me!.id} size={72} />
                <View style={styles.flex}>
                  <Text variant="display" size={38} numberOfLines={2}>
                    {me!.display_name}
                  </Text>
                  <Text variant="small" size={15} tone="muted">
                    {[me!.city, me!.age ? String(me!.age) : null].filter(Boolean).join(", ") || me!.email}
                  </Text>
                </View>
              </View>
              {me!.bio ? <Text size={17}>{me!.bio}</Text> : null}
              <Button kind="ghost" label="Edit profile" onPress={() => setEditing(true)} />
              <DiscoverableSwitch me={me!} />
            </>
          )}
        </Panel>
      )}

      <View style={styles.look}>
        <Head title="Look" />
        <View style={styles.chips} accessibilityRole="radiogroup">
          {THEMES.map((o) => (
            <Chip key={o.id} role="radio" label={o.label} on={theme === o.id} onPress={() => setTheme(o.id)} />
          ))}
        </View>
      </View>

      <Button
        kind="ghost"
        label="Log out"
        loading={leaving}
        loadingLabel="Logging out…"
        onPress={async () => {
          setLeaving(true);
          // Only this phone: the website stays signed in. Stop its notifications first, while still signed in.
          await unregisterPush();
          await supabase.auth.signOut({ scope: "local" });
        }}
      />

      <DeleteAccount />
      <PolicyLinks />

      <Text variant="small" size={13} tone="muted" style={styles.version}>
        TuneMate {Constants.expoConfig?.version}, {Updates.channel || "dev"}, {Updates.updateId ? Updates.updateId.slice(0, 8) : "embedded"}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  look: { gap: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  version: { textAlign: "center" },
});
