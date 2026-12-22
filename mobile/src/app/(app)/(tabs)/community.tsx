/** Discover: songs shared today, songs going round, and each corner of the community (GET /api/v1/community). */
import { router, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { hubTiles, type HubTile, type HubTileId } from "@tunemate/core/api/community";
import { rgba } from "@tunemate/core/tokens";
import { TILE_BLACK } from "@tunemate/core/tokens/tiles";
import { useHub } from "@/api/queries";
import { env } from "@/lib/env";
import { Button, Icon } from "@/ui/Button";
import { Shelf, SongCover, type Song } from "@/ui/Cover";
import { Head, Row } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { SECTION, useTheme } from "@/ui/theme";
import { Poster, Weave } from "@/ui/Wall";

/** Corners built into the app. The rest open their page on the website, in the in-app browser. */
const OPENS: Partial<Record<HubTileId, Href>> = { mixtapes: "/mixtapes" };
const ON_WEB: Record<HubTileId, string> = {
  weekly: "/community/weekly",
  mixtapes: "/community/mixtapes",
  today: "/community/today",
  challenge: "/community/challenges",
  takes: "/community/takes",
  bins: "/community/bins",
  corpse: "/community/corpse",
};
/** Each corner's own colours, as on the website. */
const PAIR: Record<HubTileId, number> = { mixtapes: 0, today: 5, takes: 0, challenge: 4, bins: 3, corpse: 2, weekly: 1 };
/** Things people are doing together first, the reading matter last (as on the website). */
const ORDER: HubTileId[] = ["today", "mixtapes", "corpse", "takes", "challenge", "bins", "weekly"];
const hintFor = (tile: HubTile) => (OPENS[tile.id] ? undefined : "Opens on the TuneMate website");
const openOnWeb = (path: string) => WebBrowser.openBrowserAsync(`${env.apiUrl}${path}`);

function Songs({ title, caption, songs }: { title: string; caption: string; songs: Song[] }) {
  return (
    <Shelf title={title} caption={caption}>
      {songs.map((s) => (
        <SongCover key={s.title + s.artist} song={s} named style={styles.song} />
      ))}
    </Shelf>
  );
}

/** The one thing to do first, on its own poster. */
function Feature({ tile, onPress }: { tile: HubTile; onPress: () => void }) {
  const room = useWindowDimensions().width - 76;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={hintFor(tile)}
      accessibilityLabel={[tile.kicker, tile.title, tile.note, tile.badge].filter(Boolean).map((x) => x!.replace(/[.!?]$/, "")).join(". ")}
      style={({ pressed }) => pressed && styles.press}
    >
      <Poster pair={PAIR[tile.id]}>
        <Weave seed={tile.id} cols={30} rows={4} style={styles.strip} />
        <View style={styles.words}>
          <View style={styles.kicker}>
            <Text size={16} weight={600} style={styles.flex}>
              {tile.kicker}
            </Text>
            {tile.badge ? (
              <View style={styles.badge}>
                <Text variant="small" size={13} weight={700} tone="onAccent">
                  {tile.badge}
                </Text>
              </View>
            ) : null}
          </View>
          <Text variant="display" size={42} room={room}>
            {tile.title}
          </Text>
          <Text tone="soft">{tile.note}</Text>
        </View>
      </Poster>
    </Pressable>
  );
}

export default function Discover() {
  const t = useTheme(SECTION.discover);
  const q = useHub();
  const hub = q.data;
  const today = (hub?.songOfDay.songs ?? []).map((s) => ({ title: s.title, artist: s.artist, art: s.art_url }));
  const round = hub?.goingRound ?? [];
  const covers = [...today, ...round].map((s) => s.art).filter(Boolean);
  const web: Record<HubTileId, string> = {
    ...ON_WEB,
    ...(hub?.challenge ? { challenge: `/community/challenges/${hub.challenge.id}` } : {}),
    ...(hub?.latestTake ? { takes: `/community/takes/${hub.latestTake.id}` } : {}),
  };
  // First, whatever is waiting on you: your turn, then a new mixtape, then today's song.
  const lead: HubTileId = hub?.corpseTurns ? "corpse" : hub?.mixtapes.unseen ? "mixtapes" : "today";
  const all = hub ? hubTiles(hub).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)) : [];
  const first = all.find((x) => x.id === lead)!;
  const tiles = all.filter((x) => x !== first);
  const open = (tile: HubTile) => {
    const href = OPENS[tile.id];
    if (href) router.push(href);
    else void openOnWeb(web[tile.id]);
  };
  return (
    <Screen tab section={SECTION.discover} title="Discover" standfirst="Matching finds your people. This is where you actually swap songs with them." art={covers} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <>
          {today.length > 0 && <Songs title="Shared today" caption="Song of the day" songs={today} />}
          {round.length >= 6 && <Songs title="Songs going round" caption="In more than one person's playlists" songs={round} />}
          <Feature tile={first} onPress={() => open(first)} />
          <View style={styles.more}>
            <Head title="Join in" />
            <View>
              {tiles.map((tile) => (
                <Row
                  key={tile.id}
                  onPress={() => open(tile)}
                  hint={hintFor(tile)}
                  lead={<Weave seed={tile.id} cols={8} rows={4} pair={PAIR[tile.id]} style={styles.square} />}
                  title={tile.kicker}
                  // A take or a prompt speaks for itself; the rest say what's going on there.
                  subtitle={tile.quote || (tile.id === "challenge" && q.data.challenge) ? tile.title : tile.note}
                  trail={<Icon name="next" size={20} color={t.c.muted} />}
                />
              ))}
            </View>
          </View>
          {q.data.openReports !== null && <Button kind="ghost" label={`Moderation: ${q.data.openReports} open report${q.data.openReports === 1 ? "" : "s"}`} onPress={() => openOnWeb("/community/admin")} />}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  song: { width: 158 },
  flex: { flex: 1 },
  press: { transform: [{ scale: 0.98 }] },
  strip: { height: 64 },
  words: { gap: 6, padding: 18 },
  kicker: { flexDirection: "row", alignItems: "center", gap: 10 },
  more: { gap: 8 },
  square: { width: 56, height: 56 },
  badge: { backgroundColor: rgba(TILE_BLACK), paddingHorizontal: 9, paddingVertical: 1 },
});
