/** Taste: who you are as a listener, from the same profile the matching uses (GET /api/v1/taste). */
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { writeBrief } from "@tunemate/core/taste/brief";
import { NOSTALGIA_YEARS } from "@tunemate/core/taste/profile";
import { usePeople, useTaste } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { Button } from "@/ui/Button";
import { Shelf, SongShelf } from "@/ui/Cover";
import { DialStrip, ShareBar } from "@/ui/DialStrip";
import { Head } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";
import { SECTION, useTheme } from "@/ui/theme";
import { Weave } from "@/ui/Wall";

/** Below this share of songs, a language guess says more about our data than about you (same rule as the website). */
const LANGUAGE_MIN_COVERAGE = 0.2;
const pct = (share: number) => Math.round(share * 100);

/** Columns by release decade, the biggest one lit. */
function Eras({ items }: { items: { decade: string; share: number }[] }) {
  const t = useTheme();
  const max = Math.max(...items.map((d) => d.share), 0.01);
  return (
    <View style={styles.eras} accessible accessibilityLabel={items.map((d) => `${d.decade}, ${pct(d.share)} percent`).join(", ")}>
      {items.map((d) => {
        const top = d.share === max;
        return (
          <View key={d.decade} style={styles.era}>
            <Text variant="title" size={15} tone={top ? "ink" : "soft"}>
              {pct(d.share)}%
            </Text>
            <View style={[styles.column, { height: Math.max(4, (d.share / max) * 130), backgroundColor: top ? t.c.accent : t.c.wash }]} />
            <Text variant="small" size={13} tone="muted" numberOfLines={1}>
              {d.decade}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function Taste() {
  const q = useTaste();
  const art = usePeople().data?.art ?? [];
  const p = q.data?.profile;
  const dna = p?.version === 2;
  const brief = writeBrief(p);
  const repeats = (p?.repeatTracks ?? []).map((s) => ({ title: s.name, artist: s.artist, art: s.art }));
  const families = (p?.topFamilies ?? []).slice(0, 5);
  const other = 1 - families.reduce((n, f) => n + f.share, 0);
  const intro = p && (
    <View style={styles.intro}>
      <Text variant="display" size={58} accessibilityRole="header">
        {dna ? p.personality.name : p.vibe.label}
      </Text>
      <Text variant="title" size={18}>
        {dna ? p.personality.reason : p.vibe.description}
      </Text>
      {brief ? (
        <Text size={17} tone="soft">
          {brief}
        </Text>
      ) : null}
      <Text variant="small" size={15} tone="soft">
        {p.trackCount} songs by {p.artistCount} artists, across {p.playlistCount} {p.playlistCount === 1 ? "playlist" : "playlists"}.
      </Text>
    </View>
  );
  return (
    <Screen
      tab
      section={SECTION.taste}
      title={p ? undefined : "Taste"}
      art={[repeats[0]?.art ?? art[0]?.url, repeats[1]?.art ?? art[1]?.url]}
      seed={p ? (dna ? p.personality.name : p.vibe.label) : undefined}
      hero={intro}
      refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : !p ? (
        <Empty title="Nothing to go on yet" body="Add a playlist and your musical DNA appears here.">
          <Button label="Add your songs" onPress={() => router.push("/crate")} />
        </Empty>
      ) : (
        <>
          {p.topArtists.length > 0 && (
            <Shelf title="Heavy rotation" caption="By songs in your playlists">
              {p.topArtists.slice(0, 10).map((a) => (
                <View key={a.key} style={styles.artist}>
                  <Avatar name={a.name} url={a.imageUrl ?? null} seed={a.key} size={104} />
                  <Text variant="title" size={15} numberOfLines={2} style={styles.center}>
                    {a.name}
                  </Text>
                  <Text variant="small" tone="muted">
                    {Math.round(a.count)} {Math.round(a.count) === 1 ? "song" : "songs"}
                  </Text>
                </View>
              ))}
            </Shelf>
          )}

          {dna && (
            <View style={styles.dials}>
              <Head title="Your musical DNA" />
              <View style={styles.figure}>
                <Weave seed={p.topArtists[0]?.key ?? p.vibe.label} cols={32} rows={4} scores={[p.dna.diversity, p.dna.exploration, p.dna.nostalgia, p.dna.niche].filter((n): n is number => n !== null)} label="Your pattern, drawn from your scores" style={styles.pattern} />
                <Text variant="small" tone="muted">
                  Drawn from your scores, one row each: the higher the score, the wider its bands.
                </Text>
              </View>
              <DialStrip label="Diversity" value={p.dna.diversity} left="One lane" right="Everything" hint="How evenly your songs spread across genres and artists." />
              <DialStrip label="Exploration" value={p.dna.exploration} left="Comfort zone" right="Always digging" hint="Artists you have only one song by, plus your reach across eras and genres." />
              <DialStrip
                label="Nostalgia"
                value={p.dna.nostalgia}
                left="Brand new"
                right="Golden oldies"
                hint={p.dna.nostalgia === null ? "We need release years for at least 5 of your songs to work this out." : `Share of your dated songs released more than ${NOSTALGIA_YEARS} years ago.`}
              />
              <DialStrip
                label="Niche"
                value={p.dna.niche}
                left="Mainstream"
                right="Underground"
                hint={p.dna.niche === null ? "Unlocks once more listeners join, because it compares your artists with everyone else's." : "Share of your artists that hardly anyone else on TuneMate has."}
              />
            </View>
          )}

          {families.length > 0 && (
            <View style={styles.bars}>
              <Head title="Genres" />
              {[...families, ...(other > 0.01 ? [{ name: "Other", share: other }] : [])].map((f) => (
                <ShareBar key={f.name} name={f.name} share={f.share} caps />
              ))}
            </View>
          )}

          {p.decadeSpread.length > 0 && (
            <View style={styles.bars}>
              <Head title="Eras" caption="Share of your dated songs by release decade" />
              <Eras items={p.decadeSpread} />
            </View>
          )}

          {p.languageSpread?.length > 0 && p.languageCoverage >= LANGUAGE_MIN_COVERAGE && (
            <View style={styles.bars}>
              <Head title="You listen in" />
              {p.languageSpread.slice(0, 6).map((l) => (
                <ShareBar key={l.language} name={l.language} share={l.share} />
              ))}
              <Text variant="small" tone="muted">
                Guessed from titles and genres for {pct(p.languageCoverage)}% of your songs.
              </Text>
            </View>
          )}

          {repeats.length > 0 && <SongShelf title="Again and again" caption="Songs you put in more than one playlist" songs={repeats.slice(0, 12)} />}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  intro: { gap: 14 },
  pattern: { height: 128 },
  artist: { width: 116, alignItems: "center", gap: 6 },
  figure: { gap: 8 },
  dials: { gap: 24 },
  bars: { gap: 18 },
  eras: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  era: { flex: 1, alignItems: "center", gap: 6 },
  column: { alignSelf: "stretch" },
});
