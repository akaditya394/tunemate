/**
 * A mixtape (GET /api/v1/community/mixtapes/:id; opening one sent to you marks it played): its covers, note, and
 * songs with reactions, and what you can do with it — keep it and write back, or, as its maker,
 * see who played it and delete it.
 */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { authorOf, type MixtapeDetail } from "@tunemate/core/api/community";
import { countBy, themeOf } from "@tunemate/core/community/shared";
import { tapeGlow } from "@tunemate/core/tokens/stage";
import { ago } from "@tunemate/core/format";
import { useDeleteTape, useReplyToTape, useSetTapeSaved } from "@/api/mutations";
import { useMixtape } from "@/api/queries";
import { ApiError } from "@/api/client";
import { Avatar } from "@/ui/Avatar";
import { Cover, SongRow } from "@/ui/Cover";
import { Button } from "@/ui/Button";
import { confirm } from "@/ui/confirm";
import { Field } from "@/ui/Field";
import { Reactions } from "@/ui/Reactions";
import { Head, Panel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading, errorMessage } from "@/ui/States";
import { Text } from "@/ui/Text";
import { radius } from "@/ui/theme";

/** For the person the tape was sent to: keep it on their shelf, and write back. */
function RecipientPanel({ id, creatorName, saved, response }: { id: string; creatorName: string; saved: boolean; response: string | null }) {
  const save = useSetTapeSaved();
  const reply = useReplyToTape();
  const [isSaved, setSaved] = useState(saved);
  const [editing, setEditing] = useState(!response);
  const [draft, setDraft] = useState(response ?? "");
  const [error, setError] = useState<string | null>(null);

  const toggle = () => {
    const next = !isSaved;
    setSaved(next);
    setError(null);
    save.mutate({ id, saved: next }, { onError: (e) => (setSaved(!next), setError(errorMessage(e))) });
  };
  const send = async () => {
    setError(null);
    try {
      await reply.mutateAsync({ id, text: draft });
      setEditing(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <Panel>
      <View style={styles.between}>
        <View style={styles.flex}>
          <Text variant="display" size={22}>
            Keep it?
          </Text>
          <Text variant="small" size={15} tone="soft">
            Kept mixtapes show on your profile.
          </Text>
        </View>
        <Button kind={isSaved ? "ghost" : "primary"} label={isSaved ? "Kept" : "Keep it"} disabled={save.isPending} onPress={toggle} />
      </View>
      <Head title={`Write back to ${creatorName}`} size={18} />
      {editing ? (
        <>
          <Field label="Your reply" value={draft} onChangeText={setDraft} maxLength={1000} multiline placeholder="Song 3 wrecked me. Where did you find it?" style={styles.area} />
          <View style={styles.actions}>
            {response !== null && <Button kind="ghost" label="Cancel" onPress={() => (setDraft(response), setEditing(false))} />}
            <Button label="Send reply" loading={reply.isPending} loadingLabel="Sending…" disabled={!draft.trim()} onPress={send} />
          </View>
        </>
      ) : (
        <>
          <Text size={17}>
            “{draft}”
          </Text>
          <Text variant="small" size={15} weight={600} style={styles.link} accessibilityRole="button" onPress={() => setEditing(true)} suppressHighlighting>
            Edit reply
          </Text>
        </>
      )}
      {error && (
        <Text variant="small" size={15} tone="danger">
          {error}
        </Text>
      )}
    </Panel>
  );
}

/** For the maker: who it went to, whether they opened or kept it, what they wrote back; and delete. */
function CreatorPanel({ d }: { d: MixtapeDetail }) {
  const del = useDeleteTape();
  const [error, setError] = useState<string | null>(null);
  const author = (uid: string) => authorOf(d.authors, uid);
  const remove = async () => {
    if (!(await confirm("Delete this mixtape?", "Delete it for everyone?", "Delete"))) return;
    try {
      await del.mutateAsync(d.tape.id);
      router.replace("/mixtapes");
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Panel>
      <Head title="Sent to" size={20} />
      {d.recipients.map((r) => {
        const a = author(r.recipient_id);
        return (
          <View key={r.recipient_id} style={styles.recipient}>
            <View style={styles.between}>
              <View style={styles.who}>
                <Avatar name={a.display_name} url={a.avatar_url} seed={a.id} size={30} />
                <Text weight={600}>{a.display_name}</Text>
              </View>
              <Text variant="small" tone="muted">
                {r.seen_at ? `Opened ${ago(r.seen_at)}` : "Not opened yet"}
                {r.saved ? ", and they kept it" : ""}
              </Text>
            </View>
            {r.response && (
              <Text size={17}>
                “{r.response}”
              </Text>
            )}
          </View>
        );
      })}
      <Button kind="danger" label="Delete this mixtape" loading={del.isPending} onPress={remove} />
      {error && (
        <Text variant="small" size={15} tone="danger">
          {error}
        </Text>
      )}
    </Panel>
  );
}

export default function MixtapeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMixtape(id);

  if (q.isPending)
    return (
      <Screen room="discover" back="/mixtapes">
        <Loading />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen room="discover" back="/mixtapes">
        {q.error instanceof ApiError && q.error.status === 404 ? <Empty title="Not here any more" body="It may have been deleted by whoever made it." /> : <ErrorState error={q.error} onRetry={q.refetch} />}
      </Screen>
    );

  const d = q.data;
  const { tape, tracks, reactions, isCreator, mine, recipients } = d;
  const maker = isCreator ? "you" : authorOf(d.authors, tape.creator_id).display_name;
  const me = (uid: string) => (mine ? uid === mine.recipient_id : isCreator ? uid === tape.creator_id : false);

  const four = tracks.slice(0, 4);

  return (
    <Screen glow={tapeGlow(tape.theme)} light={[tracks[0]?.art_url, tracks[1]?.art_url]} reach={600} back="/mixtapes" refreshing={q.isRefetching} onRefresh={q.refetch}>
      <View style={styles.lead}>
        <View style={styles.sleeve}>
          {four.map((s) => (
            <View key={s.position} style={styles.quarter}>
              <Cover url={s.art_url} seed={s.title + s.artist} label={s.title} style={styles.square} />
            </View>
          ))}
        </View>
        <Text tone="soft">{themeOf(tape.theme).label}</Text>
        <Text variant="display" size={tape.title.length > 18 ? 34 : 44} accessibilityRole="header">
          {tape.title}
        </Text>
        <View style={styles.who}>
          <Avatar name={authorOf(d.authors, tape.creator_id).display_name} url={authorOf(d.authors, tape.creator_id).avatar_url} seed={tape.creator_id} size={30} />
          <Text variant="small" size={15} tone="soft">
            from {maker}, {ago(tape.created_at)}
          </Text>
        </View>
        {tape.description ? <Text size={18}>{tape.description}</Text> : null}
      </View>

      <View style={styles.songs}>
        {tracks.map((s, i) => {
          const rx = reactions.filter((r) => r.position === s.position);
          return (
            <SongRow key={s.position} index={i} song={{ title: s.title, artist: s.artist, art: s.art_url, url: s.url }}>
              <Reactions kind="mixtape" targetId={tape.id} position={s.position} counts={countBy(rx)} mine={rx.find((r) => me(r.user_id))?.emoji ?? null} compact />
            </SongRow>
          );
        })}
      </View>

      {mine && <RecipientPanel id={tape.id} creatorName={authorOf(d.authors, tape.creator_id).display_name} saved={mine.saved} response={mine.response} />}
      {isCreator && <CreatorPanel d={d} />}
      {!mine && !isCreator && (
        <Text tone="muted">
          Kept by {recipients.filter((r) => r.saved).map((r) => authorOf(d.authors, r.recipient_id).display_name).join(", ") || "someone"}.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" },
  lead: { gap: 10 },
  sleeve: { flexDirection: "row", flexWrap: "wrap", width: 220, borderRadius: radius.art, overflow: "hidden", marginBottom: 8 },
  quarter: { width: 110 },
  square: { borderRadius: 0 },
  songs: { gap: 8 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
  area: { minHeight: 90, paddingTop: 12, textAlignVertical: "top" },
  recipient: { gap: 6 },
  who: { flexDirection: "row", alignItems: "center", gap: 10 },
  link: { textDecorationLine: "underline", alignSelf: "flex-start", paddingVertical: 6 },
});
