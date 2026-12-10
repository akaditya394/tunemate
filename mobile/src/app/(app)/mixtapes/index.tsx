/** Mixtape exchange: tapes in your mailbox and tapes you sent (GET /api/v1/community/mixtapes), worded like the website. */
import { router } from "expo-router";
import { authorOf } from "@tunemate/core/api/community";
import { ago } from "@tunemate/core/format";
import { useMixtapes } from "@/api/queries";
import { Back } from "@/ui/Bits";
import { Button } from "@/ui/Button";
import { SectionLabel } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Empty, ErrorState, Loading } from "@/ui/States";
import { TapeCard } from "@/ui/TapeCard";

const newTape = () => router.push("/mixtapes/new");

export default function MixtapesScreen() {
  const q = useMixtapes();
  const d = q.data;
  const name = (id: string) => (d ? authorOf(d.authors, id).display_name : "");
  return (
    <Screen
      kicker="Community · Mixtape exchange"
      title={["Made", "for you"]}
      standfirst="Five to ten songs, a title and a note. The oldest love language in music, now with fewer tangled tapes."
      scribble="press play ▶"
      right={<Back to="/community" />}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      <Button label="+ Make a mixtape" onPress={newTape} />
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <>
          <SectionLabel>{`In your mailbox · ${d!.received.length}${d!.unseen ? ` · ${d!.unseen} new` : ""}`}</SectionLabel>
          {d!.received.length ? (
            d!.received.map((m) => (
              <TapeCard
                key={m.id}
                id={m.id}
                title={m.title}
                theme={m.theme}
                from={name(m.creator_id)}
                covers={m.covers}
                badge={!m.seen_at ? "New" : m.saved ? "On shelf" : null}
                footer={m.replied ? "You replied" : `Arrived ${ago(m.sent_at)}`}
              />
            ))
          ) : (
            <Empty title="No tapes yet" body="When a match sends you a mixtape, it lands here. Why not start the exchange yourself?" scribble="mailbox: empty">
              <Button kind="ghost" label="Make one" onPress={newTape} />
            </Empty>
          )}
          {d!.sent.length > 0 && (
            <>
              <SectionLabel>{`You sent · ${d!.sent.length}`}</SectionLabel>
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
                    footer={`To ${m.recipients.map((r) => name(r.recipient_id)).join(", ")} · ${seen}/${m.recipients.length} played`}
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
