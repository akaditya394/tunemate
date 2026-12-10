/** Chats: conversations and connection requests (GET /api/v1/connections). */
import { ago } from "@tunemate/core/format";
import { useInbox } from "@/api/queries";
import { Avatar } from "@/ui/Avatar";
import { ProfileButton } from "@/ui/ProfileButton";
import { Row, SectionLabel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { Text } from "@/ui/Text";

export default function Chats() {
  const q = useInbox();
  const inbox = q.data;
  return (
    <Screen
      tabs
      kicker="Swap songs"
      title={["The", "chats"]}
      standfirst="A chat opens once you both say yes. Paste any song link and it turns into a playable card."
      right={<ProfileButton />}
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
            <>
              <SectionLabel>{`Knocking on your door · ${inbox!.incoming.length}`}</SectionLabel>
              {inbox!.incoming.map((c) => (
                <Row key={c.connectionId} lead={<Avatar name={c.other.display_name} url={c.other.avatar_url} seed={c.other.id} />} title={c.other.display_name} subtitle={c.score !== null ? `${c.score}% in tune · wants to connect` : "Wants to connect"} />
              ))}
            </>
          )}
          <SectionLabel>Conversations</SectionLabel>
          {inbox!.chats.length === 0 ? (
            <Empty title="No chats yet" body="Say yes to someone in tune with you, or send a request from People. Chats open once you both agree." />
          ) : (
            inbox!.chats.map((c) => (
              <Row
                key={c.connectionId}
                lead={<Avatar name={c.other.display_name} url={c.other.avatar_url} seed={c.other.id} />}
                title={c.other.display_name}
                subtitle={c.last ? `${c.last.mine ? "You: " : ""}${c.last.body}` : "Nothing yet. Break the silence with a banger."}
                trail={
                  c.last ? (
                    <Text variant="label" size={9}>
                      {ago(c.last.created_at)}
                    </Text>
                  ) : undefined
                }
              />
            ))
          )}
          {inbox!.outgoing.length > 0 && (
            <>
              <SectionLabel>{`Waiting on them · ${inbox!.outgoing.length}`}</SectionLabel>
              {inbox!.outgoing.map((c) => (
                <Row key={c.connectionId} lead={<Avatar name={c.other.display_name} url={c.other.avatar_url} seed={c.other.id} />} title={c.other.display_name} subtitle="Request sent" />
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
