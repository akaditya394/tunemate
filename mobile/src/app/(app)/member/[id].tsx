/** A member's profile: how in tune you are, what you share, how they listen, their mixtapes and playlists (GET /api/v1/members/:id). */
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { glowFor } from "@tunemate/core/tokens/stage";
import { scoreLabel, TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import { ApiError } from "@/api/client";
import { useMember, usePeople } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { Button } from "@/ui/Button";
import { ConnectAction } from "@/ui/ConnectAction";
import { Cover, Shelf, SongRow, SongShelf } from "@/ui/Cover";
import { DialStrip, ShareBar } from "@/ui/DialStrip";
import { firstName, sentence, songsOf } from "@/ui/Lineup";
import { Head } from "@/ui/Row";
import { Safety } from "@/ui/Safety";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { TapeCard } from "@/ui/TapeCard";
import { Text } from "@/ui/Text";

export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMember(id);
  const mine = usePeople().data?.art[0]?.url ?? null;

  if (q.isPending)
    return (
      <Screen glow={glowFor(id)}>
        <Loading />
      </Screen>
    );
  if (q.isError) {
    const gone = q.error instanceof ApiError && q.error.status === 404;
    return <Screen>{gone ? <Empty title="Not around" body="This profile isn't available. They may have hidden it." /> : <ErrorState error={q.error} onRetry={q.refetch} />}</Screen>;
  }

  const m = q.data;
  const p = m.profile;
  const d = m.match?.details;
  const dna = m.dna;
  const theirs = [...(dna?.shelfArt.map((a) => a.url) ?? []), ...m.playlists.map((x) => x.cover_url)].filter((u): u is string => !!u && u !== mine);
  const name = firstName(p.display_name);
  return (
    <Screen
      glow={glowFor(p.id)}
      light={d ? [mine, theirs[0]] : [theirs[0], theirs[1]]}
      reach={560}
      right={<Safety otherId={p.id} otherName={p.display_name} connectionId={m.connection.kind === "connected" ? m.connection.connectionId : undefined} />}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      <View style={styles.hero}>
        <Avatar name={p.display_name} url={p.avatar_url} seed={p.id} size={104} />
        <Text variant="display" size={40} numberOfLines={3} accessibilityRole="header">
          {p.display_name}
        </Text>
        <Text size={17} tone="soft">
          {[dna?.personality.name, p.city, p.age].filter(Boolean).join(", ") || "On TuneMate"}
        </Text>
        {p.bio ? <Text size={17}>{p.bio}</Text> : null}
        <View style={styles.actions}>
          <View style={styles.flex}>
            <ConnectAction otherId={p.id} state={m.connection} />
          </View>
          {m.canSendTape && <Button kind="ghost" label="Make a mixtape" onPress={() => router.push({ pathname: "/mixtapes/new", params: { to: p.id } })} style={styles.flex} />}
        </View>
      </View>

      {d && (
        <View style={styles.gap}>
          <View style={styles.score}>
            <Text variant="display" size={64} accessibilityLabel={`${d.score}% in tune`}>
              {d.score}%
            </Text>
            <Text variant="title" size={18} style={styles.scoreWord}>
              {scoreLabel(d.score)}
            </Text>
          </View>
          <Text size={17}>
            {d.highlight ? `${sentence(d.highlight)} ` : ""}
            {sentence(d.explanation)}
          </Text>
          {d.reasons?.map((r) => (
            <Text key={r} tone="soft">
              {r}
            </Text>
          ))}
          <Text variant="small" tone="muted">
            {TUNEMATE_SCORE_NOTE}
          </Text>
        </View>
      )}

      {d && d.sharedTracks.length > 0 && <SongShelf title="You both have" songs={songsOf({ details: d })} />}

      {m.todaySong && (
        <View style={styles.gap}>
          <Head title="Their song of the day" />
          <SongRow song={{ title: m.todaySong.title, artist: m.todaySong.artist, art: m.todaySong.art_url, url: m.todaySong.url }} />
          {m.todaySong.note ? <Text size={17}>“{m.todaySong.note}”</Text> : null}
        </View>
      )}

      {dna && (
        <>
          {dna.favouriteTracks.length > 0 && (
            <SongShelf
              title={dna.favouritesAreRepeats ? "On repeat" : `From ${name}'s playlists`}
              caption={dna.favouritesAreRepeats ? "Songs they put in more than one playlist" : undefined}
              songs={dna.favouriteTracks.map((s) => ({ title: s.name, artist: s.artist, art: s.art }))}
            />
          )}
          {dna.topArtists.length > 0 && (
            <View style={styles.gap}>
              <Head title="Favourite artists" />
              <Text variant="title" size={20} weight={700}>
                {dna.topArtists.map((a) => a.name).join(", ")}
              </Text>
            </View>
          )}
          <View style={styles.bars}>
            <Head title="How they listen" />
            {dna.topFamilies.length ? dna.topFamilies.map((f) => <ShareBar key={f.name} name={f.name} share={f.share} caps />) : <Text tone="muted">No genres worked out yet.</Text>}
            <DialStrip label="Diversity" value={dna.scores.diversity} />
            <DialStrip label="Exploration" value={dna.scores.exploration} />
            <DialStrip label="Nostalgia" value={dna.scores.nostalgia} />
          </View>
        </>
      )}

      <View style={styles.gap}>
        <Head title="Mixtapes they kept" />
        {m.tapes.length ? (
          m.tapes.map((x) => <TapeCard key={x.id} id={x.id} title={x.title} theme={x.theme} from={x.creatorName} covers={x.covers} count={x.trackCount} />)
        ) : (
          <Text tone="muted">Nothing kept yet.</Text>
        )}
      </View>

      {m.playlists.length ? (
        <Shelf title="Their playlists">
          {m.playlists.map((x) => (
            <View key={x.id} style={styles.list}>
              <Cover url={x.cover_url} seed={x.id} label={x.title} big />
              <View>
                <Text variant="title" size={15} numberOfLines={2}>
                  {x.title}
                </Text>
                <Text variant="small" tone="muted">
                  {x.track_count} songs
                </Text>
              </View>
            </View>
          ))}
        </Shelf>
      ) : (
        <View style={styles.gap}>
          <Head title="Their playlists" />
          <Text tone="muted">Keeping their playlists private.</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 12 },
  bars: { gap: 20 },
  hero: { gap: 12 },
  actions: { flexDirection: "row", gap: 10, marginTop: 6 },
  score: { flexDirection: "row", alignItems: "flex-end", gap: 14 },
  scoreWord: { flex: 1, paddingBottom: 10 },
  list: { width: 160, gap: 9 },
});
