/** Mixtape exchange: tapes in your mailbox and tapes you sent (GET /api/v1/community/mixtapes), worded like the website. */
import { router } from "expo-router";
import { authorOf } from "@tunemate/core/api/community";
import { ago } from "@tunemate/core/format";
import { useMixtapes } from "@/api/queries";
import { Button } from "@/ui/Button";
import { Head } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { TapeCard } from "@/ui/TapeCard";
import { SECTION } from "@/ui/theme";

const newTape = () => router.push("/mixtapes/new");

export default function MixtapesScreen() {
  const q = useMixtapes();
  const d = q.data;
  const name = (id: string) => (d ? authorOf(d.authors, id).display_name : "");
  const covers = [...(d?.received ?? []), ...(d?.sent ?? [])].map((m) => m.covers.find((c) => c.art_url)?.art_url).slice(0, 3);
  return (
    <Screen
      section={SECTION.discover}
      pair={0}
      title="Mixtapes"
      standfirst="Five to ten songs, a title and a note, made for one person."
      back="/community"
      art={covers}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      <Button label="Make a mixtape" onPress={newTape} style={{ alignSelf: "flex-start" }} />
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <>
          <Head title="In your mailbox" caption={d!.unseen ? `${d!.unseen} new` : undefined} />
          {d!.received.length ? (
            d!.received.map((m) => (
              <TapeCard
                key={m.id}
                id={m.id}
                title={m.title}
                theme={m.theme}
                from={name(m.creator_id)}
                covers={m.covers}
                badge={!m.seen_at ? "New" : m.saved ? "Kept" : null}
                footer={m.replied ? "You replied" : `Arrived ${ago(m.sent_at)}`}
              />
            ))
          ) : (
            <Empty title="Empty, for now" body="When a match sends you a mixtape, it lands here. Why not start the exchange yourself?">
              <Button kind="ghost" label="Make one" onPress={newTape} />
            </Empty>
          )}
          {d!.sent.length > 0 && (
            <>
              <Head title="You sent" />
              {d!.sent.map((m) => {
                const replies = m.recipients.filter((r) => r.replied).length;
                const seen = m.recipients.filter((r) => r.seen_at).length;
                return (
                  <TapeCard
                    key={m.id}
                    id={m.id}
                    title={m.title}
                    theme={m.theme}
                    from="you"
                    covers={m.covers}
                    badge={replies ? `${replies} repl${replies === 1 ? "y" : "ies"}` : null}
                    footer={`To ${m.recipients.map((r) => name(r.recipient_id)).join(", ")}, ${seen} of ${m.recipients.length} opened`}
                  />
                );
              })}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
