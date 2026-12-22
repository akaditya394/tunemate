/** Discover: songs shared today, songs going round, and each corner of the community (GET /api/v1/community). */
import { router, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { hubTiles, type HubTileId } from "@tunemate/core/api/community";
import { rgba } from "@tunemate/core/tokens";
import { TILE_BLACK } from "@tunemate/core/tokens/tiles";
import { useHub } from "@/api/queries";
import { env } from "@/lib/env";
import { Button } from "@/ui/Button";
import { Shelf, SongCover, type Song } from "@/ui/Cover";
import { Screen } from "@/ui/Screen";
import { ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { SECTION } from "@/ui/theme";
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

export default function Discover() {
  const q = useHub();
  // The words get three quarters of a tile, less their padding.
  const wordRoom = (useWindowDimensions().width - 40) * 0.75 - 36;
  const hub = q.data;
  const today = (hub?.songOfDay.songs ?? []).map((s) => ({ title: s.title, artist: s.artist, art: s.art_url }));
  const round = hub?.goingRound ?? [];
  const covers = [...today, ...round].map((s) => s.art).filter(Boolean);
  const web: Record<HubTileId, string> = {
    ...ON_WEB,
    ...(hub?.challenge ? { challenge: `/community/challenges/${hub.challenge.id}` } : {}),
    ...(hub?.latestTake ? { takes: `/community/takes/${hub.latestTake.id}` } : {}),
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
          <View style={styles.tiles}>
            {hubTiles(q.data)
              .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
              .map((tile) => {
                const href = OPENS[tile.id];
                return (
                  <Pressable
                    key={tile.id}
                    onPress={() => (href ? router.push(href) : openOnWeb(web[tile.id]))}
                    accessibilityRole={href ? "button" : "link"}
                    accessibilityHint={href ? undefined : "Opens on the TuneMate website"}
                    accessibilityLabel={[tile.kicker, tile.title, tile.note, tile.badge].filter(Boolean).map((x) => x!.replace(/[.!?]$/, "")).join(". ")}
                    style={({ pressed }) => pressed && styles.press}
                  >
                    <Poster pair={PAIR[tile.id]} style={styles.tile}>
                    <View style={styles.words}>
                      <View style={styles.kicker}>
                        <Text size={15} weight={600}>
                          {tile.kicker}
                        </Text>
                        {tile.badge && (
                          <View style={styles.badge}>
                            <Text variant="small" size={13} weight={700} tone="onAccent">
                              {tile.badge}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text variant="display" size={38} room={wordRoom} numberOfLines={3}>
                        {tile.title}
                      </Text>
                      <Text variant="small" size={15} tone="soft">
                        {tile.note}
                      </Text>
                    </View>
                    <Weave seed={tile.id} cols={9} rows={8} style={styles.pattern} />
                    </Poster>
                  </Pressable>
                );
              })}
          </View>
          {q.data.openReports !== null && <Button kind="ghost" label={`Moderation: ${q.data.openReports} open report${q.data.openReports === 1 ? "" : "s"}`} onPress={() => openOnWeb("/community/admin")} />}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  song: { width: 158 },
  tiles: { gap: 6 },
  press: { transform: [{ scale: 0.98 }] },
  tile: { flexDirection: "row", minHeight: 176 },
  pattern: { width: "25%" },
  words: { flex: 1, gap: 4, padding: 18, justifyContent: "flex-end" },
  kicker: { marginBottom: "auto", paddingBottom: 14, flexDirection: "row", alignItems: "center", gap: 8 },
  badge: { backgroundColor: rgba(TILE_BLACK), paddingHorizontal: 9, paddingVertical: 1 },
});
