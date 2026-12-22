import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getMixtapes } from "@/server/services/mixtapes";
import { authorOf } from "@tunemate/core/api/community";
import { ago } from "@tunemate/core/format";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { EmptyState } from "@/components/EmptyState";
import { SectionHead } from "@/components/SectionHead";
import { MixtapeCard } from "@/components/community/MixtapeCard";
import { CommunityTabs } from "../CommunityTabs";

export default async function MixtapesPage() {
  const { received: inbox, sent, unseen, authors } = await getMixtapes(await requireUser());
  const name = (id: string) => authorOf(authors, id).display_name;

  return (
    <div className="space-y-12 animate-fade-up">
      <DiscoverHeader page="mixtapes"
        lines={["Made","for you"]}
        standfirst="Five to ten songs, a title and a note. The oldest love language in music, still undefeated."
      >
        <Link href="/community/mixtapes/new" className="btn-primary">
          Make a mixtape
        </Link>
      </DiscoverHeader>
      <CommunityTabs />

      <section>
        <SectionHead title="In your mailbox" caption={unseen ? `${unseen} you haven't opened` : undefined} className="mb-6" />
        {inbox.length ? (
          <ul className="grid items-start gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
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
                    badge={!m.seen_at ? "New" : m.saved ? "Kept" : null}
                    footer={<span className="text-[15px]">{m.replied ? "You replied" : `Arrived ${ago(m.sent_at)}`}</span>}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Empty, for now" body="When a match sends you a mixtape, it lands here. Why not start the exchange yourself?" href="/community/mixtapes/new" cta="Make one" />
        )}
      </section>

      {sent.length > 0 && (
        <section>
          <SectionHead title="You sent" className="mb-6" />
          <ul className="grid items-start gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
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
                      <span className="text-[15px]">
                        To {m.recipients.map((r) => name(r.recipient_id)).join(", ")}, {seen} of {m.recipients.length} opened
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
