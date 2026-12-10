/**
 * Make a mixtape, as on the website: pick a theme, label it, choose 5–10 songs from your own playlists in order,
 * and send it to up to 10 of your matches or connections (POST /api/v1/community/mixtapes). `?to=` preselects one.
 */
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MIXTAPE_MAX, MIXTAPE_MIN, MIXTAPE_THEMES, type LibrarySong, type MixtapeTheme } from "@tunemate/core/community/shared";
import { useCreateMixtape } from "@/api/mutations";
import { useLibrary, useSendable } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { Art, Back, tapeInk } from "@/ui/Bits";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Glass } from "@/ui/Glass";
import { SectionLabel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading, errorMessage } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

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
        <View key={s.track_id} style={[styles.picked, { borderColor: t.c.inkFaint, borderRadius: t.radii.control }]}>
          <Text variant="mono" weight={700} size={11} tone="red" style={styles.no}>
            {String(i + 1).padStart(2, "0")}
          </Text>
          <Art url={s.art_url} size={36} />
          <View style={styles.flex}>
            <Text weight={600} numberOfLines={1}>
              {s.title}
            </Text>
            <Text variant="small" tone="muted" numberOfLines={1}>
              by {s.artist}
            </Text>
          </View>
          <Icon label={`Move ${s.title} up`} glyph="↑" disabled={i === 0} onPress={() => move(i, -1)} />
          <Icon label={`Move ${s.title} down`} glyph="↓" disabled={i === value.length - 1} onPress={() => move(i, 1)} />
          <Icon label={`Remove ${s.title}`} glyph="×" onPress={() => onChange(value.filter((x) => x.track_id !== s.track_id))} />
        </View>
      ))}
      <Field label={`Add songs from your playlists · ${value.length}/${MIXTAPE_MAX}`} value={query} onChangeText={setQuery} placeholder="Search a song or artist…" autoCorrect={false} autoCapitalize="none" />
      {lib.isError ? (
        <Text variant="small" tone="red">
          {errorMessage(lib.error)}
        </Text>
      ) : lib.data && !lib.data.ok ? (
        <Text variant="small" tone="red">
          {lib.data.error}
        </Text>
      ) : results === null ? (
        <Loading label="Loading your songs…" />
      ) : results.length === 0 ? (
        query ? (
          <Text variant="standfirst" size={15}>
            Nothing in your playlists matches that.
          </Text>
        ) : (
          <Text variant="standfirst" size={15}>
            Your crate is empty.{" "}
            <Text variant="standfirst" size={15} tone="red" accessibilityRole="link" onPress={() => router.push("/crate")}>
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
                <Art url={s.art_url} size={36} />
                <View style={styles.flex}>
                  <Text weight={600} numberOfLines={1}>
                    {s.title}
                  </Text>
                  <Text variant="small" tone="muted" numberOfLines={1}>
                    by {s.artist}
                  </Text>
                </View>
                <Text variant="label" tone={picked ? "muted" : "red"}>
                  {picked ? "Added" : "+ Add"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function Icon({ label, glyph, disabled, onPress }: { label: string; glyph: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={6} style={[styles.icon, disabled && styles.off]}>
      <Text variant="mono" weight={700} tone="muted">
        {glyph}
      </Text>
    </Pressable>
  );
}

export default function NewMixtape() {
  const t = useTheme();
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

  const header = { kicker: "Mixtape exchange · New tape", title: ["Press", "record"] as [string, string], right: <Back to="/mixtapes" /> };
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
        <Empty title="Nobody to send to yet" body="Mixtapes go to your matches and connections. Once you have some, you can make them a tape.">
          <Button kind="ghost" label="Find your people" onPress={() => router.replace("/")} />
        </Empty>
      </Screen>
    );

  return (
    <Screen {...header} standfirst="Pick 5 to 10 songs from your playlists, put them in order and write the liner note.">
      <Glass style={styles.card}>
        <SectionLabel>1 · Pick a theme</SectionLabel>
        <View style={styles.themes} accessibilityRole="radiogroup">
          {MIXTAPE_THEMES.map((th) => {
            const on = theme === th.id;
            const ink = tapeInk(th.id, t);
            return (
              <Pressable
                key={th.id}
                accessibilityRole="radio"
                accessibilityLabel={th.label}
                accessibilityState={{ checked: on }}
                onPress={() => setTheme(th.id)}
                style={[styles.theme, { borderRadius: t.radii.control, borderColor: on ? ink.bg : t.c.inkFaint, backgroundColor: on ? ink.bg : "transparent" }]}
              >
                <Text weight={600} size={13} style={on ? { color: ink.fg } : undefined}>
                  {th.emoji} {th.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Glass>

      <Glass style={styles.card}>
        <SectionLabel>2 · Label it</SectionLabel>
        <Field label="Title" value={title} onChangeText={setTitle} maxLength={80} placeholder="e.g. For the drive to Goa" />
        <Field
          label="Liner note (optional)"
          hint={`${description.length}/500`}
          value={description}
          onChangeText={setDescription}
          maxLength={500}
          multiline
          placeholder="Why these songs, why this order, why you…"
          style={styles.area}
        />
      </Glass>

      <Glass style={styles.card}>
        <SectionLabel>{`3 · The tracklist (${MIXTAPE_MIN} to ${MIXTAPE_MAX} songs)`}</SectionLabel>
        <TrackPicker value={songs} onChange={setSongs} />
      </Glass>

      <Glass style={styles.card}>
        <SectionLabel>{`4 · Send it to · ${to.length} chosen`}</SectionLabel>
        {list!.map((p) => {
          const on = to.includes(p.id);
          const meta = [p.connected ? "Connected" : "", p.score !== null ? `${p.score}%` : ""].filter(Boolean).join(" · ");
          return (
            <Pressable
              key={p.id}
              accessibilityRole="checkbox"
              accessibilityLabel={`${p.display_name}${meta ? `, ${meta}` : ""}`}
              accessibilityState={{ checked: on }}
              onPress={() => toggle(p.id)}
              style={[styles.person, { borderRadius: t.radii.control, backgroundColor: on ? "rgba(240,196,25,0.22)" : "transparent" }]}
            >
              <View style={[styles.box, { borderColor: t.c.ink, backgroundColor: on ? t.c.ink : "transparent" }]}>
                {on && (
                  <Text size={12} weight={700} tone="paper">
                    ✓
                  </Text>
                )}
              </View>
              <Avatar name={p.display_name} url={p.avatar_url} seed={p.id} size={32} />
              <Text weight={600} numberOfLines={1} style={styles.flex}>
                {p.display_name}
              </Text>
              <Text variant="label" size={9}>
                {meta}
              </Text>
            </Pressable>
          );
        })}
      </Glass>

      {error && (
        <Text variant="small" tone="red" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label={`Send the tape${to.length > 1 ? ` to ${to.length} people` : ""} →`} loading={create.isPending} loadingLabel="Recording…" onPress={submit} />
      {missing.length > 0 && !error && (
        <Text variant="standfirst" size={14} tone={tried ? "red" : undefined} style={styles.center} accessibilityLiveRegion="polite">
          Still needs {missing.join(", ")}.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 1 },
  gap: { gap: 10 },
  card: { padding: 16, gap: 14 },
  themes: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  theme: { width: "48%", flexGrow: 1, borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 10 },
  area: { minHeight: 100, paddingTop: 12, textAlignVertical: "top" },
  picked: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, padding: 6 },
  no: { width: 22, textAlign: "center" },
  icon: { minWidth: 28, minHeight: 32, alignItems: "center", justifyContent: "center" },
  off: { opacity: 0.3 },
  results: { gap: 4 },
  result: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  dim: { opacity: 0.5 },
  person: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8 },
  box: { width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  center: { textAlign: "center" },
});
