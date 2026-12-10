/**
 * A mixtape (GET /api/v1/community/mixtapes/:id; opening one sent to you marks it played): the J-card, liner note,
 * sides A and B with per-song reactions, and what you can do with it — keep it and write back, or, as its maker,
 * see who played it and delete it.
 */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { authorOf, type MixtapeDetail } from "@tunemate/core/api/community";
import { countBy } from "@tunemate/core/community/shared";
import { ago } from "@tunemate/core/format";
import { useDeleteTape, useReplyToTape, useSetTapeSaved } from "@/api/mutations";
import { useMixtape } from "@/api/queries";
import { ApiError } from "@/api/client";
import { Avatar } from "@/ui/Avatar";
import { Art, Back, SongRow, tapeInk } from "@/ui/Bits";
import { Button } from "@/ui/Button";
import { confirm } from "@/ui/confirm";
import { Field } from "@/ui/Field";
import { Glass } from "@/ui/Glass";
import { Reactions } from "@/ui/Reactions";
import { SectionLabel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading, errorMessage } from "@/ui/States";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

const back = <Back to="/mixtapes" label="← All mixtapes" />;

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
    <Glass style={styles.panel}>
      <View style={styles.between}>
        <View style={styles.flex}>
          <Text variant="headline" size={26}>
            Keep it?
          </Text>
          <Text variant="standfirst" size={15}>
            Saved tapes show on your profile shelf.
          </Text>
        </View>
        <Button kind={isSaved ? "primary" : "ghost"} label={isSaved ? "✓ On your shelf" : "Save to profile"} disabled={save.isPending} onPress={toggle} />
      </View>
      <SectionLabel>{`Write back to ${creatorName}`}</SectionLabel>
      {editing ? (
        <>
          <Field label="Your reply" value={draft} onChangeText={setDraft} maxLength={1000} multiline placeholder="Track 3 wrecked me. Where did you find it?" style={styles.area} />
          <View style={styles.actions}>
            {response !== null && <Button kind="ghost" label="Cancel" onPress={() => (setDraft(response), setEditing(false))} />}
            <Button label="Send reply" loading={reply.isPending} loadingLabel="Sending…" disabled={!draft.trim()} onPress={send} />
          </View>
        </>
      ) : (
        <>
          <Text variant="standfirst" size={16} tone="ink">
            “{draft}”
          </Text>
          <Text variant="label" size={10} accessibilityRole="button" onPress={() => setEditing(true)} suppressHighlighting>
            Edit reply
          </Text>
        </>
      )}
      {error && (
        <Text variant="small" tone="red">
          {error}
        </Text>
      )}
    </Glass>
  );
}

/** For the maker: who it went to, whether they played or kept it, what they wrote back; and delete. */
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
    <Glass style={styles.panel}>
      <SectionLabel>Sent to</SectionLabel>
      {d.recipients.map((r) => {
        const a = author(r.recipient_id);
        return (
          <View key={r.recipient_id} style={styles.recipient}>
            <View style={styles.between}>
              <View style={styles.who}>
                <Avatar name={a.display_name} url={a.avatar_url} seed={a.id} size={30} />
                <Text weight={600}>{a.display_name}</Text>
              </View>
              <Text variant="label" size={9}>
                {r.seen_at ? `Played ${ago(r.seen_at)}` : "Not played yet"}
                {r.saved ? " · on their shelf" : ""}
              </Text>
            </View>
            {r.response && (
              <Text variant="standfirst" size={16} tone="ink">
                “{r.response}”
              </Text>
            )}
          </View>
        );
      })}
      <Button kind="ghost" label="Delete this mixtape" loading={del.isPending} onPress={remove} />
      {error && (
        <Text variant="small" tone="red">
          {error}
        </Text>
      )}
    </Glass>
  );
}

export default function MixtapeScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMixtape(id);

  if (q.isPending)
    return (
      <Screen kicker="Mixtape exchange" right={back}>
        <Loading />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen kicker="Mixtape exchange" right={back}>
        {q.error instanceof ApiError && q.error.status === 404 ? <Empty title="Tape not found" body="It may have been deleted by whoever made it." /> : <ErrorState error={q.error} onRetry={q.refetch} />}
      </Screen>
    );

  const d = q.data;
  const { tape, tracks, reactions, isCreator, mine, recipients } = d;
  const maker = isCreator ? "you" : authorOf(d.authors, tape.creator_id).display_name;
  const ink = tapeInk(tape.theme, t);
  const half = Math.ceil(tracks.length / 2);
  const me = (uid: string) => (mine ? uid === mine.recipient_id : isCreator ? uid === tape.creator_id : false);

  return (
    <Screen kicker="Mixtape exchange" right={back} refreshing={q.isRefetching} onRefresh={q.refetch}>
      <View style={[styles.jcard, { backgroundColor: ink.bg, borderRadius: t.radii.card + 4, borderColor: t.night ? "rgba(255,255,255,0.14)" : t.c.ink }]}>
        <View style={[styles.label, { backgroundColor: t.c.cream }]}>
          <Text variant="label" size={10} weight={700} style={{ color: t.c.vinyl, opacity: 0.6 }}>
            {ink.emoji} {ink.label}
          </Text>
          <Text variant="hand" size={48} weight={700} style={{ color: t.c.vinyl }} accessibilityRole="header">
            {tape.title}
          </Text>
          <View style={[styles.reel, { backgroundColor: t.c.vinyl }]}>
            {tracks.slice(0, 6).map((s) => (
              <Art key={s.position} url={s.art_url} size={34} />
            ))}
          </View>
        </View>
        <View style={styles.between}>
          <Text variant="label" weight={700} style={{ color: ink.fg }}>
            from {maker} · {ago(tape.created_at)}
          </Text>
          <Text variant="label" weight={700} style={{ color: ink.fg }}>
            {tracks.length} tracks
          </Text>
        </View>
      </View>

      {tape.description ? (
        <View style={[styles.note, { borderLeftColor: t.c.red }]}>
          <Text variant="standfirst" size={19} tone="ink">
            {tape.description}
          </Text>
          <Text variant="hand" size={22} style={{ color: t.c.blue }}>
            — {maker}
          </Text>
        </View>
      ) : null}

      {[tracks.slice(0, half), tracks.slice(half)].map((side, si) =>
        side.length ? (
          <View key={si} style={styles.side}>
            <SectionLabel>{`Side ${si ? "B" : "A"}`}</SectionLabel>
            <Glass style={styles.sideList}>
              {side.map((s, j) => {
                const rx = reactions.filter((r) => r.position === s.position);
                return (
                  <SongRow key={s.position} index={si ? half + j : j} title={s.title} artist={s.artist} art={s.art_url} url={s.url}>
                    <Reactions kind="mixtape" targetId={tape.id} position={s.position} counts={countBy(rx)} mine={rx.find((r) => me(r.user_id))?.emoji ?? null} compact />
                  </SongRow>
                );
              })}
            </Glass>
          </View>
        ) : null,
      )}

      {mine && <RecipientPanel id={tape.id} creatorName={authorOf(d.authors, tape.creator_id).display_name} saved={mine.saved} response={mine.response} />}
      {isCreator && <CreatorPanel d={d} />}
      {!mine && !isCreator && (
        <Text variant="standfirst" size={15} style={styles.center}>
          This tape sits on {recipients.filter((r) => r.saved).map((r) => authorOf(d.authors, r.recipient_id).display_name).join(", ") || "someone"}&apos;s shelf.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" },
  jcard: { padding: 14, gap: 10, borderWidth: 1.5, transform: [{ rotate: "-1deg" }] },
  label: { borderRadius: 6, padding: 16, gap: 6 },
  reel: { flexDirection: "row", justifyContent: "center", gap: 4, padding: 8, borderRadius: 999, flexWrap: "wrap" },
  note: { borderLeftWidth: 4, paddingLeft: 16, gap: 6 },
  side: { gap: 12 },
  sideList: { padding: 14, gap: 16 },
  panel: { padding: 18, gap: 12 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
  area: { minHeight: 90, paddingTop: 12, textAlignVertical: "top" },
  recipient: { gap: 6 },
  who: { flexDirection: "row", alignItems: "center", gap: 8 },
  center: { textAlign: "center" },
});
