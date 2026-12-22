/** Chats: conversations and connection requests (GET /api/v1/connections). */
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { InboxEntry } from "@tunemate/core/api/people";
import { ago } from "@tunemate/core/format";
import { useRespond } from "@/api/mutations";
import { Button } from "@/ui/Button";
import { errorMessage, Empty, ErrorState, Loading } from "@/ui/States";
import { useInbox, usePeople } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { Head, Row } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { SECTION } from "@/ui/theme";

const openMember = (id: string) => router.push({ pathname: "/member/[id]", params: { id } });

/** A request waiting on you: accept (opens the chat) or decline. */
function Request({ c }: { c: InboxEntry }) {
  const respond = useRespond();
  const [error, setError] = useState<string | null>(null);
  const run = async (accept: boolean) => {
    setError(null);
    try {
      await respond.mutateAsync({ connectionId: c.connectionId, accept });
      if (accept) router.push({ pathname: "/chat/[id]", params: { id: c.connectionId } });
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Row
      lead={<Avatar name={c.other.display_name} url={c.other.avatar_url} seed={c.other.id} size={54} />}
      title={c.other.display_name}
      subtitle={c.score !== null ? `${c.score}% in tune, wants to connect` : "Wants to connect"}
      onPress={() => openMember(c.other.id)}
    >
      <View style={styles.pair}>
        <Button kind="ghost" label="Decline" disabled={respond.isPending} onPress={() => run(false)} style={styles.flex} />
        <Button label="Accept" loading={respond.isPending} onPress={() => run(true)} style={styles.flex} />
      </View>
      {error && (
        <Text variant="small" size={15} tone="danger">
          {error}
        </Text>
      )}
    </Row>
  );
}

export default function Chats() {
  const q = useInbox();
  const inbox = q.data;
  const art = usePeople().data?.art;
  return (
    <Screen
      section={SECTION.chats}
      tab
      title="Chats"
      art={art?.slice(0, 2).map((a) => a.url)}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <>
          {inbox!.incoming.length > 0 && (
            <View style={styles.gap}>
              <Head title="They want to talk" />
              {inbox!.incoming.map((c) => (
                <Request key={c.connectionId} c={c} />
              ))}
            </View>
          )}
          {inbox!.chats.length === 0 ? (
            <Empty title="No chats yet" body="A chat opens once you both say yes. Send a request from People, then paste any song link here to share it." />
          ) : (
            <View>{inbox!.chats.map((c) => (
              <Row
                key={c.connectionId}
                onPress={() => router.push({ pathname: "/chat/[id]", params: { id: c.connectionId } })}
                lead={<Avatar name={c.other.display_name} url={c.other.avatar_url} seed={c.other.id} size={54} />}
                title={c.other.display_name}
                subtitle={c.last ? `${c.last.mine ? "You: " : ""}${c.last.body}` : "You both said yes. Say hi."}
                trail={
                  c.last ? (
                    <Text variant="small" tone="muted">
                      {ago(c.last.created_at)}
                    </Text>
                  ) : undefined
                }
              />
            ))}</View>
          )}
          {inbox!.outgoing.length > 0 && (
            <View style={styles.gap}>
              <Head title="Waiting on them" />
              {inbox!.outgoing.map((c) => (
                <Row key={c.connectionId} onPress={() => openMember(c.other.id)} lead={<Avatar name={c.other.display_name} url={c.other.avatar_url} seed={c.other.id} size={54} />} title={c.other.display_name} subtitle="Request sent" />
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 8 },
  pair: { flexDirection: "row", gap: 10 },
});
