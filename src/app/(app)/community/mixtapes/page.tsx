import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getMixtapes } from "@/server/services/mixtapes";
import { authorOf } from "@tunemate/core/api/community";
import { ago } from "@tunemate/core/format";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { MixtapeCard } from "@/components/community/MixtapeCard";
import { CommunityTabs } from "../CommunityTabs";

export default async function MixtapesPage() {
  const { received: inbox, sent, unseen, authors } = await getMixtapes(await requireUser());
  const name = (id: string) => authorOf(authors, id).display_name;

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Community · Mixtape exchange"
        title={
          <>
            Made <span className="text-riso-red">for you</span>
          </>
        }
        standfirst="Five to ten songs, a title and a note. The oldest love language in music, now with fewer tangled tapes."
        scribble="press play ▶"
      >
        <Link href="/community/mixtapes/new" className="btn-primary mt-5">
          + Make a mixtape
        </Link>
      </PageHeader>
      <CommunityTabs />

      <section>
        <h2 className="label">In your mailbox · {inbox.length}{unseen ? ` · ${unseen} new` : ""}</h2>
        {inbox.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {inbox.map((m, i) => {
              return (
                <li key={m.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                  <MixtapeCard
                    id={m.id}
                    title={m.title}
                    theme={m.theme}
                    creatorName={name(m.creator_id)}
                    trackCount={m.covers.length}
                    covers={m.covers}
                    badge={!m.seen_at ? "New" : m.saved ? "On shelf" : null}
                    footer={<span className="font-serif text-[13px] italic">{m.replied ? "You replied" : `Arrived ${ago(m.sent_at)}`}</span>}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="No tapes yet" body="When a match sends you a mixtape, it lands here. Why not start the exchange yourself?" href="/community/mixtapes/new" cta="Make one" scribble="mailbox: empty" />
        )}
      </section>

      {sent.length > 0 && (
        <section>
          <h2 className="label">You sent · {sent.length}</h2>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {sent.map((m) => {
              const replies = m.recipients.filter((r) => r.replied).length;
              const seen = m.recipients.filter((r) => r.seen_at).length;
              return (
                <li key={m.id}>
                  <MixtapeCard
                    id={m.id}
                    title={m.title}
                    theme={m.theme}
                    creatorName="you"
                    trackCount={m.covers.length}
                    covers={m.covers}
                    badge={replies ? `${replies} repl${replies === 1 ? "y" : "ies"}` : null}
                    footer={
                      <span className="font-serif text-[13px] italic">
                        To {m.recipients.map((r) => name(r.recipient_id)).join(", ")} · {seen}/{m.recipients.length} played
                      </span>
                    }
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
