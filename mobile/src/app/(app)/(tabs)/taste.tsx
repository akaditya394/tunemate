/** Taste: your musical DNA, from the same profile the matching uses (GET /api/v1/taste). */
import { StyleSheet, View } from "react-native";
import { writeBrief } from "@tunemate/core/taste/brief";
import { useTaste } from "@/api/queries";
import { Glass } from "@/ui/Glass";
import { ProfileButton } from "@/ui/ProfileButton";
import { SectionLabel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

function Bars({ items }: { items: { name: string; share: number }[] }) {
  const t = useTheme();
  return (
    <Glass style={styles.card}>
      {items.map((it) => (
        <View key={it.name} style={styles.bar} accessible accessibilityLabel={`${it.name}, ${Math.round(it.share * 100)} percent`}>
          <View style={styles.barHead}>
            <Text variant="small" weight={500} style={styles.flex} numberOfLines={1}>
              {it.name}
            </Text>
            <Text variant="mono" tone="muted">
              {Math.round(it.share * 100)}%
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: t.night ? "rgba(255,255,255,0.08)" : t.c.paperDark }]}>
            <View style={[styles.fill, { width: `${Math.max(2, it.share * 100)}%`, backgroundColor: t.c.red }]} />
          </View>
        </View>
      ))}
    </Glass>
  );
}

export default function Taste() {
  const t = useTheme();
  const q = useTaste();
  const p = q.data?.profile;
  const brief = writeBrief(p);
  return (
    <Screen tabs kicker="Liner notes" title={["Musical", "DNA"]} standfirst="What your playlists say about you, worked out from every track in your crate." right={<ProfileButton />} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : !p ? (
        <Empty title="No liner notes yet" body="Add a playlist to your crate and your musical DNA appears here." />
      ) : (
        <>
          <Glass tier="float" style={styles.card}>
            <Text variant="kicker">Listening personality</Text>
            <Text variant="headline" size={40} style={styles.mt8}>
              {p.personality.emoji} {p.personality.name}
            </Text>
            <Text variant="standfirst" style={styles.mt8}>
              {p.personality.reason}
            </Text>
            {brief && (
              <View style={[styles.brief, { borderTopColor: t.c.line }]}>
                <Text variant="kicker">Liner notes</Text>
                <Text style={styles.mt8}>{brief}</Text>
              </View>
            )}
            <Text variant="label" style={styles.mt12}>
              {p.trackCount} tracks · {p.artistCount} artists · {p.playlistCount} {p.playlistCount === 1 ? "playlist" : "playlists"}
            </Text>
          </Glass>
          {p.topArtists.length > 0 && (
            <>
              <SectionLabel>Most played artists</SectionLabel>
              <Glass style={styles.card}>
                {p.topArtists.slice(0, 10).map((a, i) => (
                  <View key={a.key} style={styles.artist}>
                    <Text variant="mono" tone="red" weight={600}>
                      {String(i + 1).padStart(2, "0")}
                    </Text>
                    <Text weight={500} style={styles.flex} numberOfLines={1}>
                      {a.name}
                    </Text>
                  </View>
                ))}
              </Glass>
            </>
          )}
          {p.topFamilies.length > 0 && (
            <>
              <SectionLabel>Genre families</SectionLabel>
              <Bars items={p.topFamilies.slice(0, 6)} />
            </>
          )}
          {p.decadeSpread.length > 0 && (
            <>
              <SectionLabel>Decades</SectionLabel>
              <Bars items={p.decadeSpread.map((d) => ({ name: d.decade, share: d.share }))} />
            </>
          )}
          {p.languageSpread.length > 0 && (
            <>
              <SectionLabel>Languages</SectionLabel>
              <Bars items={p.languageSpread.slice(0, 6).map((l) => ({ name: l.language, share: l.share }))} />
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { padding: 18, gap: 12 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  brief: { marginTop: 14, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth },
  bar: { gap: 6 },
  barHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  artist: { flexDirection: "row", alignItems: "center", gap: 12 },
});
