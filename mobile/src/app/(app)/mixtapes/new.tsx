/**
 * Make a mixtape, as on the website: pick a theme, name it, choose 5–10 songs from your own playlists in order,
 * and send it to up to 10 of your matches or connections (POST /api/v1/community/mixtapes). `?to=` preselects one.
 */
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MIXTAPE_MAX, MIXTAPE_MIN, MIXTAPE_THEMES, type LibrarySong, type MixtapeTheme } from "@tunemate/core/community/shared";
import { useCreateMixtape } from "@/api/mutations";
import { useLibrary, useSendable } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { Button, Chip, Icon, IconButton } from "@/ui/Button";
import { Cover } from "@/ui/Cover";
import { Field } from "@/ui/Field";
import { Head } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading, errorMessage } from "@/ui/States";
import { Text } from "@/ui/Text";
import { SECTION, useTheme } from "@/ui/theme";
import { Poster } from "@/ui/Wall";
import { PAIRS } from "@tunemate/core/tokens/tiles";

const MAX_RECIPIENTS = 10;

/** Search your own library and build an ordered tracklist. */
function TrackPicker({ value, onChange }: { value: LibrarySong[]; onChange: (s: LibrarySong[]) => void }) {
  const t = useTheme();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const h = setTimeout(() => setDebounced(query.trim()), query ? 250 : 0);
    return () => clearTimeout(h);
  }, [query]);
  const lib = useLibrary(debounced);
  const chosen = new Set(value.map((s) => s.track_id));
  const full = value.length >= MIXTAPE_MAX;
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const results = lib.data?.ok ? lib.data.songs : null;

  return (
    <View style={styles.gap}>
      {value.map((s, i) => (
        <View key={s.track_id} style={styles.picked}>
          <Text variant="small" size={15} tone="muted" style={styles.no}>
            {i + 1}
          </Text>
          <Cover url={s.art_url} seed={s.title + s.artist} size={44} />
          <View style={styles.flex}>
            <Text variant="title" numberOfLines={1}>
              {s.title}
            </Text>
            <Text variant="small" tone="muted" numberOfLines={1}>
              {s.artist}
            </Text>
          </View>
          <IconButton plain size={34} name="up" label={`Move ${s.title} up`} disabled={i === 0} onPress={() => move(i, -1)} />
          <IconButton plain size={34} name="down" label={`Move ${s.title} down`} disabled={i === value.length - 1} onPress={() => move(i, 1)} />
          <IconButton plain size={34} name="close" label={`Remove ${s.title}`} onPress={() => onChange(value.filter((x) => x.track_id !== s.track_id))} />
        </View>
      ))}
      <Field label={`Add songs from your playlists (${value.length} of ${MIXTAPE_MAX})`} value={query} onChangeText={setQuery} placeholder="Search a song or artist…" autoCorrect={false} autoCapitalize="none" />
      {lib.isError ? (
        <Text variant="small" size={15} tone="danger">
          {errorMessage(lib.error)}
        </Text>
      ) : lib.data && !lib.data.ok ? (
        <Text variant="small" size={15} tone="danger">
          {lib.data.error}
        </Text>
      ) : results === null ? (
        <Loading label="Loading your songs…" />
      ) : results.length === 0 ? (
        query ? (
          <Text tone="soft">
            Nothing in your playlists matches that.
          </Text>
        ) : (
          <Text tone="soft">
            You have no songs here yet.{" "}
            <Text weight={700} accessibilityRole="link" onPress={() => router.push("/crate")}>
              Add a playlist
            </Text>{" "}
            to pick songs.
          </Text>
        )
      ) : (
        <View style={[styles.results, { opacity: lib.isFetching ? 0.6 : 1 }]}>
          {results.map((s) => {
            const picked = chosen.has(s.track_id);
            return (
              <Pressable
                key={s.track_id}
                accessibilityRole="button"
                accessibilityLabel={picked ? `${s.title} by ${s.artist}, added` : `Add ${s.title} by ${s.artist}`}
                accessibilityState={{ disabled: picked || full, selected: picked }}
                disabled={picked || full}
                onPress={() => onChange([...value, s])}
                style={({ pressed }) => [styles.result, (picked || full) && styles.dim, pressed && styles.dim]}
              >
                <Cover url={s.art_url} seed={s.title + s.artist} size={44} />
                <View style={styles.flex}>
                  <Text variant="title" numberOfLines={1}>
                    {s.title}
                  </Text>
                  <Text variant="small" tone="muted" numberOfLines={1}>
                    {s.artist}
                  </Text>
                </View>
                <Icon name={picked ? "check" : "plus"} color={picked ? t.c.muted : t.c.ink} />
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function NewMixtape() {
  const t = useTheme(SECTION.discover);
  const { to: preselect } = useLocalSearchParams<{ to?: string }>();
  const people = useSendable();
  const create = useCreateMixtape();
  const [theme, setTheme] = useState<MixtapeTheme>(MIXTAPE_THEMES[0].id);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [songs, setSongs] = useState<LibrarySong[]>([]);
  // null until the member changes it: then it starts from whoever the builder was opened for, if you can send to them.
  const [chosenTo, setTo] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Set by a send with something missing: the live hint below then turns red rather than freezing a copy as an error.
  const [tried, setTried] = useState(false);

  const list = people.data?.people;
  const to = chosenTo ?? (preselect && list?.some((p) => p.id === preselect) ? [preselect] : []);
  const toggle = (id: string) => setTo(to.includes(id) ? to.filter((x) => x !== id) : to.length >= MAX_RECIPIENTS ? to : [...to, id]);
  const need = MIXTAPE_MIN - songs.length;
  const missing = [!title.trim() && "a title", need > 0 && `${need} more song${need === 1 ? "" : "s"}`, !to.length && "someone to send it to"].filter(Boolean);

  async function submit() {
    if (missing.length) return setTried(true);
    setError(null);
    try {
      const r = await create.mutateAsync({ title, description, theme, trackIds: songs.map((s) => s.track_id), recipientIds: to });
      if (r.ok) router.replace({ pathname: "/mixtapes/[id]", params: { id: r.id } });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const header = { title: "Make a mixtape", section: SECTION.discover, pair: 0, back: "/mixtapes" as const, art: songs.map((s) => s.art_url).filter(Boolean).slice(0, 2) };
  if (people.isPending)
    return (
      <Screen {...header}>
        <Loading />
      </Screen>
    );
  if (people.isError)
    return (
      <Screen {...header}>
        <ErrorState error={people.error} onRetry={people.refetch} />
      </Screen>
    );
  if (!list!.length)
    return (
      <Screen {...header}>
        <Empty title="Nobody to send to yet" body="Mixtapes go to your matches and connections. Once you have some, you can make them one.">
          <Button kind="ghost" label="Find your people" onPress={() => router.replace("/")} />
        </Empty>
      </Screen>
    );

  return (
    <Screen {...header} standfirst="Pick 5 to 10 songs from your playlists, put them in order and say why.">
      <View style={styles.card}>
        <Head title="What is it for?" size={32} />
        <View style={styles.themes} accessibilityRole="radiogroup">
          {MIXTAPE_THEMES.map((th, i) => {
            const on = theme === th.id;
            return (
              <Poster key={th.id} pair={i % PAIRS.length}>
                <Chip role="radio" label={th.label} on={on} onPress={() => setTheme(th.id)} />
              </Poster>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Head title="Name it" size={32} />
        <Field label="Title" value={title} onChangeText={setTitle} maxLength={80} placeholder="e.g. For the drive to Goa" />
        <Field
          label="A note (optional)"
          hint={`${description.length}/500`}
          value={description}
          onChangeText={setDescription}
          maxLength={500}
          multiline
          placeholder="Why these songs, why this order, why you…"
          style={styles.area}
        />
      </View>

      <View style={styles.card}>
        <Head title="The songs" caption={`${MIXTAPE_MIN} to ${MIXTAPE_MAX}, in order`} size={32} />
        <TrackPicker value={songs} onChange={setSongs} />
      </View>

      <View style={styles.card}>
        <Head title="Send it to" caption={to.length ? `${to.length} chosen` : undefined} size={32} />
        {list!.map((p) => {
          const on = to.includes(p.id);
          const meta = [p.connected ? "Connected" : "", p.score !== null ? `${p.score}%` : ""].filter(Boolean).join(", ");
          return (
            <Pressable
              key={p.id}
              accessibilityRole="checkbox"
              accessibilityLabel={`${p.display_name}${meta ? `, ${meta}` : ""}`}
              accessibilityState={{ checked: on }}
              onPress={() => toggle(p.id)}
              style={[styles.person, { backgroundColor: on ? t.c.wash : "transparent" }]}
            >
              <View style={[styles.box, { borderColor: on ? t.c.accent : t.c.muted, backgroundColor: on ? t.c.accent : "transparent" }]}>
                {on && <Icon name="check" size={16} color={t.c.onAccent} />}
              </View>
              <Avatar name={p.display_name} url={p.avatar_url} seed={p.id} size={44} />
              <Text variant="title" numberOfLines={1} style={styles.flex}>
                {p.display_name}
              </Text>
              <Text variant="small" tone="muted">
                {meta}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error && (
        <Text variant="small" size={15} tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label={`Send it${to.length > 1 ? ` to ${to.length} people` : ""}`} loading={create.isPending} loadingLabel="Sending…" onPress={submit} />
      {missing.length > 0 && !error && (
        <Text variant="small" size={15} tone={tried ? "danger" : "soft"} style={styles.center} accessibilityLiveRegion="polite">
          Still needs {missing.join(", ")}.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 1 },
  gap: { gap: 8 },
  card: { gap: 14 },
  themes: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  area: { minHeight: 100, paddingTop: 12, textAlignVertical: "top" },
  picked: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 54 },
  no: { width: 20, textAlign: "center", fontVariant: ["tabular-nums"] },
  results: { gap: 2 },
  result: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 },
  dim: { opacity: 0.5 },
  person: { flexDirection: "row", alignItems: "center", gap: 12, padding: 8, marginHorizontal: -8 },
  box: { width: 22, height: 22, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  center: { textAlign: "center" },
});
