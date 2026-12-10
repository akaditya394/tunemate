/** Community: what each corner holds right now (GET /api/v1/community), worded by core's hubTiles like the website. */
import { router, type Href } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { hubTiles, type HubTileId } from "@tunemate/core/api/community";
import { useHub } from "@/api/queries";
import { ProfileButton } from "@/ui/ProfileButton";
import { Screen } from "@/ui/Screen";
import { ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

/** Corners that exist in the app so far; the rest show their state but don't open yet. */
const OPENS: Partial<Record<HubTileId, Href>> = { mixtapes: "/mixtapes" };

export default function Community() {
  const t = useTheme();
  const q = useHub();
  // The tiles keep the website's riso inks in both themes, like printed stickers on the page.
  const ink: Record<HubTileId, { bg: string; fg: string }> = {
    weekly: { bg: t.c.cream, fg: t.c.vinyl },
    mixtapes: { bg: t.c.pink, fg: t.c.vinyl },
    today: { bg: t.c.yellow, fg: t.c.vinyl },
    challenge: { bg: t.c.blue, fg: t.c.cream },
    takes: { bg: t.c.red, fg: t.c.cream },
    bins: { bg: t.c.green, fg: t.c.cream },
    corpse: { bg: t.c.vinyl, fg: t.c.cream },
  };
  return (
    <Screen
      tabs
      kicker="Community"
      title={["The", "listening room"]}
      standfirst="Matching finds your people. This is where you actually swap songs with them."
      scribble="come in, it's loud"
      right={<ProfileButton />}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <>
          {hubTiles(q.data).map((tile) => {
            const c = ink[tile.id];
            const href = OPENS[tile.id];
            return (
              <Pressable
                key={tile.id}
                disabled={!href}
                onPress={href ? () => router.push(href) : undefined}
                accessibilityRole={href ? "button" : undefined}
                accessibilityLabel={[tile.kicker, tile.title, tile.note, tile.badge].filter(Boolean).map((x) => x!.replace(/[.!?]$/, "")).join(". ")}
                style={({ pressed }) => [styles.tile, { backgroundColor: c.bg, borderRadius: t.radii.card, borderColor: t.night ? "rgba(255,255,255,0.14)" : t.c.ink }, pressed && styles.pressed]}
              >
                <Text variant="label" weight={700} style={{ color: c.fg }}>
                  {tile.kicker}
                </Text>
                {tile.quote ? (
                  <Text variant="standfirst" size={22} style={{ color: c.fg }} numberOfLines={3}>
                    {tile.title}
                  </Text>
                ) : (
                  <Text variant="headline" size={32} style={{ color: c.fg }} numberOfLines={3}>
                    {tile.title}
                  </Text>
                )}
                <Text variant="standfirst" size={16} style={{ color: c.fg }}>
                  {tile.note}
                </Text>
                {tile.badge && (
                  <View style={[styles.badge, { backgroundColor: tile.id === "corpse" ? t.c.yellow : t.c.cream, borderColor: t.c.vinyl }]}>
                    <Text variant="mono" weight={700} size={11} style={{ color: t.c.vinyl }}>
                      {tile.badge}
                    </Text>
                  </View>
                )}
                {href && (
                  <Text variant="label" weight={700} style={{ color: c.fg }}>
                    Open →
                  </Text>
                )}
              </Pressable>
            );
          })}
          {q.data.openReports !== null && (
            <Text variant="label" tone="ink" style={styles.mod}>
              Moderation · {q.data.openReports} open report{q.data.openReports === 1 ? "" : "s"}
            </Text>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tile: { padding: 18, gap: 8, borderWidth: 1.5 },
  badge: { position: "absolute", right: 14, top: 14, transform: [{ rotate: "-6deg" }], borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  mod: { textAlign: "center" },
  pressed: { opacity: 0.85 },
});
