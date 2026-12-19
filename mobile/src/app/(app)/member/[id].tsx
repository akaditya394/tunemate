/** A member's profile: how in tune you are, what you share, their DNA, today's song, shelf and crate (GET /api/v1/members/:id). */
import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { scoreLabel, TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import { ApiError } from "@/api/client";
import { useMember } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { Art, Back } from "@/ui/Bits";
import { Button } from "@/ui/Button";
import { ConnectAction } from "@/ui/ConnectAction";
import { DialStrip } from "@/ui/DialStrip";
import { Glass } from "@/ui/Glass";
import { SectionLabel } from "@/ui/Row";
import { Safety } from "@/ui/Safety";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

function Chips({ items, caps }: { items: string[]; caps?: boolean }) {
  const t = useTheme();
  return (
    <View style={styles.chips}>
      {items.map((x) => (
        <View key={x} style={[styles.chip, { backgroundColor: t.c.wash }]}>
          <Text variant="small" weight={500} style={caps && styles.caps}>
            {x}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function MemberScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMember(id);
  const m = q.data;

  if (q.isPending) return <Screen right={<Back />} kicker="Member"><Loading /></Screen>;
  if (q.isError) {
    const gone = q.error instanceof ApiError && q.error.status === 404;
    return (
      <Screen right={<Back />} kicker="Member">
        {gone ? <Empty title="Not around" body="This profile isn't available. They may have hidden it." /> : <ErrorState error={q.error} onRetry={q.refetch} />}
      </Screen>
    );
  }

  const p = m!.profile;
  const d = m!.match?.details;
  return (
    <Screen
      kicker={[p.city, p.age ? String(p.age) : null].filter(Boolean).join(" · ") || "Member"}
      right={
        <View style={styles.headRight}>
          <Safety otherId={p.id} otherName={p.display_name} connectionId={m!.connection.kind === "connected" ? m!.connection.connectionId : undefined} />
          <Back />
        </View>
      }
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      <View style={styles.hero}>
        <Avatar name={p.display_name} url={p.avatar_url} seed={p.id} size={84} />
        <View style={styles.flex}>
          <Text variant="headline" size={32} numberOfLines={3}>
            {p.display_name}
          </Text>
          {m!.dna && (
            <View style={[styles.persona, { backgroundColor: t.c.yellow }]}>
              <Text variant="label" tone="dark">
                {m!.dna.personality.name}
              </Text>
            </View>
          )}
        </View>
      </View>
      {p.bio ? <Text variant="standfirst">{p.bio}</Text> : null}
      <ConnectAction otherId={p.id} state={m!.connection} />

      {d && (
        <Glass tier="float" style={styles.card}>
          <View style={styles.scoreRow}>
            <Text variant="headline" size={51} tone="red">
              {d.score}
              <Text variant="headline" size={22} tone="red">
                %
              </Text>
            </Text>
            <View style={styles.flex}>
              <Text variant="kicker">{scoreLabel(d.score)}</Text>
              <Text variant="small" tone="soft">
                {d.explanation}
              </Text>
            </View>
          </View>
          <Text variant="small" tone="soft">
            {TUNEMATE_SCORE_NOTE}
          </Text>
          {d.highlight ? <Text variant="standfirst">{d.highlight}</Text> : null}
          {!!d.reasons?.length && (
            <View style={styles.list}>
              {d.reasons.map((r) => (
                <Text key={r} variant="small">
                  {r}
                </Text>
              ))}
            </View>
          )}
          {d.sharedTracks.length > 0 && (
            <>
              <Text variant="label">The same songs in both your crates</Text>
              {d.sharedTracks.slice(0, 6).map((s) => (
                <View key={s.name + s.artist} style={styles.song}>
                  <Art url={s.art} size={40} />
                  <Text variant="small" style={styles.flex} numberOfLines={2}>
                    <Text variant="small" weight={600}>
                      {s.name}
                    </Text>{" "}
                    by {s.artist}
                  </Text>
                </View>
              ))}
            </>
          )}
        </Glass>
      )}

      {m!.dna && (
        <>
          <SectionLabel>Favourite artists</SectionLabel>
          <Chips items={m!.dna.topArtists.map((a) => a.name)} />
          <SectionLabel>Genres</SectionLabel>
          {m!.dna.topFamilies.length ? <Chips caps items={m!.dna.topFamilies.map((f) => `${f.name} · ${Math.round(f.share * 100)}%`)} /> : <Text variant="small" tone="muted">No genre tags yet.</Text>}
          <Glass style={[styles.card, styles.dials]}>
            <DialStrip label="Diversity" value={m!.dna.scores.diversity} />
            <DialStrip label="Exploration" value={m!.dna.scores.exploration} />
            <DialStrip label="Nostalgia" value={m!.dna.scores.nostalgia} />
          </Glass>
          {m!.dna.favouriteTracks.length > 0 && (
            <>
              <SectionLabel>{m!.dna.favouritesAreRepeats ? "On repeat" : "From their crate"}</SectionLabel>
              <Glass style={styles.card}>
                {m!.dna.favouriteTracks.map((s) => (
                  <View key={s.key} style={styles.song}>
                    <Art url={s.art} size={40} />
                    <Text variant="small" style={styles.flex} numberOfLines={2}>
                      <Text variant="small" weight={600}>
                        {s.name}
                      </Text>{" "}
                      by {s.artist}
                    </Text>
                  </View>
                ))}
                {m!.dna.favouritesAreRepeats && (
                  <Text variant="small" tone="muted">
                    Songs they put in more than one playlist.
                  </Text>
                )}
              </Glass>
            </>
          )}
        </>
      )}

      {m!.todaySong && (
        <Pressable disabled={!m!.todaySong.url} onPress={() => m!.todaySong?.url && Linking.openURL(m!.todaySong.url)} accessibilityRole={m!.todaySong.url ? "link" : undefined}>
          <View style={[styles.card, styles.sotd, { backgroundColor: t.c.yellow, borderRadius: t.radii.card }]}>
            <Text variant="label" weight={700} style={{ color: t.c.vinyl }}>
              Their song of the day
            </Text>
            <View style={styles.song}>
              <Art url={m!.todaySong.art_url} size={52} />
              <View style={styles.flex}>
                <Text weight={600} style={{ color: t.c.vinyl }} numberOfLines={2}>
                  {m!.todaySong.title}
                </Text>
                <Text variant="small" style={{ color: t.c.vinyl }}>
                  {m!.todaySong.artist}
                </Text>
              </View>
            </View>
            {m!.todaySong.note ? (
              <Text variant="standfirst" size={16} style={{ color: t.c.vinyl }}>
                {m!.todaySong.note}
              </Text>
            ) : null}
          </View>
        </Pressable>
      )}

      <SectionLabel>Mixtape shelf</SectionLabel>
      {m!.canSendTape && <Button kind="ghost" label="Make them a tape" onPress={() => router.push({ pathname: "/mixtapes/new", params: { to: p.id } })} />}
      {m!.tapes.length ? (
        m!.tapes.map((tape) => (
          <Pressable key={tape.id} accessibilityRole="button" accessibilityLabel={`${tape.title}, from ${tape.creatorName}, ${tape.trackCount} tracks`} onPress={() => router.push({ pathname: "/mixtapes/[id]", params: { id: tape.id } })}>
          <Glass tier="raised" style={styles.rowCard}>
            <Art url={tape.covers[0]?.art_url ?? null} />
            <View style={styles.flex}>
              <Text weight={600} numberOfLines={1}>
                {tape.title}
              </Text>
              <Text variant="small" tone="muted">
                from {tape.creatorName} · {tape.trackCount} tracks
              </Text>
            </View>
          </Glass>
          </Pressable>
        ))
      ) : (
        <Text variant="hand" tone="muted">
          No tapes on the shelf yet.
        </Text>
      )}

      <SectionLabel>Their crate</SectionLabel>
      {m!.playlists.length ? (
        m!.playlists.map((pl) => (
          <Glass key={pl.id} tier="raised" style={styles.rowCard}>
            <Art url={pl.cover_url} />
            <View style={styles.flex}>
              <Text weight={600} numberOfLines={1}>
                {pl.title}
              </Text>
              <Text variant="small" tone="muted">
                {pl.track_count} tracks
              </Text>
            </View>
          </Glass>
        ))
      ) : (
        <Text variant="hand" tone="muted">
          Keeping their records private.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  headRight: { flexDirection: "row", alignItems: "center", gap: 16 },
  hero: { flexDirection: "row", alignItems: "center", gap: 16 },
  card: { padding: 18, gap: 12 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  dials: { gap: 18 },
  list: { gap: 4 },
  song: { flexDirection: "row", alignItems: "center", gap: 12 },
  caps: { textTransform: "capitalize" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
  persona: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, marginTop: 4 },
  sotd: { gap: 10 },
  rowCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14 },
});
