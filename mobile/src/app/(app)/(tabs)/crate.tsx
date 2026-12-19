/** Crate: connect YouTube Music, add playlists by link or type songs, and show, hide, refresh or remove them (GET/POST /api/v1/playlists). */
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { AddPlaylistsResult, Platform, PlaylistSummary } from "@tunemate/core/api/v1";
import { checkSongList, describeSongList, MAX_SONGS_PER_LIST } from "@tunemate/core/music/song-list";
import { useAddPlaylists, useAddSongList, useRefreshPlaylist, useRemovePlaylist, useSetPlaylistHidden } from "@/api/mutations";
import { useCrate } from "@/api/queries";
import { Button } from "@/ui/Button";
import { confirm } from "@/ui/confirm";
import { Field } from "@/ui/Field";
import { Glass } from "@/ui/Glass";
import { ProfileButton } from "@/ui/ProfileButton";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading, errorMessage } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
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
    <Glass tier="raised" style={styles.add}>
      <View style={[styles.addHead, { backgroundColor: t.c.yellow }]}>
        <Text variant="headline" size={19} style={{ color: t.c.vinyl }}>
          Add to the crate
        </Text>
        <Text variant="label" size={13} style={{ color: t.c.vinyl }}>
          Up to 5 at once
        </Text>
      </View>
      <View style={styles.addBody}>
        <Field
          label="Playlist links, one per line"
          value={links}
          onChangeText={setLinks}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder={"https://music.youtube.com/playlist?list=…"}
          style={styles.links}
        />
        <Button label="Add playlists" loading={add.isPending} loadingLabel="Digging through tracks…" disabled={!links.trim()} onPress={submit} />
        {error && (
          <Text variant="small" tone="red" accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}
        {result?.results.map((r) => (
          <View key={r.url} style={[styles.note, { borderColor: r.ok ? t.c.green : t.c.red }]} accessibilityLiveRegion="polite">
            <Text variant="mono" size={11} tone="muted" numberOfLines={1}>
              {r.url}
            </Text>
            <Text variant="small" weight={r.ok ? 600 : 400}>
              {r.ok ? "In the crate!" : r.message}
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
              <Text variant="small" tone="red" weight={600} onPress={() => Linking.openURL("https://www.tunemymusic.com")}>
                TuneMyMusic
              </Text>{" "}
              or{" "}
              <Text variant="small" tone="red" weight={600} onPress={() => Linking.openURL("https://soundiiz.com")}>
                Soundiiz
              </Text>
              , set it to Public or Unlisted, then paste its link here.
            </Text>
          </View>
        )}
      </View>
    </Glass>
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
    <Glass tier="raised" style={styles.songs}>
      <Text variant="headline" size={19}>
        Type your songs
      </Text>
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
        <Text variant="small" tone={note.ok ? "soft" : "red"} accessibilityLiveRegion="polite">
          {note.text}
        </Text>
      )}
    </Glass>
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
    <Glass tier="raised">
      <Pressable accessibilityRole="button" accessibilityLabel={`${p.title}, ${p.track_count} tracks${p.hidden ? ", hidden from others" : ""}`} accessibilityState={{ expanded: open }} accessibilityHint="Shows actions for this playlist" onPress={() => setOpen(!open)} style={styles.row}>
        {p.cover_url ? (
          <Image source={{ uri: p.cover_url }} style={[styles.cover, { borderRadius: t.radii.art }]} contentFit="cover" transition={150} />
        ) : (
          <View style={[styles.cover, { borderRadius: t.radii.art, backgroundColor: t.c.vinyl }]} />
        )}
        <View style={styles.flex}>
          <Text weight={600} numberOfLines={1}>
            {p.title}
          </Text>
          <Text variant="small" tone="muted" numberOfLines={2}>
            {[PLATFORM[p.platform], `${p.track_count} tracks`, p.owner_name ? `by ${p.owner_name}` : null].filter(Boolean).join(" · ")}
          </Text>
          {p.hidden && (
            <Text variant="label" size={13} tone="red">
              Hidden from others
            </Text>
          )}
        </View>
        <Text variant="mono" tone="muted">
          {open ? "–" : "⋯"}
        </Text>
      </Pressable>
      {open && (
        <View style={styles.actions}>
          <Button kind="ghost" label={p.hidden ? "Show on my profile" : "Hide from others"} disabled={busy} loading={hide.isPending} onPress={() => run(() => hide.mutateAsync({ id: p.id, hidden: !p.hidden }), p.hidden ? "Shown on your profile." : "Hidden from others.")} />
          {p.platform !== "demo" && <Button kind="ghost" label="↻ Refresh tracks" disabled={busy} loading={refresh.isPending} loadingLabel="Refreshing…" onPress={() => run(() => refresh.mutateAsync(p.id), "Tracks refreshed.")} />}
          <Button
            kind="ghost"
            label="Remove"
            disabled={busy}
            loading={remove.isPending}
            onPress={async () => {
              if (await confirm("Remove this playlist?", "Your taste profile and matches will update.", "Remove")) run(() => remove.mutateAsync(p.id), "Removed.");
            }}
          />
          {note && (
            <Text variant="small" tone={note.ok ? "soft" : "red"} accessibilityLiveRegion="polite">
              {note.text}
            </Text>
          )}
        </View>
      )}
    </Glass>
  );
}

export default function Crate() {
  const q = useCrate();
  const lists = q.data?.playlists ?? [];
  const total = lists.reduce((n, p) => n + p.track_count, 0);
  // Only when it can do something: account sign-in switched on, or an account already linked.
  const youtube = q.data?.accounts.find((a) => a.platform === "youtube" && (a.available || a.connected));
  return (
    <Screen tabs kicker="Your playlists" title={["The", "crate"]} standfirst="Everything in here shapes your liner notes and who you match with." right={<ProfileButton />} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {youtube && <YouTubeAccount account={youtube} />}
      <AddForm />
      <SongListForm />
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : lists.length === 0 ? (
        <Empty title="Your crate is empty" body="Add one playlist or a few songs and we'll start comparing your taste with everyone else's." />
      ) : (
        <>
          <Text variant="label">
            {lists.length} {lists.length === 1 ? "record" : "records"} · {total} tracks
          </Text>
          {lists.map((p) => (
            <PlaylistRow key={p.id} p={p} />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  add: { padding: 0 },
  addHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10 },
  addBody: { padding: 16, gap: 12 },
  songs: { padding: 16, gap: 12 },
  songLines: { minHeight: 120, paddingTop: 12, textAlignVertical: "top" },
  links: { minHeight: 76, paddingTop: 12, textAlignVertical: "top", fontSize: 13 },
  note: { borderLeftWidth: 3, paddingLeft: 10, gap: 2 },
  tip: { paddingTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14 },
  cover: { width: 52, height: 52 },
  actions: { paddingHorizontal: 14, paddingBottom: 14, gap: 8 },
});
