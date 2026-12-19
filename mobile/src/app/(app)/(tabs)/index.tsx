/** People: tune through your matches, then today's discoveries and the full list (GET /api/v1/people). */
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { deskCopy, type DeskItem, type DeskKind, type Discovery } from "@tunemate/core/api/people";
import { useDiscovery } from "@/api/mutations";
import { Button } from "@/ui/Button";
import { errorMessage, Empty, ErrorState, Loading } from "@/ui/States";
import { usePeople } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { env } from "@/lib/env";
import { ProfileButton } from "@/ui/ProfileButton";
import { Row, SectionLabel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import { Text } from "@/ui/Text";
import { common, Tuner } from "@/ui/Tuner";
import { useTheme } from "@/ui/theme";

const openMember = (id: string) => router.push({ pathname: "/member/[id]", params: { id } });

/** Where each desk item leads: an app screen where there is one, otherwise its website page. */
const openDesk: Record<DeskKind, () => void> = {
  requests: () => router.push("/chats"),
  tapes: () => router.push("/mixtapes"),
  turn: () => void WebBrowser.openBrowserAsync(`${env.apiUrl}/community/corpse`),
  weekly: () => void WebBrowser.openBrowserAsync(`${env.apiUrl}/community/weekly`),
  today: () => void WebBrowser.openBrowserAsync(`${env.apiUrl}/community/today`),
};

/** What's waiting for you, as one slim row, in the same words as the website. */
function Desk({ items }: { items: DeskItem[] }) {
  const t = useTheme();
  if (!items.length) return null;
  const dot = { red: t.c.red, blue: t.c.blue, yellow: t.c.yellow, glass: t.c.inkFaint } as const;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deskWrap} contentContainerStyle={styles.desk}>
      {items.map((d) => {
        const c = deskCopy(d);
        return (
          <Pressable
            key={d.kind}
            accessibilityRole="button"
            accessibilityLabel={`${c.count} ${c.label}. ${c.note}`}
            onPress={openDesk[d.kind]}
            style={({ pressed }) => [styles.deskItem, { backgroundColor: t.c.paperLight }, pressed && { transform: [{ scale: 0.96 }] }]}
          >
            <View style={[styles.dot, { backgroundColor: dot[c.tone] }]} />
            <Text weight={600} size={15}>
              {c.count} {c.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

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
    <Row lead={<Avatar name={d.displayName} url={d.avatarUrl} seed={d.userId} />} title={d.displayName} subtitle={`${Math.round(d.score)}% in tune. ${common(d) ?? d.details.explanation}`} onPress={() => openMember(d.userId)}>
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
  const q = usePeople();
  const p = q.data;
  return (
    <Screen
      tabs
      title={["Tune in to", "someone"]}
      right={<ProfileButton />}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {p && <Desk items={p.desk} />}
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : p!.state === "hidden" ? (
        <Empty title="You're off the radio" body="Turn on discoverability in your profile to see and appear in matches. It works both ways." scribble="stealth mode">
          <Button label="Open privacy settings" onPress={() => router.push("/profile")} />
        </Empty>
      ) : p!.state === "no_tracks" ? (
        <Empty title="Your crate is empty" body="Add one playlist and we'll start comparing your taste with everyone else's." />
      ) : p!.state === "no_matches" ? (
        <Empty title="First one here" body="You're early to the party. As friends join and add playlists, they'll line up here. Send them the link!" scribble="soundcheck…" />
      ) : (
        <>
          <Text variant="small" tone="soft">
            {TUNEMATE_SCORE_NOTE}
          </Text>
          <Tuner key={p!.matches.map((m) => `${m.userId}:${m.score}`).join()} people={p!.matches} twinId={p!.twin?.userId ?? null} />
          {p!.discoveries.length > 0 && (
            <>
              <SectionLabel>{`Today's discoveries · ${p!.discoveries.length}`}</SectionLabel>
              {p!.discoveries.map((d) => (
                <DiscoveryCard key={d.userId} d={d} />
              ))}
            </>
          )}
          <SectionLabel>{`Everyone, closest first`}</SectionLabel>
          {p!.matches.map((m) => (
            <Row
              key={m.userId}
              onPress={() => openMember(m.userId)}
              lead={<Avatar name={m.displayName} url={m.avatarUrl} seed={m.userId} />}
              title={m.displayName}
              subtitle={common(m) ?? m.details.explanation}
              trail={
                <Text variant="headline" size={22}>
                  {Math.round(m.score)}%
                </Text>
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
  deskWrap: { marginHorizontal: -20 },
  desk: { gap: 8, paddingHorizontal: 20 },
  deskItem: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 16, borderRadius: 22 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  pair: { flexDirection: "row", gap: 10 },
});
