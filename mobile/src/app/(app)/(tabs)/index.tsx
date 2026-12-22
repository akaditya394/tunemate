/** People: your closest match, everyone else in a row under them, today's picks and the full list (GET /api/v1/people). */
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { deskCopy, type DeskItem, type DeskKind, type Discovery } from "@tunemate/core/api/people";
import { pairOf } from "@tunemate/core/tokens/tiles";
import { TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import { useDiscovery } from "@/api/mutations";
import { usePeople } from "@/api/queries";
import { env } from "@/lib/env";
import { Avatar } from "@/ui/Avatar";
import { Button, Chip } from "@/ui/Button";
import { Shelf } from "@/ui/Cover";
import { common, Lineup, LineupHero, theirArt } from "@/ui/Lineup";
import { Head, Row } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, errorMessage, ErrorState, Loading, Note } from "@/ui/States";
import { Text } from "@/ui/Text";
import { Poster, Weave } from "@/ui/Wall";

const openMember = (id: string) => router.push({ pathname: "/member/[id]", params: { id } });

/** Where each desk item leads: an app screen where there is one, otherwise its website page. */
const openDesk: Record<DeskKind, () => void> = {
  requests: () => router.push("/chats"),
  tapes: () => router.push("/mixtapes"),
  turn: () => void WebBrowser.openBrowserAsync(`${env.apiUrl}/community/corpse`),
  weekly: () => void WebBrowser.openBrowserAsync(`${env.apiUrl}/community/weekly`),
  today: () => void WebBrowser.openBrowserAsync(`${env.apiUrl}/community/today`),
};

/** What's waiting for you, in the same words as the website. */
function Desk({ items }: { items: DeskItem[] }) {
  if (!items.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.desk}>
      {items.map((d) => {
        const c = deskCopy(d);
        return <Chip key={d.kind} count={c.count} label={c.label} a11y={`${c.count} ${c.label}. ${c.note}`} onPress={openDesk[d.kind]} />;
      })}
    </ScrollView>
  );
}

/** Today's picks: say you're interested (sends a request) or skip. */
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
  return (
    <Poster pair={pairOf(d.userId)} style={styles.card}>
      <Weave seed={d.userId} cols={24} rows={3} style={styles.strip} />
      <View style={styles.inside}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${d.displayName}, ${Math.round(d.score)}% in tune. ${common(d) ?? d.details.explanation}`} onPress={() => openMember(d.userId)} style={({ pressed }) => [styles.person, pressed && { opacity: 0.7 }]}>
        <Avatar name={d.displayName} url={d.avatarUrl} seed={d.userId} size={72} />
        <Text variant="title" size={18} numberOfLines={1}>
          {d.displayName}
        </Text>
        <Text variant="small" size={15} tone="soft" numberOfLines={3}>
          {Math.round(d.score)}% in tune. {common(d) ?? d.details.explanation}
        </Text>
      </Pressable>
      {d.status !== "shown" ? (
        <Text variant="small" size={15} weight={600} tone="muted" style={styles.decided}>
          {d.status === "interested" ? "Request sent" : "Skipped"}
        </Text>
      ) : (
        <View style={styles.pair}>
          <Button kind="ghost" label="Skip" disabled={act.isPending} onPress={() => run("skip")} style={styles.small} />
          <Button label="Interested" disabled={act.isPending} onPress={() => run("interested")} style={[styles.small, styles.flex]} />
        </View>
      )}
      {error && <Note>{error}</Note>}
      </View>
    </Poster>
  );
}

export default function People() {
  const q = usePeople();
  const p = q.data;
  const scroller = useRef<ScrollViewInstance>(null);
  // Remembered by person, so a refresh that reorders the list keeps whoever you were looking at.
  const [picked, setPicked] = useState<string | null>(null);
  const matches = p?.state === "active" ? p.matches : [];
  const index = Math.max(0, matches.findIndex((m) => m.userId === picked));
  const m = matches[index];
  const mine = p?.art[0]?.url ?? null;
  const pick = (n: number) => {
    setPicked(matches[n]!.userId);
    scroller.current?.scrollTo({ y: 0, animated: true });
  };
  return (
    <Screen
      tab
      title={m ? undefined : "People"}
      scroller={scroller}
      art={m ? [mine, theirArt(m, mine)] : [mine]}
      pair={m && pairOf(m.userId)}
      seed={m?.userId}
      hero={m && <LineupHero m={m} twin={m.userId === p!.twin?.userId} />}
      refreshing={q.isRefetching} onRefresh={q.refetch}>
      {p && <Desk items={p.desk} />}
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : p!.state === "hidden" ? (
        <Empty title="You're hidden" body="Turn on discoverability in your profile to see people and be seen. It works both ways.">
          <Button label="Open privacy settings" onPress={() => router.push("/profile")} />
        </Empty>
      ) : p!.state === "no_tracks" ? (
        <Empty title="Bring songs" body="Add one playlist, or type a few songs you love, and we'll start comparing your taste with everyone else's.">
          <Button label="Add your songs" onPress={() => router.push("/crate")} />
        </Empty>
      ) : !m ? (
        <Empty title="You're early" body="As friends join and add playlists, their names go up here. Send them the link!" />
      ) : (
        <>
          <Lineup people={matches} index={index} onPick={pick} />
          {p!.discoveries.length > 0 && (
            <Shelf title="New today">
              {p!.discoveries.map((d) => (
                <DiscoveryCard key={d.userId} d={d} />
              ))}
            </Shelf>
          )}
          <View style={styles.gap}>
            <Head title="Everyone" />
            <View>
              {matches.map((x, n) => (
                <Row
                  key={x.userId}
                  onPress={() => pick(n)}
                  lead={<Avatar name={x.displayName} url={x.avatarUrl} seed={x.userId} />}
                  title={x.displayName}
                  subtitle={common(x) ?? x.details.explanation}
                  trail={
                    <Text variant="title" size={19} weight={800}>
                      {Math.round(x.score)}%
                    </Text>
                  }
                />
              ))}
            </View>
            <Text variant="small" tone="muted">
              {TUNEMATE_SCORE_NOTE}
            </Text>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 12 },
  bleed: { marginHorizontal: -20, marginBottom: -4 },
  desk: { gap: 8, paddingHorizontal: 20 },
  card: { width: 256 },
  strip: { height: 44 },
  inside: { flex: 1, justifyContent: "space-between", padding: 16, gap: 14 },
  person: { gap: 8 },
  decided: { paddingVertical: 11 },
  small: { minHeight: 44, paddingHorizontal: 14 },
  pair: { flexDirection: "row", gap: 8 },
});
