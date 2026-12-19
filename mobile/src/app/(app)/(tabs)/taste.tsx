/** Taste: your musical DNA, from the same profile the matching uses (GET /api/v1/taste). */
import { StyleSheet, View } from "react-native";
import { writeBrief } from "@tunemate/core/taste/brief";
import { NOSTALGIA_YEARS } from "@tunemate/core/taste/profile";
import { useTaste } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { Art } from "@/ui/Bits";
import { DialStrip } from "@/ui/DialStrip";
import { Glass } from "@/ui/Glass";
import { ProfileButton } from "@/ui/ProfileButton";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

/** Below this share of songs, a language guess says more about our data than about you (same rule as the website). */
const LANGUAGE_MIN_COVERAGE = 0.2;
const pct = (share: number) => Math.round(share * 100);

function Head({ title, caption }: { title: string; caption?: string }) {
  return (
    <View style={styles.head} accessibilityRole="header">
      <Text variant="headline" size={26}>
        {title}
      </Text>
      {caption ? (
        <Text variant="small" tone="muted">
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

/** One bar split by share, with its key underneath. */
function Mix({ items }: { items: { name: string; share: number }[] }) {
  const t = useTheme();
  const inks = [t.c.red, t.c.yellow, t.c.blue, t.c.pink, t.c.green, t.c.inkFaint];
  const ink = (name: string, i: number) => inks[name === "Other" ? 5 : i];
  return (
    <View style={styles.gap12}>
      <View style={styles.mix} accessible accessibilityLabel={items.map((f) => `${f.name} ${pct(f.share)} percent`).join(", ")}>
        {items.map((f, i) => (
          <View key={f.name} style={{ flexGrow: f.share, flexBasis: 0, minWidth: 4, borderRadius: 4, backgroundColor: ink(f.name, i) }} />
        ))}
      </View>
      {items.map((f, i) => (
        <View key={f.name} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: ink(f.name, i) }]} />
          <Text weight={600} style={[styles.flex, styles.caps]} numberOfLines={1}>
            {f.name}
          </Text>
          <Text variant="mono" tone="muted">
            {pct(f.share)}%
          </Text>
        </View>
      ))}
    </View>
  );
}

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
            <Text variant="mono" weight={600} tone={top ? "red" : "soft"}>
              {pct(d.share)}%
            </Text>
            <View style={[styles.column, { height: Math.max(3, (d.share / max) * 130), backgroundColor: top ? t.c.red : t.c.wash }]} />
            <Text variant="small" size={13} tone="muted">
              {d.decade}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function Taste() {
  const t = useTheme();
  const q = useTaste();
  const p = q.data?.profile;
  const brief = writeBrief(p);
  const families = (p?.topFamilies ?? []).slice(0, 5);
  const other = 1 - families.reduce((n, f) => n + f.share, 0);
  const dark = { color: t.c.vinyl };
  return (
    <Screen
      tabs
      title={["Your taste,", "unwrapped"]}
      standfirst={p ? `${p.trackCount} songs by ${p.artistCount} artists, across ${p.playlistCount} ${p.playlistCount === 1 ? "playlist" : "playlists"}.` : "What your playlists say about you."}
      right={<ProfileButton />}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : !p ? (
        <Empty title="No liner notes yet" body="Add a playlist to your crate and your musical DNA appears here." />
      ) : (
        <>
          <Text variant="small" tone="soft">
            {TUNEMATE_SCORE_NOTE}
          </Text>
          <View style={[styles.card, { backgroundColor: t.c.yellow, borderRadius: t.radii.card }]}>
            <Text variant="label" style={[dark, styles.dim]}>
              Listening personality
            </Text>
            <Text variant="headline" size={38} style={dark}>
              {p.personality.name}
            </Text>
            <Text variant="standfirst" style={dark}>
              {p.personality.reason}
            </Text>
            {brief && (
              <View style={styles.brief}>
                <Text variant="label" style={[dark, styles.dim]}>
                  Liner notes
                </Text>
                <Text style={dark}>{brief}</Text>
              </View>
            )}
          </View>

          {p.version === 2 && (
            <Glass style={[styles.card, styles.dials]}>
              <DialStrip label="Diversity" value={p.dna.diversity} left="one lane" right="everything" hint="How evenly your songs spread across genres and artists." />
              <DialStrip label="Exploration" value={p.dna.exploration} left="comfort zone" right="always digging" hint="Artists you have only one song by, plus your reach across eras and genres." />
              <DialStrip
                label="Nostalgia"
                value={p.dna.nostalgia}
                left="brand new"
                right="golden oldies"
                hint={p.dna.nostalgia === null ? "We need release years for at least 5 of your songs to work this out." : `Share of your dated songs released more than ${NOSTALGIA_YEARS} years ago.`}
              />
              <DialStrip
                label="Niche"
                value={p.dna.niche}
                left="mainstream"
                right="underground"
                hint={p.dna.niche === null ? "Unlocks once more listeners join, because it compares your artists with everyone else's." : "Share of your artists that hardly anyone else on TuneMate has."}
              />
            </Glass>
          )}

          {p.topArtists.length > 0 && (
            <>
              <Head title="Heavy rotation" caption="By songs in your playlists" />
              {p.topArtists.slice(0, 10).map((a, i) => (
                <View key={a.key} style={styles.row}>
                  <Avatar name={a.name} url={a.imageUrl ?? null} seed={a.key} size={i ? 40 : 76} />
                  <Text variant={i ? "body" : "headline"} size={i ? undefined : 28} weight={i ? 600 : undefined} style={styles.flex} numberOfLines={2}>
                    {a.name}
                  </Text>
                  <Text variant="mono" tone="muted">
                    {Math.round(a.count)}
                  </Text>
                </View>
              ))}
            </>
          )}

          {families.length > 0 && (
            <>
              <Head title="Genres" />
              <Mix items={[...families, ...(other > 0.01 ? [{ name: "Other", share: other }] : [])]} />
            </>
          )}

          {p.decadeSpread.length > 0 && (
            <>
              <Head title="Eras" caption="Share of your dated songs by release decade" />
              <Eras items={p.decadeSpread} />
            </>
          )}

          {p.languageSpread.length > 0 && p.languageCoverage >= LANGUAGE_MIN_COVERAGE && (
            <>
              <Head title="Languages" caption={`Guessed from titles and genres for ${pct(p.languageCoverage)}% of your songs`} />
              {p.languageSpread.slice(0, 6).map((l) => (
                <View key={l.language} style={styles.row}>
                  <Text weight={600} style={styles.flex}>
                    {l.language}
                  </Text>
                  <Text variant="mono" tone="muted">
                    {pct(l.share)}%
                  </Text>
                </View>
              ))}
            </>
          )}

          {p.repeatTracks?.length > 0 && (
            <>
              <Head title="Again and again" caption="Songs you put in more than one playlist" />
              {p.repeatTracks.slice(0, 8).map((s) => (
                <View key={s.key} style={styles.row}>
                  <Art url={s.art ?? null} size={44} />
                  <View style={styles.flex}>
                    <Text weight={600} numberOfLines={1}>
                      {s.name}
                    </Text>
                    <Text variant="small" tone="muted" numberOfLines={1}>
                      {s.artist}
                    </Text>
                  </View>
                  <Text variant="mono" weight={600} tone="red">
                    ×{s.appearances}
                  </Text>
                </View>
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  caps: { textTransform: "capitalize" },
  card: { padding: 20, gap: 10 },
  dim: { opacity: 0.7 },
  brief: { marginTop: 6, paddingTop: 14, gap: 4, borderTopWidth: 1, borderTopColor: "rgba(27,25,21,0.2)" },
  dials: { gap: 24 },
  head: { marginTop: 18, gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  gap12: { gap: 12 },
  mix: { flexDirection: "row", gap: 3, height: 44, borderRadius: 14, overflow: "hidden", marginBottom: 4 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  eras: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  era: { flex: 1, alignItems: "center", gap: 6 },
  column: { alignSelf: "stretch", borderTopLeftRadius: 10, borderTopRightRadius: 10 },
});
