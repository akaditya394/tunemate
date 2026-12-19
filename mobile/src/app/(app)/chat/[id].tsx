/**
 * A chat: the latest messages from GET /api/v1/chats/:id, new ones live over Supabase Realtime (as on the website),
 * sending through POST /messages so song links get their preview card, and icebreakers from what you share.
 */
import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { MESSAGE_MAX, checkMessage, type Chat, type ChatMessage } from "@tunemate/core/api/people";
import { ago } from "@tunemate/core/format";
import { ApiError } from "@/api/client";
import { useSendIcebreaker, useSendMessage } from "@/api/mutations";
import { useChat, useIcebreakers } from "@/api/queries";
import { supabase } from "@/lib/supabase";
import { Avatar } from "@/ui/Avatar";
import { Button } from "@/ui/Button";
import { surface } from "@/ui/Glass";
import { Safety } from "@/ui/Safety";
import { Sheet } from "@/ui/Sheet";
import { ErrorState, Loading, errorMessage } from "@/ui/States";
import { Text } from "@/ui/Text";
import { font, useTheme } from "@/ui/theme";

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
      <View style={[styles.bubble, { borderRadius: 20 }, mine ? { backgroundColor: t.c.block.red, borderBottomRightRadius: 6 } : { backgroundColor: t.c.wash, borderBottomLeftRadius: 6 }]}>
        <Text tone={mine ? "dark" : "ink"} selectable>
          <Linkified text={m.body} />
        </Text>
        {p && (
          <Pressable accessibilityRole="link" accessibilityLabel={`Play ${p.title}`} onPress={() => Linking.openURL(p.url)} style={[styles.preview, { backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 14 }]}>
            {p.imageUrl ? <Image source={{ uri: p.imageUrl }} style={[styles.previewArt, { borderRadius: t.radii.art }]} contentFit="cover" /> : null}
            <View style={styles.flex}>
              <Text variant="small" weight={600} tone="cream" numberOfLines={2}>
                {p.title}
              </Text>
              {p.subtitle ? (
                <Text variant="small" tone="cream" numberOfLines={1} style={styles.dim}>
                  {p.subtitle}
                </Text>
              ) : null}
              <Text variant="label" size={13} tone="cream">
                ▶ Play
              </Text>
            </View>
          </Pressable>
        )}
      </View>
      {(sending || time) && (
        <Text variant="label" size={13} tone="muted" style={mine ? styles.timeRight : undefined}>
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
      <Text variant="kicker">Icebreakers</Text>
      <Text variant="small" tone="soft">
        Questions from what you and {otherName} share. Tap one to send it.
      </Text>
      {q.isPending ? (
        <Loading label="Finding something to say…" />
      ) : q.isError || (q.data && !q.data.ok) ? (
        <Text variant="small" tone="red">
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
            <Text variant="label" size={13} tone="red">
              {ib.tag}
            </Text>
            <Text>{ib.text}</Text>
          </Pressable>
        ))
      )}
      {error && <Text variant="small" tone="red">{error}</Text>}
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
      <View style={[styles.head, surface("bar", t), { paddingTop: insets.top + 8, borderTopWidth: 0, borderLeftWidth: 0, borderRightWidth: 0 }]}>
        <Text variant="label" tone="ink" accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace("/chats"))} suppressHighlighting>
          ←
        </Text>
        {chat ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Open ${chat.other.display_name}'s profile`} onPress={() => router.push({ pathname: "/member/[id]", params: { id: chat.other.id } })} style={styles.who}>
            <Avatar name={chat.other.display_name} url={chat.other.avatar_url} seed={chat.other.id} size={38} />
            <View style={styles.flex}>
              <Text variant="headline" size={18} numberOfLines={1}>
                {chat.other.display_name}
              </Text>
              {chat.score !== null && (
                <Text variant="label" size={13} tone="red">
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
              <Text variant="standfirst" style={styles.empty}>
                Nothing yet. Break the silence with a banger.
              </Text>
            ) : undefined
          }
        />
      )}

      {chat && (
        <View style={[styles.composer, surface("bar", t), { paddingBottom: insets.bottom + 10, borderBottomWidth: 0, borderLeftWidth: 0, borderRightWidth: 0 }]}>
          {error && (
            <Text variant="small" tone="red" accessibilityLiveRegion="polite">
              {error}
            </Text>
          )}
          <View style={styles.inputRow}>
            <Pressable accessibilityRole="button" accessibilityLabel="Icebreakers" onPress={() => setIce(true)} style={[styles.iceBtn, surface("raised", t)]}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={t.c.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M4 5h16v11H10l-5 4v-4H4z" />
                <Path d="M12 8v5M9.5 10.5h5" />
              </Svg>
            </Pressable>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message, or paste a song link…"
              placeholderTextColor={t.c.inkFaint}
              selectionColor={t.c.yellow}
              multiline
              maxLength={MESSAGE_MAX}
              accessibilityLabel="Message"
              style={[styles.input, surface("panel", t), { color: t.c.ink, fontFamily: font(), borderRadius: t.radii.card + 6 }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              accessibilityState={{ disabled: !draft.trim() }}
              disabled={!draft.trim()}
              onPress={submit}
              style={({ pressed }) => [styles.iceBtn, { backgroundColor: t.c.red, opacity: draft.trim() ? 1 : 0.45 }, pressed && styles.pressed]}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24">
                <Path d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z" fill={t.c.vinyl} />
              </Svg>
            </Pressable>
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
  empty: { textAlign: "center", marginVertical: 40 },
  bubbleWrap: { maxWidth: "82%", gap: 3 },
  left: { alignSelf: "flex-start" },
  right: { alignSelf: "flex-end" },
  timeRight: { textAlign: "right" },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  preview: { flexDirection: "row", gap: 10, padding: 8, alignItems: "center" },
  previewArt: { width: 48, height: 48 },
  dim: { opacity: 0.8 },
  composer: { paddingHorizontal: 12, paddingTop: 10, gap: 6 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  iceBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  input: { flex: 1, minHeight: 44, maxHeight: 140, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, fontSize: 15 },
  pressed: { transform: [{ scale: 0.94 }] },
  ice: { paddingVertical: 10, gap: 3 },
});
