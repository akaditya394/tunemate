/**
 * Your people, as on the website: the closest match opens the page on a poster in their own colours, with one of your
 * covers and one of theirs. Everyone else is one row below: tap a face and the whole poster changes to them.
 */
import { router } from "expo-router";
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import * as Haptics from "expo-haptics";
import type { RankedMatch } from "@tunemate/core/api/people";
import { scoreLabel } from "@tunemate/core/taste/summary";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { ConnectAction } from "./ConnectAction";
import { CoverRow, SongShelf, type Song } from "./Cover";
import { Head } from "./Row";
import { Text } from "./Text";
import { useTheme } from "./theme";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
export const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** "14 artists and 9 songs in common.", or null when only the taste lines up. */
export function common(m: Pick<RankedMatch, "details">): string | null {
  const d = m.details;
  const bits = [d.sharedArtistCount ? count(d.sharedArtistCount, "artist") : null, d.sharedTrackCount ? count(d.sharedTrackCount, "song") : null].filter(Boolean);
  return bits.length ? `${bits.join(" and ")} in common.` : null;
}

export const songsOf = (m: Pick<RankedMatch, "details">): Song[] => m.details.sharedTracks.map((s) => ({ title: s.name, artist: s.artist, art: s.art }));

/** The cover that stands for them, picked to differ from yours. */
export const theirArt = (m: Pick<RankedMatch, "details">, mine: string | null) =>
  m.details.sharedTracks.find((s) => s.art && s.art !== mine)?.art ?? m.details.sharedArtists.find((a) => a.imageUrl)?.imageUrl ?? null;

/** Whoever is picked: goes on the page's poster (see Screen). */
export function LineupHero({ m, twin }: { m: RankedMatch; twin: boolean }) {
  const score = Math.round(m.score);
  const page = useWindowDimensions().width - 40;
  const place = [m.city, m.age].filter(Boolean).join(", ");
  return (
      <View style={styles.lead}>
        <View style={styles.words} accessibilityLiveRegion="polite">
          <Text variant="title" tone="soft">
            {twin ? "Your taste twin" : scoreLabel(m.score)}
          </Text>
          <View style={styles.who}>
            <Avatar name={m.displayName} url={m.avatarUrl} seed={m.userId} size={56} />
            <Text variant="display" size={50} room={page - 70} numberOfLines={3} style={styles.flex} accessibilityRole="header">
              {m.displayName}
            </Text>
          </View>
          <Text size={17}>
            <Text size={17} weight={700}>
              {score}% in tune.
            </Text>{" "}
            {sentence(m.details.highlight ?? m.details.explanation)} {common(m)}
          </Text>
          {place ? (
            <Text variant="small" size={15} tone="soft">
              {place}
            </Text>
          ) : null}
        </View>
        <CoverRow key={m.userId} songs={songsOf(m)} />
        <View style={styles.actions}>
          <View style={styles.flex}>
            <ConnectAction key={m.userId} otherId={m.userId} state={m.connection} />
          </View>
          <Button kind="ghost" label="See profile" onPress={() => router.push({ pathname: "/member/[id]", params: { id: m.userId } })} style={styles.flex} />
        </View>
      </View>
  );
}

export function Lineup({ people, index, onPick }: { people: RankedMatch[]; index: number; onPick: (n: number) => void }) {
  const t = useTheme();
  const m = people[index]!;
  const songs = songsOf(m);
  return (
    <>
      {people.length > 1 && (
        <View style={styles.gap}>
          <Head title="Closest to you" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.faces}>
            {people.map((p, n) => {
              const on = n === index;
              return (
                <Pressable
                  key={p.userId}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${p.displayName}, ${Math.round(p.score)}% in tune`}
                  onPress={() => {
                    if (Platform.OS !== "web") Haptics.selectionAsync();
                    onPick(n);
                  }}
                  style={({ pressed }) => [styles.face, pressed && { transform: [{ scale: 0.95 }] }]}
                >
                  <View style={[styles.ring, { borderColor: on ? t.c.ink : "transparent" }]}>
                    <Avatar name={p.displayName} url={p.avatarUrl} seed={p.userId} size={76} />
                  </View>
                  <Text variant="title" size={15} numberOfLines={1}>
                    {firstName(p.displayName)}
                  </Text>
                  <Text variant="small" tone="muted">
                    {Math.round(p.score)}%
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {songs.length > 0 && (
        <SongShelf
          key={`songs-${m.userId}`}
          title={`You and ${firstName(m.displayName)} both have`}
          caption={m.details.sharedTrackCount > songs.length ? `${songs.length} of ${m.details.sharedTrackCount} songs in common, rarest first` : undefined}
          songs={songs}
        />
      )}
      {m.details.sharedArtists.length > 0 && (
        <View style={styles.gap}>
          <Head title="Artists you both play" />
          <Text size={17} tone="soft">
            {m.details.sharedArtists.map((a) => a.name).join(", ")}
            {m.details.sharedArtistCount > m.details.sharedArtists.length ? ` and ${m.details.sharedArtistCount - m.details.sharedArtists.length} more` : ""}
          </Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  lead: { gap: 20 },
  words: { gap: 8 },
  who: { flexDirection: "row", alignItems: "center", gap: 14 },
  actions: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  gap: { gap: 12 },
  bleed: { marginHorizontal: -20 },
  faces: { paddingHorizontal: 14, gap: 6 },
  face: { width: 96, alignItems: "center" },
  ring: { borderWidth: 2, borderRadius: 44, padding: 3, marginBottom: 6 },
});
