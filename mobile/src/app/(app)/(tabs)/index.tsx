/** People: your taste twin and everyone ranked by how in tune they are (GET /api/v1/people). */
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { Discovery, PersonCard } from "@tunemate/core/api/people";
import { useDiscovery } from "@/api/mutations";
import { Button } from "@/ui/Button";
import { errorMessage } from "@/ui/States";
import { usePeople } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { Glass } from "@/ui/Glass";
import { ProfileButton } from "@/ui/ProfileButton";
import { Row, SectionLabel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

function where(p: PersonCard) {
  return [p.city, p.age ? String(p.age) : null].filter(Boolean).join(" · ");
}

function common(p: PersonCard) {
  const d = p.details;
  const bits = [d.sharedArtistCount ? `${d.sharedArtistCount} shared ${d.sharedArtistCount === 1 ? "artist" : "artists"}` : null, d.sharedTrackCount ? `${d.sharedTrackCount} shared ${d.sharedTrackCount === 1 ? "song" : "songs"}` : null];
  return bits.filter(Boolean).join(" · ") || d.explanation;
}

const openMember = (id: string) => router.push({ pathname: "/member/[id]", params: { id } });

/** Today's discoveries: say you're interested (sends a request) or skip. */
function DiscoveryCard({ d }: { d: Discovery }) {
  const act = useDiscovery();
  const [error, setError] = useState<string | null>(null);
  const run = async (action: "interested" | "skip") => {
    setError(null);
    try {
      await act.mutateAsync({ otherId: d.userId, action });
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const decided = d.status !== "shown";
  return (
    <Row lead={<Avatar name={d.displayName} url={d.avatarUrl} seed={d.userId} />} title={d.displayName} subtitle={`${d.score}% in tune · ${common(d)}`} onPress={() => openMember(d.userId)}>
      {decided ? (
        <Text variant="label" tone={d.status === "interested" ? "red" : "muted"}>
          {d.status === "interested" ? "Request sent" : "Skipped"}
        </Text>
      ) : (
        <View style={styles.pair}>
          <Button kind="ghost" label="Skip" disabled={act.isPending} onPress={() => run("skip")} style={styles.flex} />
          <Button label="Interested" loading={act.isPending} onPress={() => run("interested")} style={styles.flex} />
        </View>
      )}
      {error && (
        <Text variant="small" tone="red">
          {error}
        </Text>
      )}
    </Row>
  );
}

export default function People() {
  const t = useTheme();
  const q = usePeople();
  const p = q.data;
  return (
    <Screen
      tabs
      kicker="Your edition"
      title={["Your", "people"]}
      standfirst={`${p?.firstName ? `${p.firstName}, here's` : "Here's"} who's in tune with you. Shared deep cuts count for more than shared chart-toppers.`}
      right={<ProfileButton />}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : p!.state === "hidden" ? (
        <Empty title="You're off the radio" body="Turn on discoverability in your profile to see and appear in matches. It works both ways." scribble="stealth mode" />
      ) : p!.state === "no_tracks" ? (
        <Empty title="Your crate is empty" body="Add one playlist and we'll start comparing your taste with everyone else's." />
      ) : p!.state === "no_matches" ? (
        <Empty title="First one here" body="You're early to the party. As friends join and add playlists, they'll line up here. Send them the link!" scribble="soundcheck…" />
      ) : (
        <>
          {p!.personality && (
            <Text variant="label" tone="ink">
              Filed under: {p!.personality}
            </Text>
          )}
          {p!.twin && (
            <Pressable accessibilityRole="button" accessibilityLabel={`Your taste twin, ${p!.twin.displayName}`} onPress={() => openMember(p!.twin!.userId)}>
            <Glass tier="float" style={[styles.twin, { backgroundColor: t.c.red, borderColor: t.c.red }]}>
              <Text variant="label" tone="cream">
                Your taste twin · {p!.twin.score}% in tune
              </Text>
              <View style={styles.twinRow}>
                <Avatar name={p!.twin.displayName} url={p!.twin.avatarUrl} seed={p!.twin.userId} size={56} />
                <Text variant="headline" size={34} tone="cream" style={styles.flex} numberOfLines={2}>
                  {p!.twin.displayName}
                </Text>
              </View>
              {p!.twin.details.highlight ? (
                <Text variant="standfirst" tone="cream">
                  {p!.twin.details.highlight}
                </Text>
              ) : null}
            </Glass>
            </Pressable>
          )}
          {p!.discoveries.length > 0 && (
            <>
              <SectionLabel>{`Today's discoveries · ${p!.discoveries.length}`}</SectionLabel>
              {p!.discoveries.map((d) => (
                <DiscoveryCard key={d.userId} d={d} />
              ))}
            </>
          )}
          <SectionLabel>{`Everyone in tune · ${p!.matches.length}`}</SectionLabel>
          {p!.matches.map((m) => (
            <Row
              key={m.userId}
              onPress={() => openMember(m.userId)}
              lead={<Avatar name={m.displayName} url={m.avatarUrl} seed={m.userId} />}
              title={m.displayName}
              subtitle={[where(m), common(m)].filter(Boolean).join(" — ")}
              trail={
                <View style={styles.score}>
                  <Text variant="headline" size={26}>
                    {m.score}
                  </Text>
                  <Text variant="label" size={9}>
                    % · #{m.rank}
                  </Text>
                </View>
              }
            />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  twin: { padding: 18, gap: 12 },
  pair: { flexDirection: "row", gap: 10 },
  twinRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  score: { alignItems: "flex-end" },
});
