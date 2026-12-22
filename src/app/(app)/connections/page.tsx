import Link from "next/link";
import { SectionHead } from "@/components/SectionHead";
import { requireUser } from "@/lib/supabase/server";
import { getInbox } from "@/server/services/social";
import { ago, timeAgo } from "@tunemate/core/format";
import { Avatar } from "@/components/Art";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { RequestActions } from "./RequestActions";

export default async function ConnectionsPage() {
  const { incoming, outgoing, chats } = await getInbox(await requireUser());

  return (
    <div className="space-y-12">
      <PageHeader
        lines={["Chats"]}
        standfirst="A chat opens once you both say yes. Paste any song link and it plays right there."
      />

      {incoming.length > 0 && (
        <section>
          <SectionHead title="They want to talk" className="mb-5" />
          <ul className="grid gap-4 md:grid-cols-2">
            {incoming.map((c) => (
              <li key={c.connectionId} className="sheet p-5">
                <p className="flex justify-between gap-4 text-[16px] font-semibold">
                  <span>{c.score !== null ? `${c.score}% in tune` : "Wants to connect"}</span>
                  <span>{ago(c.created_at)}</span>
                </p>
                <Link href={`/u/${c.other.id}`} className="display mt-2 block truncate text-[44px] hover:underline">
                  {c.other.display_name}
                </Link>
                <div className="mt-4">
                  <RequestActions connectionId={c.connectionId} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Conversations">
        {chats.length ? (
          <ul>
            {chats.map((c) => {
              const last = c.last;
              return (
                <li key={c.connectionId} >
                  <Link href={`/chat/${c.connectionId}`} className="row group py-3">
                    <Avatar url={c.other.avatar_url} name={c.other.display_name} seed={c.other.id} className="h-14 w-14 text-[20px]" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-4">
                        <span className="truncate text-[18px] font-bold">{c.other.display_name}</span>
                        {last && <span className="shrink-0 text-[15px] text-ink-muted">{timeAgo(last.created_at)}</span>}
                      </span>
                      <span className="block truncate text-[16px] text-ink-muted">{last ? `${last.mine ? "You: " : ""}${last.body}` : "Nothing yet. Send the first song."}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Quiet in here" body="Connect with someone from People. Once they accept, your conversation shows up here." href="/matches" cta="Find your people" />
        )}
      </section>

      {outgoing.length > 0 && (
        <section>
          <SectionHead size="sm" title="Waiting on them" />
          <p className="mt-3 flex flex-wrap gap-2">
            {outgoing.map((c) => (
              <Link key={c.connectionId} href={`/u/${c.other.id}`} className="chip">
                {c.other.display_name}
              </Link>
            ))}
          </p>
        </section>
      )}
    </div>
  );
}
