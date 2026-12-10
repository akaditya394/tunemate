/** Crate: your playlists (GET /api/v1/playlists). */
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import type { Platform } from "@tunemate/core/api/v1";
import { useCrate } from "@/api/queries";
import { ProfileButton } from "@/ui/ProfileButton";
import { Row } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

const PLATFORM: Record<Platform, string> = { spotify: "Spotify", youtube: "YouTube Music", apple: "Apple Music", demo: "Demo" };

export default function Crate() {
  const t = useTheme();
  const q = useCrate();
  const lists = q.data?.playlists ?? [];
  const total = lists.reduce((n, p) => n + p.track_count, 0);
  return (
    <Screen tabs kicker="Your playlists" title={["The", "crate"]} standfirst="Everything in here shapes your liner notes and who you match with." right={<ProfileButton />} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : lists.length === 0 ? (
        <Empty title="Your crate is empty" body="Add one playlist and we'll start comparing your taste with everyone else's." />
      ) : (
        <>
          <Text variant="label">
            {lists.length} {lists.length === 1 ? "record" : "records"} · {total} tracks
          </Text>
          {lists.map((p) => (
            <Row
              key={p.id}
              lead={
                p.cover_url ? (
                  <Image source={{ uri: p.cover_url }} style={[styles.cover, { borderRadius: t.radii.art }]} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
                ) : (
                  <View style={[styles.cover, { borderRadius: t.radii.art, backgroundColor: t.c.vinyl }]} />
                )
              }
              title={p.title}
              subtitle={[PLATFORM[p.platform], `${p.track_count} tracks`, p.owner_name ? `by ${p.owner_name}` : null, p.hidden ? "hidden from your profile" : null].filter(Boolean).join(" · ")}
            />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: { width: 52, height: 52 },
});
