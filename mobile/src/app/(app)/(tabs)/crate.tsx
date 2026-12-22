/** Playlists: everything you're matched on, and three ways to add more (GET/POST /api/v1/playlists). */
import * as Linking from "expo-linking";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { AddPlaylistsResult, Platform, PlaylistSummary } from "@tunemate/core/api/v1";
import { checkSongList, describeSongList, MAX_SONGS_PER_LIST } from "@tunemate/core/music/song-list";
import { useAddPlaylists, useAddSongList, useRefreshPlaylist, useRemovePlaylist, useSetPlaylistHidden } from "@/api/mutations";
import { useCrate } from "@/api/queries";
import { Button, Chip, Icon } from "@/ui/Button";
import { confirm } from "@/ui/confirm";
import { Cover } from "@/ui/Cover";
import { Field } from "@/ui/Field";
import { Head, Panel, Row } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Sheet } from "@/ui/Sheet";
import { Empty, ErrorState, errorMessage, Loading, Note } from "@/ui/States";
import { Text } from "@/ui/Text";
import { SECTION, useTheme } from "@/ui/theme";
import { YouTubeAccount } from "@/ui/YouTubeAccount";

const PLATFORM: Record<Platform, string> = { spotify: "Spotify", youtube: "YouTube Music", apple: "Apple Music", demo: "Demo", manual: "Song list" };

function AddForm() {
  const t = useTheme();
  const add = useAddPlaylists();
  const [links, setLinks] = useState("");
  const [result, setResult] = useState<AddPlaylistsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const movable = result?.results.some((r) => !r.ok && /music\.apple\.com|spotify\.com|^spotify:/i.test(r.url));

  async function submit() {
    setError(null);
    setResult(null);
    try {
      const r = await add.mutateAsync(links);
      setResult(r);
      if (r.results.length && r.results.every((x) => x.ok)) setLinks("");
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Panel>
      <Head title="Paste links" size={29} />
        <Field
          label="Playlist links, one per line, up to 5"
          value={links}
          onChangeText={setLinks}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder={"https://music.youtube.com/playlist?list=…"}
          style={styles.links}
        />
        <Button label="Add playlists" loading={add.isPending} loadingLabel="Reading the songs…" disabled={!links.trim()} onPress={submit} />
        {error && (
          <Note>{error}</Note>
        )}
        {result?.results.map((r) => (
          <View key={r.url} style={[styles.note, { borderColor: r.ok ? t.c.green : t.c.danger }]} accessibilityLiveRegion="polite">
            <Text variant="small" size={13} tone="muted" numberOfLines={1}>
              {r.url}
            </Text>
            <Text variant="small" weight={r.ok ? 600 : 400}>
              {r.ok ? "Added" : r.message}
            </Text>
          </View>
        ))}
        {movable && (
          <View style={styles.tip}>
            <Text variant="small" tone="soft">
              <Text variant="small" weight={600}>
                Got a Spotify or Apple Music playlist?
              </Text>{" "}
              Move it to YouTube Music with a free transfer tool like{" "}
              <Text variant="small" weight={700} accessibilityRole="link" style={styles.link} onPress={() => Linking.openURL("https://www.tunemymusic.com")}>
                TuneMyMusic
              </Text>{" "}
              or{" "}
              <Text variant="small" weight={700} accessibilityRole="link" style={styles.link} onPress={() => Linking.openURL("https://soundiiz.com")}>
                Soundiiz
              </Text>
              , set it to Public or Unlisted, then paste its link here.
            </Text>
          </View>
        )}
    </Panel>
  );
}

/** Type favourite songs instead of linking a music account. */
function SongListForm() {
  const save = useAddSongList();
  const [title, setTitle] = useState("");
  const [songs, setSongs] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit() {
    const problem = checkSongList(songs);
    if (problem) return setNote({ ok: false, text: problem });
    setNote(null);
    try {
      const r = await save.mutateAsync({ title, songs });
      setTitle("");
      setSongs("");
      setNote({ ok: true, text: describeSongList(r) });
    } catch (e) {
      setNote({ ok: false, text: errorMessage(e) });
    }
  }

  return (
    <Panel>
      <Head title="Type songs you love" size={29} />
      <Field label="List name" value={title} onChangeText={setTitle} maxLength={80} placeholder="My favourites" />
      <Field
        label={`Songs, one per line (up to ${MAX_SONGS_PER_LIST})`}
        hint="No playlist or account needed. A long list takes up to half a minute."
        value={songs}
        onChangeText={setSongs}
        multiline
        autoCorrect={false}
        placeholder={"Song - Artist\nYellow - Coldplay"}
        style={styles.songLines}
      />
      <Button label="Save songs" loading={save.isPending} loadingLabel="Looking up your songs…" disabled={!songs.trim()} onPress={submit} />
      {note && (
        <Note ok={note.ok}>{note.text}</Note>
      )}
    </Panel>
  );
}

function PlaylistRow({ p }: { p: PlaylistSummary }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const hide = useSetPlaylistHidden();
  const refresh = useRefreshPlaylist();
  const remove = useRemovePlaylist();
  const busy = hide.isPending || refresh.isPending || remove.isPending;

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setNote(null);
    try {
      await fn();
      setNote({ ok: true, text: done });
    } catch (e) {
      setNote({ ok: false, text: errorMessage(e) });
    }
  };

  return (
    <>
      <Row
        onPress={() => (setNote(null), setOpen(true))}
        lead={<Cover url={p.cover_url} seed={p.id} label={p.title} size={60} />}
        title={p.title}
        subtitle={[PLATFORM[p.platform], `${p.track_count} songs`, p.hidden ? "hidden" : null].filter(Boolean).join(", ")}
        trail={<Icon name="more" color={t.c.ink} />}
      />
      <Sheet open={open} onClose={() => setOpen(false)}>
        <View style={styles.sheetHead}>
          <Cover url={p.cover_url} seed={p.id} label={p.title} size={60} />
          <View style={styles.flex}>
            <Text variant="title" size={18} numberOfLines={2}>
              {p.title}
            </Text>
            <Text variant="small" size={15} tone="muted" numberOfLines={1}>
              {[`${p.track_count} songs`, p.owner_name ? `by ${p.owner_name}` : null].filter(Boolean).join(", ")}
            </Text>
          </View>
        </View>
        <Button kind="ghost" label={p.hidden ? "Show on my profile" : "Hide from others"} disabled={busy} loading={hide.isPending} onPress={() => run(() => hide.mutateAsync({ id: p.id, hidden: !p.hidden }), p.hidden ? "Shown on your profile." : "Hidden from others.")} />
        {p.platform !== "demo" && <Button kind="ghost" label="Refresh songs" disabled={busy} loading={refresh.isPending} loadingLabel="Refreshing…" onPress={() => run(() => refresh.mutateAsync(p.id), "Songs refreshed.")} />}
        <Button
          kind="danger"
          label="Remove"
          disabled={busy}
          loading={remove.isPending}
          onPress={async () => {
            if (await confirm("Remove this playlist?", "Your taste profile and matches will update.", "Remove")) run(() => remove.mutateAsync(p.id), "Removed.");
          }}
        />
        {note && <Note ok={note.ok}>{note.text}</Note>}
      </Sheet>
    </>
  );
}

type Way = "youtube" | "links" | "songs";

export default function Playlists() {
  const q = useCrate();
  const lists = q.data?.playlists ?? [];
  const total = lists.reduce((n, p) => n + p.track_count, 0);
  // Only when it can do something: account sign-in switched on, or an account already linked.
  const youtube = q.data?.accounts.find((a) => a.platform === "youtube" && (a.available || a.connected));
  const [chosen, setChosen] = useState<Way | null | undefined>(undefined);
  // With nothing here at first (or back from connecting YouTube), the easiest way to add is already open.
  const [wasEmpty, setWasEmpty] = useState<boolean | null>(null);
  if (q.data && wasEmpty === null) setWasEmpty(!lists.length);
  const { add } = useLocalSearchParams<{ add?: string }>();
  const way = chosen !== undefined ? chosen : youtube && (wasEmpty || add === "youtube") ? "youtube" : wasEmpty ? "links" : null;
  const chip = (id: Way, label: string) => <Chip label={label} on={way === id} onPress={() => setChosen(way === id ? null : id)} />;
  // Kept mounted while closed, so typed songs and a running import aren't lost.
  const show = (id: Way) => ({ display: way === id ? ("flex" as const) : ("none" as const) });
  const covers = lists.map((p) => p.cover_url).filter(Boolean);
  return (
    <Screen
      tab
      section={SECTION.playlists}
      title="Playlists"
      standfirst={lists.length ? `${lists.length} ${lists.length === 1 ? "playlist" : "playlists"}, ${total} songs. They decide who you're matched with.` : undefined}
      art={[covers[0], covers.find((c) => c !== covers[0])]}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <>
          {!lists.length && <Empty title="Bring songs" body="Add one playlist, or type a few songs you love, and we'll start comparing your taste with everyone else's." />}
          <View style={styles.add}>
            <Text variant="small" size={15} weight={600} tone="soft">
              Add from
            </Text>
            <View style={styles.chips}>
              {youtube ? chip("youtube", "YouTube Music") : null}
              {chip("links", "Links")}
              {chip("songs", "Type songs")}
            </View>
            {youtube && (
              <View style={show("youtube")}>
                <YouTubeAccount account={youtube} />
              </View>
            )}
            <View style={show("links")}>
              <AddForm />
            </View>
            <View style={show("songs")}>
              <SongListForm />
            </View>
          </View>
          {lists.length > 0 && (
            <View>
              {lists.map((p) => (
                <PlaylistRow key={p.id} p={p} />
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  add: { gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  songLines: { minHeight: 120, paddingTop: 12, textAlignVertical: "top" },
  links: { minHeight: 76, paddingTop: 12, textAlignVertical: "top", fontSize: 14 },
  note: { borderLeftWidth: 3, paddingLeft: 10, gap: 2 },
  link: { textDecorationLine: "underline" },
  tip: { paddingTop: 4 },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 4 },
});
