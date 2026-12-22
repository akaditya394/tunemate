/** Discover: songs shared today, songs going round, and each corner of the community (GET /api/v1/community). */
import { router, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Pressable, StyleSheet, View } from "react-native";
import { hubTiles, type HubTileId } from "@tunemate/core/api/community";
import { useHub } from "@/api/queries";
import { env } from "@/lib/env";
import { Button, Icon } from "@/ui/Button";
import { Shelf, SongCover, type Song } from "@/ui/Cover";
import { Screen } from "@/ui/Screen";
import { ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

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
  const t = useTheme();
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
  return (
    <Screen tab room="discover" title="Discover" standfirst="Matching finds your people. This is where you actually swap songs with them." light={covers.slice(0, 2)} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <>
          {today.length > 0 && <Songs title="Shared today" caption="Song of the day" songs={today} />}
          {round.length >= 6 && <Songs title="Songs going round" caption="In more than one person's playlists" songs={round} />}
          <View>
            {hubTiles(q.data)
              .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
              .map((tile, i) => {
                const href = OPENS[tile.id];
                return (
                  <Pressable
                    key={tile.id}
                    onPress={() => (href ? router.push(href) : openOnWeb(web[tile.id]))}
                    accessibilityRole={href ? "button" : "link"}
                    accessibilityHint={href ? undefined : "Opens on the TuneMate website"}
                    accessibilityLabel={[tile.kicker, tile.title, tile.note, tile.badge].filter(Boolean).map((x) => x!.replace(/[.!?]$/, "")).join(". ")}
                    style={({ pressed }) => [styles.tile, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.c.faint }, pressed && { opacity: 0.6 }]}
                  >
                    <View style={styles.words}>
                      <View style={styles.kicker}>
                        <Text variant="small" tone="muted">
                          {tile.kicker}
                        </Text>
                        {tile.badge && (
                          <View style={[styles.badge, { backgroundColor: t.c.accent }]}>
                            <Text variant="small" size={13} weight={700} tone="onAccent">
                              {tile.badge}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text variant="display" size={23} numberOfLines={3}>
                        {tile.title}
                      </Text>
                      <Text variant="small" size={15} tone="soft">
                        {tile.note}
                      </Text>
                    </View>
                    <Icon name="next" color={t.c.muted} />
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
  tile: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 20 },
  words: { flex: 1, gap: 4 },
  kicker: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 1 },
});
