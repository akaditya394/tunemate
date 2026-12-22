/**
 * A chat: the latest messages from GET /api/v1/chats/:id, new ones live over Supabase Realtime (as on the website),
 * sending through POST /messages so song links get their preview card, and icebreakers from what you share.
 */
import { useQueryClient } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MESSAGE_MAX, checkMessage, type Chat, type ChatMessage } from "@tunemate/core/api/people";
import { ago } from "@tunemate/core/format";
import { glowFor } from "@tunemate/core/tokens/stage";
import { ApiError } from "@/api/client";
import { useSendIcebreaker, useSendMessage } from "@/api/mutations";
import { useChat, useIcebreakers } from "@/api/queries";
import { supabase } from "@/lib/supabase";
import { Avatar } from "@/ui/Avatar";
import { Button, IconButton } from "@/ui/Button";
import { Cover, PlayIcon } from "@/ui/Cover";
import { Light } from "@/ui/Light";
import { Safety } from "@/ui/Safety";
import { Sheet } from "@/ui/Sheet";
import { ErrorState, Loading, errorMessage } from "@/ui/States";
import { Text } from "@/ui/Text";
import { goBack } from "@/ui/Screen";
import { font, radius, useTheme } from "@/ui/theme";

/** Messages shown before the server confirms them carry a temporary id with this prefix. */
const PENDING = "pending:";
let pendingSeq = 0;

function useLiveMessages(connectionId: string) {
  const qc = useQueryClient();
  useEffect(() => {
    const add = (m: ChatMessage) =>
      qc.setQueryData<Chat>(["chat", connectionId], (c) => (c && !c.messages.some((x) => x.id === m.id) ? { ...c, messages: [...c.messages, m] } : c));
    const channel = supabase
      .channel(`chat:${connectionId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `connection_id=eq.${connectionId}` }, (payload) => add(payload.new as ChatMessage))
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc, connectionId]);
}

/** Same rule as the website: http(s) addresses in a message open in the browser; everything else stays text. */
const URL_SPLIT = /(https?:\/\/[^\s<>"]+)/g;

function Linkified({ text }: { text: string }) {
  return text.split(URL_SPLIT).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <Text key={i} accessibilityRole="link" onPress={() => Linking.openURL(part)} style={styles.link}>
        {part}
      </Text>
    ) : (
      part
    ),
  );
}

function Bubble({ m, mine, time }: { m: ChatMessage; mine: boolean; time: boolean }) {
  const t = useTheme();
  const p = m.preview;
  const sending = m.id.startsWith(PENDING);
  return (
    <View style={[styles.bubbleWrap, mine ? styles.right : styles.left, sending && styles.sending]} accessibilityState={{ busy: sending }}>
      {/* A message that is only a song link shows just the song. */}
      {p && m.body.trim() === p.url ? null : (
        <View style={mine ? [styles.bubble, { backgroundColor: t.c.wash }] : styles.plain}>
          <Text size={17} selectable>
            <Linkified text={m.body} />
          </Text>
        </View>
      )}
      {p && (
        <Pressable accessibilityRole="link" accessibilityLabel={`Play ${p.title}`} onPress={() => Linking.openURL(p.url)} style={({ pressed }) => [styles.preview, { backgroundColor: t.c.raised }, pressed && { opacity: 0.8 }]}>
          <Cover url={p.imageUrl} seed={p.title} size={64} style={styles.previewArt} />
          <View style={styles.flex}>
            <Text variant="title" size={15} numberOfLines={2}>
              {p.title}
            </Text>
            {p.subtitle ? (
              <Text variant="small" tone="muted" numberOfLines={1}>
                {p.subtitle}
              </Text>
            ) : null}
          </View>
          <PlayIcon size={20} />
        </Pressable>
      )}
      {(sending || time) && (
        <Text variant="small" size={13} tone="muted" style={mine ? styles.timeRight : undefined}>
          {sending ? "Sending…" : ago(m.created_at)}
        </Text>
      )}
    </View>
  );
}

function Icebreakers({ otherId, otherName, open, onClose, onSent }: { otherId: string; otherName: string; open: boolean; onClose: () => void; onSent: () => void }) {
  const q = useIcebreakers(otherId, open);
  const send = useSendIcebreaker();
  const [error, setError] = useState<string | null>(null);
  const questions = q.data?.ok ? q.data.questions : [];
  return (
    <Sheet open={open} onClose={onClose}>
      <Text variant="display" size={24}>
        Break the ice
      </Text>
      <Text tone="soft">
        Questions from what you and {otherName} share. Tap one to send it.
      </Text>
      {q.isPending ? (
        <Loading label="Finding something to say…" />
      ) : q.isError || (q.data && !q.data.ok) ? (
        <Text variant="small" size={15} tone="danger">
          {q.data && !q.data.ok ? q.data.error : errorMessage(q.error)}
        </Text>
      ) : (
        questions.map((ib) => (
          <Pressable
            key={ib.key}
            accessibilityRole="button"
            accessibilityLabel={`Send: ${ib.text}`}
            disabled={send.isPending}
            onPress={async () => {
              setError(null);
              try {
                await send.mutateAsync({ otherId, key: ib.key });
                onSent();
                onClose();
              } catch (e) {
                setError(errorMessage(e));
              }
            }}
            style={({ pressed }) => [styles.ice, pressed && { opacity: 0.7 }]}
          >
            <Text variant="small" tone="muted">
              {ib.tag}
            </Text>
            <Text size={17} weight={600}>{ib.text}</Text>
          </Pressable>
        ))
      )}
      {error && <Text variant="small" size={15} tone="danger">{error}</Text>}
      <Button kind="ghost" label="Close" onPress={onClose} />
    </Sheet>
  );
}

export default function ChatScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useChat(id);
  useLiveMessages(id);
  const qc = useQueryClient();
  const send = useSendMessage();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ice, setIce] = useState(false);
  const chat = q.data;
  // Newest at the bottom, rendered inverted so the list opens there and grows upward.
  const rows = useMemo(() => [...(chat?.messages ?? [])].reverse(), [chat?.messages]);

  // Sending is optimistic: the message shows at once, marked as sending, and the server's copy replaces it.
  // The song preview is fetched on the server, so it appears when the real message arrives.
  async function submit() {
    const problem = checkMessage(draft);
    if (problem) return setError(problem);
    const text = draft.trim();
    setError(null);
    setDraft("");
    const tempId = `${PENDING}${++pendingSeq}`;
    const key = ["chat", id];
    const temp = { id: tempId, connection_id: id, sender_id: chat!.me, body: text, preview: null, created_at: new Date().toISOString() } as ChatMessage;
    qc.setQueryData<Chat>(key, (c) => (c ? { ...c, messages: [...c.messages, temp] } : c));
    try {
      const r = await send.mutateAsync({ connectionId: id, body: text });
      if (!r.ok) throw new ApiError(r.error, 400);
      const real = r.message;
      // Real-time may already have delivered the real message: then just drop the placeholder.
      qc.setQueryData<Chat>(key, (c) =>
        c ? { ...c, messages: c.messages.some((x) => x.id === real.id) ? c.messages.filter((x) => x.id !== tempId) : c.messages.map((x) => (x.id === tempId ? real : x)) } : c,
      );
    } catch (e) {
      qc.setQueryData<Chat>(key, (c) => (c ? { ...c, messages: c.messages.filter((x) => x.id !== tempId) } : c));
      setDraft((d) => d || text);
      setError(errorMessage(e));
    }
  }

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: t.c.paper }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Light glow={glowFor(chat?.other.id ?? id)} height={insets.top + 170} />
      <View style={[styles.head, { paddingTop: insets.top + 8 }]}>
        <IconButton name="back" label="Back" onPress={() => goBack("/chats")} />
        {chat ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Open ${chat.other.display_name}'s profile`} onPress={() => router.push({ pathname: "/member/[id]", params: { id: chat.other.id } })} style={styles.who}>
            <Avatar name={chat.other.display_name} url={chat.other.avatar_url} seed={chat.other.id} size={38} />
            <View style={styles.flex}>
              <Text variant="title" size={18} numberOfLines={1}>
                {chat.other.display_name}
              </Text>
              {chat.score !== null && (
                <Text variant="small" tone="soft">
                  {chat.score}% in tune
                </Text>
              )}
            </View>
          </Pressable>
        ) : (
          <View style={styles.flex} />
        )}
        {chat && <Safety otherId={chat.other.id} otherName={chat.other.display_name} connectionId={id} />}
      </View>

      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <View style={styles.pad}>
          <ErrorState error={q.error} onRetry={q.refetch} />
        </View>
      ) : (
        <FlatList
          data={rows}
          inverted
          keyExtractor={(m) => m.id}
          // The time shows once for messages sent around the same moment, under the newest of them.
          renderItem={({ item, index }) => <Bubble m={item} mine={item.sender_id === chat!.me} time={!index || ago(rows[index - 1].created_at) !== ago(item.created_at)} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={
            rows.length === 0 ? (
              <View style={styles.empty}>
                <Text variant="display" size={32}>
                  You both said yes
                </Text>
                <Text size={17} tone="soft">
                  Say hi to {chat!.other.display_name}, or open with a song. Paste a YouTube or Spotify link and it turns into a cover you can play.
                </Text>
              </View>
            ) : undefined
          }
        />
      )}

      {chat && (
        <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
          {error && (
            <Text variant="small" size={15} tone="danger" accessibilityLiveRegion="polite">
              {error}
            </Text>
          )}
          <View style={styles.inputRow}>
            <IconButton name="plus" label="Icebreakers" size={46} onPress={() => setIce(true)} />
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message or song link"
              placeholderTextColor={t.c.muted}
              selectionColor={t.c.accent}
              multiline
              maxLength={MESSAGE_MAX}
              accessibilityLabel="Message"
              style={[styles.input, { color: t.c.ink, fontFamily: font(), backgroundColor: t.c.wash }]}
            />
            <Button label="Send" disabled={!draft.trim()} onPress={submit} style={styles.send} />
          </View>
        </View>
      )}
      {chat && <Icebreakers otherId={chat.other.id} otherName={chat.other.display_name} open={ice} onClose={() => setIce(false)} onSent={() => q.refetch()} />}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  link: { textDecorationLine: "underline" },
  sending: { opacity: 0.6 },
  fill: { flex: 1 },
  flex: { flex: 1, gap: 2 },
  pad: { padding: 20 },
  head: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingBottom: 10 },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  list: { padding: 16, gap: 10 },
  empty: { gap: 10, paddingVertical: 24 },
  bubbleWrap: { maxWidth: "82%", gap: 3 },
  left: { alignSelf: "flex-start" },
  right: { alignSelf: "flex-end" },
  timeRight: { textAlign: "right" },
  bubble: { borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10 },
  plain: { paddingVertical: 3 },
  preview: { flexDirection: "row", gap: 12, paddingRight: 14, alignItems: "center", borderRadius: radius.art, overflow: "hidden", width: 290, maxWidth: "100%" },
  previewArt: { borderRadius: 0 },
  composer: { paddingHorizontal: 12, paddingTop: 10, gap: 6 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  send: { minHeight: 46, paddingHorizontal: 18 },
  input: { flex: 1, minHeight: 46, maxHeight: 140, borderRadius: 23, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, fontSize: 16 },
  ice: { paddingVertical: 10, gap: 3 },
});
